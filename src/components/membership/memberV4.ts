// Aturan tampilan Membership V4 (murni, diuji Vitest). Semua angka berasal dari pengaturan server;
// baris bernilai 0/nonaktif tidak ditampilkan, jadi tidak ada manfaat palsu.
import type { MembershipConfig, MembershipState, StoreTier } from "@/hooks/useStoreMembership";

export const TIERS: StoreTier[] = ["premium", "plus", "plusplus"];
const rp = (n: number) => "Rp" + Number(n || 0).toLocaleString("id-ID");
const num = (n: number) => Number(n || 0).toLocaleString("id-ID");
const gb = (mb: number) => (mb >= 1024 ? `${+(mb / 1024).toFixed(1)} GB` : `${mb} MB`);

export const PRIORITY_LABEL: Record<StoreTier, string> = { premium: "🟠 Membership Priority", plus: "🔴 Priority Plus", plusplus: "🟢🔥 Priority Plus Pro" };
export const TIER_TAG: Record<StoreTier, string> = { premium: "KLASIK", plus: "RECOMMENDED", plusplus: "ULTIMATE EXCLUSIVE" };

export interface CategoryRow { label: string; values: Record<StoreTier, string> }
export interface Category { title: string; rows: CategoryRow[] }

type Cell = (c: MembershipConfig, t: StoreTier) => string | false | 0 | null | undefined;
const SPEC: [string, [string, Cell][]][] = [
  ["Voucher dan Diskon", [
    ["Voucher belanja harian", (c) => c.daily_enabled && c.daily_amount > 0 && rp(c.daily_amount)],
    ["Diskon produk pilihan admin", (c) => c.discount_enabled && c.discount_pct > 0 && `${c.discount_pct}% · maks. ${rp(c.discount_max)}`],
    ["Diskon pembelian fitur", (c) => c.general_discount_pct > 0 && `${c.general_discount_pct}%`],
    ["Diskon top-up Gems", (c) => c.topup_gem_pct > 0 && `${c.topup_gem_pct}%`],
    ["Diskon top-up Koin Streak", (c) => c.topup_coin_pct > 0 && `${c.topup_coin_pct}%`],
    ["Bonus deposit Saldo IN", (c) => (c.deposit_bonus_enabled && c.deposit_bonus_pct > 0 ? `${c.deposit_bonus_pct}%${c.deposit_bonus_max_tx ? ` · maks. ${rp(c.deposit_bonus_max_tx)}/deposit` : ""}` : "Bonus reguler")],
    ["Voucher tambahan per bulan", (c) => c.vouchers_enabled && c.voucher_count > 0 && `${c.voucher_count} × ${rp(c.voucher_amount)}`],
    ["Flash Sale lebih awal", (c) => c.flash_early_minutes > 0 && `${c.flash_early_minutes} menit`],
  ]],
  ["Bonus Harian", [
    ["Kredit Game otomatis", (c) => c.auto_daily_enabled && c.daily_credits > 0 && `${num(c.daily_credits)}/hari`],
    ["Tiket Lucky Draw otomatis", (c) => c.auto_daily_enabled && c.daily_tickets > 0 && `${c.daily_tickets}/hari`],
  ]],
  ["Bonus Bulanan", [
    ["Gems", (c) => (c.auto_monthly_enabled && c.m_gems > 0 ? `${num(c.m_gems)} otomatis` : c.monthly_enabled && c.monthly_gems > 0 && `${num(c.monthly_gems)} (klaim)`)],
    ["Koin Streak", (c) => c.auto_monthly_enabled && c.m_coins > 0 && `${num(c.m_coins)} otomatis`],
    ["Kredit Game bulanan", (c) => c.monthly_enabled && c.monthly_credits > 0 && `${num(c.monthly_credits)} (klaim)`],
    ["Kredit Game mingguan", (c) => c.weekly_enabled && c.weekly_credits > 0 && `${num(c.weekly_credits)} (klaim)`],
  ]],
  ["Anon Chat dan Fire Pass", [
    ["Anon Chat Premium", (c) => c.auto_monthly_enabled && c.m_anon_days > 0 && `${c.m_anon_days} hari/periode`],
    ["Voucher Anon Chat", (c) => c.auto_monthly_enabled && c.m_anon_voucher_days > 0 && `1 × ${c.m_anon_voucher_days} hari`],
    ["Akses Fire Pass penuh", (c) => c.firepass_access && "Selama aktif"],
    ["Token Fire Pass", (c) => c.m_firepass_tokens > 0 && `${num(c.m_firepass_tokens)}/periode`],
  ]],
  ["Storage", [["Bonus Storage Musik", (c) => c.storage_bonus_mb > 0 && `${gb(c.storage_bonus_mb)} selama aktif`]]],
  ["Lucky Draw dan Server Luck", [
    ["Tiket Lucky Draw gratis", (c) => c.auto_daily_enabled && c.daily_tickets > 0 && `${c.daily_tickets}/hari`],
    ["Kupon Server Luck x8 (2 jam)", (c) => c.auto_monthly_enabled && c.m_luck_x8 > 0 && `${c.m_luck_x8}/periode`],
  ]],
  ["Streak", [
    ["Streak Protector", (c) => c.auto_monthly_enabled && c.m_protectors > 0 && `${c.m_protectors}/periode`],
    ["Skip Quest mingguan", (c) => c.auto_monthly_enabled && c.m_skip_quests > 0 && `${c.m_skip_quests}/periode`],
  ]],
  ["Hadiah", [
    ["Gift Box bulanan", (c) => c.giftbox_enabled && [c.giftbox_credits && `${c.giftbox_credits} Kredit`, c.giftbox_gems && `${c.giftbox_gems} Gems`, c.giftbox_storage_mb && gb(c.giftbox_storage_mb), c.giftbox_voucher_amount && `voucher ${rp(c.giftbox_voucher_amount)}`].filter(Boolean).join(" · ")],
    ["Gift Membership ke teman", (c) => c.gift_enabled && "Tersedia"],
  ]],
  ["Prioritas Chat", [["Antrean bantuan admin", (c, t) => c.chat_priority && PRIORITY_LABEL[t]]]],
];

