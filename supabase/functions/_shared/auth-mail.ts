// Email akun AGUNG ADI STORE yang dikirim lewat konektor Gmail: kode OTP verifikasi email dan tautan reset sandi.
// Bagian murni (kode, hash, teks email, alamat aplikasi) ada di sini supaya bisa diuji; pengiriman memakai sendTrackedMail.
import { plainHtml } from "./security-mail.ts";

export const OTP_TTL_SECONDS = 300;          // kode berlaku 5 menit
export const OTP_MAX_ATTEMPTS = 5;           // maksimal 5 kode salah
export const OTP_RESEND_SECONDS = 60;        // jeda kirim ulang
export const OTP_MAX_PER_HOUR = 5;           // batas permintaan kode per jam per email
export const RESET_TTL_SECONDS = 1800;       // tautan reset berlaku 30 menit
export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 72;

export const OTP_SUBJECT = "kode verifikasi AGUNG ADI STORE";
export const RESET_SUBJECT = "Reset kata sandi AGUNG ADI STORE";

/** Alamat aplikasi yang boleh dipakai di tautan email. Origin lain selalu diganti alamat resmi. */
export const APP_HOSTS = ["agungadistore.lovable.app", "id-preview--9938d2f7-32f1-4a21-8024-63ca072797fe.lovable.app"];
export const APP_DEFAULT_BASE = `https://${APP_HOSTS[0]}`;

export function resolveAppBase(origin: string | null | undefined): string {
  if (!origin) return APP_DEFAULT_BASE;
  try {
    const u = new URL(origin);
    if (u.protocol === "https:" && APP_HOSTS.includes(u.host)) return `https://${u.host}`;
  } catch { /* origin tidak valid */ }
  return APP_DEFAULT_BASE;
}

export function normalizeEmail(v: unknown): string {
  return typeof v === "string" ? v.trim().toLowerCase() : "";
}

/** Kode acak 6 digit dari sumber acak kriptografis (tanpa bias modulo). */
export function generateOtp(): string {
  const buf = new Uint32Array(1);
  do { crypto.getRandomValues(buf); } while (buf[0] >= 4294000000);
  return String(buf[0] % 1000000).padStart(6, "0");
}

/** Token tautan reset: 32 byte acak, base64url. */
export function generateResetToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function hmacHex(key: string, message: string): Promise<string> {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(message));
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** OTP disimpan sebagai HMAC (kunci rahasia server + tujuan + email), tidak pernah sebagai teks asli. */
export function hashOtp(purpose: string, email: string, code: string, pepper: string): Promise<string> {
  return hmacHex(`${pepper}|email-otp`, `${purpose}:${normalizeEmail(email)}:${code}`);
}

export function hashResetToken(token: string, pepper: string): Promise<string> {
  return hmacHex(`${pepper}|email-reset`, token);
}

// Isi email sengaja polos (tanpa emoji, warna, tabel, tombol) seperti pesan yang diketik manual — lihat plainHtml.
export function buildOtpEmail(code: string): { subject: string; text: string; html: string } {
  const text = [
    "Halo,",
    "",
    "Kode verifikasi email kamu di AGUNG ADI STORE:",
    "",
    code,
    "",
    "Kode berlaku 5 menit dan hanya bisa dipakai satu kali.",
    "Jangan berikan kode ini kepada siapa pun, termasuk yang mengaku admin.",
    "",
    "Kalau kamu tidak sedang mendaftar atau mengganti email, abaikan email ini.",
    "",
    "AGUNG ADI STORE",
    "Belanja Digital Mudah, Cepat, dan Aman.",
  ].join("\n");
  // Kode ikut di subjek supaya terbaca langsung dari notifikasi dan tiap email punya subjek berbeda.
  return { subject: `${code} ${OTP_SUBJECT}`, text, html: plainHtml(text) };
}

export function buildResetEmail(link: string, minutes = Math.round(RESET_TTL_SECONDS / 60)): { subject: string; text: string; html: string } {
  const text = [
    "Halo,",
    "",
    "Kami menerima permintaan untuk mengganti kata sandi akun AGUNG ADI STORE kamu.",
    "Buka tautan ini untuk membuat kata sandi baru:",
    "",
    link,
    "",
    `Tautan berlaku ${minutes} menit dan hanya bisa dipakai satu kali.`,
    "",
    "Kalau bukan kamu yang meminta, abaikan email ini. Kata sandi kamu tidak berubah.",
    "",
    "AGUNG ADI STORE",
    "Keamanan Akun Adalah Prioritas Kami.",
  ].join("\n");
  return { subject: RESET_SUBJECT, text, html: plainHtml(text) };
}
