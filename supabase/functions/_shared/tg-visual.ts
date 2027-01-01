// 3D visual assets for Telegram bots without Telegram Premium: header photos, stickers (static,
// animated .tgs, video .webm) and GIFs sent as ordinary media. Pure rules, shared with Vitest.

export const PROFILE_KEYS = ["main", "admin", "notify", "broadcast", "rental"] as const;
export type ProfileKey = typeof PROFILE_KEYS[number];
export const THEMES = ["royal", "emerald", "sunset"] as const;
export type AssetKind = "png" | "image" | "sticker_static" | "sticker_animated" | "sticker_video" | "gif" | "unicode";
export const KIND_LABEL: Record<AssetKind, string> = {
  png: "Ikon 3D (PNG)", image: "Header (JPG)", sticker_static: "Stiker statis (WEBP)", sticker_animated: "Stiker animasi (TGS)",
  sticker_video: "Stiker video (WEBM)", gif: "GIF / MP4", unicode: "Emoji Unicode",
};

/** Menus that can carry a header picture. `header` names the built-in picture. */
export const MENU_SLOTS: Record<string, { label: string; header: string }> = {
  menu_main: { label: "Menu utama", header: "main" }, menu_buyer: { label: "Menu pembeli (belanja & keranjang)", header: "buyer" },
  menu_deposit: { label: "Menu penyetor (deposit)", header: "deposit" }, menu_saldo: { label: "Menu saldo", header: "saldo" },
  menu_product: { label: "Menu produk", header: "product" }, menu_transaction: { label: "Menu transaksi (riwayat)", header: "transaction" },
  menu_payment: { label: "Menu pembayaran", header: "payment" }, menu_admin: { label: "Menu admin (panel owner)", header: "admin" },
  menu_reseller: { label: "Menu reseller & membership", header: "reseller" }, menu_tutorial: { label: "Menu tutorial & bantuan", header: "tutorial" },
  menu_rental: { label: "Menu sewa bot", header: "rental" }, menu_info: { label: "Menu informasi", header: "info" },
  menu_account: { label: "Menu akun & keamanan", header: "account" }, menu_reward: { label: "Menu hadiah & quest", header: "reward" },
  menu_support: { label: "Menu Live CS & tiket", header: "support" }, menu_promo: { label: "Pesan broadcast & promo", header: "promo" },
};
/** Message types that can play an animation before their text. */
export const EVENT_SLOTS: Record<string, { label: string }> = {
  welcome: { label: "Welcome" }, payment_success: { label: "Pembayaran berhasil" }, payment_failed: { label: "Pembayaran gagal" },
  deposit_success: { label: "Deposit berhasil" }, withdraw_success: { label: "Withdraw berhasil" }, order_success: { label: "Pesanan berhasil" },
  loading: { label: "Loading" }, processing: { label: "Diproses" }, notification: { label: "Notifikasi" }, error: { label: "Error" },
  maintenance: { label: "Maintenance" }, promotion: { label: "Promo" },
};
export const isMenuSlot = (slot: string) => slot in MENU_SLOTS;
export const isKnownSlot = (slot: string) => slot in MENU_SLOTS || slot in EVENT_SLOTS;

/** Built-in asset used when the admin picked nothing for a slot. */
export function defaultAssetCode(slot: string, theme: string): string | null {
  if (MENU_SLOTS[slot]) return `header-${MENU_SLOTS[slot].header}-${(THEMES as readonly string[]).includes(theme) ? theme : "royal"}`;
  if (EVENT_SLOTS[slot]) return `anim-${slot}-webm`;
  return null;
}

