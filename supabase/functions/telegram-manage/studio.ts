// Admin actions for "3D Emoji & Animation Studio": asset library, per-bot profiles, menu/message
// mapping, button icons, test sends and logs. The caller is already verified as admin.
import { isSingleEmoji, labelKey } from "../_shared/tg-emoji.ts";
import {
  EVENT_SLOTS, MENU_SLOTS, PROFILE_KEYS, THEMES, KIND_LABEL, assetCodeFromName, defaultAssetCode, isKnownSlot, kindFromFilename,
  uploadError, MIME_BY_EXT, type AssetKind, type ProfileKey, type VAsset,
} from "../_shared/tg-visual.ts";
import { TG_BUCKET, resetVisualCache, resolveVisual, sendAsset, sendVisual, visualState } from "../_shared/tg-visual-store.ts";

// deno-lint-ignore no-explicit-any
type Ctx = { admin: any; cfg: any; json: (body: unknown, status?: number) => Response; tgApi: (token: string, method: string, payload: unknown) => Promise<any> };
const KINDS = Object.keys(KIND_LABEL) as AssetKind[];
const PAGE = 48;
const ALL_PROFILES = ["shared", ...PROFILE_KEYS];

function b64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64.replace(/^data:[^,]+,/, ""));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
async function sha256(bytes: Uint8Array): Promise<string> {
  const d = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
// deno-lint-ignore no-explicit-any
async function withPreviews(admin: any, rows: any[]) {
  const paths = rows.map((r) => r.preview_path).filter(Boolean);
  const map: Record<string, string> = {};
  if (paths.length) {
    const { data } = await admin.storage.from(TG_BUCKET).createSignedUrls(paths, 3600);
    for (const s of data ?? []) if (s.signedUrl && s.path) map[s.path] = s.signedUrl;
  }
  return rows.map((r) => ({ ...r, preview_url: r.preview_path ? map[r.preview_path] ?? null : null }));
}

export async function handleStudio(action: string, body: Record<string, unknown>, c: Ctx): Promise<Response | null> {
  const { admin, cfg, json } = c;
  if (!action.startsWith("studio_")) return null;

  if (action === "studio_get") {
    const count = (q: any) => q.then((r: any) => r.count ?? 0);
    const since = new Date(Date.now() - 86400_000).toISOString();
    const [cats, profiles, slots, icons, kindCounts, catCounts, sent, failed, cached, me] = await Promise.all([
      admin.from("tg_asset_categories").select("*").order("sort"),
      admin.from("tg_visual_profiles").select("*").order("sort"),
      admin.from("tg_visual_slots").select("profile, slot, asset_id, enabled").limit(1000),
      admin.from("tg_button_icons").select("profile, label, emoji").order("label").limit(1000),
      Promise.all(KINDS.map((k) => count(admin.from("tg_assets").select("id", { count: "exact", head: true }).eq("kind", k)))),
      admin.from("tg_assets").select("category").limit(1).then(() => null),
      count(admin.from("tg_visual_log").select("id", { count: "exact", head: true }).eq("status", "sent").gte("created_at", since)),
      count(admin.from("tg_visual_log").select("id", { count: "exact", head: true }).eq("status", "failed").gte("created_at", since)),
      count(admin.from("tg_asset_files").select("asset_id", { count: "exact", head: true })),
      cfg?.bot_token ? c.tgApi(cfg.bot_token, "getMe", {}) : Promise.resolve({ ok: false, description: "Bot belum dikonfigurasi" }),
    ]);
    void catCounts;
    const catRows = await Promise.all((cats.data ?? []).map(async (k: any) => ({
      ...k, count: await count(admin.from("tg_assets").select("id", { count: "exact", head: true }).eq("category", k.key)),
    })));
    // Resolved asset per profile and slot (what the bot will really send).
    await visualState(true);
    const slotKeys = [...Object.keys(MENU_SLOTS), ...Object.keys(EVENT_SLOTS)];
    const ids = new Set<string>();
    const resolved: Record<string, Record<string, { asset_id: string | null; reason: string; custom: boolean; enabled: boolean }>> = {};
    for (const p of PROFILE_KEYS) {
      resolved[p] = {};
      for (const s of slotKeys) {
        const r = await resolveVisual(p, s);
        const own = (slots.data ?? []).find((x: any) => x.profile === p && x.slot === s);
        const shared = (slots.data ?? []).find((x: any) => x.profile === "shared" && x.slot === s);
        if (r.asset) ids.add(r.asset.id);
        resolved[p][s] = { asset_id: r.asset?.id ?? null, reason: r.reason, custom: !!(own?.asset_id || shared?.asset_id), enabled: (own ?? shared)?.enabled !== false };
      }
    }
    const { data: used } = ids.size ? await admin.from("tg_assets").select("id, code, name, kind, preview_path").in("id", [...ids]) : { data: [] };
    return json({
      api: { ok: !!me?.ok, username: me?.result?.username ?? null, error: me?.ok ? null : String(me?.description ?? "Telegram tidak merespons") },
      owner_set: !!cfg?.owner_id,
      kinds: KINDS.map((k, i) => ({ key: k, label: KIND_LABEL[k], count: kindCounts[i] })),
      total: kindCounts.reduce((a: number, b: number) => a + b, 0),
      categories: catRows, profiles: profiles.data ?? [], themes: THEMES,
      menu_slots: Object.entries(MENU_SLOTS).map(([key, v]) => ({ key, label: v.label })),
      event_slots: Object.entries(EVENT_SLOTS).map(([key, v]) => ({ key, label: v.label })),
      resolved, used_assets: await withPreviews(admin, used ?? []),
      button_icons: icons.data ?? [], stats: { sent_24h: sent, failed_24h: failed, cached_files: cached },
    });
  }

  if (action === "studio_assets") {
    const page = Math.max(0, Math.min(500, Number(body.page) || 0));
    let q = admin.from("tg_assets").select("id, code, name, category, kind, preview_path, bytes, width, height, emoji, color, is_active, is_builtin, created_at, usage_note", { count: "exact" });
    if (KINDS.includes(body.kind as AssetKind)) q = q.eq("kind", body.kind);
    if (Array.isArray(body.kinds)) q = q.in("kind", (body.kinds as string[]).filter((k) => KINDS.includes(k as AssetKind)));
    if (typeof body.category === "string" && body.category) q = q.eq("category", body.category);
    const term = String(body.q ?? "").trim().replace(/[%,()]/g, " ").slice(0, 40);
    if (term) q = q.or(`name.ilike.%${term}%,code.ilike.%${term}%,emoji.eq.${term}`);
    const { data, count, error } = await q.order("category").order("code").range(page * PAGE, page * PAGE + PAGE - 1);
    if (error) return json({ error: "Koleksi gagal dimuat." }, 500);
    return json({ items: await withPreviews(admin, data ?? []), total: count ?? 0, page, page_size: PAGE });
  }

  if (action === "studio_asset_url") {
    const { data: a } = await admin.from("tg_assets").select("storage_path").eq("id", String(body.id || "")).maybeSingle();
    if (!a?.storage_path) return json({ error: "Aset tidak punya file." }, 404);
    const { data } = await admin.storage.from(TG_BUCKET).createSignedUrl(a.storage_path, 600);
    return json({ url: data?.signedUrl ?? null });
  }

  if (action === "studio_upload") {
    const filename = String(body.filename || "").slice(0, 120);
    const ext = filename.toLowerCase().split(".").pop() || "";
    const builtin = body.builtin === true;
    const kind = (builtin && KINDS.includes(body.kind as AssetKind) ? body.kind : kindFromFilename(filename)) as AssetKind | null;
    let bytes: Uint8Array;
    try { bytes = b64ToBytes(String(body.data || "")); } catch { return json({ error: "File tidak terbaca." }, 400); }
    const err = uploadError({ kind, bytes: bytes.length, width: Number(body.width) || undefined, height: Number(body.height) || undefined });
    if (err) return json({ error: err }, 400);
    const name = String(body.name || filename.replace(/\.[^.]+$/, "")).trim().slice(0, 60);
    if (!name) return json({ error: "Nama aset wajib diisi." }, 400);
    const category = String(body.category || "custom");
    const { data: cat } = await admin.from("tg_asset_categories").select("key").eq("key", category).maybeSingle();
    if (!cat) return json({ error: "Kategori tidak dikenal." }, 400);
    const hash = await sha256(bytes);
    const replaceId = typeof body.replace_id === "string" ? body.replace_id : "";
    const { data: dup } = await admin.from("tg_assets").select("id, name").eq("content_hash", hash).limit(1).maybeSingle();
    if (dup && dup.id !== replaceId && !builtin) return json({ error: `File yang sama sudah ada di koleksi: ${dup.name}.` }, 409);

    let code = builtin && typeof body.code === "string" ? body.code : assetCodeFromName(name) || "up";
    let current: any = null;
    if (replaceId) {
      current = (await admin.from("tg_assets").select("*").eq("id", replaceId).maybeSingle()).data;
      if (!current) return json({ error: "Aset yang mau diganti tidak ditemukan." }, 404);
      if (current.kind !== kind) return json({ error: `Pengganti harus berjenis sama: ${KIND_LABEL[current.kind as AssetKind]}.` }, 400);
      code = current.code;
    } else if (builtin) {
      current = (await admin.from("tg_assets").select("*").eq("code", code).maybeSingle()).data;
      if (current && current.content_hash === hash) return json({ success: true, id: current.id, unchanged: true });
    } else {
      const { data: taken } = await admin.from("tg_assets").select("id").eq("code", code).maybeSingle();
      if (taken) code = `${code}-${hash.slice(0, 6)}`;
    }
    const folder = builtin && typeof body.folder === "string" ? body.folder.replace(/[^a-z0-9_-]/g, "") : "custom";
    const path = `${folder}/${code}-${hash.slice(0, 8)}.${ext}`;
    const up = await admin.storage.from(TG_BUCKET).upload(path, bytes, { contentType: MIME_BY_EXT[ext] || "application/octet-stream", upsert: true });
    if (up.error) return json({ error: "File gagal disimpan. Coba lagi." }, 500);
    let previewPath: string | null = ["png", "image", "sticker_static"].includes(kind!) ? path : null;
    if (typeof body.preview === "string" && body.preview) {
      try {
        const pv = b64ToBytes(body.preview);
        if (pv.length > 0 && pv.length < 400_000) {
          const pp = `thumb/${code}-${hash.slice(0, 8)}.webp`;
          const r = await admin.storage.from(TG_BUCKET).upload(pp, pv, { contentType: "image/webp", upsert: true });
          if (!r.error) previewPath = pp;
        }
      } catch { /* preview is optional */ }
    }
    const row = {
      code, name, category, kind, storage_path: path, preview_path: previewPath, mime: MIME_BY_EXT[ext] || "", bytes: bytes.length,
      width: Number(body.width) || null, height: Number(body.height) || null, content_hash: hash,
      emoji: String(body.emoji || current?.emoji || "").slice(0, 16), color: String(body.color || current?.color || "").slice(0, 20),
      design: String(body.design || current?.design || "").slice(0, 60), transparent: body.transparent === true || (kind === "png" && body.transparent !== false && !builtin ? true : !!current?.transparent && body.transparent !== false),
      usage_note: String(body.usage_note || current?.usage_note || "").slice(0, 200), is_builtin: builtin || !!current?.is_builtin,
    };
    let id = current?.id as string | undefined;
    if (current) {
      const { error } = await admin.from("tg_assets").update(row).eq("id", current.id);
      if (error) return json({ error: "Aset gagal diperbarui." }, 500);
      await admin.from("tg_asset_files").delete().eq("asset_id", current.id); // new file: Telegram must receive it again
      const old = [current.storage_path, current.preview_path].filter((p: string) => p && p !== path && p !== previewPath);
      if (old.length) await admin.storage.from(TG_BUCKET).remove(old);
    } else {
      const { data, error } = await admin.from("tg_assets").insert(row).select("id").single();
      if (error) return json({ error: "Aset gagal disimpan." }, 500);
      id = data.id;
    }
    resetVisualCache();
    return json({ success: true, id, code, kind });
  }

  if (action === "studio_unicode") {
    const emoji = String(body.emoji || "").trim();
    const name = String(body.name || "").trim().slice(0, 60);
    if (!isSingleEmoji(emoji)) return json({ error: "Isi satu emoji saja." }, 400);
    if (!name) return json({ error: "Nama emoji wajib diisi." }, 400);
    const code = "u-" + [...emoji].map((ch) => ch.codePointAt(0)!.toString(16)).join("-");
    const { error } = await admin.from("tg_assets").upsert({ code, name, category: String(body.category || "custom"), kind: "unicode", emoji, is_builtin: body.builtin === true }, { onConflict: "code" });
    if (error) return json({ error: "Emoji gagal disimpan (kategori tidak dikenal?)." }, 400);
    return json({ success: true });
  }

  if (action === "studio_asset_update") {
    const patch: Record<string, unknown> = {};
    if (typeof body.name === "string" && body.name.trim()) patch.name = body.name.trim().slice(0, 60);
    if (typeof body.category === "string") patch.category = body.category;
    if (typeof body.is_active === "boolean") patch.is_active = body.is_active;
    if (typeof body.usage_note === "string") patch.usage_note = body.usage_note.slice(0, 200);
    if (!Object.keys(patch).length) return json({ error: "Tidak ada perubahan." }, 400);
    const { error } = await admin.from("tg_assets").update(patch).eq("id", String(body.id || ""));
    if (error) return json({ error: "Aset gagal diperbarui." }, 400);
    resetVisualCache();
    return json({ success: true });
  }

  if (action === "studio_asset_delete") {
    const { data: a } = await admin.from("tg_assets").select("id, storage_path, preview_path").eq("id", String(body.id || "")).maybeSingle();
    if (!a) return json({ error: "Aset tidak ditemukan." }, 404);
    const { error } = await admin.from("tg_assets").delete().eq("id", a.id);
    if (error) return json({ error: "Aset gagal dihapus." }, 500);
    const files = [...new Set([a.storage_path, a.preview_path].filter(Boolean))];
    if (files.length) await admin.storage.from(TG_BUCKET).remove(files);
    resetVisualCache();
    return json({ success: true });
  }

  if (action === "studio_category") {
    const { error } = await admin.from("tg_asset_categories").update({ is_active: body.is_active !== false }).eq("key", String(body.key || ""));
    if (error) return json({ error: "Kategori gagal diubah." }, 400);
    resetVisualCache();
    return json({ success: true });
  }

  if (action === "studio_profile") {
    const key = String(body.key || "");
    if (!ALL_PROFILES.includes(key)) return json({ error: "Bot tidak dikenal." }, 400);
    const patch: Record<string, unknown> = {};
    for (const f of ["enabled", "headers_enabled", "animations_enabled", "button_colors", "button_icons", "use_shared"]) if (typeof body[f] === "boolean") patch[f] = body[f];
    if (typeof body.theme === "string") { if (!(THEMES as readonly string[]).includes(body.theme)) return json({ error: "Tema tidak dikenal." }, 400); patch.theme = body.theme; }
    if (body.cooldown_seconds !== undefined) {
      const n = Math.round(Number(body.cooldown_seconds));
      if (!Number.isFinite(n) || n < 0 || n > 86400) return json({ error: "Jeda harus 0 sampai 86400 detik." }, 400);
      patch.cooldown_seconds = n;
    }
    if (!Object.keys(patch).length) return json({ error: "Tidak ada perubahan." }, 400);
    const { error } = await admin.from("tg_visual_profiles").update(patch).eq("key", key);
    if (error) return json({ error: "Pengaturan gagal disimpan." }, 500);
    resetVisualCache();
    return json({ success: true });
  }

  if (action === "studio_slot") {
    const profile = String(body.profile || ""), slot = String(body.slot || "");
    if (!ALL_PROFILES.includes(profile) || !isKnownSlot(slot)) return json({ error: "Menu atau bot tidak dikenal." }, 400);
    if (body.reset === true) {
      await admin.from("tg_visual_slots").delete().eq("profile", profile).eq("slot", slot);
    } else {
      const assetId = typeof body.asset_id === "string" && body.asset_id ? body.asset_id : null;
      if (assetId) {
        const { data: a } = await admin.from("tg_assets").select("kind").eq("id", assetId).maybeSingle();
        if (!a) return json({ error: "Aset tidak ditemukan." }, 404);
        const menu = slot in MENU_SLOTS;
        if (menu && a.kind !== "image") return json({ error: "Header menu harus memakai gambar header (JPG)." }, 400);
        if (!menu && !["sticker_static", "sticker_animated", "sticker_video", "gif"].includes(a.kind)) return json({ error: "Animasi pesan harus stiker atau GIF." }, 400);
      }
      const { error } = await admin.from("tg_visual_slots").upsert({ profile, slot, asset_id: assetId, enabled: body.enabled !== false, updated_at: new Date().toISOString() }, { onConflict: "profile,slot" });
      if (error) return json({ error: "Pemetaan gagal disimpan." }, 500);
    }
    resetVisualCache();
    return json({ success: true });
  }

  if (action === "studio_button_icon") {
    const profile = String(body.profile || "shared");
    const label = labelKey(String(body.label || ""));
    const emoji = String(body.emoji || "").trim();
    if (!ALL_PROFILES.includes(profile) || !label) return json({ error: "Isi nama tombol, contoh: Saldo." }, 400);
    if (!emoji) await admin.from("tg_button_icons").delete().eq("profile", profile).eq("label", label);
    else {
      if (!isSingleEmoji(emoji)) return json({ error: "Ikon tombol harus satu emoji biasa." }, 400);
      const { error } = await admin.from("tg_button_icons").upsert({ profile, label, emoji, updated_at: new Date().toISOString() }, { onConflict: "profile,label" });
      if (error) return json({ error: "Ikon tombol gagal disimpan." }, 500);
    }
    resetVisualCache();
    return json({ success: true, label });
  }

  if (action === "studio_test") {
    if (!cfg?.bot_token || !cfg.owner_id) return json({ error: "Isi token bot dan ID owner dulu." }, 400);
    const profile = (PROFILE_KEYS as readonly string[]).includes(String(body.profile)) ? body.profile as ProfileKey : "main";
    const buttons = { inline_keyboard: [
      [{ text: "🛒 Pembeli", callback_data: "belanja" }, { text: "💰 Saldo", callback_data: "saldo" }],
      [{ text: "✅ Konfirmasi", callback_data: "menu" }, { text: "❌ Batal", callback_data: "batal" }],
      [{ text: "🏠 Menu Utama", callback_data: "menu" }],
    ] };
    const fail = (r: { reason?: string }) => json({ error: /blocked|initiate|chat not found/i.test(r.reason ?? "") ? "Owner belum /start bot atau memblokir bot." : `Telegram menolak: ${r.reason ?? "tidak diketahui"}` }, 400);
    if (body.buttons === true) {
      const r = await c.tgApi(cfg.bot_token, "sendMessage", { chat_id: cfg.owner_id, parse_mode: "HTML", text: "🎨 <b>Tes Tombol</b>\n\nBiru = menu, hijau = konfirmasi, merah = batal. Ikon tombol memakai emoji biasa.", reply_markup: buttons });
      return r.ok ? json({ success: true, method: "sendMessage" }) : fail({ reason: r.description });
    }
    if (typeof body.slot === "string" && body.slot) {
      const r = await sendVisual({ token: cfg.bot_token, botKey: "store", profile, chatId: cfg.owner_id, slot: body.slot, skipCooldown: true,
        caption: body.slot in MENU_SLOTS ? `🧪 <b>Tes header</b>: ${MENU_SLOTS[body.slot].label}` : undefined, parseMode: "HTML", replyMarkup: body.slot in MENU_SLOTS ? buttons : undefined });
      if (!r.ok) return r.json ? fail(r) : json({ error: ({ profile_off: "Bot ini sedang dimatikan di pengaturan.", headers_off: "Header untuk bot ini dimatikan.", animations_off: "Animasi untuk bot ini dimatikan.", slot_off: "Menu ini dimatikan.", no_asset: "Belum ada aset untuk menu ini.", asset_off: "Asetnya sedang nonaktif.", category_off: "Kategori asetnya sedang nonaktif." } as Record<string, string>)[r.reason ?? ""] ?? "Gagal mengirim." }, 400);
      return json({ success: true, cached: r.cached, default_code: defaultAssetCode(body.slot, "royal") });
    }
    const { data: a } = await admin.from("tg_assets").select("id, code, name, kind, category, storage_path, mime, transparent, is_active, emoji").eq("id", String(body.asset_id || "")).maybeSingle();
    if (!a) return json({ error: "Aset tidak ditemukan." }, 404);
    if (a.kind === "unicode") {
      const r = await c.tgApi(cfg.bot_token, "sendMessage", { chat_id: cfg.owner_id, text: `${a.emoji} ${a.name}\n\nIni emoji biasa (Unicode), tampil di semua akun.` });
      return r.ok ? json({ success: true, method: "sendMessage" }) : fail({ reason: r.description });
    }
    const r = await sendAsset({ token: cfg.bot_token, botKey: "store", profile, chatId: cfg.owner_id, asset: a as VAsset, slot: "test", caption: `🧪 Tes aset: ${a.name}` });
    return r.ok ? json({ success: true, cached: r.cached, kind: a.kind }) : fail(r);
  }

  if (action === "studio_log") {
    let q = admin.from("tg_visual_log").select("id, created_at, profile, bot_key, slot, asset_code, method, status, detail").order("created_at", { ascending: false }).limit(60);
    if (body.errors === true) q = q.eq("status", "failed");
    const { data, error } = await q;
    if (error) return json({ error: "Riwayat gagal dimuat." }, 500);
    return json({ items: data ?? [] });
  }

  return json({ error: "Aksi tidak dikenal" }, 400);
}
