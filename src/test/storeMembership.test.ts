import { describe, expect, it } from "vitest";
import { extendWindow, flashEarlyMinutes, giftTargetQuery, plusProductCut } from "../../supabase/functions/_shared/store-membership";
import { buildTransactionEmail, purchaseCategory } from "../../supabase/functions/_shared/transaction-mail";
import { buildPlusBenefits, tierPriceWarnings } from "@/components/membership/plusBenefits";
import { parsePlusState, type PlusConfig } from "@/hooks/useStorePlus";

const cfg = { discount_enabled: true, discount_pct: 8, discount_max: 10000, discount_min_purchase: 50000 };
const plus = { isPlus: true, eligible: true, isFlash: false };

describe("Diskon produk Membership+", () => {
  it("8% dari belanja", () => expect(plusProductCut(100000, cfg, plus)).toBe(8000));
  it("maksimal Rp10.000 per transaksi", () => expect(plusProductCut(500000, cfg, plus)).toBe(10000));
  it("tidak berlaku di bawah minimum belanja Rp50.000", () => expect(plusProductCut(49999, cfg, plus)).toBe(0));
  it("berlaku tepat di minimum belanja", () => expect(plusProductCut(50000, cfg, plus)).toBe(4000));
  it("hanya untuk Membership+ aktif", () => expect(plusProductCut(100000, cfg, { ...plus, isPlus: false })).toBe(0));
  it("hanya produk yang diikutkan admin", () => expect(plusProductCut(100000, cfg, { ...plus, eligible: false })).toBe(0));
  it("tidak digabung dengan Flash Sale", () => expect(plusProductCut(100000, cfg, { ...plus, isFlash: true })).toBe(0));
  it("mati bila dinonaktifkan admin", () => expect(plusProductCut(100000, { ...cfg, discount_enabled: false }, plus)).toBe(0));
});

describe("Akses awal Flash Sale", () => {
  it("Premium 30 menit, Membership+ 60 menit, lainnya 0", () => {
    expect(flashEarlyMinutes("premium", 30, 60)).toBe(30);
    expect(flashEarlyMinutes("plus", 30, 60)).toBe(60);
    expect(flashEarlyMinutes("none", 30, 60)).toBe(0);
  });
});

describe("Masa aktif membership", () => {
  const now = Date.parse("2027-01-01T00:00:00Z");
  it("pembelian baru mulai sekarang", () => {
    const w = extendWindow(null, 30, now);
    expect(w.renewal).toBe(false);
    expect(w.expiresAt).toBe("2027-01-31T00:00:00.000Z");
  });
  it("perpanjangan menambah dari masa aktif terjauh", () => {
    const w = extendWindow("2027-01-11T00:00:00Z", 90, now);
    expect(w.renewal).toBe(true);
    expect(w.startsAt).toBe("2027-01-11T00:00:00.000Z");
    expect(w.expiresAt).toBe("2027-04-11T00:00:00.000Z");
  });
  it("langganan yang sudah habis tidak ikut dihitung", () => {
    expect(extendWindow("2026-12-01T00:00:00Z", 30, now).startsAt).toBe("2027-01-01T00:00:00.000Z");
  });
});

describe("Penerima Gift Membership", () => {
  it("username (dengan atau tanpa @) atau ID akun", () => {
    expect(giftTargetQuery("@Budi")).toEqual({ kind: "username", value: "Budi" });
    expect(giftTargetQuery("3F2504E0-4F89-41D3-9A0C-0305E82C3301")).toEqual({ kind: "id", value: "3f2504e0-4f89-41d3-9a0c-0305e82c3301" });
  });
  it("isian kosong atau terlalu pendek ditolak", () => {
    expect(giftTargetQuery("")).toBeNull();
    expect(giftTargetQuery("ab")).toBeNull();
  });
});

