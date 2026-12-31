import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { formatRupiah } from "./depositLogic";

interface TierCfg { deposit_bonus_enabled?: boolean; deposit_bonus_pct?: number; deposit_bonus_max_tx?: number }
export interface BonusRule { key: "regular" | "plus" | "plusplus"; label: string; pct: number; maxTx: number }

/** Baris aturan bonus dari pengaturan server (murni, diuji Vitest). Tier yang bonusnya dimatikan admin mengikuti bonus reguler. */
export function depositBonusRules(regularPct: number, plus: TierCfg | null, plusplus: TierCfg | null): BonusRule[] {
  const tierPct = (c: TierCfg | null) => (c?.deposit_bonus_enabled && Number(c.deposit_bonus_pct) > regularPct ? Number(c.deposit_bonus_pct) : regularPct);
  return [
    { key: "regular", label: "Reguler & Membership", pct: regularPct, maxTx: 0 },
    { key: "plus", label: "Membership+", pct: tierPct(plus), maxTx: Number(plus?.deposit_bonus_max_tx) || 0 },
    { key: "plusplus", label: "Membership++", pct: tierPct(plusplus), maxTx: Number(plusplus?.deposit_bonus_max_tx) || 0 },
  ];
}

/** Aturan bonus deposit Saldo IN per tier, dibaca dari server; baris akun yang sedang login ditandai dari tier aktifnya. */
export default function DepositBonusRules({ visitorId }: { visitorId?: string | null }) {
  const { data } = useQuery({ queryKey: ["deposit-bonus-rules"], staleTime: 60000, queryFn: async () => {
    const [reg, plus, pp] = await Promise.all([
      supabase.rpc("get_deposit_bonus_preview" as never, { p_amount: 100000 } as never),
      supabase.rpc("get_store_membership_config", { p_tier: "plus" }),
      supabase.rpc("get_store_membership_config", { p_tier: "plusplus" }),
    ]);
    if (reg.error || plus.error || pp.error) throw new Error("Aturan bonus belum bisa dimuat");
    return depositBonusRules(Number((reg.data as { bonus_percent?: number } | null)?.bonus_percent) || 0, plus.data as TierCfg, pp.data as TierCfg);
  } });
  const { data: tier } = useQuery({ queryKey: ["store-membership-info", visitorId || ""], enabled: !!visitorId, queryFn: async () => {
    const { data: info, error } = await supabase.rpc("get_store_plus_info", { p_visitor_id: visitorId! });
    if (error) throw new Error(error.message);
    return ((info as { tier?: string } | null)?.tier || "none") as string;
  }, select: (v) => (typeof v === "string" ? v : (v as { tier?: string } | null)?.tier || "none") });
  if (!data) return null;
  // Tier belum terbaca: tidak ada baris yang ditandai (tidak menebak).
  const mine = !visitorId || tier == null ? null : tier === "plusplus" ? "plusplus" : tier === "plus" ? "plus" : "regular";
  return (
    <section aria-label="Bonus deposit Saldo IN Membership" data-testid="deposit-bonus-rules" className="rounded-2xl border border-border bg-card/80 p-3">
      <h4 className="text-[11px] font-black tracking-wide">💰 BONUS DEPOSIT SALDO IN MEMBERSHIP</h4>
      <ul className="mt-2 space-y-1">
        {data.map((r) => (
          <li key={r.key} data-current={r.key === mine} className={`flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-xs ${r.key === mine ? "bg-primary/10 font-bold text-foreground" : "text-muted-foreground"}`}>
            <span className="min-w-0 truncate">{r.label}{r.key === mine ? " · akun kamu" : ""}</span>
            <span className="shrink-0 tabular-nums">Bonus {r.pct}%{r.maxTx > 0 ? ` · maks. ${formatRupiah(r.maxTx)}` : ""}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[10px] leading-snug text-muted-foreground">Bonus dihitung dari nominal deposit yang disetujui, masuk ke Saldo IN sekali per deposit. Deposit yang ditolak atau dibatalkan tidak mendapat bonus.</p>
    </section>
  );
}
