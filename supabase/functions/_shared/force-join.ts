// Force Join (wajib gabung Channel + Grup resmi) untuk bot Telegram toko.
// Logika murni + pemanggil getChatMember dengan timeout; dipakai telegram-webhook dan Vitest.

export type MemberState = "joined" | "not_joined" | "error";

export interface MemberCheck {
  state: MemberState;
  status?: string; // status mentah dari Telegram (member, left, kicked, ...)
  error?: string;
  /** Telegram memberi ID baru bila grup biasa di-upgrade jadi supergrup. */
  migratedTo?: string;
}

export interface ForceJoinConfig {
  enabled: boolean;
  channelId: string;
  channelUrl: string;
  groupId: string;
  groupUrl: string;
}

export type AccessResult = "granted" | "incomplete" | "error";

/** Berapa lama hasil "lolos" boleh dipakai ulang sebelum dicek ulang ke Telegram. */
export const FJ_CACHE_MS = 60_000;
export const FJ_TIMEOUT_MS = 6_000;

export function readForceJoinConfig(cfg: Record<string, unknown> | null | undefined): ForceJoinConfig {
  const s = (v: unknown) => (typeof v === "string" ? v.trim() : v == null ? "" : String(v).trim());
  return {
    enabled: !!cfg?.force_join_enabled,
    channelId: s(cfg?.force_join_channel_id),
    channelUrl: s(cfg?.force_join_channel_url),
    groupId: s(cfg?.force_join_group_id),
    groupUrl: s(cfg?.force_join_group_url),
  };
}

export function isConfigComplete(c: ForceJoinConfig): boolean {
  return !!(c.channelId && c.groupId && /^https:\/\/t\.me\//.test(c.channelUrl) && /^https:\/\/t\.me\//.test(c.groupUrl));
}

/** Status valid: member, administrator, creator (dan restricted yang masih is_member). */
export function memberStateFromResult(result: { status?: string; is_member?: boolean } | null | undefined): MemberState {
  const st = String(result?.status || "");
  if (st === "member" || st === "administrator" || st === "creator") return "joined";
  if (st === "restricted") return result?.is_member ? "joined" : "not_joined";
  if (st === "left" || st === "kicked") return "not_joined";
  return "error";
}

/** Panggil getChatMember sungguhan. Gagal jaringan/timeout/respons aneh = "error" (akses TIDAK diberikan). */
export async function checkMember(
  token: string,
  chatId: string,
  userId: string,
  fetchImpl: typeof fetch = fetch,
  timeoutMs = FJ_TIMEOUT_MS,
): Promise<MemberCheck> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetchImpl(`https://api.telegram.org/bot${token}/getChatMember`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, user_id: Number(userId) }),
      signal: ctrl.signal,
    });
    const body = await res.json().catch(() => null) as any;
    if (!body?.ok) {
      const desc = String(body?.description || `HTTP ${res.status}`);
      const migrated = body?.parameters?.migrate_to_chat_id;
      if (migrated != null && /upgraded to a supergroup/i.test(desc)) {
        return { state: "error", error: desc.slice(0, 200), migratedTo: String(migrated) };
      }
      // "user not found"/"PARTICIPANT_ID_INVALID" = belum pernah gabung
      if (/user not found|participant_id_invalid|member not found/i.test(desc)) return { state: "not_joined", status: "left" };
      return { state: "error", error: desc.slice(0, 200) };
    }
    const state = memberStateFromResult(body.result);
    return state === "error"
      ? { state, status: body.result?.status, error: `Status tidak dikenal: ${body.result?.status}` }
      : { state, status: body.result?.status };
  } catch (e) {
    const aborted = (e as any)?.name === "AbortError";
    return { state: "error", error: aborted ? "Timeout saat menghubungi Telegram" : String((e as any)?.message || e).slice(0, 200) };
  } finally {
    clearTimeout(timer);
  }
}

/** Cek anggota; bila chat sudah pindah ID (grup -> supergrup), cek ulang ke ID baru satu kali. */
export async function checkMemberFollowMigration(
  token: string,
  chatId: string,
  userId: string,
  fetchImpl: typeof fetch = fetch,
  timeoutMs = FJ_TIMEOUT_MS,
): Promise<MemberCheck & { newChatId?: string }> {
  const first = await checkMember(token, chatId, userId, fetchImpl, timeoutMs);
  if (!first.migratedTo || first.migratedTo === chatId) return first;
  const second = await checkMember(token, first.migratedTo, userId, fetchImpl, timeoutMs);
  return { ...second, newChatId: first.migratedTo };
}

export function evaluateAccess(channel: MemberCheck, group: MemberCheck): AccessResult {
  if (channel.state === "error" || group.state === "error") return "error";
  return channel.state === "joined" && group.state === "joined" ? "granted" : "incomplete";
}

/** Boleh pakai hasil verifikasi tersimpan tanpa cek ulang? */
export function isCacheFresh(
  row: { fj_channel_status?: string | null; fj_group_status?: string | null; fj_checked_at?: string | null } | null | undefined,
  now = Date.now(),
  ttl = FJ_CACHE_MS,
): boolean {
  if (!row?.fj_checked_at) return false;
  if (row.fj_channel_status !== "joined" || row.fj_group_status !== "joined") return false;
  const t = new Date(row.fj_checked_at).getTime();
  return Number.isFinite(t) && now - t >= 0 && now - t < ttl;
}

export function isOwnerUser(ownerId: unknown, userId: unknown): boolean {
  const o = String(ownerId ?? "").trim();
  return !!o && o === String(userId ?? "").trim();
}

// ===================== Tampilan (Telegram HTML) =====================

