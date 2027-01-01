// Loads the visual settings (profiles, slots, assets, cached Telegram file_ids) and sends an asset
// as ordinary media. Works for any bot owner, Telegram Premium or not. Never logs a bot token.
import { createClient } from "npm:@supabase/supabase-js@2";
import { decorateMarkup, type ButtonSettings } from "./tg-emoji.ts";
import {
  cooldownPassed, isMenuSlot, resolveSlot, sendMethod, MIME_BY_EXT,
  type ProfileKey, type VAsset, type VProfile, type VSlot, type Resolved,
} from "./tg-visual.ts";

export const TG_BUCKET = "tg-assets";
// deno-lint-ignore no-explicit-any
let db: any = null;
const client = () => db ??= createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { autoRefreshToken: false, persistSession: false } });

type State = {
  at: number; profiles: Record<string, VProfile>; slots: Map<string, VSlot>; byId: Map<string, VAsset>; byCode: Map<string, VAsset>;
  cats: Record<string, boolean>; icons: Record<string, Record<string, string>>; files: Map<string, string>;
};
let cache: State | null = null;
const TTL = 180_000;
const EMPTY = (): State => ({ at: Date.now(), profiles: {}, slots: new Map(), byId: new Map(), byCode: new Map(), cats: {}, icons: {}, files: new Map() });

export function resetVisualCache() { cache = null; }

export async function visualState(force = false): Promise<State> {
  if (!force && cache && Date.now() - cache.at < TTL) return cache;
  const st = EMPTY();
  try {
    const c = client();
    const [profiles, slots, cats, icons] = await Promise.all([
      c.from("tg_visual_profiles").select("key, enabled, headers_enabled, animations_enabled, button_colors, button_icons, use_shared, theme, cooldown_seconds"),
      c.from("tg_visual_slots").select("profile, slot, asset_id, enabled").limit(1000),
      c.from("tg_asset_categories").select("key, is_active"),
      c.from("tg_button_icons").select("profile, label, emoji").limit(1000),
    ]);
    for (const p of profiles.data ?? []) st.profiles[p.key] = p as VProfile;
    for (const s of slots.data ?? []) st.slots.set(`${s.profile}:${s.slot}`, { asset_id: s.asset_id, enabled: s.enabled });
    for (const k of cats.data ?? []) st.cats[k.key] = k.is_active;
    for (const i of icons.data ?? []) (st.icons[i.profile] ??= {})[i.label] = i.emoji;
    // Only assets a slot can use: headers, animations and whatever the admin picked.
    const picked = [...st.slots.values()].map((s) => s.asset_id).filter(Boolean) as string[];
    const cols = "id, code, kind, category, storage_path, mime, transparent, is_active";
    const { data: base } = await c.from("tg_assets").select(cols).in("category", ["header", "animation"]).limit(1000);
    const extra = picked.length ? (await c.from("tg_assets").select(cols).in("id", picked)).data : [];
    for (const a of [...(base ?? []), ...(extra ?? [])]) { st.byId.set(a.id, a as VAsset); st.byCode.set(a.code, a as VAsset); }
    for (let from = 0; ; from += 1000) {
      const { data } = await c.from("tg_asset_files").select("asset_id, bot_key, file_id").order("asset_id").order("bot_key").range(from, from + 999);
      for (const f of data ?? []) st.files.set(`${f.asset_id}:${f.bot_key}`, f.file_id);
      if (!data || data.length < 1000) break;
    }
  } catch (e) { console.error("visualState failed", e instanceof Error ? e.message : e); }
  cache = st;
  return st;
}

/** Button colours + Unicode icons for one profile (own overrides win over the shared ones). */
export async function buttonSettings(profile: ProfileKey): Promise<ButtonSettings> {
  const st = await visualState();
  const p = st.profiles[profile];
  if (!p || !p.enabled) return { colors: false, icons: false };
  const overrides = { ...(p.use_shared ? st.icons.shared : {}), ...(st.icons[profile] ?? {}) };
  return { colors: p.button_colors, icons: p.button_icons, overrides };
}

