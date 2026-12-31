import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { PlusConfig } from "./useStorePlus";
export type StoreTier = "premium" | "plus" | "plusplus";
export interface MembershipConfig extends PlusConfig {
  tier_enabled: boolean; daily_enabled: boolean; daily_amount: number; daily_min_purchase: number;
  monthly_coins: number; giftbox_coins: number; storage_bonus_mb: number;
  auto_daily_enabled: boolean; daily_credits: number; daily_tickets: number;
  auto_monthly_enabled: boolean; m_gems: number; m_coins: number; m_firepass_tokens: number; firepass_access: boolean;
  m_anon_days: number; m_anon_voucher_days: number; m_protectors: number; m_skip_quests: number; m_luck_x8: number;
  general_discount_pct: number; topup_gem_pct: number; topup_coin_pct: number;
  deposit_bonus_enabled: boolean; deposit_bonus_pct: number; deposit_bonus_max_tx: number; deposit_bonus_max_day: number; deposit_bonus_max_month: number;
  gift_ticket_enabled: boolean; gift_credits_enabled: boolean; gift_gems_enabled: boolean; gift_voucher_enabled: boolean; gift_storage_enabled: boolean;
}
export interface MembershipPlan { id: string; name: string; duration_days: number; price: number; tier: StoreTier }
export interface MemberClaim { claim_type: string; claim_date: string; reward_summary: string; created_at: string }
export interface MemberVoucher { code: string; discount_amount: number; min_purchase: number; max_uses: number; used_count: number; expires_at: string | null; source: string }
export interface MemberHistory { plan_name: string; tier: StoreTier; duration_days: number; price_paid: number; starts_at: string; expires_at: string; is_active: boolean; gifted_by_name: string | null; recipient_username: string | null; trx_id: string | null; created_at?: string; quantity?: number; list_price?: number | null; discount_applied?: number | null; ended_at?: string | null; ended_reason?: string | null }
export interface MemberGrant { kind: string; tier: string; period_key: string; summary: string; items: Record<string, unknown>; created_at: string }
export interface MemberDiscount { kind: "gems" | "coins"; item: string | null; list_price: number; tier: string | null; source: "member" | "event"; pct: number; cut: number; paid: number; created_at: string }
export interface MembershipV4 {
  effect_off: boolean; grants: MemberGrant[]; perks: { kind: "skip_quest" | "luck_x8"; granted: number; used: number; expires_at: string }[];
  period: { start: string; end: string; since: string; until: string } | null; today_done: boolean; anon_until: string | null;
  anon_vouchers: { code: string; days: number; used_count: number; max_uses: number; expires_at: string | null }[];
  streak: { protectors: number; coins: number } | null;
  deposit_bonus: { pct: number; max_tx: number; max_day: number; max_month: number; used_month: number } | null;
}
export interface MembershipInfo { tier: StoreTier | "none"; plus_expires_at: string | null; premium_expires_at: string | null; expires_at?: string | null; effect_off?: boolean; theme?: string | null }
export interface MembershipState {
  v4?: MembershipV4 | null; extra_gifts: { trx_id: string; recipient_username: string; kind: string; quantity: number; created_at: string; status: string }[];
  storage_items: { voucher_code: string; storage_mb: number; expires_at: string | null }[]; info: MembershipInfo; storage_bonus_mb: number;
  claims: MemberClaim[]; vouchers: MemberVoucher[]; history: MemberHistory[]; gifts: MemberHistory[]; discounts?: MemberDiscount[];
  /** false = server membaca hak membership tanpa sesi login; data pribadi dikosongkan dan pembelian butuh masuk lagi. */
  session?: boolean; session_code?: string;
}
export const STORE_TIERS: StoreTier[] = ["premium", "plus", "plusplus"];
export const STORE_NAMES: Record<StoreTier, string> = { premium: "Membership", plus: "Membership+", plusplus: "Membership++" };

