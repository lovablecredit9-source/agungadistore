import { describe, it, expect } from "vitest";
import { applyEventDiscount, eventPctAt, getEventDiscountPct, type DiscountEvent } from "../../supabase/functions/_shared/event-discount";
import { computeGemOrder } from "../../supabase/functions/_shared/gem-order";
import { discountedMembershipPrice } from "../../supabase/functions/_shared/membership-discount";

// 1 Januari 2027 00:00 WIB = 31 Desember 2026 17:00 UTC; berlaku tepat 24 jam.
const NEW_YEAR: DiscountEvent = { percent: 50, starts_at: "2026-12-31T17:00:00Z", ends_at: "2027-01-01T17:00:00Z", enabled: true };
const at = (iso: string) => Date.parse(iso);

describe("Diskon Tahun Baru 2027 — jendela waktu (WIB)", () => {
  it("belum aktif 1 detik sebelum 00:00 WIB tanggal 1 Januari", () => {
    expect(eventPctAt([NEW_YEAR], at("2027-01-01T00:00:00+07:00") - 1000)).toBe(0);
  });
  it("aktif tepat pukul 00:00:00 WIB tanggal 1 Januari 2027", () => {
    expect(eventPctAt([NEW_YEAR], at("2027-01-01T00:00:00+07:00"))).toBe(50);
  });
  it("masih aktif siang hari dan 1 detik sebelum 00:00 WIB tanggal 2 Januari", () => {
    expect(eventPctAt([NEW_YEAR], at("2027-01-01T12:00:00+07:00"))).toBe(50);
    expect(eventPctAt([NEW_YEAR], at("2027-01-02T00:00:00+07:00") - 1000)).toBe(50);
  });
  it("berakhir tepat 00:00 WIB tanggal 2 Januari (selama 1 hari)", () => {
    expect(eventPctAt([NEW_YEAR], at("2027-01-02T00:00:00+07:00"))).toBe(0);
  });
  it("event yang dimatikan admin tidak memberi diskon", () => {
    expect(eventPctAt([{ ...NEW_YEAR, enabled: false }], at("2027-01-01T12:00:00+07:00"))).toBe(0);
  });
  it("jika ada beberapa event aktif, diambil yang terbesar (tidak ditumpuk)", () => {
    expect(eventPctAt([NEW_YEAR, { ...NEW_YEAR, percent: 20 }], at("2027-01-01T12:00:00+07:00"))).toBe(50);
  });
});

describe("Diskon event — perhitungan harga", () => {
  it("50% memotong harga, dibulatkan ke bawah untuk potongan", () => {
    expect(applyEventDiscount(25000, 50)).toEqual({ final: 12500, cut: 12500 });
    expect(applyEventDiscount(9999, 50)).toEqual({ final: 5000, cut: 4999 });
  });
  it("tanpa event harga tetap normal", () => {
    expect(applyEventDiscount(25000, 0)).toEqual({ final: 25000, cut: 0 });
  });
  it("pesanan Gem: harga satuan didiskon lalu dikali jumlah; isi Gem tidak berubah", () => {
    const pkg = { price: 10000, gems: 100, bonus_gems: 10 };
    const normal = computeGemOrder(pkg, 3);
    const promo = computeGemOrder(pkg, 3, 50);
    expect(normal.ok && normal.totalPrice).toBe(30000);
    expect(promo.ok && promo.totalPrice).toBe(15000);
    expect(promo.ok && promo.totalGems).toBe(330);
    expect(promo.ok && promo.eventDiscountTotal).toBe(15000);
  });
  it("harga membership memakai persen event yang sama", () => {
    expect(discountedMembershipPrice(40000, 50).final).toBe(20000);
  });
  it("jika pembacaan event gagal, harga normal dipakai (tidak ada diskon liar)", async () => {
    const failing = { rpc: async () => ({ data: null, error: { message: "x" } }) };
    const throwing = { rpc: () => { throw new Error("down"); } };
    expect(await getEventDiscountPct(failing)).toBe(0);
    expect(await getEventDiscountPct(throwing)).toBe(0);
    expect(await getEventDiscountPct({ rpc: async () => ({ data: 50, error: null }) })).toBe(50);
  });
});
