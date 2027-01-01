// Telegram custom (premium, animated) emoji + coloured buttons. Pure rules shared by every
// sender and Vitest. Telegram only renders custom emoji from a bot whose owner has Telegram
// Premium (or that bought a Fragment username); otherwise it silently shows the plain emoji.

export type EmojiMap = Record<string, string>;
export type EmojiSettings = { enabled: boolean; colors: boolean; icons: "auto" | "on" | "off"; premium: boolean };
export type ButtonStyle = "danger" | "success" | "primary";

/** Public animated packs imported by default, most specific first (first pack wins per emoji). */
export const DEFAULT_PACKS = ["FinanceEmoji", "NewsEmoji", "PremiumIcons", "TonEmoji", "RestrictedEmoji"];
/** Telegram keeps at most 100 custom emoji per message. */
export const MAX_CUSTOM_EMOJI = 100;

const EMOJI_SRC =
  "(?:\\p{Regional_Indicator}{2}|[0-9#*]\\uFE0F?\\u20E3|\\p{Extended_Pictographic}(?:\\uFE0F|\\p{Emoji_Modifier})?(?:\\u200D\\p{Extended_Pictographic}(?:\\uFE0F|\\p{Emoji_Modifier})?)*)";
const EMOJI_RE = new RegExp(EMOJI_SRC, "gu");
const LEAD_RE = new RegExp(`^\\s*(${EMOJI_SRC})\\s*([\\s\\S]*)$`, "u");
const NEVER = new Set(["©", "®", "™"]);

/** Map key: the emoji without variation selectors, so "⭐️" and "⭐" are one entry. */
export const emojiKey = (e: string) => e.replace(/\uFE0F/g, "");
export const escapeTgHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Wraps every mapped emoji outside tags, <code>, <pre> and existing <tg-emoji> blocks. */
export function decorateHtml(html: string, map: EmojiMap, limit = MAX_CUSTOM_EMOJI): { text: string; count: number } {
  let count = 0;
  const parts = html.split(/(<pre[\s\S]*?<\/pre>|<code[\s\S]*?<\/code>|<tg-emoji[\s\S]*?<\/tg-emoji>|<[^>]+>)/gi);
  for (let i = 0; i < parts.length; i += 2) {
    parts[i] = parts[i].replace(EMOJI_RE, (m) => {
      const id = NEVER.has(emojiKey(m)) ? undefined : map[emojiKey(m)];
      if (!id || count >= limit) return m;
      count++;
      return `<tg-emoji emoji-id="${id}">${m}</tg-emoji>`;
    });
  }
  return { text: parts.join(""), count };
}

export function splitLeadingEmoji(text: string): { emoji: string; rest: string } | null {
  const m = LEAD_RE.exec(text);
  return m && m[2].trim() ? { emoji: m[1], rest: m[2] } : null;
}

/** Colour by meaning: red = cancel/remove, green = confirm/pay, none = back/paging, blue = the rest. */
export function buttonStyle(text: string): ButtonStyle | undefined {
  const t = text.toLowerCase();
  if (/❌|🗑|🚫|⛔|\b(batal|batalkan|hapus|logout|keluar|tolak|cancel|reset|blokir|ban)\b/u.test(t)) return "danger";
  if (/⬅|◀|▶|➡|🔙|🏠|«|»|\b(kembali|menu utama|sebelumnya|berikutnya|prev|next|back)\b/u.test(t) || /^\s*\d+\s*\/\s*\d+\s*$/.test(t)) return undefined;
  if (/✅|\b(konfirmasi|bayar|beli|klaim|setuju|setujui|checkout|kirim|lanjut|top ?up|deposit|verifikasi|simpan|aktifkan|ya)\b/u.test(t)) return "success";
  return "primary";
}

// deno-lint-ignore no-explicit-any
function decorateButton(b: any, map: EmojiMap, s: EmojiSettings): any {
  if (!b || typeof b !== "object" || typeof b.text !== "string") return b;
  const out = { ...b };
  if (s.colors && !out.style) { const st = buttonStyle(out.text); if (st) out.style = st; }
  const icons = s.enabled && (s.icons === "on" || (s.icons === "auto" && s.premium));
  if (icons && !out.icon_custom_emoji_id) {
    const lead = splitLeadingEmoji(out.text);
    const id = lead ? map[emojiKey(lead.emoji)] : undefined;
    if (lead && id) { out.icon_custom_emoji_id = id; out.text = lead.rest; }
  }
  return out;
}

