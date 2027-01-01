import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import {
  decorateHtml, decorateMarkup, decoratePayload, decorateForm, buttonStyle, splitLeadingEmoji, keptCustomEmoji,
  isDecorationError, packNameFromInput, stickersToRows, emojiKey, type EmojiSettings,
} from "../../supabase/functions/_shared/tg-emoji";

const map = { "💰": "111", "🛒": "222", "⭐": "333", "❌": "444", "🏠": "555" };
const premium: EmojiSettings = { enabled: true, colors: true, icons: "auto", premium: true };
const noPremium: EmojiSettings = { ...premium, premium: false };

describe("emoji premium di tulisan", () => {
  it("mengganti emoji biasa dengan emoji premium dan tetap menyimpan emoji biasa sebagai cadangan", () => {
    expect(decorateHtml("💰 <b>Saldo</b>", map).text).toBe('<tg-emoji emoji-id="111">💰</tg-emoji> <b>Saldo</b>');
  });
  it("emoji dengan dan tanpa variation selector memakai ID yang sama", () => {
    expect(emojiKey("⭐️")).toBe("⭐");
    expect(decorateHtml("⭐️ Top", map).text).toBe('<tg-emoji emoji-id="333">⭐️</tg-emoji> Top');
  });
  it("tidak menyentuh isi <code>, <pre>, atribut tag, dan emoji tanpa ID", () => {
    const src = '<code>💰123</code> <a href="https://x.io/💰">🛒</a> 🔥';
    expect(decorateHtml(src, map).text).toBe('<code>💰123</code> <a href="https://x.io/💰"><tg-emoji emoji-id="222">🛒</tg-emoji></a> 🔥');
  });
  it("tidak menghias dua kali", () => {
    const once = decorateHtml("💰 Saldo", map).text;
    expect(decorateHtml(once, map).text).toBe(once);
  });
  it("paling banyak 100 emoji premium per pesan", () => {
    const d = decorateHtml("💰".repeat(130), map);
    expect(d.count).toBe(100);
  });
  it("pesan tanpa parse_mode di-escape lalu dikirim sebagai HTML", () => {
    const p = decoratePayload("sendMessage", { chat_id: 1, text: "💰 a < b & c" }, map, premium);
    expect(p.payload.text).toBe('<tg-emoji emoji-id="111">💰</tg-emoji> a &lt; b &amp; c');
    expect(p.payload.parse_mode).toBe("HTML");
    expect(p.emojiCount).toBe(1);
  });
  it("pesan tanpa emoji terdaftar dan teks popup tombol tidak diubah", () => {
    const plain = { chat_id: 1, text: "Halo < kamu" };
    expect(decoratePayload("sendMessage", plain, map, { ...premium, colors: false }).payload).toBe(plain);
    const alert = { callback_query_id: "1", text: "💰 Berhasil" };
    expect(decoratePayload("answerCallbackQuery", alert, map, premium).payload).toBe(alert);
  });
  it("caption foto ikut dihias", () => {
    const p = decoratePayload("sendPhoto", { chat_id: 1, photo: "x", caption: "🛒 Produk", parse_mode: "HTML" }, map, premium);
    expect(p.payload.caption).toContain('emoji-id="222"');
  });
});

