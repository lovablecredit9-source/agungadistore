import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  buttonStyle, decorateForm, decorateMarkup, decoratePayload, defaultButtonEmoji, isDecorationError, isSingleEmoji, labelKey, splitLeadingEmoji,
} from "../../supabase/functions/_shared/tg-emoji";

const ON = { colors: true, icons: true };

describe("Telegram buttons without Telegram Premium", () => {
  it("colours: blue for menus, green for pay/confirm, red for cancel/delete, none for back", () => {
    expect(buttonStyle("🛒 Produk")).toBe("primary");
    expect(buttonStyle("✅ Konfirmasi")).toBe("success");
    expect(buttonStyle("💳 Bayar Sekarang")).toBe("success");
    expect(buttonStyle("❌ Batal")).toBe("danger");
    expect(buttonStyle("🗑️ Hapus")).toBe("danger");
    expect(buttonStyle("🏠 Menu Utama")).toBeUndefined();
  });

  it("keeps callback_data and existing Unicode icons, and adds only style", () => {
    const kb = { inline_keyboard: [[{ text: "💰 Saldo", callback_data: "saldo" }, { text: "❌ Batal", callback_data: "batal" }]] };
    const out = decorateMarkup(kb, ON);
    expect(out.inline_keyboard[0][0]).toEqual({ text: "💰 Saldo", callback_data: "saldo", style: "primary" });
    expect(out.inline_keyboard[0][1]).toEqual({ text: "❌ Batal", callback_data: "batal", style: "danger" });
    expect(kb.inline_keyboard[0][0]).toEqual({ text: "💰 Saldo", callback_data: "saldo" }); // shared constants untouched
  });

  it("gives an icon-less button a Unicode emoji and leaves dividers alone", () => {
    const out = decorateMarkup({ inline_keyboard: [[{ text: "Saldo", callback_data: "saldo" }, { text: "━━ BELANJA ━━", callback_data: "noop" }]] }, ON);
    expect(out.inline_keyboard[0][0].text).toBe("💰 Saldo");
    expect(out.inline_keyboard[0][1]).toEqual({ text: "━━ BELANJA ━━", callback_data: "noop" });
    expect(defaultButtonEmoji("Pembayaran")).toBe("💳");
    expect(defaultButtonEmoji("Tutorial")).toBe("🎓");
    expect(defaultButtonEmoji("1 / 3")).toBeUndefined();
  });

  it("an admin override replaces the icon of the named button only", () => {
    const out = decorateMarkup({ inline_keyboard: [[{ text: "💰 Saldo", callback_data: "saldo" }, { text: "🛒 Produk", callback_data: "produk" }]] }, { ...ON, overrides: { saldo: "👛" } });
    expect(out.inline_keyboard[0][0].text).toBe("👛 Saldo");
    expect(out.inline_keyboard[0][1].text).toBe("🛒 Produk");
    expect(labelKey("🔄 Ganti Akun (2/5)")).toBe("ganti akun");
  });

  it("never sends premium custom emoji: no icon_custom_emoji_id and the text is left as written", () => {
    const p = decoratePayload("sendMessage", { chat_id: 1, text: "💰 <b>Saldo</b>", parse_mode: "HTML", reply_markup: { inline_keyboard: [[{ text: "💰 Saldo", callback_data: "saldo", icon_custom_emoji_id: "123" }]] } }, ON);
    expect(p.payload.text).toBe("💰 <b>Saldo</b>");
    expect(JSON.stringify(p.payload)).not.toMatch(/custom_emoji|tg-emoji/);
    for (const f of ["tg-emoji.ts", "tg-emoji-store.ts", "tg-visual.ts", "tg-visual-store.ts", "telegram.ts"]) {
      const src = readFileSync(`supabase/functions/_shared/${f}`, "utf8").replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "");
      expect(src.replace("delete out.icon_custom_emoji_id", "")).not.toMatch(/custom_emoji_id|<tg-emoji|getCustomEmojiStickers/);
    }
  });

  it("switches colours and icons off per bot", () => {
    const kb = { inline_keyboard: [[{ text: "Saldo", callback_data: "saldo" }]] };
    expect(decoratePayload("sendMessage", { text: "x", reply_markup: kb }, { colors: false, icons: false }).changed).toBe(false);
    expect(decoratePayload("getMe", { reply_markup: kb }, ON).changed).toBe(false);
  });

  it("styles multipart sends too and detects a rejected style", () => {
    const f = decorateForm("sendPhoto", { caption: "x", reply_markup: JSON.stringify({ inline_keyboard: [[{ text: "✅ Bayar", callback_data: "pay" }]] }) }, ON);
    expect(JSON.parse(f.reply_markup).inline_keyboard[0][0].style).toBe("success");
    expect(f.caption).toBe("x");
    expect(isDecorationError("Bad Request: invalid button style")).toBe(true);
    expect(isDecorationError("Bad Request: chat not found")).toBe(false);
  });

  it("recognises one emoji", () => {
    expect(isSingleEmoji("💰")).toBe(true);
    expect(isSingleEmoji("🛡️")).toBe(true);
    expect(isSingleEmoji("💰💰")).toBe(false);
    expect(isSingleEmoji("abc")).toBe(false);
    expect(splitLeadingEmoji("🛒 Produk")).toEqual({ emoji: "🛒", rest: "Produk" });
  });
});
