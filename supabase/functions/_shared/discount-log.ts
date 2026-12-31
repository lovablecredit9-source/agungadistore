// Catatan diskon top-up (Gems, Koin Streak): harga awal, tier, persen, potongan dan total dibayar.
// Ditulis setelah pembayaran berhasil; kegagalan mencatat tidak membatalkan pembelian yang sudah dibayar.
import type { DiscountInfo } from "./event-discount.ts";
import { tierLabel, type Tier } from "./store-membership.ts";

const rp = (n: number) => `Rp${Math.round(n).toLocaleString("id-ID")}`;

/** Keterangan singkat untuk riwayat transaksi; kosong bila tidak ada potongan. */
export function discountNote(listPrice: number, paid: number, info: DiscountInfo): string {
  const cut = Math.max(0, Math.round(listPrice) - Math.round(paid));
  if (cut <= 0 || info.pct <= 0) return "";
  const who = info.source === "member" && ["premium", "plus", "plusplus"].includes(info.tier) ? `Diskon ${tierLabel(info.tier as Tier)}` : "Diskon event";
  return ` · harga awal ${rp(listPrice)}, ${who} ${info.pct}% (−${rp(cut)})`;
}

// deno-lint-ignore no-explicit-any
export async function logDiscount(admin: any, o: { visitorId: string; balanceId?: string | null; kind: "gems" | "coins"; item: string; listPrice: number; paid: number; info: DiscountInfo }): Promise<void> {
  const cut = Math.max(0, Math.round(o.listPrice) - Math.round(o.paid));
  if (cut <= 0) return;
  const { error } = await admin.from("purchase_discount_log").insert({
    user_balance_id: o.balanceId ?? null, visitor_id: o.visitorId, kind: o.kind, item: o.item.slice(0, 120), list_price: Math.round(o.listPrice),
    tier: o.info.tier === "none" ? null : o.info.tier, source: o.info.source === "member" ? "member" : "event", pct: o.info.pct, cut, paid: Math.round(o.paid),
  });
  if (error) console.error("purchase_discount_log", error.message);
}
