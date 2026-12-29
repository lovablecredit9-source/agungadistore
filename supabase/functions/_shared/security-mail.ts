// Email pemberitahuan keamanan AGUNG ADI STORE.
// Pengiriman memakai konektor Gmail (gateway) — bukan SMTP manual. OTP dan tautan reset memakai pengirim yang sama (auth-mail.ts).
// Bagian murni (teks email) ada di atas supaya bisa diuji; pengiriman di bawah tidak pernah melempar error.

declare const Deno: { env: { get(k: string): string | undefined } } | undefined;

export const SECURITY_SUBJECT = "🛡️ Pemberitahuan Keamanan Akun – AGUNG ADI STORE";

export type SecurityEventType =
  | "login_new_device"
  | "2fa_enabled"
  | "2fa_disabled"
  | "2fa_device_changed"
  | "password_reset_requested"
  | "password_changed"
  | "email_changed"
  | "suspicious_activity";

export const SECURITY_EVENT_LABEL: Record<SecurityEventType, string> = {
  login_new_device: "Login dari perangkat baru",
  "2fa_enabled": "Aktivasi 2FA",
  "2fa_disabled": "Penonaktifan 2FA",
  "2fa_device_changed": "Penggantian perangkat authenticator",
  password_reset_requested: "Permintaan reset password",
  password_changed: "Perubahan kata sandi",
  email_changed: "Perubahan email akun",
  suspicious_activity: "Aktivitas keamanan mencurigakan",
};

export type SecurityMailInput = {
  event: SecurityEventType;
  time: string;       // sudah diformat (WIB)
  device: string;
  status: "BERHASIL" | "GAGAL";
  detail?: string;
};

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function formatWibTime(d: Date = new Date()): string {
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta", day: "2-digit", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false,
  }).format(d).replace(/\./g, ":") + " WIB";
}

export function buildSecurityEmail(i: SecurityMailInput): { subject: string; text: string; html: string } {
  const label = SECURITY_EVENT_LABEL[i.event];
  const lines = [
    "💜 HALO, PENGGUNA AGUNG ADI STORE!",
    "",
    "Kami ingin memberitahukan bahwa terdapat aktivitas keamanan pada akun AGUNG ADI STORE kamu.",
    "",
    "📋 DETAIL AKTIVITAS:",
    "",
    `- Aktivitas: ${label}`,
    `- Waktu: ${i.time}`,
    `- Perangkat: ${i.device || "Tidak diketahui"}`,
    `- Status: ${i.status}`,
    ...(i.detail ? [`- Keterangan: ${i.detail}`] : []),
    "",
    "Jika aktivitas tersebut dilakukan oleh kamu, tidak diperlukan tindakan tambahan.",
    "",
    "Jika bukan kamu, segera amankan akun melalui halaman keamanan resmi AGUNG ADI STORE.",
    "",
    "🔒 Jangan membagikan OTP, password, Secret Key, maupun Recovery Code.",
    "",
    "Terima kasih.",
    "",
    "💜 AGUNG ADI STORE",
    "Your Account, Your Security, Our Priority.",
  ];
  const text = lines.join("\n");
  const rows: Array<[string, string]> = [
    ["Aktivitas", label], ["Waktu", i.time], ["Perangkat", i.device || "Tidak diketahui"], ["Status", i.status],
    ...(i.detail ? [["Keterangan", i.detail] as [string, string]] : []),
  ];
  const html = `<!doctype html><html><body style="margin:0;background:#f6f3fb;font-family:Arial,Helvetica,sans-serif;color:#1f1b2e">
<div style="max-width:520px;margin:0 auto;padding:24px 16px">
<div style="background:#ffffff;border-radius:16px;padding:24px;border:1px solid #e6def5">
<p style="font-size:18px;font-weight:700;margin:0 0 12px">💜 HALO, PENGGUNA AGUNG ADI STORE!</p>
<p style="margin:0 0 16px;line-height:1.5">Kami ingin memberitahukan bahwa terdapat aktivitas keamanan pada akun AGUNG ADI STORE kamu.</p>
<p style="font-weight:700;margin:0 0 8px">📋 DETAIL AKTIVITAS:</p>
<table style="width:100%;border-collapse:collapse;margin-bottom:16px">
${rows.map(([k, v]) => `<tr><td style="padding:6px 0;color:#6b6480;width:110px">${esc(k)}</td><td style="padding:6px 0;font-weight:600">${esc(v)}</td></tr>`).join("\n")}
</table>
<p style="line-height:1.5;margin:0 0 8px">Jika aktivitas tersebut dilakukan oleh kamu, tidak diperlukan tindakan tambahan.</p>
<p style="line-height:1.5;margin:0 0 16px">Jika bukan kamu, segera amankan akun melalui halaman keamanan resmi AGUNG ADI STORE.</p>
<p style="background:#fff4e5;border-radius:10px;padding:10px 12px;margin:0 0 16px;line-height:1.5">🔒 Jangan membagikan OTP, password, Secret Key, maupun Recovery Code.</p>
<p style="margin:0 0 16px">Terima kasih.</p>
<p style="margin:0;font-weight:700">💜 AGUNG ADI STORE</p>
<p style="margin:0;color:#6b6480">Your Account, Your Security, Our Priority.</p>
</div></div></body></html>`;
  return { subject: SECURITY_SUBJECT, text, html };
}

