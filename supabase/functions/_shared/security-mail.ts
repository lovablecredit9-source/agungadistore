// Email pemberitahuan keamanan AGUNG ADI STORE.
// Pengiriman memakai konektor Gmail (gateway) — bukan SMTP manual. OTP dan tautan reset memakai pengirim yang sama (auth-mail.ts).
// Bagian murni (teks email) ada di atas supaya bisa diuji; pengiriman di bawah tidak pernah melempar error.

declare const Deno: { env: { get(k: string): string | undefined } } | undefined;

export const SECURITY_SUBJECT = "Pemberitahuan keamanan akun AGUNG ADI STORE";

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

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * Versi HTML dari email teks biasa: tanpa warna, gambar, tabel, atau tombol — hanya baris teks dan tautan.
 * Email akun sengaja dibuat sepolos pesan yang diketik manual: email bergaya promosi dari Gmail toko tidak sampai ke kotak masuk pembeli.
 */
export function plainHtml(text: string): string {
  const body = text.split("\n").map((line) => {
    const safe = esc(line).replace(/https:\/\/[^\s<]+/g, (u) => `<a href="${u}">${u}</a>`);
    return `<div>${safe || "<br>"}</div>`;
  }).join("");
  return `<div dir="ltr">${body}</div>`;
}

export function formatWibTime(d: Date = new Date()): string {
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta", day: "2-digit", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false,
  }).format(d).replace(/\./g, ":") + " WIB";
}

export function buildSecurityEmail(i: SecurityMailInput): { subject: string; text: string; html: string } {
  const label = SECURITY_EVENT_LABEL[i.event];
  const text = [
    "Halo,",
    "",
    "Ada aktivitas keamanan pada akun AGUNG ADI STORE kamu.",
    "",
    `Aktivitas: ${label}`,
    `Waktu: ${i.time}`,
    `Perangkat: ${i.device || "Tidak diketahui"}`,
    `Status: ${i.status}`,
    ...(i.detail ? [`Keterangan: ${i.detail}`] : []),
    "",
    "Kalau ini kamu, tidak perlu melakukan apa-apa.",
    "Kalau bukan kamu, segera amankan akun lewat halaman keamanan resmi AGUNG ADI STORE.",
    "",
    "AGUNG ADI STORE",
    "Your Account, Your Security, Our Priority.",
  ].join("\n");
  return { subject: `${SECURITY_SUBJECT}: ${label}`, text, html: plainHtml(text) };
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
