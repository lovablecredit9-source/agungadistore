// Loads the emoji map + settings and wraps a Bot API call: prepareTg() before the request,
// settleTg() after it (falls back to the plain payload, and records whether Telegram kept the
// custom emoji so button icons switch on by themselves once the bot owner has Premium).
import { createClient } from "npm:@supabase/supabase-js@2";
import {
  DEFAULT_PACKS, decoratePayload, isDecorationError, keptCustomEmoji, stickersToRows,
  type EmojiMap, type EmojiSettings, type Prepared,
} from "./tg-emoji.ts";

// deno-lint-ignore no-explicit-any
let db: any = null;
const client = () => db ??= createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { autoRefreshToken: false, persistSession: false } });

type State = { at: number; map: EmojiMap; settings: EmojiSettings; cfgId: string | null };
let cache: State | null = null;
let seedTriedAt = 0;
const TTL = 180_000;
const OFF: EmojiSettings = { enabled: false, colors: false, icons: "off", premium: false };

/** Rented bots carry their own Premium state; the store bot uses telegram_bot_config. */
export type TgScope = { rentalBotId: string; premium: boolean };
export type PreparedTg = Prepared & { original: unknown; scope?: TgScope; premiumBefore: boolean };

async function tgCall(token: string, method: string, body: unknown) {
  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/${method}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(10000) });
    return await r.json();
  } catch { return { ok: false, description: "network" }; }
}

/** Imports one custom emoji pack. replace=false keeps emoji that already have an ID. */
export async function importEmojiPack(token: string, name: string, replace = false): Promise<{ ok: boolean; title?: string; total?: number; error?: string }> {
  const j = await tgCall(token, "getStickerSet", { name });
  if (!j?.ok) return { ok: false, error: String(j?.description || "Pack tidak ditemukan") };
  if (j.result?.sticker_type !== "custom_emoji") return { ok: false, error: "Ini pack stiker biasa, bukan pack emoji." };
  const rows = stickersToRows(String(j.result.name || name), j.result.stickers).map((r) => ({ ...r, updated_at: new Date().toISOString() }));
  if (!rows.length) return { ok: false, error: "Pack kosong." };
  const { error } = await client().from("telegram_emoji_map").upsert(rows, { onConflict: "emoji", ignoreDuplicates: !replace });
  if (error) return { ok: false, error: "Gagal menyimpan emoji." };
  cache = null;
  return { ok: true, title: String(j.result.title || name), total: rows.length };
}

export async function emojiState(force = false): Promise<State> {
  if (!force && cache && Date.now() - cache.at < TTL) return cache;
  try {
    const c = client();
    const { data: cfg } = await c.from("telegram_bot_config")
      .select("id, bot_token, emoji_enabled, emoji_button_colors, emoji_button_icons, emoji_premium_ok").limit(1).maybeSingle();
    const load = async () => {
      const map: EmojiMap = {};
      for (let from = 0; ; from += 1000) {
        const { data } = await c.from("telegram_emoji_map").select("emoji, custom_emoji_id").order("emoji").range(from, from + 999);
        for (const r of data ?? []) map[r.emoji] = r.custom_emoji_id;
        if (!data || data.length < 1000) break;
      }
      return map;
    };
    let map = await load();
    // First run: fill the map from the default public packs (once per 10 minutes at most).
    if (!Object.keys(map).length && cfg?.bot_token && Date.now() - seedTriedAt > 600_000) {
      seedTriedAt = Date.now();
      for (const p of DEFAULT_PACKS) await importEmojiPack(cfg.bot_token, p, false);
      map = await load();
    }
    cache = {
      at: Date.now(), map, cfgId: cfg?.id ?? null,
      settings: cfg ? { enabled: !!cfg.emoji_enabled, colors: !!cfg.emoji_button_colors, icons: cfg.emoji_button_icons ?? "auto", premium: !!cfg.emoji_premium_ok } : OFF,
    };
  } catch (e) {
    console.error("emojiState failed", e instanceof Error ? e.message : e);
    cache = { at: Date.now(), map: {}, settings: OFF, cfgId: null };
  }
  return cache!;
}

export async function prepareTg(method: string, payload: unknown, scope?: TgScope): Promise<PreparedTg> {
  const st = await emojiState();
  const settings = scope ? { ...st.settings, icons: "auto" as const, premium: scope.premium } : st.settings;
  return { ...decoratePayload(method, payload, st.map, settings), original: payload, scope, premiumBefore: settings.premium };
}

/** Call with the Bot API JSON answer. "retry" = send prep.original instead. */
// deno-lint-ignore no-explicit-any
export async function settleTg(prep: PreparedTg, json: any): Promise<"ok" | "retry"> {
  if (!prep.changed) return "ok";
  if (!json?.ok) {
    if (json?.error_code === 400 && isDecorationError(json.description)) {
      console.warn("tg-emoji: Telegram menolak dekorasi, kirim polos:", String(json.description).slice(0, 160));
      return "retry";
    }
    return "ok";
  }
  // Only a private chat proves anything: channels never keep a bot's custom emoji.
  if (!prep.emojiCount || json.result?.chat?.type !== "private") return "ok";
  const kept = keptCustomEmoji(json.result);
  if (kept === prep.premiumBefore) return "ok";
  try {
    if (prep.scope) {
      prep.scope.premium = kept;
      await client().from("bot_instances").update({ premium_emoji_ok: kept }).eq("id", prep.scope.rentalBotId);
    } else if (cache?.cfgId) {
      cache.settings.premium = kept;
      await client().from("telegram_bot_config").update({ emoji_premium_ok: kept, emoji_checked_at: new Date().toISOString() }).eq("id", cache.cfgId);
    }
  } catch (e) { console.error("tg-emoji: gagal menyimpan status premium", e instanceof Error ? e.message : e); }
  return "ok";
}
