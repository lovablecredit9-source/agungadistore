// Logika murni untuk event diskon (mis. Tahun Baru 2027). Server tetap yang menentukan harga;
// file ini hanya untuk tampilan (hitung mundur, label, harga coret).

export interface DiscountEventRow {
  id: string;
  title: string;
  percent: number;
  starts_at: string;
  ends_at: string;
  enabled: boolean;
}

export type EventPhase = "upcoming" | "active" | "ended" | "off";

export function eventPhase(e: DiscountEventRow | null | undefined, nowMs: number): EventPhase {
  if (!e || !e.enabled) return "off";
  if (nowMs < Date.parse(e.starts_at)) return "upcoming";
  if (nowMs < Date.parse(e.ends_at)) return "active";
  return "ended";
}

export interface Countdown { days: number; hours: number; minutes: number; seconds: number; totalMs: number }

export function countdownParts(targetMs: number, nowMs: number): Countdown {
  const total = Math.max(0, targetMs - nowMs);
  const s = Math.floor(total / 1000);
  return { days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), minutes: Math.floor((s % 3600) / 60), seconds: s % 60, totalMs: total };
}

export const pad2 = (n: number) => String(n).padStart(2, "0");

/** Harga setelah diskon event (dibulatkan ke bawah untuk potongan, sama seperti server). */
export function eventPrice(price: number, pct: number): number {
  const base = Math.max(0, Math.round(price));
  const p = Math.min(90, Math.max(0, Math.round(pct || 0)));
  return base - Math.floor((base * p) / 100);
}

export const formatWib = (iso: string) =>
  new Date(iso).toLocaleString("id-ID", { dateStyle: "long", timeStyle: "short", timeZone: "Asia/Jakarta" }) + " WIB";
