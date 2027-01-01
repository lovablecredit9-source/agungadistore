// Telegram button styling without Telegram Premium: colours (`style`) and plain Unicode icons.
// Pure rules shared by every sender and Vitest. Custom (premium) emoji are never used:
// no `custom_emoji_id`, no `icon_custom_emoji_id`, no <tg-emoji> tags.

export type ButtonStyle = "danger" | "success" | "primary";
/** colors: add `style`; icons: give icon-less buttons a Unicode emoji; overrides: label -> emoji set by the admin. */
export type ButtonSettings = { colors: boolean; icons: boolean; overrides?: Record<string, string> };

const EMOJI_SRC =
  "(?:\\p{Regional_Indicator}{2}|[0-9#*]\\uFE0F?\\u20E3|\\p{Extended_Pictographic}(?:\\uFE0F|\\p{Emoji_Modifier})?(?:\\u200D\\p{Extended_Pictographic}(?:\\uFE0F|\\p{Emoji_Modifier})?)*)";
const LEAD_RE = new RegExp(`^\\s*(${EMOJI_SRC})\\s*([\\s\\S]*)$`, "u");
const ONE_EMOJI_RE = new RegExp(`^${EMOJI_SRC}$`, "u");

export const isSingleEmoji = (s: string) => ONE_EMOJI_RE.test(String(s ?? "").trim());

export function splitLeadingEmoji(text: string): { emoji: string; rest: string } | null {
  const m = LEAD_RE.exec(text);
  return m && m[2].trim() ? { emoji: m[1], rest: m[2] } : null;
}

/** Key of a button label for admin overrides: no leading emoji, lower case, single spaces, no counters like "(2/5)". */
export function labelKey(text: string): string {
  const rest = splitLeadingEmoji(text)?.rest ?? text;
  return rest.replace(/\([^)]*\)/g, " ").replace(/[^\p{L}\p{N}+ ]/gu, " ").replace(/\s+/g, " ").trim().toLowerCase().slice(0, 40);
}

/** Colour by meaning: red = cancel/remove, green = confirm/pay, none = back/paging, blue = the rest. */
export function buttonStyle(text: string): ButtonStyle | undefined {
  const t = text.toLowerCase();
  if (/❌|🗑|🚫|⛔|\b(batal|batalkan|hapus|logout|keluar|tolak|cancel|reset|blokir|ban)\b/u.test(t)) return "danger";
  if (/⬅|◀|▶|➡|🔙|🏠|«|»|\b(kembali|menu utama|sebelumnya|berikutnya|prev|next|back)\b/u.test(t) || /^\s*\d+\s*\/\s*\d+\s*$/.test(t)) return undefined;
  if (/✅|\b(konfirmasi|bayar|beli|klaim|setuju|setujui|checkout|kirim|lanjut|top ?up|deposit|verifikasi|simpan|aktifkan|ya)\b/u.test(t)) return "success";
  return "primary";
}

const ICON_RULES: [RegExp, string][] = [
  [/\b(batal|batalkan|tolak|tidak)\b/, "❌"], [/\b(hapus|buang)\b/, "🗑️"], [/\b(konfirmasi|setuju|setujui|ya|simpan|selesai)\b/, "✅"],
  [/\b(kembali|back|sebelumnya)\b/, "⬅️"], [/\b(berikutnya|next|lanjut)\b/, "➡️"], [/\bmenu utama\b/, "🏠"],
  [/\b(bayar|pembayaran|checkout)\b/, "💳"], [/\b(saldo|dompet)\b/, "💰"], [/\b(deposit|top ?up|isi saldo|penyetor)\b/, "💌"], [/\b(withdraw|tarik)\b/, "📤"],
  [/\b(keranjang)\b/, "🧺"], [/\b(pembeli|beli|belanja)\b/, "🛒"], [/\b(produk|paket|stok)\b/, "📦"], [/\b(riwayat|transaksi|nota|history)\b/, "🧾"],
  [/\b(statistik|laporan|peringkat)\b/, "📊"], [/\b(proteksi)\b/, "🛡️"], [/\b(keamanan|pin|password|sandi|2fa)\b/, "🔐"], [/\b(tutorial|panduan|cara)\b/, "🎓"],
  [/\b(admin|owner)\b/, "👑"], [/\b(layanan|sewa|bot)\b/, "🚀"], [/\b(pengaturan|setting|atur)\b/, "⚙️"], [/\b(bonus|hadiah|klaim|gift)\b/, "🎁"],
  [/\b(voucher|kupon|kode)\b/, "🎫"], [/\b(diskon|promo|sale)\b/, "🏷️"], [/\b(login|masuk)\b/, "🔑"], [/\b(daftar|register)\b/, "📝"], [/\b(logout|keluar)\b/, "🚪"],
  [/\b(akun|profil)\b/, "👤"], [/\b(bantuan|help|cs|tiket)\b/, "🎧"], [/\b(info|informasi|tentang)\b/, "ℹ️"], [/\b(notifikasi|notif)\b/, "🔔"],
  [/\b(quest|misi)\b/, "🎯"], [/\b(streak)\b/, "🔥"], [/\b(game|main)\b/, "🎮"], [/\b(musik|lagu)\b/, "🎵"], [/\b(membership|member|premium)\b/, "👑"],
  [/\b(broadcast|siaran)\b/, "📢"], [/\b(cari|search)\b/, "🔎"], [/\b(tambah|baru|buat)\b/, "➕"], [/\b(edit|ubah|ganti)\b/, "✏️"], [/\b(unduh|download|ekspor)\b/, "📥"],
  [/\b(website|web|buka|link|sosmed)\b/, "🌐"], [/\b(refresh|muat ulang|cek)\b/, "🔄"], [/\b(kirim|send)\b/, "📨"], [/\b(lihat|detail)\b/, "👁️"],
];