const b64 = (s: string) => btoa(Array.from(new TextEncoder().encode(s), (b) => String.fromCharCode(b)).join(""));
const mimeHeader = (v: string) => (/^[\x00-\x7F]*$/.test(v) ? v : `=?UTF-8?B?${b64(v)}?=`);

/** Pesan MIME base64url untuk Gmail API. Menolak alamat/subjek yang berisi CR/LF. */
export function buildRawEmail(to: string, subject: string, text: string, html: string): string {
  if (/[\r\n]/.test(to) || /[\r\n]/.test(subject)) throw new Error("Header email tidak valid");
  const boundary = `aas-${crypto.randomUUID()}`;
  const mime = [
    `To: ${to}`,
    `Subject: ${mimeHeader(subject)}`,
    "MIME-Version: 1.0",
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    "",
    `--${boundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    "",
    b64(text).replace(/(.{76})/g, "$1\r\n"),
    `--${boundary}`,
    'Content-Type: text/html; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    "",
    b64(html).replace(/(.{76})/g, "$1\r\n"),
    `--${boundary}--`,
  ].join("\r\n");
  return b64(mime).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export type MailResult = { sent: boolean; reason?: string };

/** Kirim lewat konektor Gmail. Tidak pernah melempar: kegagalan dicatat dan dikembalikan sebagai { sent:false }. */
export async function sendViaGmail(to: string, subject: string, text: string, html: string, fetchImpl: typeof fetch = fetch): Promise<MailResult> {
  const env = (k: string) => (typeof Deno !== "undefined" ? Deno?.env.get(k) : undefined) ?? "";
  const lovableKey = env("LOVABLE_API_KEY");
  const gmailKey = env("GOOGLE_MAIL_API_KEY");
  if (!lovableKey || !gmailKey) return { sent: false, reason: "gmail_not_configured" };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return { sent: false, reason: "invalid_recipient" };
  try {
    const raw = buildRawEmail(to, subject, text, html);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    const res = await fetchImpl("https://connector-gateway.lovable.dev/google_mail/gmail/v1/users/me/messages/send", {
      method: "POST",
      headers: { Authorization: `Bearer ${lovableKey}`, "X-Connection-Api-Key": gmailKey, "Content-Type": "application/json" },
      body: JSON.stringify({ raw }),
      signal: ctrl.signal,
    }).finally(() => clearTimeout(timer));
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      console.error(`[security-mail] Gmail gagal [${res.status}]: ${body.slice(0, 300)}`);
      return { sent: false, reason: `gmail_${res.status}` };
    }
    return { sent: true };
  } catch (e) {
    console.error("[security-mail] error:", (e as Error).message);
    return { sent: false, reason: "gmail_error" };
  }
}
