import { useCallback, useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  Wallet, Crown, Gem, Flame, PlusCircle, Package, Gift, Ticket, ShoppingBag, History,
  Eye, EyeOff, RefreshCw, ChevronRight, Bell, Music2, Headset, Coins, AlertCircle, LayoutGrid,
  ArrowDownLeft, ArrowUpRight, Gamepad2, Sparkles, Plus,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import MembershipHomeSection from "@/components/wallet/MembershipHomeSection";
import MemberAccountName from "@/components/membership/MemberAccountName";
import { useWalletSummary } from "@/hooks/useWalletSummary";

export type HomeTarget = { tab?: string; path?: string };

interface Props {
  user: { visitor_id: string; username: string; phone: string; balance: number; bonus_balance?: number | null } | null;
  onOpen: (t: HomeTarget) => void;
  onShowAll: () => void;
}

interface Txn { id: string; type: string; amount: number; description: string | null; created_at: string }
interface Voucher { id: string; code: string; discount_amount: number | null; expires_at: string | null; min_purchase: number | null }
interface Stats {
  streak: number;
  saldoIn: number | null;
  activeOrders: number;
  unread: number;
  txns: Txn[];
  vouchers: Voucher[];
}

const rp = (n: number) => "Rp " + Math.round(Number(n || 0)).toLocaleString("id-ID");
const num = (n: number) => Number(n || 0).toLocaleString("id-ID");
/** Short form for the 4-up summary on small screens (8.741.720 -> 8,7 jt); full value stays in title. */
const compact = (n: number) => Number(n || 0) >= 100000 ? new Intl.NumberFormat("id-ID", { notation: "compact", maximumFractionDigits: 1 }).format(Number(n)) : num(n);
const fmtDate = (d: string) => new Date(d).toLocaleString("id-ID", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" });

function SectionTitle({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mb-2.5 flex items-center justify-between gap-2">
      <h3 className="text-[13px] font-bold tracking-tight text-foreground">{children}</h3>
      {action}
    </div>
  );
}

/**
 * Beranda: one dashboard. Every number comes from existing owner-scoped reads
 * (user_balances via props, game_balance, useWalletSummary, daily_streaks, seller_orders,
 * notifications RPC, balance_transactions, discount_vouchers). No sample data.
 */
export default function PremiumHome({ user, onOpen, onShowAll }: Props) {
  const reduce = useReducedMotion();
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [loading, setLoading] = useState(false);
  const wallet = useWalletSummary(user?.visitor_id);

  useEffect(() => { try { setHidden(localStorage.getItem("home_hide_balance") === "1"); } catch { /* ignore */ } }, []);
  const toggleHidden = () => setHidden((h) => { try { localStorage.setItem("home_hide_balance", h ? "0" : "1"); } catch { /* ignore */ } return !h; });

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true); setError(false);
    try {
      const vid = user.visitor_id;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- some tables/RPCs are missing from generated types
      const sb = supabase as any;
      const now = new Date().toISOString();
      const [st, gb, ord, notif, tx, vc] = await Promise.all([
        sb.from("daily_streaks").select("current_streak").eq("visitor_id", vid).maybeSingle(),
        sb.from("game_balance").select("amount").eq("visitor_id", vid).maybeSingle(),
        sb.from("seller_orders").select("id", { count: "exact", head: true }).eq("buyer_visitor_id", vid).in("status", ["pending", "paid", "processing", "shipped", "dikemas", "dikirim"]),
        sb.rpc("get_my_notifications", { p_visitor_id: vid, p_limit: 50 }),
        sb.from("balance_transactions").select("id, type, amount, description, created_at").eq("visitor_id", vid).order("created_at", { ascending: false }).limit(5),
        sb.from("discount_vouchers").select("id, code, discount_amount, expires_at, min_purchase, used_count, max_uses").eq("visitor_id", vid).eq("is_active", true).or(`expires_at.is.null,expires_at.gt.${now}`).order("expires_at", { ascending: true }).limit(6),
      ]);
      if (st.error || tx.error) { console.error("[home] load failed", st.error || tx.error); throw new Error("load"); }
      setStats({
        streak: st.data?.current_streak ?? 0,
        saldoIn: gb.error ? null : Number(gb.data?.amount ?? 0),
        activeOrders: ord.count ?? 0,
        unread: Array.isArray(notif.data) ? notif.data.filter((n: { is_read?: boolean }) => !n.is_read).length : 0,
        txns: (tx.data || []) as Txn[],
        vouchers: ((vc.data || []) as (Voucher & { used_count: number | null; max_uses: number | null })[])
          .filter((v) => (v.used_count ?? 0) < (v.max_uses ?? 1)).slice(0, 3),
      });
    } catch { setError(true); }
    setLoading(false);
  }, [user]);

  useEffect(() => { void load(); }, [load]);
  const refreshAll = () => { void load(); void wallet.reload(); window.dispatchEvent(new Event("refresh-store-premium")); };

  const fade = (i = 0) => reduce ? {} : { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.3, delay: 0.04 * i } };
  const card = "rounded-[24px] border border-border bg-card shadow-sm";
  const tickets = wallet.data ? wallet.data.normalTickets + wallet.data.premiumTickets : null;

  if (!user) {
    return (
      <section aria-label="Beranda" className={cn(card, "mx-auto max-w-[1400px] p-6 lg:p-8")} style={{ backgroundImage: "var(--gradient-home-hero)" }}>
        <p className="text-xs text-muted-foreground">Selamat datang di Agung Adi Store</p>
        <h2 className="mt-1 text-xl font-bold text-foreground lg:text-2xl">Masuk untuk melihat saldo & membership</h2>
        <button onClick={() => onOpen({ tab: "saldo" })} className="mt-4 inline-flex min-h-11 items-center gap-1 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground active:scale-95 transition">
          Masuk / Daftar <ChevronRight className="h-4 w-4" />
        </button>
      </section>
    );
  }

  const summary = [
    { icon: Gem, label: "Gem", value: wallet.data ? compact(wallet.data.gems) : null, full: wallet.data ? num(wallet.data.gems) : undefined, t: { tab: "streakshop" } },
    { icon: Coins, label: "Coin Streak", value: wallet.data ? compact(wallet.data.streakCoins) : null, full: wallet.data ? num(wallet.data.streakCoins) : undefined, t: { tab: "streakshop" } },
    { icon: Ticket, label: "Tiket", value: tickets === null ? null : num(tickets), t: { path: "/lucky-royale" } },
    { icon: Flame, label: "Streak", value: stats ? `${stats.streak} hari` : null, t: { tab: "streak" } },
  ];
  const quick = [
    { icon: PlusCircle, label: "Top Up", t: { tab: "saldo" } },
    { icon: ShoppingBag, label: "Belanja", t: { tab: "produk" } },
    { icon: History, label: "Riwayat", t: { tab: "history" } },
    { icon: Ticket, label: "Voucher", t: { tab: "voucher" } },
    { icon: Headset, label: "Live Chat", t: { tab: "tiket" } },
  ];
  const features = [
    { icon: Music2, title: "Musik", t: { tab: "musik" } },
    { icon: Crown, title: "Lucky Royale", t: { path: "/lucky-royale" } },
    { icon: Flame, title: "Streak", t: { tab: "streak" } },
    { icon: Gamepad2, title: "Game", t: { tab: "game" } },
    { icon: Headset, title: "Live Chat", t: { tab: "tiket" } },
    { icon: Plus, title: "Plus", t: { tab: "plus" } },
  ];

  return (
    <section aria-label="Beranda" className="mx-auto grid max-w-[1400px] grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-12 lg:gap-5">
      {/* HERO ACCOUNT — saldo utama is the focal point */}
      <motion.div {...fade(0)} className={cn(card, "relative isolate overflow-hidden p-5 md:col-span-2 lg:col-span-8 lg:p-7")} style={{ backgroundImage: "var(--gradient-home-hero)" }}>
        <span aria-hidden className="home-aurora pointer-events-none absolute -right-16 -top-20 -z-10 h-56 w-56 rounded-full bg-primary/20 blur-3xl" />
        <span aria-hidden className="home-aurora home-aurora-2 pointer-events-none absolute -bottom-24 -left-16 -z-10 h-56 w-56 rounded-full bg-accent/15 blur-3xl" />
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">Selamat datang kembali,</p>
            <h2 className="mt-0.5 flex min-w-0 text-xl font-bold tracking-tight text-foreground lg:text-2xl"><MemberAccountName visitorId={user.visitor_id} name={user.username} /></h2>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <button onClick={() => onOpen({ tab: "botnotif" })} aria-label={`Notifikasi${stats?.unread ? `, ${stats.unread} belum dibaca` : ""}`} className="relative grid h-10 w-10 place-items-center rounded-full hover:bg-muted active:scale-95 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <Bell className="h-[18px] w-[18px]" />
              {!!stats?.unread && <span className="absolute right-0.5 top-0.5 min-w-4 rounded-full bg-destructive px-1 text-[9px] font-bold leading-4 text-destructive-foreground">{stats.unread > 99 ? "99+" : stats.unread}</span>}
            </button>
            <button onClick={refreshAll} aria-label="Muat ulang beranda" className="grid h-10 w-10 place-items-center rounded-full hover:bg-muted active:scale-95 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <RefreshCw className={cn("h-[18px] w-[18px]", (loading || wallet.loading) && "animate-spin")} />
            </button>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground"><Wallet className="h-3.5 w-3.5" aria-hidden /> Saldo utama</p>
            <div className="mt-1 flex items-center gap-2">
              <p className="truncate text-3xl font-extrabold tabular-nums tracking-tight text-foreground lg:text-4xl" aria-live="polite">{hidden ? "Rp ••••••" : rp(user.balance)}</p>
              <button onClick={toggleHidden} aria-label={hidden ? "Tampilkan saldo" : "Sembunyikan saldo"} aria-pressed={hidden} className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                {hidden ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
              </button>
            </div>
            <dl className="mt-3 grid max-w-xs grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-xs">
              <dt className="text-muted-foreground">Saldo IN</dt>
              <dd className="text-right font-semibold tabular-nums text-foreground">{stats === null ? <Skeleton className="ml-auto h-4 w-20" /> : stats.saldoIn === null ? "Belum tersedia" : hidden ? "••••" : rp(stats.saldoIn)}</dd>
              <dt className="text-muted-foreground">Bonus</dt>
              <dd className="text-right font-semibold tabular-nums text-foreground">{hidden ? "••••" : rp(user.bonus_balance ?? 0)}</dd>
            </dl>
          </div>
          <button onClick={() => onOpen({ tab: "saldo" })} className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-sm transition hover:opacity-90 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <PlusCircle className="h-4 w-4" aria-hidden /> Top Up
          </button>
        </div>

        {error && (
          <div role="alert" className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-3">
            <p className="flex items-start gap-2 text-xs text-foreground"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" /><span><strong className="block">Tidak dapat memuat ringkasan</strong><span className="text-muted-foreground">Data akun belum berhasil dimuat.</span></span></p>
            <button onClick={refreshAll} className="shrink-0 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold hover:bg-muted">Coba lagi</button>
          </div>
        )}
      </motion.div>

      {/* ACCOUNT SUMMARY */}
      <div className={cn(card, "p-4 md:col-span-2 lg:col-span-4 lg:p-5")}>
        <SectionTitle>Ringkasan akun</SectionTitle>
        <dl className="grid grid-cols-4 gap-2 lg:grid-cols-2 lg:gap-2.5">
          {summary.map((s) => (
            <button key={s.label} type="button" title={"full" in s ? s.full : undefined} onClick={() => onOpen(s.t)} className="min-w-0 rounded-2xl bg-muted/50 p-2.5 text-left transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:p-3.5">
              <s.icon className="h-4 w-4 text-primary" aria-hidden />
              <dt className="mt-1.5 truncate text-[10px] text-muted-foreground lg:text-[11px]">{s.label}</dt>
              <dd className="truncate text-sm font-bold tabular-nums text-foreground lg:text-lg">{s.value ?? <Skeleton className="mt-1 h-4 w-10" />}</dd>
            </button>
          ))}
        </dl>
      </div>

      {/* QUICK ACTION */}
      <nav aria-label="Aksi cepat" className="grid grid-cols-5 gap-1.5 md:col-span-2 lg:col-span-12 lg:gap-3">
        {quick.map((q) => (
          <button key={q.label} onClick={() => onOpen(q.t)}
            className={cn(card, "flex min-h-[72px] min-w-0 flex-col items-center justify-center gap-1.5 px-1 py-2.5 transition hover:-translate-y-0.5 hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transform-none lg:flex-row lg:gap-3 lg:p-4")}>
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary lg:h-10 lg:w-10"><q.icon className="h-[18px] w-[18px]" aria-hidden /></span>
            <span className="w-full truncate text-center text-[10.5px] font-semibold text-foreground lg:w-auto lg:text-sm">{q.label}</span>
          </button>
        ))}
      </nav>

      {/* MEMBERSHIP — Gem + Premium from their own backend sources */}
      <div className="min-w-0 md:col-span-1 lg:col-span-7">
        <SectionTitle>Membership</SectionTitle>
        <MembershipHomeSection visitorId={user.visitor_id} onGo={(t) => onOpen({ tab: t })} stacked />
      </div>

      {/* PILIHAN UNTUKMU — Streak + Lucky Royale dari data akun */}
      <div className="min-w-0 md:col-span-1 lg:col-span-5">
        <SectionTitle><span className="inline-flex items-center gap-1.5"><Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden />Pilihan untukmu</span></SectionTitle>
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-1 lg:gap-3">
          <button onClick={() => onOpen({ tab: "streak" })} className={cn(card, "min-w-0 p-3.5 text-left transition hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:flex lg:items-center lg:gap-3 lg:p-4")}>
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary"><Flame className="h-5 w-5" aria-hidden /></span>
            <span className="mt-2 block min-w-0 flex-1 lg:mt-0">
              <span className="block text-[11px] text-muted-foreground">Streak</span>
              {stats === null ? <Skeleton className="h-5 w-16" /> : <span className="block text-base font-bold tabular-nums text-foreground">{stats.streak} Hari</span>}
              <span className="mt-0.5 inline-flex items-center gap-0.5 text-[11px] font-semibold text-primary">Lanjutkan <ChevronRight className="h-3 w-3" aria-hidden /></span>
            </span>
          </button>
          <button onClick={() => onOpen({ path: "/lucky-royale" })} className={cn(card, "min-w-0 p-3.5 text-left transition hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:flex lg:items-center lg:gap-3 lg:p-4")}>
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary"><Crown className="h-5 w-5" aria-hidden /></span>
            <span className="mt-2 block min-w-0 flex-1 lg:mt-0">
              <span className="block text-[11px] text-muted-foreground">Lucky Royale</span>
              {tickets === null ? <Skeleton className="h-5 w-16" /> : <span className="block text-base font-bold tabular-nums text-foreground">{num(tickets)} Tiket</span>}
              <span className="mt-0.5 inline-flex items-center gap-0.5 text-[11px] font-semibold text-primary">{tickets ? "Main sekarang" : "Lihat"} <ChevronRight className="h-3 w-3" aria-hidden /></span>
            </span>
          </button>
        </div>
      </div>

      {/* FITUR UTAMA — maksimal 2 baris di HP; fitur lain lewat "Lainnya" */}
      <div className="min-w-0 md:col-span-2 lg:col-span-12">
        <SectionTitle>Fitur utama</SectionTitle>
        <nav aria-label="Fitur utama" className="grid grid-cols-3 gap-2 sm:grid-cols-6 lg:gap-3">
          {features.map((f) => (
            <button key={f.title} onClick={() => onOpen(f.t)} className={cn(card, "flex min-h-[76px] min-w-0 flex-col items-center justify-center gap-1.5 p-2.5 transition hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring")}>
              <span className="grid h-9 w-9 place-items-center rounded-2xl bg-primary/10 text-primary"><f.icon className="h-[18px] w-[18px]" aria-hidden /></span>
              <span className="w-full truncate text-center text-xs font-semibold text-foreground">{f.title}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* AKTIVITAS TERBARU */}
      <div className={cn(card, "min-w-0 p-4 md:col-span-1 lg:col-span-7 lg:p-5")}>
        <SectionTitle action={<button onClick={() => onOpen({ tab: "history" })} className="text-xs font-semibold text-primary hover:underline">Semua</button>}>Aktivitas terbaru</SectionTitle>
        {stats === null ? (
          <div className="space-y-2.5">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-11 w-full rounded-xl" />)}</div>
        ) : stats.txns.length === 0 ? (
          <p className="rounded-xl bg-muted/40 p-4 text-center text-xs text-muted-foreground">Belum ada aktivitas saldo.</p>
        ) : (
          <ul className="divide-y divide-border">
            {stats.txns.map((t) => {
              const inflow = Number(t.amount) > 0;
              const zero = Number(t.amount) === 0;
              return (
                <li key={t.id}>
                  <button onClick={() => onOpen({ tab: "history" })} className="flex w-full items-center gap-3 py-2.5 text-left hover:bg-muted/30">
                    <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-xl", inflow ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground")}>
                      {inflow ? <ArrowDownLeft className="h-4 w-4" /> : <ArrowUpRight className="h-4 w-4" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium text-foreground">{t.description || t.type}</span>
                      <span className="block text-[11px] text-muted-foreground">{fmtDate(t.created_at)} WIB</span>
                    </span>
                    <span className={cn("shrink-0 text-[13px] font-bold tabular-nums", zero ? "text-muted-foreground" : inflow ? "text-primary" : "text-destructive")}>
                      {hidden ? "••••" : `${zero ? "" : inflow ? "+" : "-"}${rp(Math.abs(Number(t.amount)))}`}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* VOUCHER AKTIF — only the account's own real vouchers */}
      <div className={cn(card, "min-w-0 p-4 md:col-span-1 lg:col-span-5 lg:p-5")}>
        <SectionTitle action={<button onClick={() => onOpen({ tab: "voucher" })} className="text-xs font-semibold text-primary hover:underline">Lihat</button>}>Voucher aktif</SectionTitle>
        {stats === null ? (
          <div className="space-y-2.5">{[0, 1].map((i) => <Skeleton key={i} className="h-14 w-full rounded-xl" />)}</div>
        ) : stats.vouchers.length === 0 ? (
          <p className="rounded-xl bg-muted/40 p-4 text-center text-xs text-muted-foreground">Belum ada voucher aktif.</p>
        ) : (
          <ul className="space-y-2">
            {stats.vouchers.map((v) => (
              <li key={v.id} className="flex items-center gap-3 rounded-2xl border border-dashed border-primary/40 bg-primary/5 p-3">
                <Ticket className="h-5 w-5 shrink-0 text-primary" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-foreground">{v.discount_amount ? `${rp(v.discount_amount)} OFF` : "Voucher"}</p>
                  <p className="truncate font-mono text-[11px] text-muted-foreground">KODE: {v.code}</p>
                </div>
                {v.expires_at && <p className="shrink-0 text-right text-[10px] text-muted-foreground">Berakhir<br />{fmtDate(v.expires_at)}</p>}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* FITUR LAINNYA */}
      <button onClick={onShowAll} className={cn(card, "flex items-center justify-center gap-2 p-3 text-sm font-semibold text-primary hover:bg-primary/5 md:col-span-2 lg:col-span-12")}>
        <LayoutGrid className="h-4 w-4" aria-hidden /> Fitur lainnya <ChevronRight className="h-4 w-4" aria-hidden />
      </button>
    </section>
  );
}
