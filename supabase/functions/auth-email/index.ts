// Email akun lewat konektor Gmail: OTP 6 digit untuk verifikasi email (daftar & ganti email) dan tautan reset sandi.
// Semua pemeriksaan (masa berlaku, sekali pakai, batas percobaan, jeda kirim ulang) dilakukan di database, bukan di browser.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "https://esm.sh/zod@3.25.76";
import {
  buildOtpEmail, buildResetEmail, generateOtp, generateResetToken, hashOtp, hashResetToken, normalizeEmail, resolveAppBase,
  MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH, OTP_MAX_ATTEMPTS, OTP_MAX_PER_HOUR, OTP_RESEND_SECONDS, OTP_TTL_SECONDS, RESET_TTL_SECONDS,
} from "../_shared/auth-mail.ts";
import { confirmDeliveryLater, refreshDelivery, sendTrackedMail } from "../_shared/mail-delivery.ts";
import { recordSecurityEvent, runInBackground } from "../_shared/security-events.ts";
import { resolveWalletIdentity } from "../_shared/wallet-identity.ts";

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: corsHeaders });
const emailSchema = z.string().trim().toLowerCase().max(254).regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Format email tidak valid");
const passwordSchema = z.string().min(MIN_PASSWORD_LENGTH, `Sandi minimal ${MIN_PASSWORD_LENGTH} karakter`).max(MAX_PASSWORD_LENGTH, `Sandi maksimal ${MAX_PASSWORD_LENGTH} karakter`);
const codeSchema = z.string().regex(/^\d{6}$/, "Kode harus 6 digit");

const schemas = {
  signup_start: z.object({ email: emailSchema }),
  signup_verify: z.object({
    email: emailSchema, code: codeSchema, password: passwordSchema,
    username: z.string().trim().max(40).optional(), phone: z.string().trim().max(25).optional(),
  }),
  reset_request: z.object({ email: emailSchema }),
  reset_check: z.object({ token: z.string().min(20).max(200) }),
  reset_apply: z.object({ token: z.string().min(20).max(200), password: passwordSchema }),
  email_change_start: z.object({ newEmail: emailSchema }),
  email_change_verify: z.object({ newEmail: emailSchema, code: codeSchema }),
  delivery_status: z.object({ email: emailSchema }),
} as const;
type Action = keyof typeof schemas;

const OTP_ERROR: Record<string, { status: number; error: string }> = {
  none: { status: 400, error: "Kode salah atau sudah tidak berlaku. Minta kode baru." },
  expired: { status: 400, error: "Kode sudah kedaluwarsa. Minta kode baru." },
  wrong: { status: 400, error: "Kode salah." },
  locked: { status: 429, error: "Terlalu banyak kode salah. Minta kode baru." },
};

function waitText(seconds: number): string {
  return seconds >= 120 ? `${Math.ceil(seconds / 60)} menit` : `${seconds} detik`;
}