/** Returns a new markup (never mutates shared keyboard constants). */
// deno-lint-ignore no-explicit-any
export function decorateMarkup(markup: any, map: EmojiMap, s: EmojiSettings): any {
  if (!markup || typeof markup !== "object") return markup;
  const out = { ...markup };
  for (const k of ["inline_keyboard", "keyboard"]) {
    if (Array.isArray(out[k])) out[k] = out[k].map((row: unknown) => Array.isArray(row) ? row.map((b) => decorateButton(b, map, s)) : row);
  }
  return out;
}

const DECORATED = /^(send(Message|Photo|Document|Video|Audio|Voice|Animation)|editMessage(Text|Caption|ReplyMarkup))$/;

export type Prepared = { payload: Record<string, unknown>; changed: boolean; emojiCount: number };

/** Adds custom emoji and button styling to one Bot API call. Callback data is never touched. */
export function decoratePayload(method: string, payload: unknown, map: EmojiMap, s: EmojiSettings): Prepared {
  const same = { payload: payload as Record<string, unknown>, changed: false, emojiCount: 0 };
  if (!DECORATED.test(method) || !payload || typeof payload !== "object" || (!s.enabled && !s.colors)) return same;
  const out: Record<string, unknown> = { ...(payload as Record<string, unknown>) };
  let emojiCount = 0;
  const mode = typeof out.parse_mode === "string" ? out.parse_mode.toLowerCase() : "";
  if (s.enabled && (mode === "html" || mode === "")) {
    for (const [field, ents] of [["text", "entities"], ["caption", "caption_entities"]] as const) {
      const v = out[field];
      if (typeof v !== "string" || !v || out[ents]) continue;
      const d = decorateHtml(mode ? v : escapeTgHtml(v), map, MAX_CUSTOM_EMOJI - emojiCount);
      if (!d.count) continue;
      out[field] = d.text; out.parse_mode = "HTML"; emojiCount += d.count;
    }
  }
  if (out.reply_markup) out.reply_markup = decorateMarkup(out.reply_markup, map, s);
  const changed = JSON.stringify(out) !== JSON.stringify(payload);
  return changed ? { payload: out, changed, emojiCount } : same;
}

/** Same as decoratePayload for multipart sends, where reply_markup is a JSON string. */
export function decorateForm(method: string, fields: Record<string, string>, map: EmojiMap, s: EmojiSettings): Record<string, string> {
  let markup: unknown;
  try { markup = fields.reply_markup ? JSON.parse(fields.reply_markup) : undefined; } catch { markup = undefined; }
  const p = decoratePayload(method, { ...fields, ...(markup ? { reply_markup: markup } : {}) }, map, s).payload;
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(p)) out[k] = typeof v === "string" ? v : JSON.stringify(v);
  return out;
}

/** True when Telegram kept our custom emoji (i.e. the bot is allowed to use them). */
// deno-lint-ignore no-explicit-any
export function keptCustomEmoji(result: any): boolean {
  const ents = [...(result?.entities ?? []), ...(result?.caption_entities ?? [])];
  return ents.some((e: { type?: string }) => e?.type === "custom_emoji");
}

/** A 400 caused by our decoration, so the plain payload must be sent instead. */
export const isDecorationError = (description: unknown) => /emoji|entit|parse|button|style|icon|markup/i.test(String(description ?? ""));

/** "https://t.me/addemoji/FinanceEmoji" or "FinanceEmoji" -> "FinanceEmoji". */
export function packNameFromInput(input: string): string | null {
  const m = String(input ?? "").trim().match(/(?:t\.me\/add(?:emoji|stickers)\/|^)([A-Za-z][A-Za-z0-9_]{2,63})\/?$/);
  return m ? m[1] : null;
}

/** getStickerSet result -> one row per emoji (first sticker wins inside a pack). */
// deno-lint-ignore no-explicit-any
export function stickersToRows(setName: string, stickers: any[]): { emoji: string; custom_emoji_id: string; set_name: string; source: string }[] {
  const seen = new Set<string>();
  const rows = [];
  for (const st of stickers ?? []) {
    const key = emojiKey(String(st?.emoji ?? ""));
    if (!key || !st?.custom_emoji_id || seen.has(key)) continue;
    seen.add(key);
    rows.push({ emoji: key, custom_emoji_id: String(st.custom_emoji_id), set_name: setName, source: "pack" });
  }
  return rows;
}
