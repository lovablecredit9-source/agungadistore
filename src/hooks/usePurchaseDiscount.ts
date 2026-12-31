import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { TIER_NAME, type PaidTier } from "@/lib/memberTier";

export type DiscountKind = "general" | "gems" | "coins";
export interface PurchaseDiscount { pct: number; source: "member" | "event" | "none"; tier: string; maxCut: number | null; label: string }
const NONE: PurchaseDiscount = { pct: 0, source: "none", tier: "none", maxCut: null, label: "" };

/** Bentuk jawaban `purchase_discount_preview` (murni, diuji Vitest). Diskon tier menang hanya bila lebih besar dari event; tidak pernah ditumpuk. */
export function parsePurchaseDiscount(data: unknown): PurchaseDiscount {
  if (!data || typeof data !== "object") return NONE;
  const d = data as Record<string, unknown>;
  const n = (v: unknown) => { const x = Number(v); return Number.isFinite(x) ? Math.min(99, Math.max(0, Math.round(x))) : 0; };
  const pct = n(d.pct), ev = n(d.event_pct), mem = n(d.member_pct);
  if (pct <= 0) return NONE;
  const tier = typeof d.tier === "string" ? d.tier : "none";
  const source = mem > ev ? "member" : "event";
  const label = source === "member" ? `${TIER_NAME[tier as PaidTier] ?? "Membership"} −${pct}%` : `Diskon event −${pct}%`;
  return { pct, source, tier, maxCut: source === "event" && d.max_cut != null && Number(d.max_cut) > 0 ? Number(d.max_cut) : null, label };
}

/**
 * Persen diskon yang akan dipotong server untuk akun ini (event atau diskon tier Membership, yang terbesar).
 * Hanya untuk tampilan: harga akhir tetap dihitung ulang server saat membayar.
 */
export function usePurchaseDiscount(visitorId: string | null | undefined, kind: DiscountKind = "general"): PurchaseDiscount & { loading: boolean } {
  const q = useQuery({ queryKey: ["purchase-discount", visitorId || "", kind], refetchInterval: 60000, queryFn: async () => {
    const { data, error } = await supabase.rpc("purchase_discount_preview", { p_visitor_id: visitorId || "", p_kind: kind });
    if (error) throw new Error(error.message);
    return parsePurchaseDiscount(data);
  } });
  const { refetch } = q;
  useEffect(() => {
    const reload = () => { void refetch(); };
    window.addEventListener("refresh-store-premium", reload); window.addEventListener("balance-auth-changed", reload);
    return () => { window.removeEventListener("refresh-store-premium", reload); window.removeEventListener("balance-auth-changed", reload); };
  }, [refetch]);
  return { ...(q.data ?? NONE), loading: q.isPending };
}
