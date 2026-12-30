// Email akun AGUNG ADI STORE yang dikirim lewat konektor Gmail: kode OTP verifikasi email dan tautan reset sandi.
// Bagian murni (kode, hash, teks email, alamat aplikasi) ada di sini supaya bisa diuji; pengiriman memakai sendViaGmail.

export const OTP_TTL_SECONDS = 300;          // kode berlaku 5 menit
export const OTP_MAX_ATTEMPTS = 5;           // maksimal 5 kode salah
export const OTP_RESEND_SECONDS = 60;        // jeda kirim ulang
export const OTP_MAX_PER_HOUR = 5;           // batas permintaan kode per jam per email
export const RESET_TTL_SECONDS = 1800;       // tautan reset berlaku 30 menit
export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 72;

export const OTP_SUBJECT = "🔐 Kode Keamanan Akun Kamu – AGUNG ADI STORE";
export const RESET_SUBJECT = "🔑 Pemulihan Akun & Reset Kata Sandi – AGUNG ADI STORE";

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

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function shell(title: string, tagline: string, inner: string): string {
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title></head>
<body style="margin:0;padding:0;background:#f3effb;font-family:'Segoe UI',Arial,Helvetica,sans-serif;color:#1f1b2e">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3effb"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:540px;background:#ffffff;border-radius:20px;overflow:hidden;border:1px solid #e4dbf6">
<tr><td style="background:#5b21b6;background-image:linear-gradient(135deg,#4c1d95,#7c3aed 55%,#c026d3);padding:28px 24px;text-align:center">
<p style="margin:0;font-size:22px;font-weight:800;letter-spacing:1.5px;color:#ffffff">💜 AGUNG ADI STORE</p>
<p style="margin:6px 0 0;font-size:13px;color:#eadcff">${esc(tagline)}</p>
</td></tr>
<tr><td style="padding:26px 24px 8px">${inner}</td></tr>
<tr><td style="padding:16px 24px 26px;text-align:center;border-top:1px solid #f0eaf9">
<p style="margin:0;font-weight:800;color:#5b21b6">💜 AGUNG ADI STORE</p>
<p style="margin:4px 0 0;font-size:12px;color:#7a7391">${esc(tagline)}</p>
<p style="margin:10px 0 0;font-size:11px;color:#a39cb8">Email ini dikirim otomatis. Mohon tidak membalas email ini.</p>
</td></tr>
</table></td></tr></table></body></html>`;
}

/** purposeLabel diisi untuk kode keamanan akun yang sudah login (2FA, PIN, sandi, email). */
export function buildOtpEmail(code: string, purposeLabel?: string): { subject: string; text: string; html: string } {
  const greet = purposeLabel ? `Kami menerima permintaan: ${purposeLabel}.` : "Selamat datang di AGUNG ADI STORE!";
  const boxTitle = purposeLabel ? "KODE VERIFIKASI KEAMANAN" : "KODE VERIFIKASI EMAIL";
  const benefits = [
    "Memastikan kepemilikan email.",
    "Melindungi akun dari akses tidak dikenal.",
    "Membantu menjaga keamanan saldo.",
    "Memastikan email pemulihan dapat digunakan.",
  ];
  const text = [
    "💜 HALO, PENGGUNA AGUNG ADI STORE!",
    "",
    greet,
    "",
    "Kami ingin memastikan keamanan akun, saldo, dan seluruh aktivitas transaksi kamu.",
    "",
    `🔑 ${boxTitle}`,
    "",
    code,
    "",
    "⏳ Kode berlaku selama 5 menit.",
    "",
    "🛡️ MANFAAT VERIFIKASI:",
    "",
    ...benefits.map((b) => `- ${b}`),
    "",
    "⚠️ Jangan pernah membagikan kode OTP kepada siapa pun, termasuk pihak yang mengaku sebagai admin.",
    ...(purposeLabel ? ["", "Jika kamu tidak meminta ini, abaikan email ini dan segera ganti kata sandi."] : []),
    "",
    "Terima kasih telah mempercayakan kebutuhan digitalmu kepada kami.",
    "",
    "💜 AGUNG ADI STORE",
    "Belanja Digital Mudah, Cepat, dan Aman.",
  ].join("\n");
  const inner = `
<p style="margin:0 0 6px;font-size:18px;font-weight:800">💜 HALO, PENGGUNA AGUNG ADI STORE!</p>
<p style="margin:0 0 12px;line-height:1.6">${esc(greet)}</p>
<p style="margin:0 0 18px;line-height:1.6;color:#4a4560">Kami ingin memastikan keamanan akun, saldo, dan seluruh aktivitas transaksi kamu.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="background:#faf7ff;border:2px dashed #a78bfa;border-radius:16px;padding:20px 12px;text-align:center">
<p style="margin:0 0 10px;font-size:12px;font-weight:800;letter-spacing:1.5px;color:#6d28d9">🔑 ${boxTitle}</p>
<p style="margin:0;font-size:36px;font-weight:800;letter-spacing:10px;color:#2e1065;font-family:'Courier New',Courier,monospace">${esc(code)}</p>
<p style="margin:10px 0 0;font-size:13px;color:#6b6480">⏳ Kode berlaku selama 5 menit.</p>
</td></tr></table>
<p style="margin:22px 0 8px;font-weight:800">🛡️ MANFAAT VERIFIKASI:</p>
<ul style="margin:0 0 18px;padding-left:20px;line-height:1.7;color:#4a4560">${benefits.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>
<p style="margin:0 0 18px;background:#fff4e5;border-radius:12px;padding:12px 14px;line-height:1.6;color:#7a4b00">⚠️ Jangan pernah membagikan kode OTP kepada siapa pun, termasuk pihak yang mengaku sebagai admin.</p>
<p style="margin:0 0 14px;line-height:1.6;color:#4a4560">Terima kasih telah mempercayakan kebutuhan digitalmu kepada kami.</p>`;
  return { subject: OTP_SUBJECT, text, html: shell(OTP_SUBJECT, "Belanja Digital Mudah, Cepat, dan Aman.", inner) };
}

export function buildResetEmail(link: string, minutes = Math.round(RESET_TTL_SECONDS / 60)): { subject: string; text: string; html: string } {
  const steps = ["Buka tautan pemulihan.", "Masukkan kata sandi baru.", "Konfirmasi kata sandi baru.", "Simpan perubahan.", "Login menggunakan kata sandi terbaru."];
  const text = [
    "💜 HALO, PENGGUNA AGUNG ADI STORE!",
    "",
    "Kami menerima permintaan untuk mengatur ulang kata sandi akun kamu.",
    "",
    "🔐 RESET KATA SANDI",
    "",
    link,
    "",
    `⏳ Tautan pemulihan berlaku selama ${minutes} menit dan hanya bisa dipakai satu kali.`,
    "",
    "📋 LANGKAH PEMULIHAN:",
    "",
    ...steps.map((s, i) => `${i + 1}. ${s}`),
    "",
    "⚠️ Jika bukan kamu yang meminta reset kata sandi, abaikan email ini.",
    "",
    "💜 AGUNG ADI STORE",
    "Keamanan Akun Adalah Prioritas Kami.",
  ].join("\n");
  const inner = `
<p style="margin:0 0 6px;font-size:18px;font-weight:800">💜 HALO, PENGGUNA AGUNG ADI STORE!</p>
<p style="margin:0 0 18px;line-height:1.6;color:#4a4560">Kami menerima permintaan untuk mengatur ulang kata sandi akun kamu.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="background:#faf7ff;border:1px solid #e4dbf6;border-radius:16px;padding:20px 12px;text-align:center">
<p style="margin:0 0 14px;font-size:12px;font-weight:800;letter-spacing:1.5px;color:#6d28d9">🔐 RESET KATA SANDI</p>
<a href="${esc(link)}" style="display:inline-block;background:#6d28d9;color:#ffffff;text-decoration:none;font-weight:800;font-size:16px;padding:14px 28px;border-radius:14px">🔑 Reset Kata Sandi</a>
<p style="margin:14px 0 0;font-size:13px;color:#6b6480">⏳ Tautan berlaku selama ${minutes} menit dan hanya bisa dipakai satu kali.</p>
</td></tr></table>
<p style="margin:14px 0 18px;font-size:12px;line-height:1.6;color:#7a7391;word-break:break-all">Tombol tidak berfungsi? Salin tautan ini ke browser:<br><a href="${esc(link)}" style="color:#6d28d9">${esc(link)}</a></p>
<p style="margin:0 0 8px;font-weight:800">📋 LANGKAH PEMULIHAN:</p>
<ol style="margin:0 0 18px;padding-left:20px;line-height:1.7;color:#4a4560">${steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>
<p style="margin:0 0 14px;background:#fff4e5;border-radius:12px;padding:12px 14px;line-height:1.6;color:#7a4b00">⚠️ Jika bukan kamu yang meminta reset kata sandi, abaikan email ini.</p>`;
  return { subject: RESET_SUBJECT, text, html: shell(RESET_SUBJECT, "Keamanan Akun Adalah Prioritas Kami.", inner) };
}
