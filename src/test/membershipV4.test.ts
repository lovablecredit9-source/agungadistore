import { describe, it, expect } from "vitest";
import { applyEventDiscount, eventCapFor, eventPctAt, setEventCap } from "../../supabase/functions/_shared/event-discount";
import { computeGemOrder } from "../../supabase/functions/_shared/gem-order";
import { benefitCategories, cardHighlights, exclusiveHistory, perkLeft, PRIORITY_LABEL, TIER_TAG } from "@/components/membership/memberV4";
import type { MembershipConfig, MembershipState, StoreTier } from "@/hooks/useStoreMembership";

const base = { tier_enabled: true, daily_enabled: true, daily_amount: 2000, daily_min_purchase: 0, discount_enabled: true, discount_pct: 5, discount_max: 10000, discount_min_purchase: 0, discount_stack_voucher: false,
  vouchers_enabled: false, voucher_count: 0, voucher_amount: 0, voucher_min_purchase: 0, voucher_valid_days: 30, flash_early_minutes: 30, chat_priority: true, weekly_enabled: true, weekly_credits: 5,
  monthly_enabled: true, monthly_gems: 50, monthly_credits: 20, monthly_coins: 0, giftbox_enabled: true, giftbox_credits: 5, giftbox_gems: 10, giftbox_coins: 0, giftbox_storage_mb: 0, giftbox_voucher_amount: 0, gift_enabled: true,
  storage_bonus_mb: 0, gift_ticket_enabled: true, gift_credits_enabled: true, gift_gems_enabled: true, gift_voucher_enabled: true, gift_storage_enabled: true,
  auto_daily_enabled: true, daily_credits: 10, daily_tickets: 0, auto_monthly_enabled: false, m_gems: 0, m_coins: 0, m_firepass_tokens: 0, firepass_access: false, m_anon_days: 0, m_anon_voucher_days: 0, m_protectors: 0, m_skip_quests: 0, m_luck_x8: 0,
  general_discount_pct: 0, topup_gem_pct: 0, topup_coin_pct: 0, deposit_bonus_enabled: false, deposit_bonus_pct: 0, deposit_bonus_max_tx: 100000, deposit_bonus_max_day: 200000, deposit_bonus_max_month: 500000 } as MembershipConfig;
const plus = { ...base, monthly_enabled: false, daily_credits: 100, daily_tickets: 1, auto_monthly_enabled: true, m_gems: 20, m_coins: 10000, m_firepass_tokens: 500, firepass_access: true, m_anon_days: 30, m_anon_voucher_days: 7, m_protectors: 2, m_skip_quests: 3, m_luck_x8: 1,
  discount_pct: 10, general_discount_pct: 10, topup_gem_pct: 25, topup_coin_pct: 25, deposit_bonus_enabled: true, deposit_bonus_pct: 30, storage_bonus_mb: 5120, flash_early_minutes: 60 } as MembershipConfig;
const ult = { ...plus, daily_credits: 500, m_gems: 50, m_coins: 50000, m_anon_voucher_days: 30, m_protectors: 5, m_skip_quests: 10, discount_pct: 30, general_discount_pct: 30, topup_gem_pct: 50, topup_coin_pct: 50, deposit_bonus_pct: 50, storage_bonus_mb: 20480, flash_early_minutes: 120 } as MembershipConfig;
const configs: Record<StoreTier, MembershipConfig> = { premium: base, plus, plusplus: ult };
const row = (title: string, label: string) => benefitCategories(configs).find((c) => c.title === title)!.rows.find((r) => r.label === label)!.values;

