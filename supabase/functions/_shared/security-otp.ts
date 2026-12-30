// OTP keamanan untuk akun yang SUDAH login: 2FA (aktif/nonaktif/ganti perangkat), reset PIN, ganti sandi, ganti email.
// Kode 6 digit, berlaku 5 menit, sekali pakai, maks. 5 salah, jeda kirim ulang 60 detik (maks. 5 per jam).
// Disimpan sebagai HMAC di email_otp_codes lewat RPC email_otp_issue / email_otp_verify; tidak pernah disimpan sebagai teks.
import { buildOtpEmail, generateOtp, hashOtp, normalizeEmail, OTP_MAX_ATTEMPTS, OTP_MAX_PER_HOUR, OTP_RESEND_SECONDS, OTP_TTL_SECONDS } from "./auth-mail.ts";
import { confirmDeliveryLater, sendTrackedMail } from "./mail-delivery.ts";

export const OTP_PURPOSES = ["2fa_enable", "2fa_disable", "2fa_rotate", "pin_reset", "password_change", "email_change_old", "email_change_new", "email_change_final"] as const;
export type OtpPurpose = typeof OTP_PURPOSES[number];
export type OtpChannel = "email" | "wa";

export const OTP_PURPOSE_LABEL: Record<OtpPurpose, string> = {
  "2fa_enable": "Mengaktifkan Verifikasi 2 Langkah",
  "2fa_disable": "Menonaktifkan Verifikasi 2 Langkah",
  "2fa_rotate": "Mengganti perangkat Authenticator",
  pin_reset: "Reset PIN transaksi",
  password_change: "Mengganti kata sandi",
  email_change_old: "Mengganti email akun (konfirmasi email lama)",
  email_change_new: "Mengganti email akun (konfirmasi email baru)",
  email_change_final: "Menyelesaikan penggantian email akun",
};

export function isOtpPurpose(v: unknown): v is OtpPurpose {
  return typeof v === "string" && (OTP_PURPOSES as readonly string[]).includes(v);
}

/** Kunci tujuan di tabel OTP: satu kode aktif per akun per keperluan. */
export const otpPurposeKey = (purpose: OtpPurpose, walletId: string) => `sec:${purpose}:${walletId}`;

/** Alamat tujuan yang ikut di-hash: email, atau "wa:<nomor>" untuk WhatsApp. */
export function otpTarget(channel: OtpChannel, to: string): string {
  return channel === "wa" ? `wa:${String(to || "").replace(/\D/g, "")}` : normalizeEmail(to);
}

export function maskEmail(email: string): string {
  const [u, d] = String(email || "").split("@");
  if (!u || !d) return "";
  return `${u.slice(0, Math.min(2, u.length))}${"*".repeat(Math.max(2, Math.min(6, u.length - 2)))}@${d}`;
}

export function maskPhoneNumber(phone: string): string {
  const p = String(phone || "").replace(/\D/g, "");
  return p.length > 6 ? `${p.slice(0, 4)}****${p.slice(-3)}` : p;
}

export const waitText = (seconds: number) => (seconds >= 120 ? `${Math.ceil(seconds / 60)} menit` : `${seconds} detik`);

export type OtpFail = { ok: false; status: number; error: string; code: string; retryAfter?: number };
export type OtpIssued = { ok: true; cooldown: number; expiresIn: number; channel: OtpChannel; sentTo: string };

type IssueInput = {
  walletId: string; purpose: OtpPurpose; channel: OtpChannel; to: string; pepper: string;
  /** Pengirim WhatsApp: true hanya bila bot benar-benar mengirim pesannya. */
  sendWa?: (phone: string, text: string) => Promise<boolean>;
};

