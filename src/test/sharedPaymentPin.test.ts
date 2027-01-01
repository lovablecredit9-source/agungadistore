import { describe, it, expect, vi, beforeEach } from "vitest";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

const invoke = vi.fn();
vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke: (...a: unknown[]) => invoke(...a) } } }));

import { paymentBreakdown, wrongPinMessage, payWithPin, invokePaid, invokeWithPin, registerPinPrompt, PIN_MISSING_MESSAGE, type PinRequest } from "@/lib/pinPrompt";
import { voucherGroup } from "@/components/wallet/WalletVouchers";
import { txGroup } from "@/components/WalletDashboard";

const read = (p: string) => readFile(resolve(process.cwd(), p), "utf8");

/** Layar PIN tiruan: menjawab antrean PIN berurutan, mencatat pesan error dan berapa kali ditutup. */
function fakeHost(pins: (string | null)[]) {
  const asked: PinRequest[] = []; let ended = 0;
  const off = registerPinPrompt({ ask: (r) => { asked.push(r); r.resolve(pins.shift() ?? null); }, end: () => { ended++; } });
  return { asked, ended: () => ended, off };
}

describe("rincian potongan saldo di layar PIN", () => {
  it("Saldo Utama: seluruh total dari saldo utama", () => {
    expect(paymentBreakdown({ total: 27000, source: "main" }, { main: 100000, game: 5000 })).toEqual({ fromGame: 0, fromMain: 27000, mainAfter: 73000, gameAfter: 5000, enough: true });
  });
  it("Saldo IN: seluruh total dari Saldo IN, kurang = tidak cukup", () => {
    expect(paymentBreakdown({ total: 27000, source: "game" }, { main: 100000, game: 5000 })).toMatchObject({ fromGame: 27000, fromMain: 0, enough: false });
  });
  it("Otomatis: Saldo IN dulu, sisanya Saldo Utama", () => {
    expect(paymentBreakdown({ total: 27000, source: "auto" }, { main: 100000, game: 5000 })).toEqual({ fromGame: 5000, fromMain: 22000, mainAfter: 78000, gameAfter: 0, enough: true });
  });
  it("tanpa total tidak ada rincian; saldo belum diketahui = cukup/tidaknya tidak ditebak", () => {
    expect(paymentBreakdown({ source: "main" }, { main: 1, game: 1 })).toBeNull();
    expect(paymentBreakdown({ total: 1000, source: "main" }, null)?.enough).toBeNull();
  });
});

describe("mengenali PIN salah dari jawaban server", () => {
  it("PIN salah boleh dicoba lagi", () => {
    expect(wrongPinMessage({ error: "PIN salah", needPin: true, pinError: true })).toBe("PIN salah");
    expect(wrongPinMessage("PIN salah. Sisa 3 percobaan.")).toBe("PIN salah. Sisa 3 percobaan.");
    expect(wrongPinMessage({ error: "PIN tidak cocok", code: "pin" })).toBe("PIN tidak cocok");
  });
  it("PIN belum dibuat dan error lain bukan PIN salah", () => {
    expect(wrongPinMessage({ error: "PIN belum dibuat", needPin: true, pinMissing: true })).toBeNull();
    expect(wrongPinMessage({ error: "Saldo tidak cukup" })).toBeNull();
    expect(wrongPinMessage(null)).toBeNull();
  });
});

describe("satu alur PIN untuk semua pembayaran", () => {
  beforeEach(() => invoke.mockReset());

  it("PIN salah → layar tetap terbuka dengan pesan, PIN benar → selesai dan layar ditutup sekali", async () => {
    const host = fakeHost(["111111", "583194"]);
    const seen: string[] = [];
    const out = await payWithPin({ title: "Storage 10 GB", total: 10000 }, async (pin) => { seen.push(pin); return pin === "583194" ? { value: "ok" } : { retry: "PIN salah" }; });
    expect(out).toEqual({ cancelled: false, value: "ok" });
    expect(seen).toEqual(["111111", "583194"]);
    expect(host.asked.map((r) => r.message)).toEqual([undefined, "PIN salah"]);
    expect(host.asked.every((r) => r.keepOpen && r.context?.title === "Storage 10 GB")).toBe(true);
    expect(host.ended()).toBe(1);
    host.off();
  });

  it("Batalkan → pembayaran tidak dijalankan sama sekali", async () => {
    const host = fakeHost([null]);
    const attempt = vi.fn();
    expect(await payWithPin({ title: "x" }, attempt)).toEqual({ cancelled: true });
    expect(attempt).not.toHaveBeenCalled();
    host.off();
  });

  it("invokePaid mengirim PIN ke server dan mengulang hanya saat PIN salah", async () => {
    const host = fakeHost(["000000", "583194"]);
    invoke.mockResolvedValueOnce({ data: { error: "PIN salah", needPin: true, pinError: true }, error: null })
      .mockResolvedValueOnce({ data: { success: true }, error: null });
    const r = await invokePaid("gem-purchase", { packageId: "p" }, { title: "Gems" });
    expect(r.data).toEqual({ success: true });
    expect(invoke.mock.calls.map((c) => (c[1] as { body: { pin: string } }).body.pin)).toEqual(["000000", "583194"]);
    host.off();
  });

  it("PIN belum dibuat → tidak minta PIN lagi, pesan jelas", async () => {
    const host = fakeHost(["583194"]);
    invoke.mockResolvedValueOnce({ data: { error: "PIN belum dibuat", needPin: true, pinMissing: true }, error: null });
    const r = await invokePaid("gem-purchase", {}, { title: "Gems" });
    expect(r.data).toMatchObject({ error: PIN_MISSING_MESSAGE });
    expect(host.asked).toHaveLength(1);
    host.off();
  });

  it("invokeWithPin: server tidak minta PIN (mis. bayar Gem) → layar PIN tidak muncul", async () => {
    const host = fakeHost([]);
    invoke.mockResolvedValueOnce({ data: { success: true }, error: null });
    await invokeWithPin("fire-pass", { method: "gems" });
    expect(host.asked).toHaveLength(0);
    host.off();
  });
});

