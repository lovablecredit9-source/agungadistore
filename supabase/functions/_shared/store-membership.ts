// Aturan murni membership toko (dipakai edge function dan diuji Vitest): masa aktif, penerima hadiah,
// dan diskon produk Membership+.
export type Tier = "premium" | "plus" | "plusplus";

export const tierLabel = (t: Tier) => t === "plusplus" ? "Membership++" : t === "plus" ? "Membership+" : "Membership";

/** Perpanjangan dimulai dari masa aktif terjauh pada tingkat yang sama; kalau sudah habis, dari sekarang. */
export function extendWindow(latestExpiresAt: string | null, durationDays: number, now = Date.now()): { startsAt: string; expiresAt: string; renewal: boolean } {
  const latest = latestExpiresAt ? new Date(latestExpiresAt).getTime() : 0;
  const renewal = latest > now;
  const start = renewal ? latest : now;
  return { startsAt: new Date(start).toISOString(), expiresAt: new Date(start + Math.max(1, Math.floor(durationDays)) * 86400000).toISOString(), renewal };
}

/** Penerima hadiah dicari lewat username atau ID akun. */
export function giftTargetQuery(raw: unknown): { kind: "id" | "username"; value: string } | null {
  const v = String(raw ?? "").trim().replace(/^@/, "");
  if (v.length < 3 || v.length > 64) return null;
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)) return { kind: "id", value: v.toLowerCase() };
  return { kind: "username", value: v };
}

export type PlusDiscountConfig = { discount_enabled?: boolean; discount_pct?: number; discount_max?: number; discount_min_purchase?: number };

/**
 * Potongan Membership+ untuk satu transaksi produk toko: persen dari subtotal, dibatasi potongan maksimal,
 * hanya bila produk diikutkan admin, belanja mencapai minimum, dan bukan harga Flash Sale.
 */
export function plusProductCut(subtotal: number, cfg: PlusDiscountConfig, o: { isPlus: boolean; eligible: boolean; isFlash: boolean }): number {
  if (!o.isPlus || !o.eligible || o.isFlash || cfg.discount_enabled === false) return 0;
  const pct = Math.max(0, Math.min(50, Number(cfg.discount_pct) || 0));
  if (pct <= 0 || subtotal <= 0 || subtotal < (Number(cfg.discount_min_purchase) || 0)) return 0;
  const cut = Math.floor((subtotal * pct) / 100);
  const max = Number(cfg.discount_max) || 0;
  return Math.min(subtotal, max > 0 ? Math.min(cut, max) : cut);
}

/** Menit akses awal Flash Sale: Membership+ memakai yang terbesar dari dua tingkat. */
export function flashEarlyMinutes(tier: "none" | Tier, premiumMinutes: number, plusMinutes: number, ultimateMinutes = 120): number {
  if (tier === "plusplus") return Math.max(premiumMinutes || 0, plusMinutes || 0, ultimateMinutes || 0);
  if (tier === "plus") return Math.max(premiumMinutes || 0, plusMinutes || 0);
  return tier === "premium" ? Math.max(0, premiumMinutes || 0) : 0;
}

/** Priority ordering for store support; no 24-hour service promise. */
export const membershipTierRank = (tier: string | null | undefined): number => tier === "plusplus" ? 3 : tier === "plus" ? 2 : tier === "premium" ? 1 : 0;

/** Purchase ledger entries are debits; splitting preserves the exact charged total. */
export function purchaseDebitPart(total: number, quantity: number, index: number): number {
  const unit = Math.floor(total / quantity);
  return -(index === 0 ? total - unit * (quantity - 1) : unit);
}

/** Tema aplikasi dan tier minimal yang membukanya (0 = gratis untuk semua). Cermin klien: src/lib/themeAccess.ts. */
export const THEME_MIN_RANK: Record<string, number> = { light: 0, dark: 0, system: 0, gold: 1, silver: 1, diamond: 2, purple: 2, platinum: 3, custom: 3 };
export const themeAllowed = (theme: string, tier: string | null | undefined): boolean => theme in THEME_MIN_RANK && membershipTierRank(tier) >= THEME_MIN_RANK[theme];

export type TierChange = "new" | "renew" | "upgrade" | "downgrade";
/** Cermin `_store_membership_change` di database: jenis pembelian dari tier yang sedang aktif. */
export function tierChangeKind(activeTiers: string[], target: Tier): TierChange {
  if (activeTiers.includes(target)) return "renew";
  const others = activeTiers.filter((t) => t !== target);
  if (!others.length) return "new";
  return membershipTierRank(target) > Math.max(...others.map(membershipTierRank)) ? "upgrade" : "downgrade";
}