/** A fitting Unicode icon for a button that has none; undefined when nothing fits (text stays as is). */
export function defaultButtonEmoji(label: string): string | undefined {
  const t = labelKey(label);
  if (!t || /^[\d\s/+x.,-]+$/.test(t)) return undefined;
  for (const [re, e] of ICON_RULES) if (re.test(t)) return e;
  return undefined;
}

// deno-lint-ignore no-explicit-any
function decorateButton(b: any, s: ButtonSettings): any {
  if (!b || typeof b !== "object" || typeof b.text !== "string") return b;
  if (b.callback_data === "noop") return b; // section dividers
  const out = { ...b };
  delete out.icon_custom_emoji_id; // premium-only field, never sent
  if (s.colors && !out.style) { const st = buttonStyle(out.text); if (st) out.style = st; }
  const lead = splitLeadingEmoji(out.text);
  const override = s.overrides?.[labelKey(out.text)];
  if (override) out.text = `${override} ${lead ? lead.rest : out.text.trim()}`;
  else if (s.icons && !lead && !isSingleEmoji(out.text)) { const e = defaultButtonEmoji(out.text); if (e) out.text = `${e} ${out.text.trim()}`; }
  return out;
}

/** Returns a new markup (never mutates shared keyboard constants). callback_data/url are never touched. */
// deno-lint-ignore no-explicit-any
export function decorateMarkup(markup: any, s: ButtonSettings): any {
  if (!markup || typeof markup !== "object") return markup;
  const out = { ...markup };
  for (const k of ["inline_keyboard", "keyboard"]) {
    if (Array.isArray(out[k])) out[k] = out[k].map((row: unknown) => Array.isArray(row) ? row.map((b) => decorateButton(b, s)) : row);
  }
  return out;
}

const DECORATED = /^(send(Message|Photo|Document|Video|Audio|Voice|Animation|Sticker)|editMessage(Text|Caption|ReplyMarkup|Media))$/;
export type Prepared = { payload: Record<string, unknown>; changed: boolean };

/** Styles the keyboard of one Bot API call. Message text and captions are left exactly as written. */
export function decoratePayload(method: string, payload: unknown, s: ButtonSettings): Prepared {
  const same = { payload: payload as Record<string, unknown>, changed: false };
  if (!DECORATED.test(method) || !payload || typeof payload !== "object") return same;
  const p = payload as Record<string, unknown>;
  if (!p.reply_markup) return same;
  const out = { ...p, reply_markup: decorateMarkup(p.reply_markup, s) };
  return JSON.stringify(out) !== JSON.stringify(payload) ? { payload: out, changed: true } : same;
}

/** Same as decoratePayload for multipart sends, where reply_markup is a JSON string. */
export function decorateForm(method: string, fields: Record<string, string>, s: ButtonSettings): Record<string, string> {
  let markup: unknown;
  try { markup = fields.reply_markup ? JSON.parse(fields.reply_markup) : undefined; } catch { markup = undefined; }
  if (!markup) return fields;
  const p = decoratePayload(method, { ...fields, reply_markup: markup }, s).payload;
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(p)) out[k] = typeof v === "string" ? v : JSON.stringify(v);
  return out;
}

/** A 400 caused by our button styling, so the plain payload must be sent instead. */
export const isDecorationError = (description: unknown) => /button|style|markup|keyboard/i.test(String(description ?? ""));
