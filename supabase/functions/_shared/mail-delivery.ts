// Satu jalur kirim untuk semua email akun (OTP, reset sandi, pemberitahuan keamanan): kirim lewat Gmail + catat buktinya.
// Status di email_delivery_log: failed (gagal dikirim) -> accepted (diterima Gmail) -> sent (tercatat di Terkirim) / bounced (ditolak).
// Tidak ada status "masuk Inbox": Gmail tidak pernah memberi tahu hal itu, jadi tidak boleh diklaim.
import { checkGmailDelivery, sendViaGmail, type MailResult } from "./security-mail.ts";

export type MailKind = "otp" | "reset" | "security" | "transaction";
export type DeliveryStatus = "failed" | "accepted" | "sent" | "bounced";
export type TrackedMail = MailResult & { logId?: string; status: DeliveryStatus };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// deno-lint-ignore no-explicit-any
export async function refreshDelivery(admin: any, row: { id: string; gmail_message_id: string | null; gmail_thread_id: string | null; status: string }): Promise<DeliveryStatus> {
  if (row.status === "failed" || row.status === "bounced" || !row.gmail_message_id) return row.status as DeliveryStatus;
  const found = await checkGmailDelivery(row.gmail_message_id, row.gmail_thread_id || row.gmail_message_id);
  if (found === "unknown") return row.status as DeliveryStatus;
  await admin.from("email_delivery_log").update({ status: found, checked_at: new Date().toISOString(), reason: found === "bounced" ? "bounce" : null }).eq("id", row.id);
  return found;
}

/** Kirim email dan catat hasilnya. Tidak pernah melempar. */
// deno-lint-ignore no-explicit-any
export async function sendTrackedMail(admin: any, kind: MailKind, to: string, mail: { subject: string; text: string; html: string }): Promise<TrackedMail> {
  const res = await sendViaGmail(to, mail.subject, mail.text, mail.html);
  const status: DeliveryStatus = res.sent ? "accepted" : "failed";
  let logId: string | undefined;
  try {
    const { data } = await admin.from("email_delivery_log").insert({
      kind, recipient: to.toLowerCase(), status, reason: res.reason ?? null,
      gmail_message_id: res.messageId ?? null, gmail_thread_id: res.threadId ?? null,
    }).select("id").single();
    logId = data?.id;
  } catch (e) {
    console.error("[mail] gagal mencatat pengiriman:", (e as Error).message);
  }
  return { ...res, logId, status };
}

/** Beberapa detik setelah kirim: pastikan pesan ada di Terkirim dan tidak ditolak. Dijalankan di latar belakang. */
// deno-lint-ignore no-explicit-any
export async function confirmDeliveryLater(admin: any, mail: TrackedMail, waitMs = 7000): Promise<void> {
  if (!mail.sent || !mail.logId || !mail.messageId) return;
  try {
    await sleep(waitMs);
    const status = await refreshDelivery(admin, { id: mail.logId, gmail_message_id: mail.messageId, gmail_thread_id: mail.threadId ?? null, status: "accepted" });
    if (status === "bounced") console.error(`[mail] DITOLAK (bounce) id=${mail.messageId}`);
  } catch (e) {
    console.error("[mail] cek pengiriman gagal:", (e as Error).message);
  }
}
