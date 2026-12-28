// Diskon event global (mis. Tahun Baru 2027). Sumber kebenaran: tabel `discount_events`
// lewat fungsi database `event_discount_pct()`. Produk toko/admin TIDAK memakai diskon ini.
// Pure TypeScript (tanpa import Deno) agar bisa diuji Vitest.

export interface DiscountEvent { percent: number; starts_at: string; ends_at: string; enabled: boolean }

/** Cermin `event_discount_pct_at` di database: persen terbesar dari event aktif pada waktu tertentu. */
export function eventPctAt(events: DiscountEvent[], atMs: number): number {
  let best = 0;
  for (const e of events) {
    if (!e.enabled) continue;
    if (Date.parse(e.starts_at) <= atMs && atMs < Date.parse(e.ends_at)) best = Math.max(best, Math.round(e.percent));
  }
  return Math.min(90, Math.max(0, best));
}

/** Potong harga dengan persen event; dibulatkan ke bawah (sama seperti floor di SQL). */
export function applyEventDiscount(price: number, pct: number): { final: number; cut: number } {
  const base = Math.max(0, Math.round(price));
  const p = Math.min(90, Math.max(0, Math.round(pct || 0)));
  const cut = Math.floor((base * p) / 100);
  return { final: base - cut, cut };
}

/** Persen diskon event yang sedang berlaku (0 bila tidak ada / gagal dibaca → harga normal). */
export async function getEventDiscountPct(admin: { rpc: (fn: string, args?: Record<string, unknown>) => any }): Promise<number> {
  try {
    const { data, error } = await admin.rpc("event_discount_pct");
    if (error) return 0;
    const n = Number(data);
    return Number.isFinite(n) ? Math.min(90, Math.max(0, Math.round(n))) : 0;
  } catch (_) {
    return 0;
  }
}

export interface ActiveEvent { id: string; title: string; percent: number; ends_at: string }

/** Event diskon yang sedang aktif (persen terbesar), atau null. Dipakai untuk label & voucher "sintetis" Lucky Royale. */
export async function getActiveEvent(admin: { from: (t: string) => any }): Promise<ActiveEvent | null> {
  try {
    const nowIso = new Date().toISOString();
    const { data, error } = await admin.from("discount_events").select("id, title, percent, ends_at")
      .eq("enabled", true).lte("starts_at", nowIso).gt("ends_at", nowIso)
      .order("percent", { ascending: false }).limit(1).maybeSingle();
    if (error || !data) return null;
    return data as ActiveEvent;
  } catch (_) {
    return null;
  }
}