describe("Membership V4 — manfaat per tier dari pengaturan server", () => {
  it("Kredit Game harian 10 / 100 / 500 dan tiket Lucky Draw hanya untuk + dan ++", () => {
    expect(row("Bonus Harian", "Kredit Game otomatis")).toEqual({ premium: "10/hari", plus: "100/hari", plusplus: "500/hari" });
    expect(row("Bonus Harian", "Tiket Lucky Draw otomatis")).toEqual({ premium: "—", plus: "1/hari", plusplus: "1/hari" });
  });
  it("Storage 5 GB dan 20 GB; Gems 20/50; Koin Streak 10.000/50.000", () => {
    expect(row("Storage", "Bonus Storage Musik")).toEqual({ premium: "—", plus: "5 GB selama aktif", plusplus: "20 GB selama aktif" });
    expect(row("Bonus Bulanan", "Gems")).toEqual({ premium: "50 (klaim)", plus: "20 otomatis", plusplus: "50 otomatis" });
    expect(row("Bonus Bulanan", "Koin Streak")).toMatchObject({ plus: "10.000 otomatis", plusplus: "50.000 otomatis" });
  });
  it("diskon 10%/30%, top-up 25%/50%, bonus deposit 30%/50%, Streak Protector 2/5, Skip Quest 3/10", () => {
    expect(row("Voucher dan Diskon", "Diskon pembelian fitur")).toEqual({ premium: "—", plus: "10%", plusplus: "30%" });
    expect(row("Voucher dan Diskon", "Diskon top-up Gems")).toMatchObject({ plus: "25%", plusplus: "50%" });
    expect(row("Voucher dan Diskon", "Bonus deposit Saldo IN").plus).toContain("30%");
    expect(row("Voucher dan Diskon", "Bonus deposit Saldo IN").plusplus).toContain("50%");
    expect(row("Streak", "Streak Protector")).toMatchObject({ plus: "2/periode", plusplus: "5/periode" });
    expect(row("Streak", "Skip Quest mingguan")).toMatchObject({ plus: "3/periode", plusplus: "10/periode" });
  });
  it("manfaat yang dimatikan admin tidak ditampilkan, dan kartu maksimal 6 baris", () => {
    const off = { ...configs, plus: { ...plus, firepass_access: false, m_firepass_tokens: 0 }, plusplus: { ...ult, firepass_access: false, m_firepass_tokens: 0 } };
    const cat = benefitCategories(off).find((c) => c.title === "Anon Chat dan Fire Pass")!;
    expect(cat.rows.map((r) => r.label)).toEqual(["Anon Chat Premium", "Voucher Anon Chat"]);
    expect(cardHighlights(ult, "plusplus").length).toBeLessThanOrEqual(6);
    expect(cardHighlights(base, "premium")[0]).toBe("10 Kredit Game setiap hari");
  });
  it("label prioritas chat dan label kartu", () => {
    expect(PRIORITY_LABEL.plus).toContain("Priority Plus");
    expect(PRIORITY_LABEL.plusplus).toContain("Priority Plus Pro");
    expect(TIER_TAG).toMatchObject({ plus: "RECOMMENDED", plusplus: "ULTIMATE EXCLUSIVE" });
  });
  it("Riwayat Eksklusif menggabungkan catatan server, terbaru dulu, dan sisa kuota dihitung dari yang terpakai", () => {
    const s = { history: [{ plan_name: "Membership+ 30 Hari", tier: "plus", duration_days: 30, price_paid: 49900, starts_at: "2027-01-01T00:00:00Z", expires_at: "", is_active: true, gifted_by_name: null, recipient_username: "a", trx_id: "1" }],
      vouchers: [], claims: [], gifts: [], extra_gifts: [], storage_items: [], storage_bonus_mb: 5120, info: { tier: "plus", plus_expires_at: null, premium_expires_at: null },
      v4: { effect_off: false, period: null, today_done: true, anon_until: null, anon_vouchers: [], streak: null, deposit_bonus: null,
        perks: [{ kind: "skip_quest", granted: 3, used: 1, expires_at: "" }, { kind: "luck_x8", granted: 1, used: 1, expires_at: "" }],
        grants: [{ kind: "daily", tier: "plus", period_key: "d:2027-01-02", summary: "Bonus harian Membership+: 100 Kredit Game", items: {}, created_at: "2027-01-02T00:03:00Z" },
          { kind: "deposit_bonus", tier: "plus", period_key: "dep:1", summary: "Bonus deposit", items: { bonus: 30000 }, created_at: "2027-01-01T05:00:00Z" }] } } as unknown as MembershipState;
    const h = exclusiveHistory(s);
    expect(h.map((r) => r.kind)).toEqual(["Bonus harian", "Bonus deposit", "Pembelian"]);
    expect(perkLeft(s, "skip_quest")).toBe(2);
    expect(perkLeft(s, "luck_x8")).toBe(0);
    expect(exclusiveHistory(null)).toEqual([]);
  });
});

describe("Diskon event 99% / 50% / 20% di server", () => {
  const days = [
    { percent: 99, starts_at: "2026-12-31T17:00:00Z", ends_at: "2027-01-01T17:00:00Z", enabled: true },
    { percent: 50, starts_at: "2027-01-01T17:00:00Z", ends_at: "2027-01-02T17:00:00Z", enabled: true },
    { percent: 20, starts_at: "2027-01-02T17:00:00Z", ends_at: "2027-01-03T17:00:00Z", enabled: true },
  ];
  it("persen mengikuti tanggal WIB, bukan UTC", () => {
    const at = (s: string) => eventPctAt(days, Date.parse(s));
    expect([at("2026-12-31T23:59:59+07:00"), at("2027-01-01T00:00:00+07:00"), at("2027-01-01T23:59:59+07:00"), at("2027-01-02T00:00:00+07:00"), at("2027-01-03T00:00:00+07:00"), at("2027-01-04T00:00:00+07:00")]).toEqual([0, 99, 99, 50, 20, 0]);
    expect(eventPctAt([{ ...days[0], enabled: false }], Date.parse("2027-01-01T05:00:00+07:00"))).toBe(0);
  });
  it("99% tidak dipotong menjadi 90%, tidak pernah negatif, dan patuh batas potongan admin", () => {
    setEventCap(0, null);
    expect(applyEventDiscount(20000, 99)).toEqual({ final: 200, cut: 19800 });
    expect(applyEventDiscount(499900, 250).final).toBe(4999);
    setEventCap(99, 100000);
    expect(applyEventDiscount(499900, 99)).toEqual({ final: 399900, cut: 100000 });
    expect(applyEventDiscount(20000, 99).final).toBe(200);
    // diskon Membership (persen berbeda dari event) tidak terkena batas event
    expect(eventCapFor(30)).toBeNull();
    expect(applyEventDiscount(499900, 30).cut).toBe(149970);
    setEventCap(0, null);
  });
  it("top-up Gems: diskon Membership 25% / 50%, event 99% minimal Rp1 dan patuh batas", () => {
    const pkg = { price: 50000, gems: 500 };
    expect(computeGemOrder(pkg, 1, 25)).toMatchObject({ ok: true, totalPrice: 37500 });
    expect(computeGemOrder(pkg, 2, 50)).toMatchObject({ ok: true, totalPrice: 50000, totalGems: 1000 });
    expect(computeGemOrder({ price: 50, gems: 1 }, 1, 99)).toMatchObject({ ok: true, totalPrice: 1 });
    expect(computeGemOrder({ price: 500000, gems: 9999 }, 1, 99, 100000)).toMatchObject({ ok: true, totalPrice: 400000 });
  });
});