function esc(s: string): string {
  return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function statusLabel(c: MemberCheck | null | undefined): string {
  if (!c) return "⏳ Pending";
  if (c.state === "joined") return "✅ Verified";
  if (c.state === "error") return "⚠️ Gagal dicek";
  return "❌ Belum Bergabung";
}

const TOP = "╭━━━━━━━━━━━━━━━━━━━━━━━━━━━━╮";
const BOT = "╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯";

export function welcomeText(firstName: string, channel?: MemberCheck | null, group?: MemberCheck | null): string {
  const name = esc(firstName || "Kak");
  return `${TOP}
　　　　👑 <b>AGUNG ADI STORE</b>
　　　　OFFICIAL TELEGRAM
　　　　✦ PREMIUM ACCESS ✦
${BOT}

　　　 <b>WELCOME TO AGUNG ADI STORE</b>

Hello, <b>${name}</b>. ✨

Selamat datang di Agung Adi Store.

Kami dengan senang hati menyambut kehadiran Anda. Untuk menikmati seluruh layanan dan fitur eksklusif yang tersedia, silakan bergabung terlebih dahulu dengan komunitas resmi kami.

💎 <b>MEMBERSHIP VERIFICATION</b>

┏━━━━━━━━━━━━━━━━━━━━━━┓
┃ 📢 Official Channel
┃ Status : ${statusLabel(channel)}
┃
┃ 👥 Official Group
┃ Status : ${statusLabel(group)}
┗━━━━━━━━━━━━━━━━━━━━━━┛

🔐 <b>ACCESS STATUS : LOCKED</b>

✦ <b>HOW TO GET ACCESS</b>

1. Bergabung dengan Official Channel.
2. Bergabung dengan Official Group.
3. Tekan tombol Verify Membership.
4. Setelah berhasil, akses menu utama akan terbuka.

🔗 <b>OFFICIAL COMMUNITY</b>

━━━━━━━━━━━━━━━━━━━━━━

👑 <b>STORE OWNER</b>

@Agungadi80

<i>Quality • Trust • Exclusive Experience</i>

© 2026 AGUNG ADI STORE`;
}

export function welcomeKeyboard(c: ForceJoinConfig) {
  return {
    inline_keyboard: [
      [{ text: "📢 JOIN OFFICIAL CHANNEL", url: c.channelUrl }],
      [{ text: "👥 JOIN OFFICIAL GROUP", url: c.groupUrl }],
      [{ text: "🔄 VERIFY MEMBERSHIP", callback_data: "fj_verify" }],
    ],
  };
}

export function grantedText(firstName: string): string {
  return `${TOP}
　　　　 💎 <b>ACCESS GRANTED</b>
　　　　 MEMBERSHIP VERIFIED
${BOT}

Congratulations, <b>${esc(firstName || "Kak")}</b>! ✨

Keanggotaan Anda berhasil diverifikasi. Seluruh persyaratan telah terpenuhi dan akses layanan sekarang tersedia.

📢 Channel : ✅ Verified
👥 Group : ✅ Verified
🔐 Security : ✅ Passed
🚀 Access : 🟢 Unlocked

<i>Welcome to the exclusive experience of Agung Adi Store.</i>`;
}

export const GRANTED_KB = { inline_keyboard: [[{ text: "🚀 ENTER MAIN MENU", callback_data: "fj_menu" }]] };

export function incompleteText(channel: MemberCheck, group: MemberCheck): string {
  return `${TOP}
　　　　 🔒 <b>ACCESS RESTRICTED</b>
　　　　 MEMBERSHIP INCOMPLETE
${BOT}

Mohon selesaikan persyaratan keanggotaan terlebih dahulu.

📢 Channel : ${statusLabel(channel)}
👥 Group : ${statusLabel(group)}

🔐 Akses menu utama masih terkunci.`;
}

export function incompleteKeyboard(c: ForceJoinConfig) {
  return {
    inline_keyboard: [
      [{ text: "📢 JOIN CHANNEL", url: c.channelUrl }, { text: "👥 JOIN GROUP", url: c.groupUrl }],
      [{ text: "🔄 CHECK AGAIN", callback_data: "fj_verify" }],
    ],
  };
}

export function errorText(channel?: MemberCheck | null, group?: MemberCheck | null, configIssue = false): string {
  const detail = configIssue
    ? "Konfigurasi komunitas resmi belum lengkap. Owner perlu melengkapinya di Owner Control Panel."
    : "Server Telegram tidak merespons atau menolak pemeriksaan. Akses tetap terkunci demi keamanan.";
  return `${TOP}
　　　　 ⚠️ <b>VERIFICATION FAILED</b>
　　　　 PLEASE TRY AGAIN
${BOT}

${detail}

📢 Channel : ${statusLabel(channel)}
👥 Group : ${statusLabel(group)}

🔐 Akses menu utama masih terkunci.`;
}

export const ERROR_KB = { inline_keyboard: [[{ text: "🔄 COBA LAGI", callback_data: "fj_verify" }]] };

export function ownerText(): string {
  return `${TOP}
　　　　　 👑 <b>MASTER OWNER</b>
　　　　　FULL AUTHORIZATION
${BOT}

<b>WELCOME BACK, MASTER.</b> ✨

👑 Role : SUPER ADMIN
💎 Access : UNLIMITED
🛡️ Status : AUTHORIZED

Selamat datang kembali, pemilik Agung Adi Store.`;
}

export const OWNER_WELCOME_KB = {
  inline_keyboard: [
    [{ text: "⚙️ OWNER CONTROL PANEL", callback_data: "own_panel" }],
    [{ text: "🚀 OPEN MAIN MENU", callback_data: "menu" }],
  ],
};

/** Tombol yang tetap boleh ditekan saat akses terkunci (hanya alur verifikasi). */
export function isGateCallback(key: string): boolean {
  return key === "fj_verify" || key === "fj_menu";
}
