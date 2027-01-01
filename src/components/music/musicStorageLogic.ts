export type StoragePkg = {
  id: string; name: string; storage_mb: number; price: number;
  /** Masa aktif paket dalam hari (dari database). */
  duration_days: number;
  is_recommended?: boolean; is_best_value?: boolean;
};

/** Baris `storage_packages` → StoragePkg. Paket lama tanpa durasi dianggap 30 hari, sama seperti server. */
export function toStoragePkg(row: Record<string, unknown>): StoragePkg {
  return {
    id: String(row.id), name: String(row.name ?? ""), storage_mb: Number(row.storage_mb) || 0, price: Number(row.price) || 0,
    duration_days: Math.max(1, Number(row.duration_days) || 30),
    is_recommended: !!row.is_recommended, is_best_value: !!row.is_best_value,
  };
}

export const formatRupiah = (n: number) => `Rp${Math.round(Number(n) || 0).toLocaleString("id-ID")}`;

export function formatMb(mb: number) {
  if (mb >= 1024) { const gb = mb / 1024; return `${Number.isInteger(gb) ? gb : gb.toFixed(1)} GB`; }
  return `${mb} MB`;
}

export const durationLabel = (days: number) => `${days} hari`;
/** Harga per GB untuk seluruh masa aktif paket. */
export const pricePerGb = (p: Pick<StoragePkg, "price" | "storage_mb">) => Math.round(p.price / Math.max(1 / 1024, p.storage_mb / 1024));
/** Perkiraan harga per 30 hari, supaya paket beda durasi bisa dibandingkan. */
export const pricePer30Days = (p: Pick<StoragePkg, "price" | "duration_days">) => Math.round((p.price / Math.max(1, p.duration_days)) * 30);

/** Kapasitas yang tersedia (MB), dari kecil ke besar. */
export function capacities(pkgs: StoragePkg[]): number[] {
  return [...new Set(pkgs.map((p) => p.storage_mb))].sort((a, b) => a - b);
}
/** Pilihan durasi untuk satu kapasitas, dari yang terpendek. */
export function durationsFor(pkgs: StoragePkg[], storageMb: number): StoragePkg[] {
  return pkgs.filter((p) => p.storage_mb === storageMb).sort((a, b) => a.duration_days - b.duration_days || a.price - b.price);
}

/**
 * Badge paket. Tanda dari admin (is_recommended / is_best_value) dipakai bila ada;
 * bila admin tidak menandai apa pun: Recommended = paket tengah, Best Value = termurah per MB per hari. Hanya bila >1 paket.
 */
export function pickBadges(pkgs: StoragePkg[]): { recommendedId: string | null; bestValueId: string | null } {
  if (pkgs.length < 2) return { recommendedId: null, bestValueId: null };
  const flaggedRec = pkgs.find((p) => p.is_recommended); const flaggedBest = pkgs.find((p) => p.is_best_value);
  if (flaggedRec || flaggedBest) return { recommendedId: flaggedRec?.id ?? null, bestValueId: flaggedBest?.id ?? null };
  const recommendedId = pkgs[Math.floor((pkgs.length - 1) / 2)].id;
  const unit = (p: StoragePkg) => p.price / (p.storage_mb * Math.max(1, p.duration_days));
  const priced = pkgs.filter((p) => p.storage_mb > 0 && p.price > 0);
  const best = priced.reduce<StoragePkg | null>((b, p) => (!b || unit(p) < unit(b) ? p : b), null);
  return { recommendedId, bestValueId: best?.id ?? null };
}

export type StorageRow = { id: string; storage_mb: number; voucher_code?: string | null; redeemed_at?: string | null; expires_at?: string | null; duration_days?: number | null; package_name?: string | null; price_paid?: number | null };
/** Ringkasan kapasitas tambahan milik akun: yang masih aktif, yang sudah berakhir dan masa aktif terdekat. */
export function storageSummary(rows: StorageRow[], now = Date.now()) {
  const isActive = (r: StorageRow) => !r.expires_at || new Date(r.expires_at).getTime() > now;
  const active = rows.filter(isActive);
  const expired = rows.filter((r) => !isActive(r));
  const dated = active.filter((r) => r.expires_at).sort((a, b) => new Date(a.expires_at!).getTime() - new Date(b.expires_at!).getTime());
  return { active, expired, activeMb: active.reduce((s, r) => s + (Number(r.storage_mb) || 0), 0), nearestExpiry: dated[0]?.expires_at ?? null };
}
export const daysLeft = (iso: string, now = Date.now()) => Math.max(0, Math.ceil((new Date(iso).getTime() - now) / 86400000));

/** Kuota gratis setiap akun (2 GB), sama dengan pemutar musik. */
export const FREE_STORAGE_MB = 2048;
