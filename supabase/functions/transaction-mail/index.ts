// Pengirim email transaksi: mengambil antrian transaction_email_outbox (diisi trigger database) lalu mengirim lewat Gmail toko.
// Hanya bisa dipanggil oleh database (token internal) atau service role. Kegagalan email tidak pernah menyentuh transaksi.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { sendTrackedMail } from "../_shared/mail-delivery.ts";
import { buildActivityEmail, buildTransactionEmail, isAdminEvent, type ActivityItem, type TxEvent, type TxPayload } from "../_shared/transaction-mail.ts";
import { activityCategory, isNotifEnabled, sanitizePrefs, type NotifPrefs } from "../_shared/notif-prefs.ts";
import { APP_DEFAULT_BASE } from "../_shared/auth-mail.ts";

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
const validEmail = (v: unknown) => typeof v === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const ACTIVITY_BATCH_WAIT_MS = 22000;   // rentetan transaksi digabung
const ACTIVITY_GAP_MINUTES = 10;        // paling sering 1 ringkasan per 10 menit per akun
const ACTIVITY_DAILY_BUDGET = 300;      // sisakan kuota Gmail toko untuk kode OTP dan email keamanan

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });

    const bearer = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
    let trusted = bearer.length > 0 && bearer === serviceKey;
    if (!trusted) {
      const internal = req.headers.get("x-tx-internal") || "";
      if (internal.length >= 32) {
        const { data } = await admin.from("telegram_internal_secret").select("token").limit(1).maybeSingle();
        trusted = !!data?.token && data.token === internal;
      }
    }
    if (!trusted) return json({ error: "Tidak diizinkan." }, 403);

    // Alamat admin = akun yang memang punya peran admin (dibaca sekali per pemanggilan).
    let adminEmails: string[] | null = null;
    const getAdminEmails = async (): Promise<string[]> => {
      if (adminEmails) return adminEmails;
      const { data: roles } = await admin.from("user_roles").select("user_id, role").in("role", ["admin", "super_admin"]);
      const out = new Set<string>();
      for (const r of roles || []) {
        const { data } = await admin.auth.admin.getUserById(r.user_id).catch(() => ({ data: null }));
        const e = data?.user?.email;
        if (validEmail(e)) out.add(String(e).trim().toLowerCase());
      }
      adminEmails = [...out].slice(0, 3);
      return adminEmails;
    };

    // Pemilik akun + pengaturan notifikasinya (kategori wajib tidak bisa dimatikan).
    const ownerOf = async (visitorId: string | null) => {
      if (!visitorId) return { owner: null, prefs: {} as NotifPrefs };
      const { data: owner } = await admin.from("user_balances").select("id, username, email").eq("visitor_id", visitorId).maybeSingle();
      if (!owner) return { owner: null, prefs: {} as NotifPrefs };
      const { data: pr } = await admin.from("email_notification_prefs").select("prefs").eq("user_balance_id", owner.id).maybeSingle();
      return { owner, prefs: sanitizePrefs(pr?.prefs) };
    };
    const mark = (ids: string[], patch: Record<string, unknown>) => admin.from("transaction_email_outbox").update({ ...patch, updated_at: new Date().toISOString() }).in("id", ids);

    const summary = { sent: 0, failed: 0, skipped: 0, digests: 0 };

    const processDirect = async () => {
      for (let round = 0; round < 3; round++) {
        const { data: rows, error } = await admin.rpc("txmail_claim", { p_limit: 10 });
        if (error) { console.error("[txmail] claim:", error.message); return; }
        if (!rows?.length) break;
        for (const row of rows) {
          const done = (patch: Record<string, unknown>) => mark([row.id], patch);
          try {
            const payload = (row.payload || {}) as TxPayload;
            const { owner, prefs } = await ownerOf(row.visitor_id);
            const forAdmin = isAdminEvent(row.event);
            if (!forAdmin && String(row.event).startsWith("seller_") && !isNotifEnabled(prefs, "seller")) { await done({ status: "skipped", last_error: "opt_out" }); summary.skipped++; continue; }
            const recipients = forAdmin ? await getAdminEmails() : (validEmail(owner?.email) ? [String(owner!.email).trim().toLowerCase()] : []);
            if (!recipients.length) { await done({ status: "skipped", last_error: forAdmin ? "no_admin_email" : "no_account_email" }); summary.skipped++; continue; }

            const mail = buildTransactionEmail(row.event as TxEvent, forAdmin ? { ...payload, username: payload.username || owner?.username } : payload, {
              name: forAdmin ? "Admin" : owner?.username, detailUrl: APP_DEFAULT_BASE,
            });
            if (!mail) { await done({ status: "skipped", last_error: "unknown_event" }); summary.skipped++; continue; }

            let ok = false; let reason = ""; let messageId: string | null = null;
            for (const to of recipients) {
              const res = await sendTrackedMail(admin, "transaction", to, mail);
              if (res.sent) { ok = true; messageId = res.messageId ?? messageId; } else reason = res.reason || "send_failed";
              await sleep(250);
            }
            if (ok) { await done({ status: "sent", sent_at: new Date().toISOString(), recipient: recipients.join(","), gmail_message_id: messageId, last_error: null }); summary.sent++; }
            else { await done({ status: "failed", recipient: recipients.join(","), last_error: reason.slice(0, 200) }); summary.failed++; }
          } catch (e) {
            await done({ status: "failed", last_error: String((e as Error).message || e).slice(0, 200) });
            summary.failed++;
          }
        }
      }
    };

    // Ringkasan aktivitas Gem / Kredit / hadiah: semua mutasi tertunda milik satu akun dikirim dalam SATU email,
    // paling sering 1 email per 10 menit per akun, dan berhenti bila kuota harian Gmail toko hampir habis.
    const processActivity = async (minAgeSeconds: number) => {
      const since = new Date(Date.now() - 86400000).toISOString();
      const { count: sentToday } = await admin.from("email_delivery_log").select("id", { count: "exact", head: true }).eq("kind", "transaction").gte("created_at", since);
      if ((sentToday ?? 0) >= ACTIVITY_DAILY_BUDGET) { console.warn("[txmail] kuota harian email aktivitas habis, ringkasan ditunda"); return; }
      for (let round = 0; round < 5; round++) {
        const { data: rows, error } = await admin.rpc("txmail_claim_activity", { p_min_age_seconds: minAgeSeconds, p_gap_minutes: ACTIVITY_GAP_MINUTES });
        if (error) { console.error("[txmail] claim activity:", error.message); return; }
        if (!rows?.length) break;
        const ids: string[] = rows.map((r: { id: string }) => r.id);
        try {
          const { owner, prefs } = await ownerOf(rows[0].visitor_id);
          if (!validEmail(owner?.email)) { await mark(ids, { status: "skipped", last_error: "no_account_email" }); summary.skipped += ids.length; continue; }
          const allowed = rows.filter((r: { payload: ActivityItem }) => isNotifEnabled(prefs, activityCategory(Number(r.payload?.signed))));
          const blocked = rows.filter((r: { id: string }) => !allowed.some((a: { id: string }) => a.id === r.id)).map((r: { id: string }) => r.id);
          if (blocked.length) { await mark(blocked, { status: "skipped", last_error: "opt_out" }); summary.skipped += blocked.length; }
          if (!allowed.length) continue;
          const allowedIds: string[] = allowed.map((r: { id: string }) => r.id);
          const mail = buildActivityEmail(allowed.map((r: { payload: ActivityItem }) => r.payload), { name: owner!.username, detailUrl: APP_DEFAULT_BASE });
          if (!mail) { await mark(allowedIds, { status: "skipped", last_error: "empty" }); summary.skipped += allowedIds.length; continue; }
          const to = String(owner!.email).trim().toLowerCase();
          const res = await sendTrackedMail(admin, "transaction", to, mail);
          if (res.sent) { await mark(allowedIds, { status: "sent", sent_at: new Date().toISOString(), recipient: to, gmail_message_id: res.messageId ?? null, last_error: null }); summary.sent += allowedIds.length; summary.digests++; }
          else {
            // Gagal kirim: kembali ke antrian (maks. 5 percobaan), tidak pernah ditandai terkirim.
            const retry = rows.filter((r: { attempts: number; id: string }) => allowedIds.includes(r.id) && r.attempts < 5).map((r: { id: string }) => r.id);
            const dead = allowedIds.filter((id) => !retry.includes(id));
            if (retry.length) await mark(retry, { status: "pending", last_error: String(res.reason || "send_failed").slice(0, 200) });
            if (dead.length) await mark(dead, { status: "failed", last_error: String(res.reason || "send_failed").slice(0, 200) });
            summary.failed += allowedIds.length;
            break;
          }
          await sleep(250);
        } catch (e) {
          await mark(ids, { status: "pending", last_error: String((e as Error).message || e).slice(0, 200) });
          summary.failed += ids.length;
          break;
        }
      }
    };

    let body: { wait?: boolean; activityAge?: number } = {};
    try { body = await req.json(); } catch { /* tanpa body */ }
    const work = (async () => {
      // Pengingat masa aktif membership (hampir habis / sudah habis) ikut diantrekan di sini, sekali per langganan.
      const { error: tickErr } = await admin.rpc("store_membership_expiry_tick");
      if (tickErr) console.error("[txmail] membership tick:", tickErr.message);
      await processDirect();
      if (body.wait) { await processActivity(Math.max(0, Number(body.activityAge ?? 0))); return; }
      // Tunggu sebentar supaya rentetan transaksi (mis. beberapa spin) masuk ke satu email.
      await sleep(ACTIVITY_BATCH_WAIT_MS);
      await processDirect();
      await processActivity(Math.floor(ACTIVITY_BATCH_WAIT_MS / 1000) - 2);
    })().catch((e) => console.error("[txmail] work:", (e as Error).message));
    // deno-lint-ignore no-explicit-any
    const rt = (globalThis as any).EdgeRuntime;
    if (!body.wait && rt?.waitUntil) { rt.waitUntil(work); return json({ ok: true, queued: true }); }
    await work;
    return json({ ok: true, ...summary });
  } catch (e) {
    console.error("[txmail]", (e as Error).message);
    return json({ error: "Gagal memproses antrian email." }, 500);
  }
});