const CB_EXACT: Record<string, string> = {
  menu: "menu_main", start: "menu_main", fj_menu: "menu_main", fj_verify: "menu_main", belanja: "menu_buyer", cart: "menu_buyer", like: "menu_buyer", voucher: "menu_buyer",
  deposit: "menu_deposit", dep_ewallet: "menu_deposit", saldo: "menu_saldo", paket_aktif: "menu_saldo", produk: "menu_product",
  riwayat: "menu_transaction", dl_hist: "menu_transaction", cart_co: "menu_payment", membership: "menu_reseller", autoclaim: "menu_reseller",
  info_toko: "menu_info", sosmed: "menu_info", sponsor: "menu_info", akun: "menu_account", login: "menu_account", daftar: "menu_account",
  twofa: "menu_account", login_history: "menu_account", pin_status: "menu_account", switch_account: "menu_account",
  quest: "menu_reward", streak: "menu_reward", shop: "menu_reward", roda: "menu_reward", firepass: "menu_reward", game: "menu_reward",
  peringkat: "menu_reward", tiket: "menu_support", tkt_list: "menu_support", cs: "menu_support",
};
/** Header slot of an inline-button press; null = this screen has no header. */
export function slotForCallback(key: string): string | null {
  const k = String(key ?? "");
  if (CB_EXACT[k]) return CB_EXACT[k];
  if (k === "own_panel" || k === "own_stat" || k === "own_prod" || k === "own_user" || k === "own_vch" || k === "own_dep" || k === "own_bc" || k === "own_fj") return "menu_admin";
  if (/^buylist_/.test(k)) return "menu_buyer";
  if (/^buy[cgkm]_|^buysp_/.test(k)) return "menu_payment";
  return null;
}
const CMD: Record<string, string> = {
  "/menu": "menu_main", "/belanja": "menu_buyer", "/beli": "menu_buyer", "/keranjang": "menu_buyer", "/cart": "menu_buyer", "/voucher": "menu_buyer",
  "/suka": "menu_buyer", "/like": "menu_buyer", "/saldo": "menu_saldo", "/saldoin": "menu_saldo", "/paket": "menu_saldo", "/produk": "menu_product",
  "/riwayat": "menu_transaction", "/deposit": "menu_deposit", "/membership": "menu_reseller", "/help": "menu_tutorial", "/bantuan": "menu_tutorial",
  "/info": "menu_info", "/status": "menu_info", "/info_toko": "menu_info", "/sponsor": "menu_info", "/akun": "menu_account", "/login": "menu_account",
  "/daftar": "menu_account", "/quest": "menu_reward", "/streak": "menu_reward", "/shop": "menu_reward", "/roda": "menu_reward", "/firepass": "menu_reward",
  "/game": "menu_reward", "/peringkat": "menu_reward", "/tiket": "menu_support", "/ticket": "menu_support", "/cs": "menu_support", "/owner": "menu_admin",
};
export const slotForCommand = (cmd: string): string | null => CMD[String(cmd ?? "").toLowerCase().split("@")[0]] ?? null;
/** The owner panel uses the admin profile; everything else in the store bot is "main". */
export const profileForKey = (key: string): ProfileKey => (/^own_|^\/owner\b|^\/broadcast\b/.test(String(key ?? "")) ? "admin" : "main");

