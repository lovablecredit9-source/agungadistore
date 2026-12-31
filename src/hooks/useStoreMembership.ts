import { useQuery } from "@tanstack/react-query";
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
export interface MemberHistory { plan_name: string; tier: StoreTier; duration_days: number; price_paid: number; starts_at: string; expires_at: string; is_active: boolean; gifted_by_name: string | null; recipient_username: string | null; trx_id: string | null; created_at?: string }
export interface MemberGrant { kind: string; tier: string; period_key: string; summary: string; items: Record<string, unknown>; created_at: string }
export interface MembershipV4 {
  effect_off: boolean; grants: MemberGrant[]; perks: { kind: "skip_quest" | "luck_x8"; granted: number; used: number; expires_at: string }[];
  period: { start: string; end: string; since: string; until: string } | null; today_done: boolean; anon_until: string | null;
  anon_vouchers: { code: string; days: number; used_count: number; max_uses: number; expires_at: string | null }[];
  streak: { protectors: number; coins: number } | null;
  deposit_bonus: { pct: number; max_tx: number; max_day: number; max_month: number; used_month: number } | null;
}
export interface MembershipState { v4?: MembershipV4 | null; extra_gifts: { trx_id: string; recipient_username: string; kind: string; quantity: number; created_at: string; status: string }[]; storage_items: { voucher_code: string; storage_mb: number; expires_at: string | null }[]; info: { tier: StoreTier | "none"; plus_expires_at: string | null; premium_expires_at: string | null }; storage_bonus_mb: number; claims: MemberClaim[]; vouchers: MemberVoucher[]; history: MemberHistory[]; gifts: MemberHistory[] }
export const STORE_TIERS: StoreTier[] = ["premium", "plus", "plusplus"];
export const STORE_NAMES: Record<StoreTier, string> = { premium: "Membership", plus: "Membership+", plusplus: "Membership++" };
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
  const state = useQuery({ queryKey: ["store-membership-state", visitorId], enabled: !!visitorId, queryFn: async () => {
    const { data, error } = await supabase.functions.invoke("purchase-store-premium", { body: { action: "state", visitorId } });
    if (error || data?.error) throw new Error(data?.error || error?.message || "Gagal memuat membership");
    return data as MembershipState;
  }, refetchInterval: 30000 });
  return { catalogue, state };
}
