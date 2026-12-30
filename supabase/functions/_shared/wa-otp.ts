// Kirim kode lewat bot WhatsApp toko dan TUNGGU bukti terkirim. Bot mengambil antrian confess_thread_messages;
// bila dalam batas waktu pesan belum berstatus "sent", pesan ditarik dan hasilnya false (tidak pernah dianggap terkirim).
export function normWaPhone(p: string): string | null {
  const d = String(p || "").replace(/\D/g, "");
  if (!d) return null;
  const n = d.startsWith("0") ? "62" + d.slice(1) : d.startsWith("62") ? d : d.startsWith("8") ? "62" + d : d;
  return n.length < 9 || n.length > 16 ? null : n;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// deno-lint-ignore no-explicit-any
export async function sendWaAndConfirm(admin: any, phone: string, text: string, waitMs = 10000): Promise<boolean> {
  const wa = normWaPhone(phone);
  if (!wa) return false;
  const visitorKey = "system_admin_notif";
  let threadId: string | null = null;
  const { data: existing } = await admin.from("confess_threads").select("id").eq("visitor_id", visitorKey).eq("target_phone", wa).maybeSingle();
  if (existing?.id) threadId = existing.id;
  else {
    const { data: ins } = await admin.from("confess_threads").insert({ visitor_id: visitorKey, target_phone: wa, sender_name: "Sistem Notifikasi", last_message_preview: "Kode verifikasi" }).select("id").single();
    threadId = ins?.id ?? null;
  }
  if (!threadId) return false;
  const { data: msg } = await admin.from("confess_thread_messages").insert({ thread_id: threadId, direction: "out", text, status: "pending", is_free: true }).select("id").single();
  if (!msg?.id) return false;
  const until = Date.now() + waitMs;
  while (Date.now() < until) {
    await sleep(1500);
    const { data: row } = await admin.from("confess_thread_messages").select("status").eq("id", msg.id).maybeSingle();
    if (row?.status === "sent" || row?.status === "delivered") return true;
    if (row?.status === "failed") break;
  }
  // Bot tidak mengirim tepat waktu: tarik pesannya supaya kode tidak terkirim belakangan.
  await admin.from("confess_thread_messages").delete().eq("id", msg.id).eq("status", "pending");
  return false;
}