/** Perbandingan tiga tier per kategori; baris yang kosong di semua tier dibuang. */
export function benefitCategories(configs: Record<StoreTier, MembershipConfig>): Category[] {
  return SPEC.map(([title, rows]) => ({
    title,
    rows: rows.map(([label, cell]) => ({ label, values: Object.fromEntries(TIERS.map((t) => [t, cell(configs[t], t) || "—"])) as Record<StoreTier, string> }))
      .filter((r) => TIERS.some((t) => r.values[t] !== "—")),
  })).filter((c) => c.rows.length > 0);
}

/** Ringkasan singkat untuk kartu tier (maksimal 6 baris). */
export function cardHighlights(c: MembershipConfig, tier: StoreTier): string[] {
  return [
    c.auto_daily_enabled && c.daily_credits > 0 && `${num(c.daily_credits)} Kredit Game setiap hari${c.daily_tickets > 0 ? " + tiket Lucky Draw" : ""}`,
    c.daily_enabled && c.daily_amount > 0 && `Voucher belanja ${rp(c.daily_amount)}/hari`,
    c.storage_bonus_mb > 0 && `Bonus Storage Musik ${gb(c.storage_bonus_mb)}`,
    c.firepass_access && `Fire Pass penuh${c.m_firepass_tokens > 0 ? ` + ${num(c.m_firepass_tokens)} token` : ""} & Anon Chat Premium`,
    c.auto_monthly_enabled && c.m_gems + c.m_coins > 0 && `${num(c.m_gems)} Gems + ${num(c.m_coins)} Koin Streak/bulan`,
    c.topup_gem_pct > 0 && `Top-up Gems & Koin −${c.topup_gem_pct}%, bonus deposit ${c.deposit_bonus_pct}%`,
    c.discount_enabled && c.discount_pct > 0 && `Diskon ${c.general_discount_pct > 0 ? c.general_discount_pct : c.discount_pct}% pembelian`,
    c.flash_early_minutes > 0 && `Flash Sale ${c.flash_early_minutes} menit lebih awal`,
    c.chat_priority && PRIORITY_LABEL[tier],
  ].filter(Boolean).slice(0, 6) as string[];
}

