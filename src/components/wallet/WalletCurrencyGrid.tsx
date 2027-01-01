import { useEffect, useState } from "react";
import { Gem, Coins, Gamepad2, Ticket, Flame, type LucideIcon } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useWalletSummary } from "@/hooks/useWalletSummary";

interface Props { visitorId: string; hidden: boolean; onGo: (tab: string) => void }

const fmt = (n: number) => (Number.isFinite(n) ? n : 0).toLocaleString("id-ID");

/** Ringkasan akun di halaman Saldo: mata uang non-rupiah + streak. Nominal rupiah hanya ada di kartu saldo. */
export default function WalletCurrencyGrid({ visitorId, hidden, onGo }: Props) {
  const { data } = useWalletSummary(visitorId);
  const [streak, setStreak] = useState<number | null>(null);
  useEffect(() => {
    let alive = true;
    const load = () => supabase.from("daily_streaks").select("current_streak").eq("visitor_id", visitorId).maybeSingle()
      .then(({ data: d, error }) => { if (alive && !error) setStreak(Number(d?.current_streak) || 0); });
    void load();
    const on = () => void load();
    window.addEventListener("streak-updated", on);
    return () => { alive = false; window.removeEventListener("streak-updated", on); };
  }, [visitorId]);

  const mask = (s: string) => (hidden ? "••••" : s);
  const unlimited = !!data?.unlimitedUntil && new Date(data.unlimitedUntil) > new Date();
  const tickets = (data?.normalTickets ?? 0) + (data?.premiumTickets ?? 0);
  const items: { key: string; icon: LucideIcon; name: string; value: string | null; note?: string; tab: string }[] = [
    { key: "gem", icon: Gem, name: "Gems", value: data ? mask(fmt(data.gems)) : null, tab: "luckroyale" },
    { key: "coin", icon: Coins, name: "Koin Streak", value: data ? mask(fmt(data.streakCoins)) : null, tab: "streakshop" },
    { key: "credit", icon: Gamepad2, name: "Kredit Game", value: data ? mask(unlimited ? "Unlimited" : fmt(data.credits)) : null, note: unlimited ? `s/d ${new Date(data!.unlimitedUntil!).toLocaleDateString("id-ID")}` : undefined, tab: "game" },
    { key: "ticket", icon: Ticket, name: "Tiket", value: data ? mask(fmt(tickets)) : null, note: data ? `Normal ${fmt(data.normalTickets)} · Premium ${fmt(data.premiumTickets)}` : undefined, tab: "luckroyale" },
    { key: "streak", icon: Flame, name: "Streak", value: streak === null ? null : `${fmt(streak)} hari`, tab: "streak" },
  ];

  return (
    <section aria-label="Ringkasan akun" className="rounded-3xl border border-border bg-card p-4 shadow-sm">
      <h3 className="mb-2.5 text-[13px] font-bold tracking-tight text-foreground">Ringkasan akun</h3>
      <dl className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        {items.map((c) => (
          <button key={c.key} type="button" onClick={() => onGo(c.tab)} title={c.note}
            className="min-w-0 rounded-2xl bg-muted/50 p-2.5 text-left transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <c.icon className="h-4 w-4 text-primary" aria-hidden />
            <dt className="mt-1.5 truncate text-[10px] text-muted-foreground">{c.name}</dt>
            <dd className="truncate text-sm font-bold tabular-nums text-foreground">{c.value ?? "…"}</dd>
          </button>
        ))}
      </dl>
    </section>
  );
}
