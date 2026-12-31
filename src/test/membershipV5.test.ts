import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { PRIORITY_TAG, THEME_MIN_RANK, priorityTag, themeAllowed, themeRequiredTier } from "@/lib/memberTier";
import { parsePurchaseDiscount } from "@/hooks/usePurchaseDiscount";
import { eventPrice } from "@/lib/discountEvent";
import { depositBonusRules } from "@/components/deposit/DepositBonusRules";
import { chatLocalIds, ticketsForAccount } from "@/lib/chatOwner";
import { THEME_MIN_RANK as SERVER_THEMES, themeAllowed as serverThemeAllowed, tierChangeKind } from "../../supabase/functions/_shared/store-membership";
import { applyEventDiscount, parseDiscountInfo } from "../../supabase/functions/_shared/event-discount";
import { discountNote } from "../../supabase/functions/_shared/discount-log";

const src = (p: string) => readFileSync(p, "utf8");

describe("Diskon top-up Gems dan Koin Streak per tier", () => {
  it("Membership++ membayar Rp50.000 untuk paket Gems Rp100.000", () => {
    const d = parsePurchaseDiscount({ pct: 50, event_pct: 0, member_pct: 50, tier: "plusplus", max_cut: null });
    expect(d).toMatchObject({ pct: 50, source: "member", tier: "plusplus", label: "Membership++ −50%" });
    expect(eventPrice(100000, d.pct, d.maxCut)).toBe(50000);
    expect(applyEventDiscount(100000, parseDiscountInfo({ pct: 50, event_pct: 0, member_pct: 50, tier: "plusplus" }).pct).final).toBe(50000);
  });
  it("Membership+ membayar Rp75.000 untuk paket Koin Streak Rp100.000", () => {
    const d = parsePurchaseDiscount({ pct: 25, event_pct: 0, member_pct: 25, tier: "plus" });
    expect(eventPrice(100000, d.pct, d.maxCut)).toBe(75000);
  });
  it("tidak ditumpuk: event 99% menang atas diskon tier 50%, dan tanpa diskon harga normal", () => {
    const d = parsePurchaseDiscount({ pct: 99, event_pct: 99, member_pct: 50, tier: "plusplus", max_cut: null });
    expect(d.source).toBe("event");
    expect(eventPrice(100000, d.pct, d.maxCut)).toBe(1000);
    expect(parsePurchaseDiscount({ pct: 0, event_pct: 0, member_pct: 0, tier: "none" }).pct).toBe(0);
    expect(parsePurchaseDiscount(null).pct).toBe(0);
  });
  it("riwayat mencatat harga awal, tier, persen dan potongan", () => {
    const info = parseDiscountInfo({ pct: 50, event_pct: 0, member_pct: 50, tier: "plusplus" });
    expect(discountNote(100000, 50000, info)).toBe(" · harga awal Rp100.000, Diskon Membership++ 50% (−Rp50.000)");
    expect(discountNote(100000, 100000, parseDiscountInfo(null))).toBe("");
  });
  it("server memakai diskon kategori untuk Gems, Koin Streak dan bot Telegram, dan mencatatnya", () => {
    const gems = src("supabase/functions/gem-purchase/index.ts");
    expect(gems).toContain('getDiscountInfo(admin, visitorId, "gems")');
    expect(gems).toContain("logDiscount(");
    const coins = src("supabase/functions/purchase-streak-coins/index.ts");
    expect(coins).toContain('getDiscountInfo(admin, visitorId, "coins")');
    expect(coins).toContain('rpc("streak_coin_pay"'); // potong saldo atomik + anti dobel
    expect(coins).toContain("logDiscount(");
    expect(src("supabase/functions/telegram-webhook/index.ts")).toContain("buyVisitor(t, visitorId), buyKind(t)");
  });
  it("layar Gems dan Koin Streak memakai persen yang sama dengan server", () => {
    expect(src("src/components/streak/GemShop.tsx")).toContain('usePurchaseDiscount(visitorId, "gems")');
    expect(src("src/components/streak/NeonStreakHub.tsx")).toContain('usePurchaseDiscount(visitorId, "coins")');
  });
});

describe("Bonus deposit Saldo IN", () => {
  it("Reguler 10%, Membership+ 30%, Membership++ 50%, tanpa batas bawaan", () => {
    const rules = depositBonusRules(10, { deposit_bonus_enabled: true, deposit_bonus_pct: 30, deposit_bonus_max_tx: 0 }, { deposit_bonus_enabled: true, deposit_bonus_pct: 50, deposit_bonus_max_tx: 0 });
    expect(rules.map((r) => [r.key, r.pct, r.maxTx])).toEqual([["regular", 10, 0], ["plus", 30, 0], ["plusplus", 50, 0]]);
  });
  it("tier yang bonusnya dimatikan admin kembali ke bonus reguler", () => {
    expect(depositBonusRules(10, { deposit_bonus_enabled: false, deposit_bonus_pct: 30 }, null).map((r) => r.pct)).toEqual([10, 10, 10]);
  });
  it("pengaturan bawaan server tidak lagi membatasi bonus Rp100.000", () => {
    const sql = src("drizzle/migrations/0052_membership_v5_checkout_tier_change.sql");
    expect(sql).toContain("'deposit_bonus_max_tx', 0, 'deposit_bonus_max_day', 0, 'deposit_bonus_max_month', 0");
  });
});

