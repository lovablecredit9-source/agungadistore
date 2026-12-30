// Catat aktivitas keamanan akun + kirim pemberitahuan lewat Gmail (best-effort, tidak pernah menggagalkan aksi utama).
import { buildSecurityEmail, formatWibTime, type SecurityEventType } from "./security-mail.ts";
import { confirmDeliveryLater, sendTrackedMail, type TrackedMail } from "./mail-delivery.ts";

// Jenis yang bisa berulang cepat: kirim email paling banyak 1x per jendela ini.
export const EMAIL_DEDUPE_MIN: Partial<Record<SecurityEventType, number>> = {
  password_reset_requested: 15,
  suspicious_activity: 30,
  login_new_device: 1,
  password_changed: 1,
  first_login: 1,
};

export type SecurityEventInput = {
  walletId: string;
  email?: string | null;
  event: SecurityEventType;
  status?: "BERHASIL" | "GAGAL";
  device?: string | null;
  ip?: string | null;
  detail?: string;
  notify?: boolean; // default true
  /** Email khusus (mis. detail login perangkat baru) menggantikan email keamanan umum. */
  mail?: { subject: string; text: string; html: string };
  /** Alamat tambahan yang juga diberi tahu (mis. email baru saat ganti email). */
  alsoNotify?: string[];
};

// deno-lint-ignore no-explicit-any
export async function recordSecurityEvent(admin: any, input: SecurityEventInput): Promise<{ emailed: boolean }> {
  const status = input.status ?? "BERHASIL";
  let emailed = false;
  let tracked: TrackedMail | null = null;
  try {
    const dedupe = EMAIL_DEDUPE_MIN[input.event];
    let skipMail = input.notify === false || !input.email;
    if (!skipMail && dedupe) {
      const since = new Date(Date.now() - dedupe * 60000).toISOString();
      const { count } = await admin.from("account_security_events").select("id", { count: "exact", head: true })
        .eq("user_balance_id", input.walletId).eq("event_type", input.event).eq("emailed", true).gte("created_at", since);
      if ((count ?? 0) > 0) skipMail = true;
    }
    if (!skipMail && input.email) {
      const mail = input.mail ?? buildSecurityEmail({ event: input.event, time: formatWibTime(), device: input.device || "Tidak diketahui", status, detail: input.detail });
      tracked = await sendTrackedMail(admin, "security", input.email, mail);
      emailed = tracked.sent;
      for (const extra of (input.alsoNotify ?? []).filter((e) => e && e.toLowerCase() !== String(input.email).toLowerCase()).slice(0, 2)) {
        await sendTrackedMail(admin, "security", extra, mail);
      }
    }
    await admin.from("account_security_events").insert({
      user_balance_id: input.walletId,
      event_type: input.event,
      status: status === "BERHASIL" ? "success" : "failed",
      device: input.device ? String(input.device).slice(0, 200) : null,
      ip_address: input.ip ?? null,
      emailed,
    });
  } catch (e) {
    console.error("[security-event]", (e as Error).message);
  }
  // Pemanggil sudah menjalankan fungsi ini di latar belakang, jadi cek bounce boleh menunggu di sini.
  if (tracked?.sent) await confirmDeliveryLater(admin, tracked);
  return { emailed };
}

/** Jalankan di latar belakang bila runtime mendukung, supaya respons tidak menunggu Gmail. */
export function runInBackground(p: Promise<unknown>): Promise<unknown> | void {
  // deno-lint-ignore no-explicit-any
  const rt = (globalThis as any).EdgeRuntime;
  if (rt?.waitUntil) { rt.waitUntil(p); return; }
  return p;
}