describe("tombol", () => {
  it("warna mengikuti arti tombol", () => {
    expect(buttonStyle("❌ Batal")).toBe("danger");
    expect(buttonStyle("🗑️ Hapus Produk")).toBe("danger");
    expect(buttonStyle("✅ Konfirmasi")).toBe("success");
    expect(buttonStyle("💳 Bayar Sekarang")).toBe("success");
    expect(buttonStyle("🛍️ Belanja")).toBe("primary");
    expect(buttonStyle("🏠 Menu Utama")).toBeUndefined();
    expect(buttonStyle("⬅️ Kembali")).toBeUndefined();
    expect(buttonStyle("2/5")).toBeUndefined();
  });
  it("dengan Premium: emoji depan pindah jadi ikon premium, callback tetap", () => {
    const kb = decorateMarkup({ inline_keyboard: [[{ text: "🛒 Belanja", callback_data: "produk" }]] }, map, premium);
    expect(kb.inline_keyboard[0][0]).toEqual({ text: "Belanja", callback_data: "produk", style: "primary", icon_custom_emoji_id: "222" });
  });
  it("tanpa Premium: emoji biasa tetap ada di tombol, hanya warna yang ditambah", () => {
    const kb = decorateMarkup({ inline_keyboard: [[{ text: "🛒 Belanja", callback_data: "produk" }]] }, map, noPremium);
    expect(kb.inline_keyboard[0][0]).toEqual({ text: "🛒 Belanja", callback_data: "produk", style: "primary" });
  });
  it("tombol yang isinya hanya emoji tidak dikosongkan", () => {
    expect(splitLeadingEmoji("💰")).toBeNull();
    const kb = decorateMarkup({ inline_keyboard: [[{ text: "💰", callback_data: "s" }]] }, map, premium);
    expect(kb.inline_keyboard[0][0].text).toBe("💰");
  });
  it("tidak mengubah keyboard bersama dan menghormati pengaturan mati", () => {
    const shared = { inline_keyboard: [[{ text: "❌ Batal", callback_data: "batal" }]] };
    const snapshot = JSON.stringify(shared);
    decorateMarkup(shared, map, premium);
    expect(JSON.stringify(shared)).toBe(snapshot);
    const off = decoratePayload("sendMessage", { chat_id: 1, text: "💰", reply_markup: shared }, map, { enabled: false, colors: false, icons: "off", premium: true });
    expect(off.changed).toBe(false);
  });
  it("kiriman multipart (foto) memakai aturan yang sama", () => {
    const f = decorateForm("sendPhoto", { caption: "💰 Saldo", parse_mode: "HTML", reply_markup: JSON.stringify({ inline_keyboard: [[{ text: "❌ Batal", callback_data: "batal" }]] }) }, map, premium);
    expect(f.caption).toContain("tg-emoji");
    expect(JSON.parse(f.reply_markup).inline_keyboard[0][0]).toMatchObject({ text: "Batal", style: "danger", icon_custom_emoji_id: "444" });
  });
});

describe("deteksi Premium dan pack", () => {
  it("Premium dianggap aktif hanya bila Telegram mempertahankan custom emoji", () => {
    expect(keptCustomEmoji({ entities: [{ type: "bold" }] })).toBe(false);
    expect(keptCustomEmoji({ entities: [{ type: "custom_emoji" }] })).toBe(true);
    expect(keptCustomEmoji({ caption_entities: [{ type: "custom_emoji" }] })).toBe(true);
  });
  it("hanya error dekorasi yang memicu kirim ulang polos", () => {
    expect(isDecorationError("Bad Request: can't parse entities")).toBe(true);
    expect(isDecorationError("Bad Request: chat not found")).toBe(false);
    expect(isDecorationError("Bad Request: message is not modified")).toBe(false);
  });
  it("membaca nama pack dari link atau nama", () => {
    expect(packNameFromInput("https://t.me/addemoji/FinanceEmoji")).toBe("FinanceEmoji");
    expect(packNameFromInput("NewsEmoji")).toBe("NewsEmoji");
    expect(packNameFromInput("https://evil.example/x y")).toBeNull();
  });
  it("satu emoji satu ID per pack, stiker tanpa custom_emoji_id dilewati", () => {
    const rows = stickersToRows("P", [{ emoji: "💰", custom_emoji_id: "1" }, { emoji: "💰", custom_emoji_id: "2" }, { emoji: "🛒" }]);
    expect(rows).toEqual([{ emoji: "💰", custom_emoji_id: "1", set_name: "P", source: "pack" }]);
  });
});

describe("semua jalur kirim Telegram memakai dekorasi bersama", () => {
  const read = (p: string) => readFileSync(p, "utf8");
  it.each([
    "supabase/functions/telegram-webhook/index.ts",
    "supabase/functions/telegram-manage/index.ts",
    "supabase/functions/_shared/telegram.ts",
    "supabase/functions/bot-hook/index.ts",
  ])("%s", (file) => {
    const src = read(file);
    expect(src).toContain("prepareTg(");
    expect(src).toContain("settleTg(");
  });
  it("kiriman foto/dokumen multipart bot toko juga dihias", () => {
    const src = read("supabase/functions/telegram-webhook/index.ts");
    expect(src.match(/tgFormFields\(/g)?.length).toBeGreaterThanOrEqual(3);
  });
});