describe("Ganti tier", () => {
  it("tier yang sama = perpanjangan, tier lebih tinggi = upgrade, lebih rendah = downgrade", () => {
    expect(tierChangeKind([], "plus")).toBe("new");
    expect(tierChangeKind(["plusplus"], "plusplus")).toBe("renew");
    expect(tierChangeKind(["premium"], "plus")).toBe("upgrade");
    expect(tierChangeKind(["premium"], "plusplus")).toBe("upgrade");
    expect(tierChangeKind(["plusplus"], "plus")).toBe("downgrade");
    expect(tierChangeKind(["plusplus"], "premium")).toBe("downgrade");
    expect(tierChangeKind(["premium", "plusplus"], "premium")).toBe("renew");
  });
  it("server menolak ganti tier tanpa persetujuan dan baru menghentikan tier lama setelah saldo dipotong", () => {
    const sql = src("drizzle/migrations/0052_membership_v5_checkout_tier_change.sql");
    expect(sql).toContain("RAISE EXCEPTION 'TIER_CHANGE_ACK'");
    expect(sql.indexOf("UPDATE user_balances SET balance=balance-amount")).toBeLessThan(sql.indexOf("ended_reason='tier_change:'"));
    expect(sql.indexOf("RAISE EXCEPTION 'INSUFFICIENT_BALANCE'")).toBeLessThan(sql.indexOf("ended_reason='tier_change:'"));
  });
});

describe("Tema khusus member", () => {
  it("Terang, Gelap dan Perangkat gratis untuk semua", () => {
    for (const t of ["light", "dark", "system"]) expect(themeAllowed(t, "none")).toBe(true);
  });
  it("warna terbuka sesuai tier", () => {
    expect(themeAllowed("gold", "none")).toBe(false);
    expect(themeRequiredTier("gold", "none")).toBe("premium");
    expect(themeAllowed("gold", "premium")).toBe(true);
    expect(themeAllowed("diamond", "premium")).toBe(false);
    expect(themeRequiredTier("diamond", "premium")).toBe("plus");
    expect(themeAllowed("purple", "plus")).toBe(true);
    expect(themeAllowed("platinum", "plus")).toBe(false);
    expect(themeRequiredTier("custom", "plus")).toBe("plusplus");
    for (const t of Object.keys(THEME_MIN_RANK)) expect(themeAllowed(t, "plusplus")).toBe(true);
  });
  it("aturan layar sama dengan aturan server", () => {
    expect(SERVER_THEMES).toEqual(THEME_MIN_RANK);
    expect(serverThemeAllowed("platinum", "plus")).toBe(false);
    expect(serverThemeAllowed("hacker", "plusplus")).toBe(false);
  });
});

describe("Prioritas chat dan percakapan per akun", () => {
  it("label prioritas berwarna per tier, tidak ada untuk akun biasa", () => {
    expect(PRIORITY_TAG.premium.label).toBe("🟠 MEMBERSHIP PRIORITY");
    expect(PRIORITY_TAG.plus.label).toBe("🔴 PRIORITY PLUS");
    expect(PRIORITY_TAG.plusplus.label).toBe("🟢🔥 PRIORITY PLUS PRO");
    expect(priorityTag("none")).toBeNull();
    expect(priorityTag(null)).toBeNull();
  });
  it("tiket akun A tidak tampil di akun B pada perangkat yang sama", () => {
    const all = [
      { id: "1", visitor_id: "A", name: "Ana", phone: "0811", created_at: "2026-12-01T00:00:00Z" },
      { id: "2", visitor_id: "B", name: "Budi", phone: "0822", created_at: "2026-12-02T00:00:00Z" },
      { id: "3", visitor_id: null, name: "ana", phone: "62811", created_at: "2026-12-03T00:00:00Z" },
      { id: "1", visitor_id: "A", name: "Ana", phone: "0811", created_at: "2026-12-01T00:00:00Z" },
    ];
    expect(ticketsForAccount(all, "A", { username: "Ana", phone: "0811" }).map((t) => t.id)).toEqual(["3", "1"]);
    expect(ticketsForAccount(all, "B", { username: "Budi", phone: "0822" }).map((t) => t.id)).toEqual(["2"]);
  });
  it("daftar tiket lama yang rusak tidak membuat error", () => {
    expect(chatLocalIds("{oops")).toEqual([]);
    expect(chatLocalIds('["a", 1, ""]')).toEqual(["a"]);
  });
});

describe("Hak membership tanpa login ulang", () => {
  it("membaca tier dari server dan tidak menyuruh login ulang saat rincian gagal dimuat", () => {
    const hook = src("src/hooks/useStoreMembership.ts");
    expect(hook).toContain('supabase.rpc("get_store_plus_info"');
    const page = src("src/components/membership/ThreeTierMembership.tsx");
    expect(page).not.toContain("Login ulang akun saldo");
    expect(page).toContain("Coba lagi");
    const fn = src("supabase/functions/purchase-store-premium/index.ts");
    expect(fn).toContain('body.action === "state" && account'); // hanya pembacaan yang boleh tanpa sesi
    expect(fn).toContain("vouchers: [], gifts: []"); // data pribadi tidak dikirim tanpa sesi
  });
});
