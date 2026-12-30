// Verifikasi manusia Cloudflare Turnstile. Site Key boleh dibaca browser; Secret Key hanya di server.
// Aktif hanya bila kedua kunci terpasang. Bila aktif dan Cloudflare tidak bisa dihubungi, permintaan DITOLAK (tidak dibuka).
declare const Deno: { env: { get(k: string): string | undefined } } | undefined;

export const SITEVERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

export function captchaConfig(): { enabled: boolean; siteKey: string | null } {
  const siteKey = (typeof Deno !== "undefined" ? Deno?.env.get("TURNSTILE_SITE_KEY") : "") || "";
  const secret = (typeof Deno !== "undefined" ? Deno?.env.get("TURNSTILE_SECRET_KEY") : "") || "";
  const enabled = siteKey.length > 5 && secret.length > 5;
  return { enabled, siteKey: enabled ? siteKey : null };
}

export type CaptchaResult = { ok: boolean; code?: "captcha_missing" | "captcha_failed" | "captcha_unavailable"; error?: string };

export const CAPTCHA_MESSAGES = {
  captcha_missing: "Selesaikan Verifikasi Keamanan terlebih dahulu.",
  captcha_failed: "Verifikasi Keamanan gagal atau sudah kedaluwarsa. Ulangi verifikasinya.",
  captcha_unavailable: "Verifikasi Keamanan sedang tidak bisa dihubungi. Coba lagi sebentar.",
} as const;

/** Periksa token ke Cloudflare. Token hanya sah sekali (Cloudflare menolak pemakaian ulang). */
export async function verifyTurnstileToken(secret: string, token: unknown, ip: string | null, fetcher: typeof fetch = fetch): Promise<CaptchaResult> {
  const t = typeof token === "string" ? token.trim() : "";
  if (!t || t.length > 2048) return { ok: false, code: "captcha_missing", error: CAPTCHA_MESSAGES.captcha_missing };
  try {
    const form = new URLSearchParams({ secret, response: t });
    if (ip) form.set("remoteip", ip);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    const res = await fetcher(SITEVERIFY_URL, { method: "POST", body: form, signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) return { ok: false, code: "captcha_unavailable", error: CAPTCHA_MESSAGES.captcha_unavailable };
    const data = await res.json() as { success?: boolean };
    return data?.success === true ? { ok: true } : { ok: false, code: "captcha_failed", error: CAPTCHA_MESSAGES.captcha_failed };
  } catch {
    return { ok: false, code: "captcha_unavailable", error: CAPTCHA_MESSAGES.captcha_unavailable };
  }
}

/** Dipakai edge function: lolos otomatis hanya bila Turnstile belum dipasang. */
export async function requireCaptcha(token: unknown, ip: string | null): Promise<CaptchaResult> {
  if (!captchaConfig().enabled) return { ok: true };
  const secret = (typeof Deno !== "undefined" ? Deno?.env.get("TURNSTILE_SECRET_KEY") : "") || "";
  return await verifyTurnstileToken(secret, token, ip);
}