/** Visible length of Telegram HTML (tags removed, entities count as one character). */
export function visibleLength(html: string): number {
  return String(html ?? "").replace(/<[^>]+>/g, "").replace(/&(amp|lt|gt|quot|#\d+);/g, "x").length;
}
export const CAPTION_MAX = 1024;

/**
 * How a menu gets its header:
 *  caption  - one photo message, the menu text is its caption and the keyboard sits under it
 *  separate - the text is too long for a caption: the photo goes first as its own message (new messages only)
 *  text     - no header (off, or an in-place edit of a long text)
 */
export function headerPlan(o: { hasHeader: boolean; text: string; isEdit: boolean }): "caption" | "separate" | "text" {
  if (!o.hasHeader) return "text";
  if (visibleLength(o.text) <= CAPTION_MAX) return "caption";
  return o.isEdit ? "text" : "separate";
}

export function sendMethod(kind: AssetKind, transparent = false): { method: string; field: string; caption: boolean } | null {
  if (kind === "sticker_static" || kind === "sticker_animated" || kind === "sticker_video") return { method: "sendSticker", field: "sticker", caption: false };
  if (kind === "gif") return { method: "sendAnimation", field: "animation", caption: true };
  if (kind === "image") return { method: "sendPhoto", field: "photo", caption: true };
  // A transparent PNG sent as a photo loses its transparency, so it travels as a file.
  if (kind === "png") return transparent ? { method: "sendDocument", field: "document", caption: true } : { method: "sendPhoto", field: "photo", caption: true };
  return null; // unicode emoji are text, not files
}

/** Animation for a notification, or null when it should stay text only. */
export function eventForNotification(category: string, text: string): string | null {
  const t = String(text ?? "").toLowerCase();
  const bad = /ditolak|gagal|dibatalkan|kedaluwarsa|expired|tidak berhasil/.test(t);
  if (category === "deposit") return bad ? "payment_failed" : /disetujui|berhasil|masuk|approved/.test(t) ? "deposit_success" : "processing";
  if (category === "purchase" || category === "order") return bad ? "payment_failed" : "order_success";
  if (category === "membership") return bad ? null : "payment_success";
  if (category === "flash_sale" || category === "announcement") return "promotion";
  if (category === "balance_change") return /penarikan|withdraw|tarik saldo/.test(t) && !bad ? "withdraw_success" : null;
  if (category === "reward" || category === "quest" || category === "streak" || category === "ticket" || category === "admin_message") return "notification";
  return null; // login alerts and the rest: text only
}

/** Animation for a message the store bot is about to send, read from its first line. */
export function eventForText(text: string): string | null {
  const first = String(text ?? "").replace(/<[^>]+>/g, "").trim().split("\n")[0].toLowerCase();
  if (/^(✅|🎉).*(pembelian berhasil|checkout berhasil|pesanan berhasil|order berhasil)/.test(first)) return "order_success";
  if (/^(✅|🎉).*(pembayaran berhasil|berhasil dibeli|aktif!)/.test(first)) return "payment_success";
  if (/^✅.*deposit terkirim/.test(first)) return "processing";
  if (/^✅.*deposit.*disetujui/.test(first)) return "deposit_success";
  if (/^✅.*(withdraw|penarikan).*berhasil/.test(first)) return "withdraw_success";
  if (/^❌.*(pin salah|saldo tidak cukup|gagal memproses pembelian|gagal beli|gagal membuat deposit|checkout dibatalkan)/.test(first)) return "payment_failed";
  if (/^⚠️ telegram sedang mengalami gangguan/.test(first)) return "error";
  if (/^🛠️ maintenance/.test(first)) return "maintenance";
  return null;
}

export const cooldownPassed = (lastSentMs: number | null, nowMs: number, seconds: number) => lastSentMs == null || seconds <= 0 || nowMs - lastSentMs >= seconds * 1000;

export type VProfile = { key: string; enabled: boolean; headers_enabled: boolean; animations_enabled: boolean; button_colors: boolean; button_icons: boolean; use_shared: boolean; theme: string; cooldown_seconds: number };
export type VAsset = { id: string; code: string; kind: AssetKind; category: string; storage_path: string | null; mime: string; transparent: boolean; is_active: boolean };
export type VSlot = { asset_id: string | null; enabled: boolean };
export type Resolved = { asset: VAsset | null; reason: "ok" | "profile_off" | "headers_off" | "animations_off" | "slot_off" | "no_asset" | "asset_off" | "category_off" | "unknown_slot" };

/** Picks the asset of a slot: the bot's own choice, then the shared choice (if allowed), then the built-in default. */
export function resolveSlot(o: {
  profile: VProfile | undefined; slot: string; own?: VSlot; shared?: VSlot;
  byId: (id: string) => VAsset | undefined; byCode: (code: string) => VAsset | undefined; categoryActive: (key: string) => boolean;
}): Resolved {
  const none = (reason: Resolved["reason"]): Resolved => ({ asset: null, reason });
  if (!isKnownSlot(o.slot)) return none("unknown_slot");
  const p = o.profile;
  if (!p || !p.enabled) return none("profile_off");
  if (isMenuSlot(o.slot) ? !p.headers_enabled : !p.animations_enabled) return none(isMenuSlot(o.slot) ? "headers_off" : "animations_off");
  const row = o.own ?? (p.use_shared ? o.shared : undefined);
  if (row && !row.enabled) return none("slot_off");
  const code = defaultAssetCode(o.slot, p.theme);
  const asset = (row?.asset_id ? o.byId(row.asset_id) : undefined) ?? (code ? o.byCode(code) : undefined);
  if (!asset || !asset.storage_path) return none("no_asset");
  if (!asset.is_active) return none("asset_off");
  if (!o.categoryActive(asset.category)) return none("category_off");
  return { asset, reason: "ok" };
}

const EXT_KIND: Record<string, AssetKind> = { png: "png", jpg: "image", jpeg: "image", webp: "sticker_static", tgs: "sticker_animated", webm: "sticker_video", gif: "gif", mp4: "gif" };
export const kindFromFilename = (name: string): AssetKind | null => EXT_KIND[String(name ?? "").toLowerCase().split(".").pop() ?? ""] ?? null;
export const MIME_BY_EXT: Record<string, string> = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", tgs: "application/x-tgsticker", webm: "video/webm", gif: "image/gif", mp4: "video/mp4" };
const MAX_BYTES: Record<AssetKind, number> = { png: 3_000_000, image: 3_000_000, sticker_static: 512_000, sticker_animated: 64_000, sticker_video: 256_000, gif: 4_000_000, unicode: 0 };

/** Telegram's own limits, checked before a file is stored. Returns an Indonesian message or null. */
export function uploadError(o: { kind: AssetKind | null; bytes: number; width?: number; height?: number }): string | null {
  if (!o.kind || o.kind === "unicode") return "Format file tidak didukung. Pakai PNG, JPG, WEBP, TGS, WEBM, GIF, atau MP4.";
  if (o.bytes <= 0) return "File kosong.";
  if (o.bytes > MAX_BYTES[o.kind]) return `File terlalu besar untuk ${KIND_LABEL[o.kind]} (maks ${Math.round(MAX_BYTES[o.kind] / 1000)} KB).`;
  if ((o.kind === "sticker_static" || o.kind === "sticker_video") && o.width && o.height) {
    if (Math.max(o.width, o.height) !== 512 || Math.min(o.width, o.height) > 512) return "Stiker harus berukuran 512 piksel di sisi terpanjang.";
  }
  return null;
}
export const assetCodeFromName = (name: string) => "up-" + String(name ?? "").toLowerCase().replace(/\.[a-z0-9]+$/, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