describe("Tampilan Membership+", () => {
  const full = { discount_enabled: true, discount_pct: 8, discount_max: 10000, discount_min_purchase: 50000, discount_stack_voucher: false, vouchers_enabled: true, voucher_count: 4, voucher_amount: 5000, voucher_min_purchase: 50000, voucher_valid_days: 30, flash_early_minutes: 60, chat_priority: true, weekly_enabled: true, weekly_credits: 15, monthly_enabled: true, monthly_gems: 150, monthly_credits: 0, giftbox_enabled: true, giftbox_credits: 30, giftbox_gems: 100, giftbox_storage_mb: 512, giftbox_voucher_amount: 5000, gift_enabled: true } as PlusConfig;
  it("manfaat yang dimatikan admin tidak tampil aktif", () => {
    const off = buildPlusBenefits({ ...full, giftbox_enabled: false, vouchers_enabled: false });
    expect(off.find((b) => b.key === "giftbox")?.enabled).toBe(false);
    expect(off.find((b) => b.key === "vouchers")?.enabled).toBe(false);
    expect(buildPlusBenefits(full).every((b) => b.enabled)).toBe(true);
  });
  it("admin diperingatkan bila Membership+ tidak lebih mahal dari Premium berdurasi sama", () => {
    const plans = [{ name: "Premium 1 Bulan", tier: "premium", duration_days: 30, price: 20000 }, { name: "Membership+ 30 Hari", tier: "plus", duration_days: 30, price: 49900 }];
    expect(tierPriceWarnings(plans)).toEqual([]);
    expect(tierPriceWarnings([plans[0], { ...plans[1], price: 15000 }])).toHaveLength(1);
  });
  it("jawaban server kosong tidak pernah dianggap Membership+", () => {
    expect(parsePlusState(null).tier).toBe("none");
    expect(parsePlusState({ info: { tier: "aneh" } }).tier).toBe("none");
    expect(parsePlusState({ info: { tier: "plus" } }).tier).toBe("plus");
  });
});

describe("Email membership", () => {
  it("pembelian Membership+ dan Gift punya judul sendiri", () => {
    expect(purchaseCategory({ type: "purchase", description: "Pembelian Membership+: Membership+ 30 Hari" }).subject).toContain("Membership+ Berhasil Diaktifkan");
    expect(purchaseCategory({ type: "purchase", description: "Gift Membership+ untuk @budi: Membership+ 30 Hari" }).subject).toContain("Gift Membership+");
    expect(purchaseCategory({ type: "purchase", description: "Pembelian Premium Toko: Premium 1 Bulan" }).subject).toContain("Membership Berhasil Diaktifkan");
  });
  it("email hadiah diterima menyebut pemberi, paket dan masa aktif", () => {
    const m = buildTransactionEmail("membership_gift_received", { product: "Membership+ 30 Hari", username: "budi", duration: "30 Januari 2027", ref: "TRX1" }, { name: "sari" })!;
    expect(m.subject).toContain("Menerima Membership+");
    expect(m.text).toContain("@budi");
    expect(m.text).toContain("Membership+ 30 Hari");
    expect(m.text).toContain("30 Januari 2027");
  });
  it("pengingat hampir habis dan sudah habis tersedia", () => {
    expect(buildTransactionEmail("membership_expiring", { product: "Membership+" })?.subject).toContain("Segera Berakhir");
    expect(buildTransactionEmail("membership_expired", { product: "Premium Toko" })?.subject).toContain("Sudah Berakhir");
    expect(buildTransactionEmail("membership_benefit", { product: "Gift Box", description: "30 Kredit Game" })?.text).toContain("30 Kredit Game");
  });
});

// PIN, saldo dan storage milik akun saldo: HP lain yang login ke akun yang sama harus dikenali.
describe("Akun, bukan perangkat", () => {
  const read = async (p: string) => (await import("node:fs")).readFileSync(p, "utf8");
  it("pembelian Storage dan Bot WA menerjemahkan ID perangkat ke akun sebelum memeriksa PIN", async () => {
    for (const f of ["upgrade-storage", "purchase-wa-bot"]) {
      const src = await read(`supabase/functions/${f}/index.ts`);
      expect(src.indexOf("accountPinVisitorId(admin")).toBeGreaterThan(-1);
      const checks = [...src.matchAll(/await (verifyAccountPin|verifyPin)\(admin, visitorId/g)];
      expect(src.indexOf("accountPinVisitorId(admin")).toBeLessThan(checks[checks.length - 1].index!);
    }
  });
  it("pembayaran Saldo bersama memakai resolver akun yang sama dengan PIN", async () => {
    expect(await read("supabase/functions/_shared/saldo-pay.ts")).toContain("pin_account_visitor_id");
  });
  it("layar Storage mengirim akun saldo yang login dan membaca storage milik akun", async () => {
    expect(await read("src/components/music/MusicStoragePurchase.tsx")).toContain("accountVisitorId");
    expect(await read("src/components/PlaylistTab.tsx")).toMatch(/user_music_storage"\)\.select\("\*"\)\.in\("visitor_id"/);
  });
});
