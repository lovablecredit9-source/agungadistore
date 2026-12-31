// Tampilan dan aturan akses per tier Membership toko (murni, diuji Vitest).
// Tier selalu berasal dari server (get_store_plus_info); file ini hanya menentukan warna, label, dan tema yang terbuka.
export type MemberTier = "none" | "premium" | "plus" | "plusplus";
export type PaidTier = Exclude<MemberTier, "none">;

export const tierRank = (t: string | null | undefined): number => (t === "plusplus" ? 3 : t === "plus" ? 2 : t === "premium" ? 1 : 0);
export const TIER_NAME: Record<PaidTier, string> = { premium: "Membership", plus: "Membership+", plusplus: "Membership++" };

/** Warna tier: Membership oranye, Membership+ merah, Membership++ hijau berapi. */
export const TIER_LOOK: Record<PaidTier, { badge: string; glow: string; name: string; card: string; ring: string; dot: string }> = {
  premium: {
    badge: "border-orange-300/70 bg-gradient-to-r from-orange-500 to-amber-500 text-white",
    glow: "shadow-[0_0_8px_rgba(249,115,22,0.45)]",
    name: "bg-gradient-to-r from-orange-500 to-amber-500",
    card: "border-orange-500/60 from-orange-500/15 to-amber-500/5",
    ring: "ring-orange-500/50", dot: "🟠",
  },
  plus: {
    badge: "border-red-300/70 bg-gradient-to-r from-red-600 to-rose-500 text-white",
    glow: "member-glow-red",
    name: "bg-gradient-to-r from-red-500 to-rose-400",
    card: "border-red-500/60 from-red-500/15 to-rose-500/5",
    ring: "ring-red-500/60", dot: "🔴",
  },
  plusplus: {
    badge: "border-emerald-300/70 bg-gradient-to-r from-emerald-600 via-green-500 to-lime-500 text-white",
    glow: "member-fire-green",
    name: "bg-gradient-to-r from-emerald-400 via-green-400 to-lime-300",
    card: "border-emerald-500/70 from-emerald-500/20 to-lime-500/5",
    ring: "ring-emerald-500/70", dot: "🟢",
  },
};

/** Label antrean bantuan per tier (bukan tulisan PRIORITAS abu-abu). */
export const PRIORITY_TAG: Record<PaidTier, { label: string; cls: string }> = {
  premium: { label: "🟠 MEMBERSHIP PRIORITY", cls: "bg-orange-500 text-white shadow-[0_0_8px_rgba(249,115,22,0.5)]" },
  plus: { label: "🔴 PRIORITY PLUS", cls: "bg-red-600 text-white member-glow-red" },
  plusplus: { label: "🟢🔥 PRIORITY PLUS PRO", cls: "bg-emerald-600 text-white member-fire-green" },
};
export const priorityTag = (tier: string | null | undefined) => (tier === "premium" || tier === "plus" || tier === "plusplus" ? PRIORITY_TAG[tier] : null);

/** Tema dan tier minimal yang membukanya. Terang, Gelap dan Otomatis gratis. Cermin server: _shared/store-membership.ts THEME_MIN_RANK. */
export const THEME_MIN_RANK: Record<string, number> = { light: 0, dark: 0, system: 0, gold: 1, silver: 1, diamond: 2, purple: 2, platinum: 3, custom: 3 };
export const themeAllowed = (theme: string, tier: string | null | undefined): boolean => theme in THEME_MIN_RANK && tierRank(tier) >= THEME_MIN_RANK[theme];
/** Tier yang dibutuhkan untuk tema yang masih terkunci; null bila sudah terbuka. */
export function themeRequiredTier(theme: string, tier: string | null | undefined): PaidTier | null {
  if (themeAllowed(theme, tier)) return null;
  const need = THEME_MIN_RANK[theme] ?? 3;
  return need >= 3 ? "plusplus" : need === 2 ? "plus" : "premium";
}

export type TierChange = "new" | "renew" | "upgrade" | "downgrade";