function friendlyAuthAdminError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("weak") || m.includes("pwned") || m.includes("known to be")) return "Sandi terlalu lemah atau pernah bocor. Gunakan sandi lain.";
  if (m.includes("already") || m.includes("registered") || m.includes("exists")) return "Email ini sudah terdaftar.";
  if (m.includes("same") || m.includes("different from the old")) return "Sandi baru harus berbeda dari sandi lama.";
  return "Permintaan belum bisa diproses. Coba lagi.";
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "Metode tidak didukung" }, 405);

  const pepper = Deno.env.get("LOGIN_CODE_SIGN_SECRET") || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  if (!pepper) return json({ error: "Layanan email belum siap." }, 500);
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

  let payload: Record<string, unknown>;
  try { payload = await request.json(); } catch { return json({ error: "Permintaan tidak valid" }, 400); }
  const action = String(payload?.action || "") as Action;
  if (!(action in schemas)) return json({ error: "Aksi tidak dikenal" }, 400);
  const parsed = schemas[action].safeParse(payload);
  if (!parsed.success) {
    const fields = parsed.error.flatten().fieldErrors as Record<string, string[] | undefined>;
    const first = Object.values(fields).flat().find(Boolean);
    return json({ error: first || "Data tidak valid", fields }, 400);
  }

  // deno-lint-ignore no-explicit-any
  const input = parsed.data as any;

  async function findAuthUser(email: string): Promise<{ id: string; confirmed: boolean } | null> {
    const { data, error } = await admin.rpc("auth_user_by_email", { p_email: email });
    if (error) throw new Error(`auth_user_by_email: ${error.message}`);
    const row = Array.isArray(data) ? data[0] : data;
    return row?.id ? { id: row.id, confirmed: !!row.confirmed } : null;
  }

  /** Buat kode baru (kode lama langsung mati), simpan hash-nya, lalu kirim lewat Gmail. */
  async function issueAndSendOtp(email: string, purpose: string): Promise<Response> {
    const code = generateOtp();
    const { data: issued, error } = await admin.rpc("email_otp_issue", {
      p_email: email, p_purpose: purpose, p_hash: await hashOtp(purpose, email, code, pepper),
      p_ttl_seconds: OTP_TTL_SECONDS, p_cooldown_seconds: OTP_RESEND_SECONDS, p_max_per_hour: OTP_MAX_PER_HOUR,
    });
    if (error) throw new Error(`email_otp_issue: ${error.message}`);
    if (!issued?.ok) {
      const wait = Number(issued?.retry_after) || OTP_RESEND_SECONDS;
      return json({ error: `Tunggu ${waitText(wait)} sebelum meminta kode baru.`, code: issued?.reason || "cooldown", retryAfter: wait }, 429);
    }
    const mail = buildOtpEmail(code);
    const sent = await sendTrackedMail(admin, "otp", email, mail);
    if (!sent.sent) {
      await admin.from("email_otp_codes").delete().eq("id", issued.id);
      console.error(`[auth-email] OTP gagal dikirim: ${sent.reason}`);
      return json({ error: "Email kode verifikasi gagal dikirim. Coba lagi sebentar.", code: "mail_failed" }, 502);
    }
    runInBackground(confirmDeliveryLater(admin, sent));
    // "accepted" = Gmail menerima permintaan kirim. Bukan bukti pesan sudah ada di Inbox penerima.
    return json({ ok: true, cooldown: OTP_RESEND_SECONDS, expiresIn: OTP_TTL_SECONDS, delivery: "accepted" });
  }

  async function checkOtp(email: string, purpose: string, code: string): Promise<{ ok: true; id: string } | { ok: false; res: Response }> {
    const { data, error } = await admin.rpc("email_otp_verify", {
      p_email: email, p_purpose: purpose, p_hash: await hashOtp(purpose, email, code, pepper), p_max_attempts: OTP_MAX_ATTEMPTS,
    });
    if (error) throw new Error(`email_otp_verify: ${error.message}`);
    if (data?.status === "ok") return { ok: true, id: data.id };
    const e = OTP_ERROR[data?.status] || OTP_ERROR.none;
    const left = typeof data?.left === "number" ? ` Sisa ${data.left} percobaan.` : "";
    return { ok: false, res: json({ error: e.error + left, code: `otp_${data?.status || "none"}` }, e.status) };
  }

  try {
    // ===== Pendaftaran: kirim kode =====
    if (action === "signup_start") {
      const email = normalizeEmail(input.email);
      const user = await findAuthUser(email);
      if (user?.confirmed) return json({ error: "Email ini sudah terdaftar. Silakan login.", code: "email_exists" }, 409);
      return await issueAndSendOtp(email, "signup");
    }

    // ===== Pendaftaran: periksa kode, baru kemudian akun dibuat/diaktifkan =====
    if (action === "signup_verify") {
      const email = normalizeEmail(input.email);
      // Kode diperiksa lebih dulu: tanpa kode yang benar, tidak ada informasi akun yang keluar.
      const otp = await checkOtp(email, "signup", input.code);
      if (!otp.ok) return otp.res;
      const user = await findAuthUser(email);
      if (user?.confirmed) return json({ error: "Email ini sudah terdaftar. Silakan login.", code: "email_exists" }, 409);
      const meta: Record<string, string> = {};
      if (input.username) meta.username = input.username;
      if (input.phone) meta.phone = input.phone;
      const { error } = user
        ? await admin.auth.admin.updateUserById(user.id, { password: input.password, email_confirm: true, ...(Object.keys(meta).length ? { user_metadata: meta } : {}) })
        : await admin.auth.admin.createUser({ email, password: input.password, email_confirm: true, user_metadata: meta });
      if (error) {
        // Sandi ditolak (mis. terlalu lemah): kode tetap bisa dipakai lagi dengan sandi lain.
        await admin.from("email_otp_codes").update({ consumed_at: null }).eq("id", otp.id);
        console.error("[auth-email] signup_verify:", error.message);
        return json({ error: friendlyAuthAdminError(error.message), code: "signup_failed" }, 400);
      }
      return json({ ok: true, verified: true });
    }

    // ===== Reset sandi: kirim tautan (jawaban selalu sama, tidak membocorkan email terdaftar) =====
    if (action === "reset_request") {
      const email = normalizeEmail(input.email);
      const generic = { ok: true, message: "Jika email terdaftar, tautan reset sandi dikirim ke email tersebut." };
      const user = await findAuthUser(email);
      if (!user) return json(generic);
      const token = generateResetToken();
      const { data: issued, error } = await admin.rpc("email_reset_issue", {
        p_user: user.id, p_email: email, p_hash: await hashResetToken(token, pepper),
        p_ttl_seconds: RESET_TTL_SECONDS, p_cooldown_seconds: OTP_RESEND_SECONDS, p_max_per_hour: OTP_MAX_PER_HOUR,
      });
      if (error) throw new Error(`email_reset_issue: ${error.message}`);
      if (!issued?.ok) return json(generic); // masih dalam jeda: tautan sebelumnya tetap berlaku
      const link = `${resolveAppBase(request.headers.get("origin"))}/reset-password?token=${encodeURIComponent(token)}`;
      const mail = buildResetEmail(link);
      const sent = await sendTrackedMail(admin, "reset", email, mail);
      if (!sent.sent) {
        await admin.from("email_reset_links").delete().eq("id", issued.id);
        console.error(`[auth-email] reset gagal dikirim: ${sent.reason}`);
        return json({ error: "Email reset sandi gagal dikirim. Coba lagi sebentar.", code: "mail_failed" }, 502);
      }
      runInBackground(confirmDeliveryLater(admin, sent));
      const { data: wallet } = await admin.from("user_balances").select("id").eq("auth_user_id", user.id).maybeSingle();
      if (wallet) {
        runInBackground(recordSecurityEvent(admin, {
          walletId: wallet.id, event: "password_reset_requested", notify: false,
          device: request.headers.get("user-agent"), detail: "Tautan reset dikirim lewat email",
        }));
      }
      return json(generic);
    }

    // ===== Status pengiriman kode verifikasi terakhir ke sebuah email (dipakai layar "Cek email kamu") =====
    // Hanya untuk email kode (OTP): status email reset tidak dibuka supaya tidak membocorkan email mana yang terdaftar.
    if (action === "delivery_status") {
      const email = normalizeEmail(input.email);
      const since = new Date(Date.now() - 15 * 60000).toISOString();
      const { data: row } = await admin.from("email_delivery_log").select("id, status, gmail_message_id, gmail_thread_id")
        .eq("recipient", email).eq("kind", "otp").gte("created_at", since).order("created_at", { ascending: false }).limit(1).maybeSingle();
      if (!row) return json({ status: "none" });
      return json({ status: await refreshDelivery(admin, row) });
    }

    if (action === "reset_check") {
      const { data } = await admin.from("email_reset_links").select("id")
        .eq("token_hash", await hashResetToken(input.token, pepper)).is("used_at", null).gt("expires_at", new Date().toISOString()).maybeSingle();
      return json({ valid: !!data });
    }

    // ===== Reset sandi: token sekali pakai, lalu sandi akun diganti =====
    if (action === "reset_apply") {
      const { data: claim, error } = await admin.rpc("email_reset_claim", { p_hash: await hashResetToken(input.token, pepper) });
      if (error) throw new Error(`email_reset_claim: ${error.message}`);
      if (!claim?.ok) return json({ error: "Tautan reset tidak valid, sudah dipakai, atau kedaluwarsa. Minta tautan baru.", code: "reset_invalid" }, 400);
      // Membuka tautan dari email membuktikan kepemilikan email, jadi email ikut ditandai terverifikasi.
      const { error: upErr } = await admin.auth.admin.updateUserById(claim.user_id, { password: input.password, email_confirm: true });
      if (upErr) {
        await admin.from("email_reset_links").update({ used_at: null }).eq("id", claim.id);
        console.error("[auth-email] reset_apply:", upErr.message);
        return json({ error: friendlyAuthAdminError(upErr.message), code: "reset_failed" }, 400);
      }
      // Sesi lama harus melewati 2FA lagi.
      await admin.from("wallet_mfa_sessions").delete().eq("auth_user_id", claim.user_id);
      const { data: wallet } = await admin.from("user_balances").select("id").eq("auth_user_id", claim.user_id).maybeSingle();
      if (wallet) {
        runInBackground(recordSecurityEvent(admin, {
          walletId: wallet.id, email: claim.email, event: "password_changed",
          device: request.headers.get("user-agent"), detail: "Reset sandi lewat tautan email",
        }));
      }
      return json({ ok: true });
    }

    // ===== Ganti email akun login (wajib sudah login + lolos 2FA) =====
    if (action === "email_change_start" || action === "email_change_verify") {
      const ident = await resolveWalletIdentity(request, admin, null);
      if (!ident.ok) return json({ error: ident.error, code: ident.code }, ident.status);
      if (ident.via !== "auth") return json({ error: "Sesi login diperlukan.", code: "auth_required" }, 401);
      const token = (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
      const { data: me } = await admin.auth.getUser(token);
      const uid = me?.user?.id;
      if (!uid) return json({ error: "Sesi login diperlukan.", code: "auth_required" }, 401);
      const oldEmail = normalizeEmail(me.user.email);
      const newEmail = normalizeEmail(input.newEmail);
      if (newEmail === oldEmail) return json({ error: "Email baru sama dengan email saat ini." }, 400);
      const taken = await findAuthUser(newEmail);
      const { data: walletDup } = await admin.from("user_balances").select("id").ilike("email", newEmail.replace(/[\\%_]/g, "\\$&")).neq("id", ident.walletId).limit(1).maybeSingle();
      if ((taken && taken.id !== uid) || walletDup) return json({ error: "Email ini sudah dipakai akun lain.", code: "email_exists" }, 409);
      const purpose = `email_change:${uid}`;
      if (action === "email_change_start") return await issueAndSendOtp(newEmail, purpose);

      const otp = await checkOtp(newEmail, purpose, input.code);
      if (!otp.ok) return otp.res;
      const { error } = await admin.auth.admin.updateUserById(uid, { email: newEmail, email_confirm: true });
      if (error) {
        await admin.from("email_otp_codes").update({ consumed_at: null }).eq("id", otp.id);
        console.error("[auth-email] email_change_verify:", error.message);
        return json({ error: friendlyAuthAdminError(error.message), code: "email_change_failed" }, 400);
      }
      await admin.from("user_balances").update({ email: newEmail }).eq("id", ident.walletId);
      runInBackground(recordSecurityEvent(admin, {
        walletId: ident.walletId, email: oldEmail || null, event: "email_changed",
        device: request.headers.get("user-agent"), detail: "Email akun diganti setelah verifikasi kode di email baru",
      }));
      return json({ ok: true, email: newEmail });
    }

    return json({ error: "Aksi tidak dikenal" }, 400);
  } catch (e) {
    console.error("[auth-email]", (e as Error).message);
    return json({ error: "Terjadi kesalahan. Coba lagi." }, 500);
  }
});
