import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

/** Pengaturan Membership+ dari server (admin). Nilai di sini hanya untuk tampilan; server menghitung ulang. */
export interface PlusConfig {
  discount_enabled: boolean; discount_pct: number; discount_max: number; discount_min_purchase: number; discount_stack_voucher: boolean;
  vouchers_enabled: boolean; voucher_count: number; voucher_amount: number; voucher_min_purchase: number; voucher_valid_days: number;
  flash_early_minutes: number; chat_priority: boolean;
  weekly_enabled: boolean; weekly_credits: number;
  monthly_enabled: boolean; monthly_gems: number; monthly_credits: number;
  giftbox_enabled: boolean; giftbox_credits: number; giftbox_gems: number; giftbox_storage_mb: number; giftbox_voucher_amount: number;
  gift_enabled: boolean;
}
export type MemberTier = "none" | "premium" | "plus" | "plusplus";
export interface PlusVoucher { code: string; amount: number; min_purchase: number; expires_at: string | null; used: boolean; expired: boolean; source: string }
export interface PlusHistory { type: string; summary: string | null; at: string }
export interface PlusState {
  tier: MemberTier; plusExpiresAt: string | null; plusPlanName: string | null; plusDaysLeft: number;
  /** Pengguna mematikan efek nama/badge (disimpan di akun). */
  effectOff: boolean;
  /** Tema yang disimpan di akun (ikut ke perangkat lain); null bila belum pernah disimpan. */
  accountTheme: string | null;
  config: PlusConfig | null;
  claims: { weekly: boolean; monthly: boolean; vouchers: boolean; giftbox: boolean };
  vouchers: PlusVoucher[]; history: PlusHistory[];
}

const EMPTY: PlusState = { accountTheme: null, effectOff: false, tier: "none", plusExpiresAt: null, plusPlanName: null, plusDaysLeft: 0, config: null, claims: { weekly: false, monthly: false, vouchers: false, giftbox: false }, vouchers: [], history: [] };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function parsePlusState(raw: any): PlusState {
  if (!raw || typeof raw !== "object") return EMPTY;
  const info = raw.info || {};
  const tier: MemberTier = info.tier === "plusplus" ? "plusplus" : info.tier === "plus" ? "plus" : info.tier === "premium" ? "premium" : "none";
  const c = raw.claims || {};
  return {
    effectOff: info.effect_off === true, accountTheme: typeof info.theme === "string" ? info.theme : null,
    tier, plusExpiresAt: info.plus_expires_at ?? null, plusPlanName: info.plus_plan_name ?? null, plusDaysLeft: Number(info.plus_days_left) || 0,
    config: raw.config ?? null,
    claims: { weekly: !!c.weekly, monthly: !!c.monthly, vouchers: !!c.vouchers, giftbox: !!c.giftbox },
    vouchers: Array.isArray(raw.vouchers) ? raw.vouchers : [], history: Array.isArray(raw.history) ? raw.history : [],
  };
}

export function useStorePlus(visitorId: string | null | undefined) {
  const [state, setState] = useState<PlusState>(EMPTY);
  const [loading, setLoading] = useState(false);
  /** visitorId yang hak membershipnya sudah benar-benar terbaca dari server (null = belum diketahui). */
  const [loadedFor, setLoadedFor] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data: info, error } = await (supabase.rpc as any)("get_store_plus_info", { p_visitor_id: visitorId || "" });
      const tier = info?.tier === "plusplus" ? "plusplus" : info?.tier === "plus" ? "plus" : "premium";
      const { data: config } = await (supabase.rpc as any)("get_store_membership_config", { p_tier: tier });
      // Gagal dibaca: pertahankan status terakhir (jangan menandai tidak aktif).
      if (!error) { setState(parsePlusState({ info, config })); setLoadedFor(visitorId || ""); }
      else console.warn("[membership] tier gagal dimuat:", error.message);
    } finally { setLoading(false); }
  }, [visitorId]);

  useEffect(() => {
    void refresh();
    const on = () => void refresh();
    window.addEventListener("refresh-store-premium", on);
    window.addEventListener("balance-auth-changed", on);
    const onVisible = () => { if (document.visibilityState === "visible") void refresh(); };
    document.addEventListener("visibilitychange", onVisible);
    const timer = window.setInterval(on, 60000); // kedaluwarsa / perubahan dari perangkat lain
    return () => { window.removeEventListener("refresh-store-premium", on); window.removeEventListener("balance-auth-changed", on); document.removeEventListener("visibilitychange", onVisible); window.clearInterval(timer); };
  }, [refresh]);

  // Status akun lain tidak pernah dipakai untuk akun yang sedang login (mis. sesaat setelah ganti akun).
  const known = loadedFor === (visitorId || "");
  const current = known ? state : EMPTY;
  return { ...current, isPlus: current.tier === "plus" || current.tier === "plusplus", loading, refresh, known };
}

/** Tingkat member untuk daftar admin (tiket, chat). */
export async function fetchVisitorTier(visitorId: string): Promise<MemberTier> {
  if (!visitorId) return "none";
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data } = await (supabase.rpc as any)("get_store_plus_info", { p_visitor_id: visitorId });
  const t = (data as { tier?: string } | null)?.tier;
  return t === "plusplus" ? "plusplus" : t === "plus" ? "plus" : t === "premium" ? "premium" : "none";
}
