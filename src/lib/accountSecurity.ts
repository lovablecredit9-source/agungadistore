// Panggilan ke pusat keamanan akun di server (kode OTP, reset PIN, ganti sandi, ganti email, notifikasi email).
import { supabase } from "@/integrations/supabase/client";
import { getDeviceToken } from "@/lib/deviceToken";

// Tipe datar (bukan union): proyek ini tidak memakai strictNullChecks, jadi penyempitan lewat `ok` tidak berlaku.
// Field milik T hanya terisi saat ok = true.
export type SecResult<T> = { ok: boolean; message?: string; code?: string; retryAfter?: number } & T;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function accountSecurity<T = Record<string, any>>(action: string, visitorId: string | undefined, body: Record<string, unknown> = {}): Promise<SecResult<T>> {
  const { data, error } = await supabase.functions.invoke("account-security", { body: { action, visitorId, deviceToken: getDeviceToken(), ...body } });
  if (!error && !data?.error) return { ok: true, ...(data || {}) } as SecResult<T>;
  let payload: { error?: string; code?: string; retryAfter?: number } | null = data || null;
  const ctx = (error as { context?: Response } | null)?.context;
  if (!payload?.error && ctx && typeof ctx.json === "function") {
    try { payload = await ctx.clone().json(); } catch { /* bukan JSON */ }
  }
  return { ok: false, message: payload?.error || "Koneksi bermasalah. Coba lagi.", code: payload?.code, retryAfter: payload?.retryAfter } as SecResult<T>;
}

export type OtpPurpose = "2fa_enable" | "2fa_disable" | "2fa_rotate" | "pin_reset" | "password_change" | "email_change_old";
export type OtpChannel = "email" | "wa";

export type SecurityOverview = {
  emailMasked: string | null; hasEmail: boolean; phoneMasked: string | null; hasPhone: boolean; hasPassword: boolean; linkedLogin: boolean;
  twoFaEnabled: boolean; deviceKnown: boolean; deviceTrusted: boolean;
  emailChange: null | { status: "awaiting_new" | "pending_hold"; newEmailMasked: string; createdAt: string; effectiveAt: string | null; holdOver: boolean; holdDays: number };
};

export type NotifCategory = { key: string; label: string; description: string; locked: boolean; enabled: boolean };

export type CaptchaConfig = { enabled: boolean; siteKey: string | null };
let captchaCache: Promise<CaptchaConfig> | null = null;

/** Site Key Turnstile dari server. Bila belum dipasang, enabled = false dan form berjalan seperti biasa. */
export function loadCaptchaConfig(): Promise<CaptchaConfig> {
  if (!captchaCache) {
    captchaCache = supabase.functions.invoke("balance-auth", { body: { action: "captcha_config" } })
      .then(({ data }) => ({ enabled: !!data?.enabled && typeof data?.siteKey === "string", siteKey: data?.siteKey ?? null }))
      .catch(() => { captchaCache = null; return { enabled: false, siteKey: null }; });
  }
  return captchaCache;
}
