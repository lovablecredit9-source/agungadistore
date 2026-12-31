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
  return Math.min(99, Math.max(0, best));
}

/** Batas potongan event per transaksi (pengaturan admin). Sama untuk semua pembeli, jadi aman disimpan per modul. */
let eventCap: { pct: number; maxCut: number | null } = { pct: 0, maxCut: null };
export function setEventCap(pct: number, maxCut: number | null): void { eventCap = { pct: Math.round(pct || 0), maxCut: maxCut != null && maxCut > 0 ? Math.floor(maxCut) : null }; }
/** Batas potongan untuk persen ini; hanya berlaku bila persen itu adalah persen event (bukan diskon member). */
export function eventCapFor(pct: number): number | null { return eventCap.maxCut != null && pct > 0 && Math.round(pct) === eventCap.pct ? eventCap.maxCut : null; }

/** Potong harga dengan persen diskon; dibulatkan ke bawah (sama seperti floor di SQL) dan dibatasi batas potongan event. */
export function applyEventDiscount(price: number, pct: number): { final: number; cut: number } {
  const base = Math.max(0, Math.round(price));
  const p = Math.min(99, Math.max(0, Math.round(pct || 0)));
  const cap = eventCapFor(p);
  const cut = Math.min(Math.floor((base * p) / 100), cap ?? Number.MAX_SAFE_INTEGER);
  return { final: base - cut, cut };
}

export type DiscountKind = "general" | "gems" | "coins";

export interface DiscountInfo { pct: number; eventPct: number; memberPct: number; tier: string; /** Sumber persen yang dipakai. */ source: "member" | "event" | "none" }
const clampPct = (v: unknown) => { const n = Number(v); return Number.isFinite(n) ? Math.min(99, Math.max(0, Math.round(n))) : 0; };

/** Bentuk jawaban `event_discount_info` menjadi DiscountInfo (murni, diuji Vitest). Diskon kategori member menang hanya bila lebih besar dari event. */
export function parseDiscountInfo(data: unknown): DiscountInfo {
  if (data == null) return { pct: 0, eventPct: 0, memberPct: 0, tier: "none", source: "none" };
  if (typeof data !== "object") { const p = clampPct(data); return { pct: p, eventPct: p, memberPct: 0, tier: "none", source: p > 0 ? "event" : "none" }; } // bentuk lama: hanya angka persen
  const d = data as Record<string, unknown>;
  const eventPct = clampPct(d.event_pct), memberPct = clampPct(d.member_pct), pct = clampPct(d.pct);
  return { pct, eventPct, memberPct, tier: typeof d.tier === "string" ? d.tier : "none", source: pct <= 0 ? "none" : memberPct > eventPct ? "member" : "event" };
}

/**
 * Diskon yang berlaku untuk pembelian ini: diskon event, atau diskon tier Membership bila lebih besar
 * (tidak pernah ditumpuk). Tanpa visitorId hanya diskon event. Gagal dibaca → 0 (harga normal).
 */
export async function getDiscountInfo(admin: { rpc: (fn: string, args?: Record<string, unknown>) => any }, visitorId?: string | null, kind: DiscountKind = "general"): Promise<DiscountInfo> {
  try {
    const { data, error } = await admin.rpc("event_discount_info", { p_visitor_id: visitorId || "", p_kind: kind });
    if (error) return parseDiscountInfo(null);
    const info = parseDiscountInfo(data);
    if (data && typeof data === "object" && info.eventPct >= info.memberPct) setEventCap(info.eventPct, data.max_cut == null ? null : Number(data.max_cut));
    return info;
  } catch (_) {
    return parseDiscountInfo(null);
  }
}

/** Persen saja (lihat getDiscountInfo). */
export async function getEventDiscountPct(admin: { rpc: (fn: string, args?: Record<string, unknown>) => any }, visitorId?: string | null, kind: DiscountKind = "general"): Promise<number> {
  return (await getDiscountInfo(admin, visitorId, kind)).pct;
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