/** Pesan asli dari server untuk panggilan fungsi yang gagal (bukan "non-2xx status code"). */
export async function functionError(error: unknown, data: { error?: string; code?: string } | null | undefined): Promise<Error & { code?: string; needLogin?: boolean; voucherError?: boolean }> {
  let body: Record<string, unknown> | null = data && typeof data === "object" ? (data as Record<string, unknown>) : null;
  const ctx = (error as { context?: Response } | null)?.context;
  if (!body?.error && ctx && typeof ctx.clone === "function") { try { body = await ctx.clone().json(); } catch { /* bukan JSON */ } }
  const offline = typeof navigator !== "undefined" && navigator.onLine === false;
  const message = String(body?.error || (offline ? "Tidak ada koneksi internet." : (error as Error | null)?.message || "Server belum menjawab. Coba lagi."));
  return Object.assign(new Error(message), { code: body?.code as string | undefined, needLogin: body?.needLogin === true, voucherError: body?.voucherError === true });
}

/**
 * Hak membership dari akun saldo. Tier dan masa aktif dibaca langsung dari server tanpa bergantung pada sesi login
 * (`info`), sehingga status tidak pernah tampil "tidak aktif" hanya karena rincian (`state`) gagal dimuat.
 */
export function useStoreMembership(visitorId: string | null) {
  const catalogue = useQuery({ queryKey: ["store-membership-catalogue"], queryFn: async () => {
    const [plans, ...configs] = await Promise.all([
      supabase.from("store_premium_plans").select("id,name,duration_days,price,tier").eq("is_active", true).order("sort_order"),
      ...STORE_TIERS.map((tier) => supabase.rpc("get_store_membership_config", { p_tier: tier })),
    ]);
    if (plans.error) throw plans.error;
    for (const c of configs) if (c.error) throw c.error;
    return { plans: plans.data as MembershipPlan[], configs: Object.fromEntries(STORE_TIERS.map((tier, i) => [tier, configs[i].data])) as unknown as Record<StoreTier, MembershipConfig> };
  }, refetchInterval: 30000 });
  const info = useQuery({ queryKey: ["store-membership-info", visitorId], enabled: !!visitorId, placeholderData: keepPreviousData, refetchInterval: 30000, queryFn: async () => {
    const { data, error } = await supabase.rpc("get_store_plus_info", { p_visitor_id: visitorId! });
    if (error) throw new Error(error.message);
    return data as unknown as MembershipInfo;
  } });
  const state = useQuery({ queryKey: ["store-membership-state", visitorId], enabled: !!visitorId, placeholderData: keepPreviousData, refetchInterval: 30000, retry: 2, queryFn: async () => {
    const { data, error } = await supabase.functions.invoke("purchase-store-premium", { body: { action: "state", visitorId } });
    if (error || data?.error) {
      const e = await functionError(error, data);
      console.warn("[membership] state gagal dimuat:", e.code || "unknown", e.message);
      throw e;
    }
    return data as MembershipState;
  } });
  // Tier berubah di perangkat lain / setelah pembelian / saat kedaluwarsa: muat ulang tanpa menunggu.
  const { refetch: refetchInfo } = info; const { refetch: refetchState } = state;
  useEffect(() => {
    if (!visitorId) return;
    const reload = () => { void refetchInfo(); void refetchState(); };
    const onVisible = () => { if (document.visibilityState === "visible") reload(); };
    window.addEventListener("refresh-store-premium", reload); window.addEventListener("balance-auth-changed", reload); document.addEventListener("visibilitychange", onVisible);
    return () => { window.removeEventListener("refresh-store-premium", reload); window.removeEventListener("balance-auth-changed", reload); document.removeEventListener("visibilitychange", onVisible); };
  }, [visitorId, refetchInfo, refetchState]);
  /** Tier aktif: dari server; null = belum diketahui (jangan dianggap tidak aktif). */
  const tier: StoreTier | "none" | null = info.data?.tier ?? state.data?.info.tier ?? null;
  return { catalogue, state, info, tier };
}
