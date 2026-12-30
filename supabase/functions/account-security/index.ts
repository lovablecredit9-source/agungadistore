// Pusat keamanan akun (wajib sudah login): OTP keamanan, reset PIN, ganti sandi, ganti email dengan masa tunggu 30 hari,
// pengaturan notifikasi email dan pencatatan persetujuan Syarat & Ketentuan.
// Pemilik akun selalu dibuktikan server (resolveWalletIdentity); nilai dari browser tidak pernah dipakai sebagai otoritas.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "https://esm.sh/zod@3.25.76";
import { resolveWalletIdentity } from "../_shared/wallet-identity.ts";
import { parseUserAgent, serverIpFromHeaders } from "../_shared/login-device.ts";
import { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH, normalizeEmail } from "../_shared/auth-mail.ts";
import { checkSecurityOtp, issueSecurityOtp, maskEmail, maskPhoneNumber, restoreSecurityOtp, type OtpChannel, type OtpFail, type OtpPurpose } from "../_shared/security-otp.ts";
import { sendWaAndConfirm } from "../_shared/wa-otp.ts";
import { recordSecurityEvent, runInBackground } from "../_shared/security-events.ts";
import { checkDevice } from "../_shared/trusted-device.ts";
import { setAccountPin } from "../_shared/pin.ts";
import { resolvedPrefs, sanitizePrefs } from "../_shared/notif-prefs.ts";
import { TERMS_EFFECTIVE, TERMS_VERSION } from "../_shared/terms.ts";
import { captchaConfig } from "../_shared/turnstile.ts";
import { EMAIL_HOLD_DAYS, emailChangeDecision, holdEndsAt, isHoldOver } from "../_shared/email-change.ts";

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: corsHeaders });
const fail = (f: OtpFail) => json({ error: f.error, code: f.code, retryAfter: f.retryAfter }, f.status);
const emailSchema = z.string().trim().toLowerCase().max(254).regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Format email tidak valid");
const passwordSchema = z.string().min(MIN_PASSWORD_LENGTH, `Sandi minimal ${MIN_PASSWORD_LENGTH} karakter`).max(MAX_PASSWORD_LENGTH, `Sandi maksimal ${MAX_PASSWORD_LENGTH} karakter`);
const codeSchema = z.string().regex(/^\d{6}$/, "Kode harus 6 digit");
const pinSchema = z.string().regex(/^\d{6}$/, "PIN harus 6 digit angka");
const channelSchema = z.enum(["email", "wa"]).default("email");
const vid = z.string().trim().max(128).optional();

const schemas = {
  captcha_config: z.object({}),
  overview: z.object({ visitorId: vid, deviceToken: z.string().max(80).optional() }),
  otp_send: z.object({ visitorId: vid, purpose: z.enum(["2fa_enable", "2fa_disable", "2fa_rotate", "pin_reset", "password_change", "email_change_old"]), channel: channelSchema }),
  pin_reset: z.object({ visitorId: vid, code: codeSchema, newPin: pinSchema, confirmPin: pinSchema }),
  password_change: z.object({ visitorId: vid, oldPassword: z.string().max(MAX_PASSWORD_LENGTH).optional(), newPassword: passwordSchema, confirmPassword: z.string().max(MAX_PASSWORD_LENGTH), code: codeSchema, channel: channelSchema, signOutOthers: z.boolean().optional() }),
  email_change_begin: z.object({ visitorId: vid, newEmail: emailSchema, code: codeSchema.optional(), password: z.string().max(MAX_PASSWORD_LENGTH).optional() }),
  email_change_resend_new: z.object({ visitorId: vid }),
  email_change_confirm: z.object({ visitorId: vid, code: codeSchema, deviceToken: z.string().max(80).optional() }),
  email_change_cancel: z.object({ visitorId: vid }),
  email_change_finalize_send: z.object({ visitorId: vid }),
  email_change_finalize: z.object({ visitorId: vid, code: codeSchema }),
  notif_prefs_get: z.object({ visitorId: vid }),
  notif_prefs_set: z.object({ visitorId: vid, prefs: z.record(z.boolean()) }),
  terms_accept: z.object({ visitorId: vid, version: z.string().max(12) }),
} as const;
type Action = keyof typeof schemas;

