import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

/**
 * Aturan pemilik: diskon event global berlaku di semua jalur bayar (Saldo, koin, gem, kredit),
 * termasuk game untung-untungan dan toko koin/gem. Setiap fungsi di bawah harus membaca
 * persen event di server; bila ada yang lupa, harga yang ditampilkan dan yang dipotong bisa berbeda.
 */
const MUST_USE_EVENT = [
  "scratch-card", "lucky-draw", "slot-machine", "streak-lucky-wheel", "mystery-box-open", "spin-wheel",
  "faded-wheel", "discount-spin", "mystery-shop", "point-booster", "streak-mega-shop", "streak-shop-extras",
  "streak-shop-redeem", "streak-event-shop", "streak-expansion", "flash-deal-purchase", "streak-flash-sale", "auto-engagement",
  // jalur Saldo yang sudah ada sebelumnya
  "gem-purchase", "purchase-membership", "purchase-streak-coins", "luck-royale-nyawa",
];

// Sengaja tidak didiskon: nominal ditentukan pengguna atau bukan pembelian
const MUST_NOT_USE_EVENT = ["battle-manage", "boss-raid", "seller-checkout", "seller-shop"];

const read = (fn: string) => readFileSync(resolve(__dirname, "../../supabase/functions", fn, "index.ts"), "utf8");

describe("diskon event global: cakupan jalur bayar", () => {
  it.each(MUST_USE_EVENT)("%s memakai persen event dari server", (fn) => {
    const src = read(fn);
    expect(src).toMatch(/event-discount\.ts/);
    expect(src).toMatch(/getEventDiscountPct|getDiscountInfo|getActiveEvent/);
  });

  it("purchase-store-premium memakai satu aturan harga database untuk periksa harga dan bayar", () => {
    const src = read("purchase-store-premium");
    // store_membership_price menghitung diskon event + voucher; store_membership_purchase memanggil aturan yang sama.
    expect(src).toMatch(/rpc\("store_membership_price"/);
    expect(src).toMatch(/rpc\("store_membership_purchase"/);
    expect(src).not.toMatch(/applyEventDiscount/);
  });

  it.each(MUST_NOT_USE_EVENT)("%s tetap tanpa diskon event", (fn) => {
    expect(read(fn)).not.toMatch(/event-discount\.ts/);
  });
});
