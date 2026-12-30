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
  | "email_change_requested"
  | "email_change_cancelled"
  | "pin_changed"
  | "first_login"
  | "suspicious_activity";

export const SECURITY_EVENT_LABEL: Record<SecurityEventType, string> = {
  login_new_device: "Login dari perangkat baru",
  "2fa_enabled": "Aktivasi 2FA",
  "2fa_disabled": "Penonaktifan 2FA",
  "2fa_device_changed": "Penggantian perangkat authenticator",
  password_reset_requested: "Permintaan reset password",
  password_changed: "Perubahan kata sandi",
  email_changed: "Perubahan email akun",
  email_change_requested: "Permintaan penggantian email akun",
  email_change_cancelled: "Permintaan penggantian email dibatalkan",
  pin_changed: "Perubahan PIN transaksi",
  first_login: "Login pertama setelah pendaftaran",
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

export const LOGIN_ALERT_SUBJECT = "🚨 Aktivitas Login Baru – AGUNG ADI STORE";

export type LoginAlertInput = {
  account: string; time: string; timezone: string; device: string; browser: string; os: string;
  ip: string; location: string; method: string; first?: boolean;
};

export const LOGIN_METHOD_LABEL: Record<string, string> = {
  password: "Email / Username + kata sandi", auth: "Email + kata sandi", google: "Google", github: "GitHub",
  code: "Kode / barcode login", wa_token: "Token WhatsApp", telegram: "Bot Telegram", whatsapp: "Bot WhatsApp",
};

/** Email login perangkat baru. Lokasi hanya perkiraan dari alamat IP, bukan GPS. */
export function buildLoginAlertEmail(i: LoginAlertInput): { subject: string; text: string; html: string } {
  const lead = i.first
    ? "Akun kamu baru saja dipakai login untuk pertama kali setelah pendaftaran."
    : "Kami mendeteksi aktivitas login dari perangkat yang belum pernah dikenal sebelumnya.";
  const rows: Array<[string, string]> = [
    ["Akun", i.account || "-"], ["Waktu login", i.time], ["Zona waktu", i.timezone], ["Perangkat", i.device || "Tidak diketahui"],
    ["Browser", i.browser || "Tidak diketahui"], ["Sistem operasi", i.os || "Tidak diketahui"], ["Alamat IP", i.ip || "Tidak diketahui"],
    ["Lokasi perkiraan", i.location || "Tidak diketahui"], ["Metode login", i.method || "-"],
  ];
  const text = [
    "💜 HALO, PENGGUNA AGUNG ADI STORE!", "", lead, "", "📋 DETAIL LOGIN:", "",
    ...rows.map(([k, v]) => `- ${k}: ${v}`), "",
    "Lokasi adalah perkiraan berdasarkan alamat IP dan bisa berbeda dari lokasi sebenarnya.", "",
    "🛡️ Jika aktivitas tersebut dilakukan oleh kamu, tidak diperlukan tindakan.", "",
    "⚠️ Jika bukan kamu, segera amankan akun melalui AGUNG ADI STORE: ganti kata sandi dan aktifkan Verifikasi 2 Langkah.", "",
    "💜 AGUNG ADI STORE", "Terpercaya • Aman • Mudah",
  ].join("\n");
  const html = `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(LOGIN_ALERT_SUBJECT)}</title></head>
<body style="margin:0;padding:0;background:#eef2ff;font-family:'Segoe UI',Arial,Helvetica,sans-serif;color:#1f1b2e">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef2ff"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:540px;background:#ffffff;border-radius:20px;overflow:hidden;border:1px solid #dcd9f7">
<tr><td style="background:#4338ca;background-image:linear-gradient(135deg,#1d4ed8,#6d28d9 55%,#c026d3);padding:26px 24px;text-align:center">
<p style="margin:0;font-size:22px;font-weight:800;letter-spacing:1.5px;color:#ffffff">💜 AGUNG ADI STORE</p>
<p style="margin:6px 0 0;font-size:13px;color:#e0e7ff">Terpercaya • Aman • Mudah</p></td></tr>
<tr><td style="padding:24px 24px 8px">
<p style="margin:0 0 8px;font-size:18px;font-weight:800">💜 HALO, PENGGUNA AGUNG ADI STORE!</p>
<p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#4a4560">${esc(lead)}</p>
<p style="margin:0 0 8px;font-weight:800">📋 DETAIL LOGIN:</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f8f8ff;border:1px solid #e4e4fb;border-radius:14px;margin:0 0 10px"><tr><td style="padding:8px 16px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">
${rows.map(([k, v]) => `<tr><td style="padding:7px 0;font-size:13px;color:#7a7391;vertical-align:top;width:40%">${esc(k)}</td><td style="padding:7px 0;font-size:13px;font-weight:700;word-break:break-word">${esc(v)}</td></tr>`).join("")}
</table></td></tr></table>
<p style="margin:0 0 16px;font-size:11px;color:#a39cb8">Lokasi adalah perkiraan berdasarkan alamat IP dan bisa berbeda dari lokasi sebenarnya.</p>
<p style="margin:0 0 10px;background:#ecfdf5;border-radius:12px;padding:12px 14px;font-size:13px;line-height:1.6;color:#065f46">🛡️ Jika aktivitas tersebut dilakukan oleh kamu, tidak diperlukan tindakan.</p>
<p style="margin:0 0 16px;background:#fff4e5;border-radius:12px;padding:12px 14px;font-size:13px;line-height:1.6;color:#7a4b00">⚠️ Jika bukan kamu, segera amankan akun melalui AGUNG ADI STORE: ganti kata sandi dan aktifkan Verifikasi 2 Langkah.</p>
</td></tr>
<tr><td style="padding:16px 24px 24px;text-align:center;border-top:1px solid #ececfb">
<p style="margin:0;font-weight:800;color:#4338ca">💜 AGUNG ADI STORE</p>
<p style="margin:10px 0 0;font-size:11px;color:#a39cb8">Email ini dikirim otomatis. Mohon tidak membalas email ini.</p>
</td></tr></table></td></tr></table></body></html>`;
  return { subject: LOGIN_ALERT_SUBJECT, text, html };
}

const b64 = (s: string) => btoa(Array.from(new TextEncoder().encode(s), (b) => String.fromCharCode(b)).join(""));
const mimeHeader = (v: string) => (/^[\x00-\x7F]*$/.test(v) ? v : `=?UTF-8?B?${b64(v)}?=`);

export const MAIL_FROM_NAME = "AGUNG ADI STORE";

/** Quoted-printable (RFC 2045): isi tetap terbaca sebagai teks biasa, baris maksimal 76 karakter. */
export function quotedPrintable(input: string): string {
  const out: string[] = [];
  for (const line of input.replace(/\r\n/g, "\n").split("\n")) {
    const bytes = new TextEncoder().encode(line);
    const tokens: string[] = [];
    bytes.forEach((b, i) => {
      const last = i === bytes.length - 1;
      const plain = (b >= 33 && b <= 126 && b !== 61) || ((b === 32 || b === 9) && !last);
      tokens.push(plain ? String.fromCharCode(b) : `=${b.toString(16).toUpperCase().padStart(2, "0")}`);
    });
    let cur = "";
    for (const t of tokens) {
      if (cur.length + t.length > 75) { out.push(cur + "="); cur = ""; }
      cur += t;
    }
    out.push(cur);
  }
  return out.join("\r\n");
}

/** Pesan MIME base64url untuk Gmail API. Menolak alamat/subjek yang berisi CR/LF. `from` = alamat Gmail pengirim (opsional). */
export function buildRawEmail(to: string, subject: string, text: string, html: string, from?: string): string {
  if (/[\r\n]/.test(to) || /[\r\n]/.test(subject) || (from && /[\r\n<>"]/.test(from))) throw new Error("Header email tidak valid");
  const boundary = `aas-${crypto.randomUUID()}`;
  const mime = [
    ...(from ? [`From: ${MAIL_FROM_NAME} <${from}>`] : []),
    `To: ${to}`,
    `Subject: ${mimeHeader(subject)}`,
    "MIME-Version: 1.0",
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    "",
    `--${boundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    "Content-Transfer-Encoding: quoted-printable",
    "",
    quotedPrintable(text),
    "",
    `--${boundary}`,
    'Content-Type: text/html; charset="UTF-8"',
    "Content-Transfer-Encoding: quoted-printable",
    "",
    quotedPrintable(html),
    "",
    `--${boundary}--`,
    "",
  ].join("\r\n");
  return b64(mime).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Alamat disamarkan untuk log server (alamat lengkap hanya ada di tabel email_delivery_log). */
export function maskEmail(email: string): string {
  const [name, domain] = String(email || "").split("@");
  if (!name || !domain) return "***";
  return `${name.slice(0, 2)}***@${domain}`;
}

export type MailResult = { sent: boolean; reason?: string; messageId?: string; threadId?: string };
export type GmailDelivery = "sent" | "bounced" | "unknown";

const GMAIL_BASE = "https://connector-gateway.lovable.dev/google_mail/gmail/v1/users/me";
const envGet = (k: string) => (typeof Deno !== "undefined" ? Deno?.env.get(k) : undefined) ?? "";

async function gmailFetch(path: string, init: RequestInit, fetchImpl: typeof fetch, timeoutMs = 8000): Promise<Response> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  return await fetchImpl(`${GMAIL_BASE}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${envGet("LOVABLE_API_KEY")}`, "X-Connection-Api-Key": envGet("GOOGLE_MAIL_API_KEY"), "Content-Type": "application/json", ...(init.headers || {}) },
    signal: ctrl.signal,
  }).finally(() => clearTimeout(timer));
}

let senderAddress: string | null = null;
/** Alamat Gmail yang tersambung (dipakai untuk nama pengirim toko). Gagal = kosong, Gmail mengisi pengirim sendiri. */
async function getSenderAddress(fetchImpl: typeof fetch): Promise<string> {
  if (senderAddress) return senderAddress;
  try {
    const res = await gmailFetch("/profile", { method: "GET" }, fetchImpl, 5000);
    if (res.ok) {
      const addr = String((await res.json())?.emailAddress || "");
      if (/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(addr)) senderAddress = addr;
    } else await res.text().catch(() => "");
  } catch { /* pakai pengirim bawaan Gmail */ }
  return senderAddress || "";
}

/**
 * Kirim lewat konektor Gmail. Tidak pernah melempar: kegagalan dicatat dan dikembalikan sebagai { sent:false }.
 * sent:true berarti Gmail MENERIMA permintaan kirim (ada messageId), bukan bukti pesan masuk Inbox penerima.
 */
export async function sendViaGmail(to: string, subject: string, text: string, html: string, fetchImpl: typeof fetch = fetch): Promise<MailResult> {
  if (!envGet("LOVABLE_API_KEY") || !envGet("GOOGLE_MAIL_API_KEY")) return { sent: false, reason: "gmail_not_configured" };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return { sent: false, reason: "invalid_recipient" };
  try {
    const raw = buildRawEmail(to, subject, text, html, await getSenderAddress(fetchImpl));
    const res = await gmailFetch("/messages/send", { method: "POST", body: JSON.stringify({ raw }) }, fetchImpl);
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      console.error(`[mail] Gmail menolak [${res.status}] tujuan=${maskEmail(to)}: ${body.slice(0, 300)}`);
      return { sent: false, reason: `gmail_${res.status}` };
    }
    const data = await res.json().catch(() => null);
    if (!data?.id) {
      console.error(`[mail] Gmail tidak memberi nomor pesan tujuan=${maskEmail(to)}`);
      return { sent: false, reason: "gmail_no_message_id" };
    }
    console.log(`[mail] diterima Gmail tujuan=${maskEmail(to)} id=${data.id}`);
    return { sent: true, messageId: String(data.id), threadId: String(data.threadId || data.id) };
  } catch (e) {
    console.error(`[mail] error tujuan=${maskEmail(to)}:`, (e as Error).message);
    return { sent: false, reason: "gmail_error" };
  }
}

type ThreadMessage = { id?: string; labelIds?: string[]; payload?: { headers?: Array<{ name: string; value: string }> } };

/** Baca status dari isi thread Gmail: pesan penolakan (mailer-daemon) selalu masuk ke thread pesan aslinya. */
export function deliveryFromThread(messages: ThreadMessage[], messageId: string): GmailDelivery {
  const from = (m: ThreadMessage) => (m.payload?.headers || []).find((h) => h.name.toLowerCase() === "from")?.value.toLowerCase() || "";
  if (messages.some((m) => /mailer-daemon|postmaster/.test(from(m)))) return "bounced";
  const own = messages.find((m) => m.id === messageId);
  return own?.labelIds?.includes("SENT") ? "sent" : "unknown";
}

/** Periksa di Gmail: pesan tercatat di Terkirim, atau ada penolakan (bounce). Tidak pernah melempar. */
export async function checkGmailDelivery(messageId: string, threadId: string, fetchImpl: typeof fetch = fetch): Promise<GmailDelivery> {
  if (!envGet("LOVABLE_API_KEY") || !envGet("GOOGLE_MAIL_API_KEY")) return "unknown";
  try {
    const res = await gmailFetch(`/threads/${encodeURIComponent(threadId)}?format=metadata&metadataHeaders=From`, { method: "GET" }, fetchImpl);
    if (!res.ok) { await res.text().catch(() => ""); return "unknown"; }
    const data = await res.json().catch(() => null);
    return deliveryFromThread(Array.isArray(data?.messages) ? data.messages : [], messageId);
  } catch { return "unknown"; }
}