async function sha256Hex(v: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(v));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function friendlyAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("weak") || m.includes("pwned") || m.includes("known to be")) return "Sandi terlalu lemah atau pernah bocor. Gunakan sandi lain.";
  if (m.includes("already") || m.includes("registered") || m.includes("exists")) return "Email ini sudah dipakai akun lain.";
  if (m.includes("same") || m.includes("different from the old")) return "Sandi baru harus berbeda dari sandi lama.";
  return "Permintaan belum bisa diproses. Coba lagi.";
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "Metode tidak didukung" }, 405);

  const pepper = Deno.env.get("LOGIN_CODE_SIGN_SECRET") || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const admin = createClient(supabaseUrl, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false, autoRefreshToken: false } });

  let payload: Record<string, unknown>;
  try { payload = await request.json(); } catch { return json({ error: "Permintaan tidak valid" }, 400); }
  const action = String(payload?.action || "") as Action;
  if (!(action in schemas)) return json({ error: "Aksi tidak dikenal" }, 400);
  const parsed = schemas[action].safeParse(payload);
  if (!parsed.success) {
    const fields = parsed.error.flatten().fieldErrors as Record<string, string[] | undefined>;
    return json({ error: Object.values(fields).flat().find(Boolean) || "Data tidak valid", fields }, 400);
  }
  // deno-lint-ignore no-explicit-any
  const input = parsed.data as any;

  try {
    if (action === "captcha_config") return json({ success: true, ...captchaConfig(), termsVersion: TERMS_VERSION, termsEffective: TERMS_EFFECTIVE });

    // ===== Pemilik akun =====
    const who = await resolveWalletIdentity(request, admin, input.visitorId);
    if (!who.ok) return json({ error: who.error, code: who.code }, who.status);
    if (input.visitorId && input.visitorId !== who.visitorId) return json({ error: "Sesi login milik akun lain. Silakan login ulang akun ini.", code: "account_mismatch" }, 409);
    const { data: w } = await admin.from("user_balances").select("id, visitor_id, username, email, phone, auth_user_id, password_hash, totp_enabled").eq("id", who.walletId).maybeSingle();
    if (!w) return json({ error: "Akun tidak ditemukan" }, 404);
    const token = (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
    const ip = serverIpFromHeaders(request.headers);
    const ua = parseUserAgent(request.headers.get("user-agent"));
    const device = [[ua.device_brand, ua.device_model].filter(Boolean).join(" "), [ua.browser_name, ua.browser_version].filter(Boolean).join(" "), [ua.os_name, ua.os_version].filter(Boolean).join(" ")]
      .filter(Boolean).join(" · ").slice(0, 160) || "Perangkat tidak dikenal";
    const walletEmail = normalizeEmail(w.email);
    const ev = { walletId: w.id as string, email: walletEmail || null, device, ip };
    const otpBase = { walletId: w.id as string, pepper };
    const sendWa = (phone: string, text: string) => sendWaAndConfirm(admin, phone, text);

    // deno-lint-ignore no-explicit-any
    let authUser: any = null;
    if (w.auth_user_id) {
      const { data } = await admin.auth.admin.getUserById(w.auth_user_id).catch(() => ({ data: null }));
      authUser = data?.user ?? null;
    }
    // Akun Google tanpa sandi lokal: tidak punya identitas "email".
    const hasPassword = w.auth_user_id
      ? !!authUser?.identities?.some((i: { provider?: string }) => i.provider === "email") || authUser?.user_metadata?.has_local_password === true
      : !!w.password_hash;

    const openRequest = async () => {
      const { data } = await admin.from("email_change_requests").select("*").eq("user_balance_id", w.id).in("status", ["awaiting_new", "pending_hold"]).maybeSingle();
      return data;
    };
    // deno-lint-ignore no-explicit-any
    const publicRequest = (r: any) => r ? {
      status: r.status, newEmailMasked: maskEmail(r.new_email), createdAt: r.created_at, effectiveAt: r.effective_at,
      holdOver: r.status === "pending_hold" ? isHoldOver(r.effective_at) : false, holdDays: EMAIL_HOLD_DAYS,
    } : null;

    if (action === "overview") {
      const dev = await checkDevice(admin, w.id, input.deviceToken, pepper);
      return json({
        success: true, emailMasked: walletEmail ? maskEmail(walletEmail) : null, hasEmail: !!walletEmail,
        phoneMasked: w.phone ? maskPhoneNumber(w.phone) : null, hasPhone: !!w.phone, hasPassword, linkedLogin: !!w.auth_user_id,
        twoFaEnabled: !!w.totp_enabled, deviceKnown: dev.known, deviceTrusted: dev.trusted, emailChange: publicRequest(await openRequest()),
      });
    }

    // ===== Kirim kode keamanan =====
    if (action === "otp_send") {
      const channel = input.channel as OtpChannel;
      if (channel === "wa" && input.purpose !== "password_change") return json({ error: "Verifikasi WhatsApp hanya tersedia untuk ganti kata sandi.", code: "wa_unavailable" }, 400);
      if (input.purpose === "2fa_enable" && w.totp_enabled) return json({ error: "Verifikasi 2 Langkah sudah aktif." }, 400);
      if ((input.purpose === "2fa_disable" || input.purpose === "2fa_rotate") && !w.totp_enabled) return json({ error: "Verifikasi 2 Langkah belum aktif." }, 400);
      const res = await issueSecurityOtp(admin, { ...otpBase, purpose: input.purpose as OtpPurpose, channel, to: channel === "wa" ? String(w.phone || "") : walletEmail, sendWa });
      if (!res.ok) return fail(res);
      return json({ success: true, ...res });
    }

    // ===== Reset PIN dengan OTP Gmail =====
    if (action === "pin_reset") {
      if (input.newPin !== input.confirmPin) return json({ error: "Konfirmasi PIN tidak sama." }, 400);
      const otp = await checkSecurityOtp(admin, { ...otpBase, purpose: "pin_reset", channel: "email", to: walletEmail, code: input.code });
      if (!otp.ok) return fail(otp);
      if (!(await setAccountPin(admin, w.visitor_id, input.newPin))) {
        await restoreSecurityOtp(admin, otp.id);
        return json({ error: "PIN gagal disimpan. Coba lagi." }, 500);
      }
      await admin.from("pin_reset_tokens").update({ is_used: true }).eq("visitor_id", w.visitor_id).eq("is_used", false);
      runInBackground(recordSecurityEvent(admin, { ...ev, event: "pin_changed", detail: "PIN transaksi direset setelah verifikasi kode Gmail." }));
      return json({ success: true, message: "PIN berhasil diganti." });
    }

    // ===== Ganti sandi: sandi lama + verifikasi tambahan (Gmail / WhatsApp) =====
    if (action === "password_change") {
      if (input.newPassword !== input.confirmPassword) return json({ error: "Konfirmasi kata sandi tidak sama." }, 400);
      if (hasPassword && !input.oldPassword) return json({ error: "Kata sandi lama wajib diisi." }, 400);
      if (hasPassword && input.oldPassword === input.newPassword) return json({ error: "Sandi baru harus berbeda dari sandi lama." }, 400);
      // 1) Sandi lama (atau, untuk akun Google tanpa sandi, login Google yang masih baru).
      if (w.auth_user_id) {
        if (!authUser?.email) return json({ error: "Sesi login diperlukan.", code: "auth_required" }, 401);
        if (hasPassword) {
          const probe = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY") || Deno.env.get("SUPABASE_PUBLISHABLE_KEY") || "", { auth: { persistSession: false, autoRefreshToken: false } });
          const { data: s, error: e } = await probe.auth.signInWithPassword({ email: authUser.email, password: input.oldPassword });
          if (e || !s?.session) return json({ error: "Kata sandi lama salah.", code: "wrong_password" }, 401);
          await admin.auth.admin.signOut(s.session.access_token, "local").catch(() => null);
        } else {
          const last = authUser.last_sign_in_at ? new Date(authUser.last_sign_in_at).getTime() : 0;
          if (Date.now() - last > 15 * 60000) return json({ error: "Demi keamanan, login ulang dengan Google terlebih dahulu, lalu tambahkan kata sandi dalam 15 menit.", code: "reauth_required" }, 401);
        }
      } else if ((await sha256Hex(input.oldPassword || "")) !== w.password_hash) {
        return json({ error: "Kata sandi lama salah.", code: "wrong_password" }, 401);
      }
      // 2) Kode verifikasi tambahan.
      const channel = input.channel as OtpChannel;
      const otp = await checkSecurityOtp(admin, { ...otpBase, purpose: "password_change", channel, to: channel === "wa" ? String(w.phone || "") : walletEmail, code: input.code });
      if (!otp.ok) return fail(otp);
      // 3) Simpan sandi baru.
      if (w.auth_user_id) {
        const { error } = await admin.auth.admin.updateUserById(w.auth_user_id, { password: input.newPassword, user_metadata: { ...(authUser?.user_metadata || {}), has_local_password: true } });
        if (error) {
          await restoreSecurityOtp(admin, otp.id);
          console.error("[account-security] password_change:", error.message);
          return json({ error: friendlyAuthError(error.message), code: "password_failed" }, 400);
        }
        if (input.signOutOthers && token) await admin.auth.admin.signOut(token, "others").catch(() => null);
      } else {
        await admin.from("user_balances").update({ password_hash: await sha256Hex(input.newPassword) }).eq("id", w.id);
      }
      runInBackground(recordSecurityEvent(admin, { ...ev, event: "password_changed", detail: `Sandi diganti setelah verifikasi ${channel === "wa" ? "WhatsApp" : "Gmail"}${hasPassword ? "" : " (sandi pertama untuk akun Google)"}.` }));
      return json({ success: true, message: "Kata sandi berhasil diganti.", signedOutOthers: !!(input.signOutOthers && w.auth_user_id) });
    }

    // ===== Ganti email =====
    if (action === "email_change_begin") {
      const newEmail = normalizeEmail(input.newEmail);
      if (newEmail === walletEmail) return json({ error: "Email baru sama dengan email saat ini." }, 400);
      const { data: taken } = await admin.rpc("auth_user_by_email", { p_email: newEmail });
      const takenRow = Array.isArray(taken) ? taken[0] : taken;
      const { data: dup } = await admin.from("user_balances").select("id").ilike("email", newEmail.replace(/[\\%_]/g, "\\$&")).neq("id", w.id).limit(1).maybeSingle();
      if ((takenRow?.id && takenRow.id !== w.auth_user_id) || dup) return json({ error: "Email ini sudah dipakai akun lain.", code: "email_exists" }, 409);
      // Bukti kepemilikan email lama (atau sandi bila akun belum punya email).
      let oldOtpId: string | null = null;
      if (walletEmail) {
        if (!input.code) return json({ error: "Masukkan kode yang dikirim ke email lama.", code: "otp_required" }, 400);
        const otp = await checkSecurityOtp(admin, { ...otpBase, purpose: "email_change_old", channel: "email", to: walletEmail, code: input.code });
        if (!otp.ok) return fail(otp);
        oldOtpId = otp.id;
      } else if (w.auth_user_id || (await sha256Hex(input.password || "")) !== w.password_hash) {
        return json({ error: "Kata sandi salah.", code: "wrong_password" }, 401);
      }
      await admin.from("email_change_requests").update({ status: "cancelled", cancelled_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("user_balance_id", w.id).in("status", ["awaiting_new", "pending_hold"]);
      const sent = await issueSecurityOtp(admin, { ...otpBase, purpose: "email_change_new", channel: "email", to: newEmail });
      if (!sent.ok) { if (oldOtpId) await restoreSecurityOtp(admin, oldOtpId); return fail(sent); }
      const { error } = await admin.from("email_change_requests").insert({ user_balance_id: w.id, auth_user_id: w.auth_user_id, old_email: walletEmail || null, new_email: newEmail, status: "awaiting_new", device, ip_address: ip });
      if (error) throw new Error(`email_change_requests: ${error.message}`);
      return json({ success: true, step: "verify_new", sentTo: sent.sentTo, cooldown: sent.cooldown });
    }

    if (action === "email_change_resend_new" || action === "email_change_finalize_send") {
      const req = await openRequest();
      const want = action === "email_change_resend_new" ? "awaiting_new" : "pending_hold";
      if (!req || req.status !== want) return json({ error: "Tidak ada permintaan ganti email yang sedang berjalan." }, 400);
      if (want === "pending_hold" && !isHoldOver(req.effective_at)) return json({ error: "Masa tunggu keamanan belum selesai.", code: "hold_active" }, 400);
      const sent = await issueSecurityOtp(admin, { ...otpBase, purpose: want === "awaiting_new" ? "email_change_new" : "email_change_final", channel: "email", to: req.new_email });
      if (!sent.ok) return fail(sent);
      return json({ success: true, sentTo: sent.sentTo, cooldown: sent.cooldown });
    }

    // Terapkan email baru ke akun login + akun saldo.
    // deno-lint-ignore no-explicit-any
    const applyEmail = async (req: any): Promise<string | null> => {
      const { data: dup } = await admin.from("user_balances").select("id").ilike("email", String(req.new_email).replace(/[\\%_]/g, "\\$&")).neq("id", w.id).limit(1).maybeSingle();
      if (dup) return "Email ini sudah dipakai akun lain.";
      if (w.auth_user_id) {
        const { error } = await admin.auth.admin.updateUserById(w.auth_user_id, { email: req.new_email, email_confirm: true });
        if (error) { console.error("[account-security] applyEmail:", error.message); return friendlyAuthError(error.message); }
      }
      await admin.from("user_balances").update({ email: req.new_email }).eq("id", w.id);
      await admin.from("email_change_requests").update({ status: "completed", completed_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("id", req.id);
      runInBackground(recordSecurityEvent(admin, { ...ev, email: req.old_email || req.new_email, alsoNotify: [req.new_email], event: "email_changed", detail: `Email akun diganti menjadi ${maskEmail(req.new_email)} setelah kedua email diverifikasi.` }));
      return null;
    };

    if (action === "email_change_confirm") {
      const req = await openRequest();
      if (!req || req.status !== "awaiting_new") return json({ error: "Tidak ada permintaan ganti email yang menunggu kode." }, 400);
      const otp = await checkSecurityOtp(admin, { ...otpBase, purpose: "email_change_new", channel: "email", to: req.new_email, code: input.code });
      if (!otp.ok) return fail(otp);
      const dev = await checkDevice(admin, w.id, input.deviceToken, pepper);
      const decision = emailChangeDecision({ deviceTrusted: dev.trusted, hasOldEmail: !!req.old_email });
      if (decision === "apply") {
        const err = await applyEmail({ ...req, device_trusted: true });
        if (err) { await restoreSecurityOtp(admin, otp.id); return json({ error: err, code: "email_change_failed" }, 400); }
        return json({ success: true, step: "done", email: req.new_email });
      }
      const effectiveAt = holdEndsAt();
      await admin.from("email_change_requests").update({ status: "pending_hold", device_trusted: false, effective_at: effectiveAt, updated_at: new Date().toISOString() }).eq("id", req.id);
      const until = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", day: "2-digit", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(effectiveAt)).replace(/\./g, ":") + " WIB";
      runInBackground(recordSecurityEvent(admin, { ...ev, email: req.old_email, alsoNotify: [req.new_email], event: "email_change_requested", detail: `Permintaan ganti email ke ${maskEmail(req.new_email)} dari perangkat baru. Masa tunggu keamanan ${EMAIL_HOLD_DAYS} hari sampai ${until}. Email lama tetap dipakai. Jika bukan kamu, batalkan dari Profil > Keamanan.` }));
      return json({ success: true, step: "hold", effectiveAt, holdDays: EMAIL_HOLD_DAYS });
    }

    if (action === "email_change_cancel") {
      const req = await openRequest();
      if (!req) return json({ error: "Tidak ada permintaan ganti email yang sedang berjalan." }, 400);
      await admin.from("email_change_requests").update({ status: "cancelled", cancelled_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("id", req.id);
      if (req.status === "pending_hold") {
        runInBackground(recordSecurityEvent(admin, { ...ev, email: req.old_email, alsoNotify: [req.new_email], event: "email_change_cancelled", detail: `Permintaan ganti email ke ${maskEmail(req.new_email)} dibatalkan. Email akun tidak berubah.` }));
      }
      return json({ success: true });
    }

    if (action === "email_change_finalize") {
      const req = await openRequest();
      if (!req || req.status !== "pending_hold") return json({ error: "Tidak ada permintaan ganti email yang menunggu." }, 400);
      if (!isHoldOver(req.effective_at)) return json({ error: "Masa tunggu keamanan belum selesai.", code: "hold_active", effectiveAt: req.effective_at }, 400);
      const otp = await checkSecurityOtp(admin, { ...otpBase, purpose: "email_change_final", channel: "email", to: req.new_email, code: input.code });
      if (!otp.ok) return fail(otp);
      const err = await applyEmail(req);
      if (err) { await restoreSecurityOtp(admin, otp.id); return json({ error: err, code: "email_change_failed" }, 400); }
      return json({ success: true, step: "done", email: req.new_email });
    }

    // ===== Pengaturan notifikasi email =====
    if (action === "notif_prefs_get" || action === "notif_prefs_set") {
      if (action === "notif_prefs_set") {
        const { data: cur } = await admin.from("email_notification_prefs").select("prefs").eq("user_balance_id", w.id).maybeSingle();
        const next = { ...sanitizePrefs(cur?.prefs), ...sanitizePrefs(input.prefs) };
        const { error } = await admin.from("email_notification_prefs").upsert({ user_balance_id: w.id, prefs: next, updated_at: new Date().toISOString() });
        if (error) throw new Error(`email_notification_prefs: ${error.message}`);
      }
      const { data: row } = await admin.from("email_notification_prefs").select("prefs").eq("user_balance_id", w.id).maybeSingle();
      return json({ success: true, categories: resolvedPrefs(sanitizePrefs(row?.prefs)), emailMasked: walletEmail ? maskEmail(walletEmail) : null });
    }

    // ===== Persetujuan Syarat & Ketentuan =====
    if (action === "terms_accept") {
      if (input.version !== TERMS_VERSION) return json({ error: "Versi Syarat dan Ketentuan sudah diperbarui. Muat ulang halaman.", code: "terms_outdated" }, 409);
      const { data: had } = await admin.from("terms_acceptances").select("id").eq("user_balance_id", w.id).eq("version", TERMS_VERSION).limit(1).maybeSingle();
      if (!had) {
        // Persetujuan saat daftar (sebelum akun saldo ada) dicatat per email: sambungkan ke akun ini.
        const { data: byMail } = walletEmail ? await admin.from("terms_acceptances").select("id").eq("email", walletEmail).eq("version", TERMS_VERSION).is("user_balance_id", null).limit(1).maybeSingle() : { data: null };
        if (byMail) await admin.from("terms_acceptances").update({ user_balance_id: w.id, auth_user_id: w.auth_user_id }).eq("id", byMail.id);
        else await admin.from("terms_acceptances").insert({ user_balance_id: w.id, auth_user_id: w.auth_user_id, email: walletEmail || null, version: TERMS_VERSION, source: "account", ip_address: ip, user_agent: device });
      }
      return json({ success: true, version: TERMS_VERSION });
    }

    return json({ error: "Aksi tidak dikenal" }, 400);
  } catch (e) {
    console.error("[account-security]", (e as Error).message);
    return json({ error: "Terjadi kesalahan. Coba lagi." }, 500);
  }
});