// deno-lint-ignore no-explicit-any
export async function issueSecurityOtp(admin: any, i: IssueInput): Promise<OtpIssued | OtpFail> {
  const target = otpTarget(i.channel, i.to);
  if (i.channel === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target)) {
    return { ok: false, status: 400, error: "Akun ini belum punya email. Tambahkan email dulu di Profil.", code: "no_email" };
  }
  if (i.channel === "wa" && target.length < 12) {
    return { ok: false, status: 400, error: "Akun ini belum punya nomor WhatsApp terhubung. Gunakan verifikasi Gmail.", code: "wa_unavailable" };
  }
  const key = otpPurposeKey(i.purpose, i.walletId);
  const code = generateOtp();
  const { data: issued, error } = await admin.rpc("email_otp_issue", {
    p_email: target, p_purpose: key, p_hash: await hashOtp(key, target, code, i.pepper),
    p_ttl_seconds: OTP_TTL_SECONDS, p_cooldown_seconds: OTP_RESEND_SECONDS, p_max_per_hour: OTP_MAX_PER_HOUR,
  });
  if (error) throw new Error(`email_otp_issue: ${error.message}`);
  if (!issued?.ok) {
    const wait = Number(issued?.retry_after) || OTP_RESEND_SECONDS;
    return { ok: false, status: 429, error: `Tunggu ${waitText(wait)} sebelum meminta kode baru.`, code: issued?.reason || "cooldown", retryAfter: wait };
  }
  const drop = () => admin.from("email_otp_codes").delete().eq("id", issued.id);
  if (i.channel === "wa") {
    const text = `🔐 Kode verifikasi AGUNG ADI STORE: ${code}\nKeperluan: ${OTP_PURPOSE_LABEL[i.purpose]}\nBerlaku 5 menit. Jangan berikan kode ini kepada siapa pun.`;
    const delivered = i.sendWa ? await i.sendWa(target.slice(3), text).catch(() => false) : false;
    if (!delivered) {
      await drop();
      return { ok: false, status: 503, error: "WhatsApp sedang tidak tersedia, kode tidak terkirim. Gunakan verifikasi Gmail.", code: "wa_unavailable" };
    }
    return { ok: true, cooldown: OTP_RESEND_SECONDS, expiresIn: OTP_TTL_SECONDS, channel: "wa", sentTo: maskPhoneNumber(target) };
  }
  const sent = await sendTrackedMail(admin, "otp", target, buildOtpEmail(code, OTP_PURPOSE_LABEL[i.purpose]));
  if (!sent.sent) {
    await drop();
    console.error(`[security-otp] gagal kirim: ${sent.reason}`);
    return { ok: false, status: 502, error: "Email kode verifikasi gagal dikirim. Coba lagi sebentar.", code: "mail_failed" };
  }
  // deno-lint-ignore no-explicit-any
  const rt = (globalThis as any).EdgeRuntime;
  if (rt?.waitUntil) rt.waitUntil(confirmDeliveryLater(admin, sent));
  return { ok: true, cooldown: OTP_RESEND_SECONDS, expiresIn: OTP_TTL_SECONDS, channel: "email", sentTo: maskEmail(target) };
}

const OTP_ERROR: Record<string, { status: number; error: string }> = {
  none: { status: 400, error: "Kode salah atau sudah tidak berlaku. Minta kode baru." },
  expired: { status: 400, error: "Kode sudah kedaluwarsa. Minta kode baru." },
  wrong: { status: 400, error: "Kode salah." },
  locked: { status: 429, error: "Terlalu banyak kode salah. Minta kode baru." },
};

type CheckInput = { walletId: string; purpose: OtpPurpose; channel: OtpChannel; to: string; code: unknown; pepper: string };

/** Periksa kode. Kode yang benar langsung hangus (sekali pakai). */
// deno-lint-ignore no-explicit-any
export async function checkSecurityOtp(admin: any, i: CheckInput): Promise<{ ok: true; id: string } | OtpFail> {
  const code = String(i.code ?? "").replace(/\s/g, "");
  if (!/^\d{6}$/.test(code)) return { ok: false, status: 400, error: "Kode verifikasi harus 6 digit.", code: "otp_format" };
  const target = otpTarget(i.channel, i.to);
  const key = otpPurposeKey(i.purpose, i.walletId);
  const { data, error } = await admin.rpc("email_otp_verify", {
    p_email: target, p_purpose: key, p_hash: await hashOtp(key, target, code, i.pepper), p_max_attempts: OTP_MAX_ATTEMPTS,
  });
  if (error) throw new Error(`email_otp_verify: ${error.message}`);
  if (data?.status === "ok") return { ok: true, id: data.id };
  const e = OTP_ERROR[data?.status] || OTP_ERROR.none;
  const left = typeof data?.left === "number" ? ` Sisa ${data.left} percobaan.` : "";
  return { ok: false, status: e.status, error: e.error + left, code: `otp_${data?.status || "none"}` };
}

/** Langkah sesudah kode gagal (mis. sandi baru ditolak): kode boleh dipakai lagi. */
// deno-lint-ignore no-explicit-any
export async function restoreSecurityOtp(admin: any, id: string): Promise<void> {
  await admin.from("email_otp_codes").update({ consumed_at: null }).eq("id", id);
}