export type HistoryKind = "Diskon" | "Pembelian" | "Voucher" | "Bonus harian" | "Bonus bulanan" | "Fire Pass" | "Bonus deposit" | "Pemakaian" | "Event" | "Klaim";
export interface HistoryRow { kind: HistoryKind; text: string; at: string }
const TIER_LABEL: Record<string, string> = { premium: "Membership", plus: "Membership+", plusplus: "Membership++" };
const GRANT_KIND: Record<string, HistoryKind> = { daily: "Bonus harian", monthly: "Bonus bulanan", firepass: "Fire Pass", deposit_bonus: "Bonus deposit", perk_use: "Pemakaian", event: "Event" };

/** Riwayat Eksklusif: gabungan pembelian, voucher, klaim dan semua bonus yang tercatat di server, terbaru dulu. */
export function exclusiveHistory(s: MembershipState | undefined | null): HistoryRow[] {
  if (!s) return [];
  const rows: HistoryRow[] = [
    ...s.history.map((h) => ({ kind: "Pembelian" as const, text: `${h.plan_name} · ${h.duration_days} hari · ${rp(h.price_paid)}${h.discount_applied ? ` (harga awal ${rp(h.list_price || 0)}, potongan ${rp(h.discount_applied)})` : ""}${h.gifted_by_name ? ` · dari @${h.gifted_by_name}` : ""}${h.ended_reason?.startsWith("tier_change") ? " · dihentikan karena ganti tier" : ""}`, at: h.created_at || h.starts_at })),
    ...s.vouchers.map((v) => ({ kind: "Voucher" as const, text: `${rp(v.discount_amount)} · ${v.code} · ${v.used_count >= v.max_uses ? "digunakan" : "diterima"}`, at: v.expires_at || "" })),
    ...s.claims.filter((c) => c.claim_type !== "daily_voucher").map((c) => ({ kind: "Klaim" as const, text: c.reward_summary, at: c.created_at })),
    ...(s.v4?.grants || []).map((g) => ({ kind: GRANT_KIND[g.kind] || ("Klaim" as const), text: g.summary, at: g.created_at })),
    ...(s.discounts || []).map((d) => ({ kind: "Diskon" as const, text: `${d.kind === "gems" ? "Top-up Gems" : "Top-up Koin Streak"} · ${d.item || ""} · harga awal ${rp(d.list_price)} · ${d.source === "member" && d.tier ? TIER_LABEL[d.tier] || "Membership" : "Event"} ${d.pct}% (−${rp(d.cut)}) · dibayar ${rp(d.paid)}`, at: d.created_at })),
  ];
  return rows.filter((r) => r.text).sort((a, b) => (Date.parse(b.at) || 0) - (Date.parse(a.at) || 0));
}

/** Sisa kuota sebuah perk pada periode berjalan. */
export const perkLeft = (s: MembershipState | undefined | null, kind: "skip_quest" | "luck_x8"): number =>
  (s?.v4?.perks || []).filter((p) => p.kind === kind).reduce((n, p) => n + Math.max(0, p.granted - p.used), 0);

/** Voucher milik akun yang ditawarkan saat membeli paket seharga `price`. Keputusan akhir tetap di server (store_membership_price). */
export function usableMemberVouchers(vouchers: MembershipState["vouchers"] | undefined | null, price: number, now = Date.now()): MembershipState["vouchers"] {
  return (vouchers || []).filter((v) => v.used_count < v.max_uses && (!v.expires_at || new Date(v.expires_at).getTime() > now)
    && v.source !== "lucky_spin" && !v.source.startsWith("plus_") && price >= (Number(v.min_purchase) || 0));
}

/** Manfaat yang berbeda antara dua tier (untuk peringatan upgrade/downgrade), dari pengaturan server. */
export function changedBenefits(configs: Record<StoreTier, MembershipConfig>, from: StoreTier, to: StoreTier): { label: string; before: string; after: string }[] {
  return benefitCategories(configs).flatMap((c) => c.rows).filter((r) => r.values[from] !== r.values[to])
    .map((r) => ({ label: r.label, before: r.values[from], after: r.values[to] }))
    .filter((r, i, all) => all.findIndex((x) => x.label === r.label) === i);
}