export async function resolveVisual(profile: ProfileKey, slot: string): Promise<Resolved & { profileRow?: VProfile }> {
  const st = await visualState();
  const r = resolveSlot({
    profile: st.profiles[profile], slot, own: st.slots.get(`${profile}:${slot}`), shared: st.slots.get(`shared:${slot}`),
    byId: (id) => st.byId.get(id), byCode: (code) => st.byCode.get(code), categoryActive: (k) => st.cats[k] !== false,
  });
  return { ...r, profileRow: st.profiles[profile] };
}

async function log(row: { profile: string; bot_key: string; chat_id: string; slot: string; asset_code: string; method: string; status: string; detail?: string }) {
  try {
    await client().from("tg_visual_log").insert({ ...row, detail: String(row.detail ?? "").replace(/\d{6,}:[A-Za-z0-9_-]{20,}/g, "[token]").slice(0, 300) });
    if (Math.random() < 0.02) await client().from("tg_visual_log").delete().lt("created_at", new Date(Date.now() - 30 * 86400_000).toISOString());
  } catch { /* logging never blocks a message */ }
}

// deno-lint-ignore no-explicit-any
type TgJson = { ok?: boolean; result?: any; error_code?: number; description?: string };
async function tgJson(token: string, method: string, body: unknown): Promise<TgJson> {
  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/${method}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(12000) });
    return await r.json();
  } catch { return { ok: false, description: "network_timeout" }; }
}
async function tgForm(token: string, method: string, form: FormData): Promise<TgJson> {
  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/${method}`, { method: "POST", body: form, signal: AbortSignal.timeout(20000) });
    return await r.json();
  } catch { return { ok: false, description: "network_timeout" }; }
}
// deno-lint-ignore no-explicit-any
function fileOf(result: any): { file_id?: string; file_unique_id?: string } {
  const m = result?.sticker ?? result?.animation ?? result?.document ?? (Array.isArray(result?.photo) ? result.photo[result.photo.length - 1] : null) ?? result?.video;
  return { file_id: m?.file_id, file_unique_id: m?.file_unique_id };
}
async function rememberFile(assetId: string, botKey: string, f: { file_id?: string; file_unique_id?: string }) {
  if (!f.file_id) return;
  cache?.files.set(`${assetId}:${botKey}`, f.file_id);
  await client().from("tg_asset_files").upsert({ asset_id: assetId, bot_key: botKey, file_id: f.file_id, file_unique_id: f.file_unique_id ?? null }, { onConflict: "asset_id,bot_key" }).then(() => null, () => null);
}
async function forgetFile(assetId: string, botKey: string) {
  cache?.files.delete(`${assetId}:${botKey}`);
  await client().from("tg_asset_files").delete().eq("asset_id", assetId).eq("bot_key", botKey).then(() => null, () => null);
}

export type SendAssetOpts = {
  token: string; botKey: string; profile: ProfileKey; chatId: string | number; asset: VAsset; slot?: string;
  caption?: string; parseMode?: string; replyMarkup?: unknown;
};
export type VisualResult = { ok: boolean; used: boolean; reason?: string; message_id?: number; json?: TgJson; cached?: boolean };

/** Sends one asset: cached file_id first, upload once otherwise. ok=false means "send the text instead". */
export async function sendAsset(o: SendAssetOpts): Promise<VisualResult> {
  const m = sendMethod(o.asset.kind, o.asset.transparent);
  const base = { profile: o.profile, bot_key: o.botKey, chat_id: String(o.chatId), slot: o.slot ?? "", asset_code: o.asset.code, method: m?.method ?? "" };
  if (!m || !o.asset.storage_path) { await log({ ...base, status: "failed", detail: "aset tidak punya file" }); return { ok: false, used: false, reason: "no_file" }; }
  const st = await visualState();
  const markup = o.replyMarkup ? decorateMarkup(o.replyMarkup, await buttonSettings(o.profile)) : undefined;
  const extra: Record<string, unknown> = { ...(markup ? { reply_markup: markup } : {}) };
  if (m.caption && o.caption) { extra.caption = o.caption; if (o.parseMode) extra.parse_mode = o.parseMode; }
  const key = `${o.asset.id}:${o.botKey}`;
  const cachedId = st.files.get(key);
  if (cachedId) {
    const j = await tgJson(o.token, m.method, { chat_id: o.chatId, [m.field]: cachedId, ...extra });
    if (j.ok) { await log({ ...base, status: "sent", detail: "file_id" }); return { ok: true, used: true, message_id: j.result?.message_id, json: j, cached: true }; }
    if (!/file|wrong|invalid/i.test(String(j.description ?? ""))) {
      await log({ ...base, status: "failed", detail: `${j.error_code ?? ""} ${j.description ?? ""}` });
      return { ok: false, used: false, reason: String(j.description ?? "telegram_error"), json: j };
    }
    await forgetFile(o.asset.id, o.botKey); // stale file_id: upload again below
  }
  const dl = await client().storage.from(TG_BUCKET).download(o.asset.storage_path);
  if (dl.error || !dl.data) { await log({ ...base, status: "failed", detail: "file tidak ada di penyimpanan" }); return { ok: false, used: false, reason: "missing_file" }; }
  const ext = o.asset.storage_path.split(".").pop()!.toLowerCase();
  const form = new FormData();
  form.append("chat_id", String(o.chatId));
  for (const [k, v] of Object.entries(extra)) form.append(k, typeof v === "string" ? v : JSON.stringify(v));
  form.append(m.field, new Blob([await dl.data.arrayBuffer()], { type: o.asset.mime || MIME_BY_EXT[ext] || "application/octet-stream" }), `${o.asset.code}.${ext}`);
  const j = await tgForm(o.token, m.method, form);
  if (!j.ok) {
    await log({ ...base, status: "failed", detail: `${j.error_code ?? ""} ${j.description ?? ""}` });
    return { ok: false, used: false, reason: String(j.description ?? "telegram_error"), json: j };
  }
  await rememberFile(o.asset.id, o.botKey, fileOf(j.result));
  await log({ ...base, status: "sent", detail: "unggah pertama" });
  return { ok: true, used: true, message_id: j.result?.message_id, json: j, cached: false };
}

export type SendVisualOpts = Omit<SendAssetOpts, "asset"> & { slot: string; skipCooldown?: boolean };

/** Sends the asset configured for a slot. Headers used as the menu itself pass skipCooldown. */
export async function sendVisual(o: SendVisualOpts): Promise<VisualResult> {
  try {
    const r = await resolveVisual(o.profile, o.slot);
    if (!r.asset) return { ok: false, used: false, reason: r.reason };
    const cd = r.profileRow?.cooldown_seconds ?? 0;
    if (!o.skipCooldown && cd > 0) {
      const { data } = await client().from("tg_visual_log").select("created_at").eq("chat_id", String(o.chatId)).eq("slot", o.slot).eq("status", "sent")
        .order("created_at", { ascending: false }).limit(1).maybeSingle();
      if (!cooldownPassed(data ? new Date(data.created_at).getTime() : null, Date.now(), cd)) return { ok: false, used: false, reason: "cooldown" };
    }
    return await sendAsset({ ...o, asset: r.asset });
  } catch (e) {
    console.error("sendVisual failed", o.slot, e instanceof Error ? e.message : e);
    return { ok: false, used: false, reason: "exception" };
  }
}

/** Swaps the header + caption of an existing photo menu in place. Needs a cached file_id. */
export async function editHeader(o: { token: string; botKey: string; profile: ProfileKey; chatId: string | number; messageId: number; slot: string; caption: string; parseMode?: string; replyMarkup?: unknown }): Promise<VisualResult> {
  const r = await resolveVisual(o.profile, o.slot);
  if (!r.asset || r.asset.kind !== "image") return { ok: false, used: false, reason: r.reason };
  const st = await visualState();
  const fileId = st.files.get(`${r.asset.id}:${o.botKey}`);
  if (!fileId) return { ok: false, used: false, reason: "no_file_id" };
  const markup = o.replyMarkup ? decorateMarkup(o.replyMarkup, await buttonSettings(o.profile)) : undefined;
  const j = await tgJson(o.token, "editMessageMedia", {
    chat_id: o.chatId, message_id: o.messageId,
    media: { type: "photo", media: fileId, caption: o.caption, ...(o.parseMode ? { parse_mode: o.parseMode } : {}) },
    ...(markup ? { reply_markup: markup } : {}),
  });
  if (j.ok || /not modified/i.test(String(j.description ?? ""))) return { ok: true, used: true, message_id: o.messageId, json: j, cached: true };
  return { ok: false, used: false, reason: String(j.description ?? "telegram_error"), json: j };
}

export { isMenuSlot };
