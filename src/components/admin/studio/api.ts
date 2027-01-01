import { supabase } from "@/integrations/supabase/client";

export type Kind = "png" | "image" | "sticker_static" | "sticker_animated" | "sticker_video" | "gif" | "unicode";
export interface Asset {
  id: string; code: string; name: string; category: string; kind: Kind; preview_url: string | null; bytes: number;
  width: number | null; height: number | null; emoji: string; color: string; is_active: boolean; is_builtin: boolean; created_at: string;
}
export interface Profile {
  key: string; name: string; enabled: boolean; headers_enabled: boolean; animations_enabled: boolean; button_colors: boolean;
  button_icons: boolean; use_shared: boolean; theme: string; cooldown_seconds: number;
}
export interface Overview {
  api: { ok: boolean; username: string | null; error: string | null }; owner_set: boolean;
  kinds: { key: Kind; label: string; count: number }[]; total: number;
  categories: { key: string; name: string; emoji: string; is_active: boolean; count: number }[];
  profiles: Profile[]; themes: string[];
  menu_slots: { key: string; label: string }[]; event_slots: { key: string; label: string }[];
  resolved: Record<string, Record<string, { asset_id: string | null; reason: string; custom: boolean; enabled: boolean }>>;
  used_assets: { id: string; code: string; name: string; kind: Kind; preview_url: string | null }[];
  button_icons: { profile: string; label: string; emoji: string }[];
  stats: { sent_24h: number; failed_24h: number; cached_files: number };
}
export interface LogRow { id: number; created_at: string; profile: string; bot_key: string; slot: string; asset_code: string; method: string; status: string; detail: string }

/** Calls the admin-only Telegram function; throws an Indonesian message on failure. */
export async function studio<T = { success: true }>(action: string, body: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await supabase.functions.invoke("telegram-manage", { body: { action, ...body } });
  if (error) {
    let msg = "Tidak bisa menghubungi server. Coba lagi.";
    try { const j = await (error as { context?: Response }).context?.json(); if (j?.error) msg = String(j.error); } catch { /* keep default */ }
    throw new Error(msg);
  }
  if (data?.error) throw new Error(String(data.error));
  return data as T;
}

export const PROFILE_LABEL: Record<string, string> = {
  shared: "Koleksi bersama", main: "Bot utama, toko & pembayaran", admin: "Bot admin", notify: "Bot notifikasi", broadcast: "Bot broadcast", rental: "Bot sewaan",
};
export const THEME_LABEL: Record<string, string> = { royal: "Royal (ungu)", emerald: "Emerald (hijau)", sunset: "Sunset (jingga)" };
export const KIND_SHORT: Record<Kind, string> = {
  png: "Ikon 3D", image: "Header", sticker_static: "Stiker", sticker_animated: "Stiker animasi", sticker_video: "Stiker video", gif: "GIF", unicode: "Emoji",
};
export const formatBytes = (n: number) => (n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1000))} KB`);

const readDataUrl = (file: Blob) => new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = () => rej(new Error("File tidak terbaca.")); r.readAsDataURL(file); });

/** Reads a file for upload: base64 data, pixel size and a small WEBP preview when the browser can draw it. */
export async function readUpload(file: File): Promise<{ data: string; width?: number; height?: number; preview?: string }> {
  const data = await readDataUrl(file);
  const ext = file.name.toLowerCase().split(".").pop() ?? "";
  const draw = (src: CanvasImageSource, w: number, h: number) => {
    const s = Math.min(1, 256 / Math.max(w, h));
    const c = document.createElement("canvas"); c.width = Math.round(w * s); c.height = Math.round(h * s);
    c.getContext("2d")?.drawImage(src, 0, 0, c.width, c.height);
    return c.toDataURL("image/webp", 0.8);
  };
  try {
    if (["png", "jpg", "jpeg", "webp", "gif"].includes(ext)) {
      const img = new Image();
      await new Promise<void>((ok, no) => { img.onload = () => ok(); img.onerror = () => no(new Error("gambar")); img.src = data; });
      return { data, width: img.naturalWidth, height: img.naturalHeight, preview: draw(img, img.naturalWidth, img.naturalHeight) };
    }
    if (["webm", "mp4"].includes(ext)) {
      const v = document.createElement("video"); v.muted = true; v.src = URL.createObjectURL(file);
      await new Promise<void>((ok, no) => { v.onloadeddata = () => ok(); v.onerror = () => no(new Error("video")); });
      const out = { data, width: v.videoWidth, height: v.videoHeight, preview: draw(v, v.videoWidth, v.videoHeight) };
      URL.revokeObjectURL(v.src);
      return out;
    }
  } catch { /* no preview: the file itself is still uploaded */ }
  return { data };
}