describe("semua layar pembelian saldo memakai layar PIN bersama", () => {
  const SHARED = [
    "src/components/music/MusicStoragePurchase.tsx", "src/components/plus/PackagePurchaseFlow.tsx", "src/components/games/CreditShop.tsx",
    "src/components/streak/GemShop.tsx", "src/components/streak/NeonStreakHub.tsx", "src/components/streak/FreezePurchaseModal.tsx",
    "src/components/streak/AutoClaimPanel.tsx", "src/components/streak/MembershipShop.tsx", "src/components/streak/StreakLuckyWheelShop.tsx",
    "src/components/anon/AnonPremiumDialog.tsx", "src/components/anon/AnonGiftDialog.tsx", "src/components/BotWaTab.tsx",
    "src/components/QuestMissionTab.tsx", "src/components/luck/DiscountShop.tsx", "src/components/games/GameSeasonPass.tsx",
    "src/components/botrental/BotRentalTab.tsx", "src/components/UserWaNotifSettings.tsx", "src/components/AccountSlotUpgrade.tsx",
    "src/pages/LuckRoyaleNyawa.tsx", "src/components/ConfessTab.tsx", "src/components/confess/ConfessCheckout.tsx",
    "src/components/SellerCommerceHub.tsx", "src/components/seller/SellerStoreProfileDialog.tsx",
    "src/components/membership/MembershipCheckout.tsx", "src/components/FirePassTab.tsx", "src/components/games/ServerLuckCard.tsx",
    "src/components/streak/PowerPackShop.tsx", "src/components/streak/StreakPass.tsx", "src/components/streak/StreakShopExtras.tsx",
    "src/components/streak/StreakFlashSaleHub.tsx", "src/components/streak/MembershipExtrasShop.tsx", "src/components/membership/MemberExtraGift.tsx",
  ];
  it.each(SHARED)("%s lewat pinPrompt dan tidak punya kotak PIN pembayaran sendiri", async (file) => {
    const src = await read(file);
    expect(src).toMatch(/from "@\/lib\/pinPrompt"/);
    expect(src).not.toMatch(/placeholder="(PIN 6 digit|Masukkan PIN saldo|••••••|••••|\*{6})"/);
    expect(src).not.toMatch(/useState\(""\);\s*\/\/ pin|const \[(pin|pinInput|payPin|topupPin|shopPin|npPin|lhPin|streakPin), set/);
  });
  it("checkout toko dan host memakai komponen layar PIN yang sama", async () => {
    expect(await read("src/pages/Index.tsx")).toContain("<PaymentPinModal");
    expect(await read("src/components/security/PinPromptHost.tsx")).toContain("<PaymentPinModal");
  });
});

describe("halaman Saldo", () => {
  const now = Date.parse("2027-01-01T06:00:00Z");
  it("voucher: tersedia, dipakai, kedaluwarsa", () => {
    expect(voucherGroup({ expires_at: "2027-02-01T00:00:00Z", used_count: 0, max_uses: 1, is_active: true }, now)).toBe("available");
    expect(voucherGroup({ expires_at: "2027-02-01T00:00:00Z", used_count: 1, max_uses: 1, is_active: true }, now)).toBe("used");
    expect(voucherGroup({ expires_at: "2026-12-01T00:00:00Z", used_count: 0, max_uses: 1, is_active: true }, now)).toBe("expired");
    expect(voucherGroup({ expires_at: null, used_count: 0, max_uses: 1, is_active: false }, now)).toBe("expired");
  });
  it("aktivitas: deposit, pembelian, bonus, refund", () => {
    expect(txGroup({ type: "deposit", amount: 50000, description: "Deposit QRIS" })).toBe("deposit");
    expect(txGroup({ type: "purchase", amount: -10000, description: "Upgrade penyimpanan musik" })).toBe("purchase");
    expect(txGroup({ type: "bonus", amount: 5000, description: "Bonus deposit Membership+" })).toBe("bonus");
    expect(txGroup({ type: "refund", amount: 10000, description: "Refund: pesanan dibatalkan" })).toBe("refund");
  });
});
