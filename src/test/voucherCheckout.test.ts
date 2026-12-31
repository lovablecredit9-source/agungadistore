import { describe, expect, it } from "vitest";
import { appliedVoucherCode, payableVoucher, voucherRejectReason } from "@/lib/voucherCheckout";
import { usableMemberVouchers } from "@/components/membership/memberV4";

// Aturan pemilik: voucher yang ditolak tidak boleh menggagalkan pembelian, dan alasannya harus jelas.
describe("voucher di layar pembelian", () => {
  it("kode yang belum diterapkan atau ditolak tidak ikut dibayar", () => {
    expect(appliedVoucherCode(null)).toBe("");
    expect(appliedVoucherCode({ code: " FOLLOW-1 " })).toBe("FOLLOW-1");
    expect(payableVoucher("SALAH", "Voucher tidak ditemukan")).toBeNull();
    expect(payableVoucher("BOT10", null)).toBe("BOT10");
    expect(payableVoucher("", null)).toBeNull();
  });

  it("alasan penolakan dari server ditampilkan, bukan pesan umum", () => {
    expect(voucherRejectReason("Voucher ini berlaku untuk belanja minimal Rp 50.000")).toBe("Voucher ini berlaku untuk belanja minimal Rp 50.000");
    expect(voucherRejectReason("Voucher ini bukan milik akun kamu")).toBe("Voucher ini bukan milik akun kamu");
    expect(voucherRejectReason("Voucher diskon sudah expired")).toBe("Voucher sudah kedaluwarsa");
    expect(voucherRejectReason("")).toBe("Gagal memeriksa voucher. Coba lagi.");
  });

  it("pembelian Membership hanya menawarkan voucher milik akun yang masih bisa dipakai", () => {
    const now = Date.parse("2026-12-31T07:00:00Z");
    const v = (code: string, o: Partial<{ source: string; used_count: number; expires_at: string | null; min_purchase: number }> = {}) =>
      ({ code, discount_amount: 5000, min_purchase: 0, max_uses: 1, used_count: 0, expires_at: "2027-01-05T00:00:00Z", source: "follow_store", ...o });
    const list = [v("OK"), v("DAILY", { source: "premium_daily" }), v("USED", { used_count: 1 }), v("OLD", { expires_at: "2026-12-30T00:00:00Z" }),
      v("LUCKY", { source: "lucky_spin" }), v("PLUS", { source: "plus_monthly" }), v("MIN", { min_purchase: 50000 })];
    expect(usableMemberVouchers(list, 20000, now).map((x) => x.code)).toEqual(["OK", "DAILY"]);
    expect(usableMemberVouchers(list, 99900, now).map((x) => x.code)).toEqual(["OK", "DAILY", "MIN"]);
    expect(usableMemberVouchers(undefined, 20000, now)).toEqual([]);
  });
});
