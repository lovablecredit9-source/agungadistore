// Login lewat bot (Telegram / WhatsApp): catat di riwayat login dan kirim email "Aktivitas Login Baru"
// bila akun ini belum pernah login dari chat/nomor tersebut. Lokasi tidak tersedia untuk login lewat bot.
import { recordSecurityEvent } from "./security-events.ts";
import { buildLoginAlertEmail, formatWibTime, LOGIN_METHOD_LABEL } from "./security-mail.ts";

// deno-lint-ignore no-explicit-any
export async function botLoginAlert(admin: any, o: { visitorId: string; method: "telegram" | "whatsapp"; deviceLabel: string }): Promise<void> {
  try {
    const { data: w } = await admin.from("user_balances").select("id, visitor_id, email").eq("visitor_id", o.visitorId).maybeSingle();
    if (!w) return;
    const label = o.deviceLabel.slice(0, 120);
    const { count } = await admin.from("balance_login_history").select("id", { count: "exact", head: true })
      .eq("user_balance_id", w.id).eq("login_method", o.method).eq("device_info", label);
    const isNew = (count ?? 0) === 0;
    await admin.from("balance_login_history").insert({
      user_balance_id: w.id, visitor_id: w.visitor_id, device_info: label, browser: LOGIN_METHOD_LABEL[o.method],
      login_method: o.method, is_new_device: isNew,
    });
    if (!isNew || !w.email) return;
    const mail = buildLoginAlertEmail({
      account: String(w.email), time: formatWibTime(), timezone: "WIB (UTC+7)", device: label, browser: "-", os: "-",
      ip: "Tidak tersedia (login lewat bot)", location: "Tidak tersedia (login lewat bot)", method: LOGIN_METHOD_LABEL[o.method],
    });
    await recordSecurityEvent(admin, { walletId: w.id, email: w.email, event: "login_new_device", device: label, mail });
  } catch (e) {
    console.error("[bot login alert]", (e as Error).message);
  }
}
