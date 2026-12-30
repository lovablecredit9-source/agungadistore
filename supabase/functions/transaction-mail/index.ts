// Pengirim email transaksi: mengambil antrian transaction_email_outbox (diisi trigger database) lalu mengirim lewat Gmail toko.
// Hanya bisa dipanggil oleh database (token internal) atau service role. Kegagalan email tidak pernah menyentuh transaksi.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { sendTrackedMail } from "../_shared/mail-delivery.ts";
import { buildTransactionEmail, isAdminEvent, type TxEvent, type TxPayload } from "../_shared/transaction-mail.ts";
import { APP_DEFAULT_BASE } from "../_shared/auth-mail.ts";

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
const validEmail = (v: unknown) => typeof v === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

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

    const summary = { sent: 0, failed: 0, skipped: 0 };
    for (let round = 0; round < 3; round++) {
      const { data: rows, error } = await admin.rpc("txmail_claim", { p_limit: 10 });
      if (error) { console.error("[txmail] claim:", error.message); return json({ error: "Antrian tidak bisa dibaca." }, 500); }
      if (!rows?.length) break;
      for (const row of rows) {
        const done = (patch: Record<string, unknown>) => admin.from("transaction_email_outbox").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", row.id);
        try {
          const payload = (row.payload || {}) as TxPayload;
          const { data: owner } = row.visitor_id
            ? await admin.from("user_balances").select("username, email").eq("visitor_id", row.visitor_id).maybeSingle()
            : { data: null };
          const forAdmin = isAdminEvent(row.event);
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
    return json({ ok: true, ...summary });
  } catch (e) {
    console.error("[txmail]", (e as Error).message);
    return json({ error: "Gagal memproses antrian email." }, 500);
  }
});
