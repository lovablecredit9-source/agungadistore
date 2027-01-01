import { describe, expect, it } from "vitest";
import {
  CAPTION_MAX, EVENT_SLOTS, MENU_SLOTS, cooldownPassed, defaultAssetCode, eventForNotification, eventForText, headerPlan, kindFromFilename,
  profileForKey, resolveSlot, sendMethod, slotForCallback, slotForCommand, uploadError, visibleLength, type VAsset, type VProfile,
} from "../../supabase/functions/_shared/tg-visual";

const profile = (p: Partial<VProfile> = {}): VProfile => ({ key: "main", enabled: true, headers_enabled: true, animations_enabled: true, button_colors: true, button_icons: true, use_shared: true, theme: "royal", cooldown_seconds: 45, ...p });
const asset = (a: Partial<VAsset>): VAsset => ({ id: "a1", code: "x", kind: "image", category: "header", storage_path: "header/x.jpg", mime: "image/jpeg", transparent: false, is_active: true, ...a });
const lib = [asset({ id: "h1", code: "header-saldo-royal" }), asset({ id: "h2", code: "header-saldo-emerald" }), asset({ id: "w1", code: "anim-welcome-webm", kind: "sticker_video", category: "animation" }), asset({ id: "c1", code: "up-custom" })];
const resolve = (o: Partial<Parameters<typeof resolveSlot>[0]>) => resolveSlot({
  profile: profile(), slot: "menu_saldo", byId: (id) => lib.find((a) => a.id === id), byCode: (c) => lib.find((a) => a.code === c), categoryActive: () => true, ...o,
});

describe("Telegram visuals that need no Telegram Premium", () => {
  it("covers the 12 requested menus and the 12 requested animations", () => {
    for (const m of ["main", "buyer", "deposit", "saldo", "product", "transaction", "payment", "admin", "reseller", "tutorial", "rental", "info"]) expect(MENU_SLOTS[`menu_${m}`]).toBeTruthy();
    expect(Object.keys(EVENT_SLOTS)).toEqual(["welcome", "payment_success", "payment_failed", "deposit_success", "withdraw_success", "order_success", "loading", "processing", "notification", "error", "maintenance", "promotion"]);
  });

  it("maps buttons and commands to their menu header", () => {
    expect(slotForCallback("saldo")).toBe("menu_saldo");
    expect(slotForCallback("produk")).toBe("menu_product");
    expect(slotForCallback("cart_co")).toBe("menu_payment");
    expect(slotForCallback("own_panel")).toBe("menu_admin");
    expect(slotForCallback("pq_add_123")).toBeNull();
    expect(slotForCommand("/saldo")).toBe("menu_saldo");
    expect(slotForCommand("/help@AgungBot")).toBe("menu_tutorial");
    expect(slotForCommand("/start")).toBeNull();
    expect(profileForKey("own_stat")).toBe("admin");
    expect(profileForKey("saldo")).toBe("main");
  });

  it("puts the menu under the header only when the text fits a caption", () => {
    expect(headerPlan({ hasHeader: true, text: "<b>Saldo</b>", isEdit: true })).toBe("caption");
    expect(headerPlan({ hasHeader: true, text: "x".repeat(CAPTION_MAX + 1), isEdit: false })).toBe("separate");
    expect(headerPlan({ hasHeader: true, text: "x".repeat(CAPTION_MAX + 1), isEdit: true })).toBe("text");
    expect(headerPlan({ hasHeader: false, text: "x", isEdit: false })).toBe("text");
    expect(visibleLength("<b>a &amp; b</b>")).toBe(5);
  });

  it("sends each kind with the Bot API method every account can receive", () => {
    expect(sendMethod("sticker_static")?.method).toBe("sendSticker");
    expect(sendMethod("sticker_animated")?.method).toBe("sendSticker");
    expect(sendMethod("sticker_video")?.method).toBe("sendSticker");
    expect(sendMethod("gif")?.method).toBe("sendAnimation");
    expect(sendMethod("image")?.method).toBe("sendPhoto");
    expect(sendMethod("png", true)?.method).toBe("sendDocument");
    expect(sendMethod("unicode")).toBeNull();
  });

  it("picks the bot's own asset, then the shared one, then the built-in by theme", () => {
    expect(resolve({}).asset?.code).toBe("header-saldo-royal");
    expect(resolve({ profile: profile({ theme: "emerald" }) }).asset?.code).toBe("header-saldo-emerald");
    expect(resolve({ shared: { asset_id: "c1", enabled: true } }).asset?.code).toBe("up-custom");
    expect(resolve({ shared: { asset_id: "c1", enabled: true }, profile: profile({ use_shared: false }) }).asset?.code).toBe("header-saldo-royal");
    expect(resolve({ own: { asset_id: null, enabled: false }, shared: { asset_id: "c1", enabled: true } }).reason).toBe("slot_off");
    expect(defaultAssetCode("welcome", "royal")).toBe("anim-welcome-webm");
  });

  it("respects every off switch and falls back to text", () => {
    expect(resolve({ profile: profile({ enabled: false }) }).reason).toBe("profile_off");
    expect(resolve({ profile: profile({ headers_enabled: false }) }).reason).toBe("headers_off");
    expect(resolve({ slot: "welcome", profile: profile({ animations_enabled: false }) }).reason).toBe("animations_off");
    expect(resolve({ categoryActive: () => false }).reason).toBe("category_off");
    expect(resolve({ slot: "menu_buyer" }).reason).toBe("no_asset");
    expect(resolve({ slot: "bogus" }).reason).toBe("unknown_slot");
  });

  it("chooses an animation from the message the bot is about to send", () => {
    expect(eventForText("✅ <b>Pembelian Berhasil!</b>\n\n...")).toBe("order_success");
    expect(eventForText("✅ <b>Premium Quest Aktif!</b>")).toBe("payment_success");
    expect(eventForText("✅ <b>Deposit Terkirim!</b>")).toBe("processing");
    expect(eventForText("❌ PIN salah. Ketik ulang, atau /batal:")).toBe("payment_failed");
    expect(eventForText("❌ <b>Saldo tidak cukup</b>")).toBe("payment_failed");
    expect(eventForText("🛠️ <b>Maintenance</b>\n\nSebentar ya")).toBe("maintenance");
    expect(eventForText("💰 <b>Saldo</b>")).toBeNull();
  });

  it("chooses an animation for notifications and keeps login alerts text only", () => {
    expect(eventForNotification("deposit", "Deposit Rp10.000 disetujui")).toBe("deposit_success");
    expect(eventForNotification("deposit", "Deposit kamu ditolak")).toBe("payment_failed");
    expect(eventForNotification("purchase", "Pembelian berhasil")).toBe("order_success");
    expect(eventForNotification("flash_sale", "Flash sale dimulai")).toBe("promotion");
    expect(eventForNotification("login", "Login baru terdeteksi")).toBeNull();
  });

  it("limits how often an animation repeats", () => {
    expect(cooldownPassed(null, 1000, 45)).toBe(true);
    expect(cooldownPassed(0, 44_000, 45)).toBe(false);
    expect(cooldownPassed(0, 45_000, 45)).toBe(true);
    expect(cooldownPassed(0, 1, 0)).toBe(true);
  });

  it("checks Telegram's file limits before an upload is stored", () => {
    expect(kindFromFilename("koin.TGS")).toBe("sticker_animated");
    expect(kindFromFilename("a.exe")).toBeNull();
    expect(uploadError({ kind: "sticker_animated", bytes: 64_001 })).toMatch(/terlalu besar/);
    expect(uploadError({ kind: "sticker_video", bytes: 200_000, width: 512, height: 512 })).toBeNull();
    expect(uploadError({ kind: "sticker_static", bytes: 50_000, width: 300, height: 300 })).toMatch(/512/);
    expect(uploadError({ kind: null, bytes: 10 })).toMatch(/tidak didukung/);
  });
});
