import { useEffect, useMemo, useState } from "react";
import { Wallet, ArrowUpCircle, History, ShoppingBag, Ticket, ChevronRight, Eye, EyeOff, Search, ArrowDownLeft, ArrowUpRight } from "lucide-react";
import CountUp from "@/components/CountUp";
import { BanBanner } from "@/components/BanBanner";
import BalanceAnalytics from "@/components/BalanceAnalytics";
import WalletCurrencyGrid from "@/components/wallet/WalletCurrencyGrid";
import WalletVouchers from "@/components/wallet/WalletVouchers";
import MembershipHomeSection from "@/components/wallet/MembershipHomeSection";
import MemberAccountName from "@/components/membership/MemberAccountName";
import MusicStorageHomeCard from "@/components/music/MusicStorageHomeCard";
import AccountAvatar from "@/components/AccountAvatar";

interface BalanceTx {
  id: string;
  amount: number;
  created_at: string;
  type: string;
  description: string | null;
  trx_id?: string | null;
}

interface Props {
  username: string;
  balance: number;
  gameBalance: number;
  bonusBalance?: number;
  transactions: BalanceTx[];
  pendingDeposits?: { id: string; amount: number; created_at: string; proof_received_at: string | null; trx_id: string }[];
  formatPrice: (n: number) => string;
  onTopUp: () => void;
  onHistory: () => void;
  onShop: () => void;
  onVoucher: () => void;
  visitorId?: string;
  avatarUrl?: string | null;
  onGo?: (tab: string) => void;
  /** Buka bagian Storage di tab Musik; buy = langsung ke pilihan paket. */
  onStorage?: (buy: boolean) => void;
  onOpenTx?: (id: string) => void;
  onOpenDeposit?: (id: string) => void;
}

type Section = "activity" | "analytics" | "vouchers";
type TxFilter = "all" | "deposit" | "purchase" | "bonus" | "refund";

const TX_FILTERS: { id: TxFilter; label: string }[] = [
  { id: "all", label: "Semua" }, { id: "deposit", label: "Deposit" }, { id: "purchase", label: "Pembelian" }, { id: "bonus", label: "Bonus" }, { id: "refund", label: "Refund" },
];
/** Kelompok transaksi untuk filter Aktivitas: refund dan bonus dikenali dari jenis/keterangan, sisanya dari arah nominal. */
export function txGroup(t: Pick<BalanceTx, "type" | "amount" | "description">): Exclude<TxFilter, "all"> {
  const text = `${t.type} ${t.description ?? ""}`.toLowerCase();
  if (/refund|pengembalian|dikembalikan/.test(text)) return "refund";
  if (/bonus|hadiah|reward|cashback/.test(text)) return "bonus";
  return Number(t.amount) > 0 ? "deposit" : "purchase";
}
const when = (iso: string) => new Date(iso).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
const card = "rounded-3xl border border-border bg-card shadow-sm";

/**
 * Halaman Saldo: A kartu saldo · B aksi cepat · C membership · D storage · E ringkasan akun ·
 * F aktivitas · G analitik · H voucher (F–H dalam satu kartu bertab supaya tidak menumpuk).
 */
export default function WalletDashboard({
  username, balance, gameBalance, bonusBalance = 0, transactions, pendingDeposits = [],
  formatPrice, onTopUp, onHistory, onShop, onVoucher, visitorId, avatarUrl, onGo, onStorage, onOpenTx, onOpenDeposit,
}: Props) {
  const [hidden, setHidden] = useState(false);
  useEffect(() => { setHidden(localStorage.getItem("wallet_hide_balance") === "1"); }, []);
  const toggleHidden = () => setHidden(h => { localStorage.setItem("wallet_hide_balance", h ? "0" : "1"); return !h; });
  const [section, setSection] = useState<Section>("activity");
  const [txFilter, setTxFilter] = useState<TxFilter>("all");
  const [q, setQ] = useState("");
  const recent = useMemo(() => {
    const s = q.trim().toLowerCase();
    return transactions
      .filter(t => txFilter === "all" || txGroup(t) === txFilter)
      .filter(t => !s || `${t.description ?? ""} ${t.type} ${t.id} ${t.trx_id ?? ""}`.toLowerCase().includes(s))
      .slice(0, 8);
  }, [transactions, txFilter, q]);
  const money = (n: number) => (hidden ? "Rp ••••" : formatPrice(n));

  const quickActions = [
    { icon: ArrowUpCircle, label: "Top Up", onClick: onTopUp },
    { icon: History, label: "Riwayat", onClick: onHistory },
    { icon: ShoppingBag, label: "Belanja", onClick: onShop },
    { icon: Ticket, label: "Voucher", onClick: onVoucher },
  ];

  return (
    <div className="space-y-4" data-testid="wallet-dashboard">
      <BanBanner />

      <div className="space-y-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-5 lg:space-y-0 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="min-w-0 space-y-4">
          {/* A. KARTU SALDO */}
          <section aria-label="Saldo" data-testid="wallet-balance-card" className={`${card} relative isolate overflow-hidden p-5`} style={{ backgroundImage: "var(--gradient-home-hero)" }}>
            <span aria-hidden className="pointer-events-none absolute -right-16 -top-20 -z-10 h-52 w-52 rounded-full bg-primary/20 blur-3xl" />
            <span aria-hidden className="pointer-events-none absolute -bottom-24 -left-16 -z-10 h-52 w-52 rounded-full bg-accent/15 blur-3xl" />
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                {visitorId && <AccountAvatar visitorId={visitorId} username={username} avatarUrl={avatarUrl} size={40} />}
                <div className="min-w-0">
                  <p className="text-[11px] text-muted-foreground">Akun saldo</p>
                  <p className="flex min-w-0 text-sm font-bold text-foreground"><MemberAccountName visitorId={visitorId} name={username} /></p>
                </div>
              </div>
              <button type="button" onClick={toggleHidden} aria-label={hidden ? "Tampilkan nominal" : "Sembunyikan nominal"} aria-pressed={hidden}
                className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                {hidden ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
              </button>
            </div>
            <p className="mt-4 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground"><Wallet className="h-3.5 w-3.5" aria-hidden /> Saldo utama</p>
            <p className="truncate text-3xl font-extrabold tabular-nums tracking-tight text-foreground" data-testid="wallet-main-balance">
              {hidden ? "Rp ••••••" : <CountUp value={balance} format={(n) => formatPrice(n)} />}
            </p>
            <dl className="mt-4 grid grid-cols-2 gap-2">
              <div className="min-w-0 rounded-2xl bg-background/60 px-3 py-2">
                <dt className="text-[10px] text-muted-foreground">Saldo IN</dt>
                <dd className="truncate text-sm font-bold tabular-nums text-foreground">{money(gameBalance)}</dd>
              </div>
              <div className="min-w-0 rounded-2xl bg-background/60 px-3 py-2">
                <dt className="text-[10px] text-muted-foreground">Bonus</dt>
                <dd className="truncate text-sm font-bold tabular-nums text-foreground">{money(bonusBalance)}</dd>
              </div>
            </dl>
          </section>

          {/* B. AKSI CEPAT */}
          <nav aria-label="Aksi cepat saldo" className="grid grid-cols-4 gap-2">
            {quickActions.map((a) => (
              <button key={a.label} type="button" onClick={a.onClick}
                className={`${card} flex min-h-[72px] min-w-0 flex-col items-center justify-center gap-1.5 px-1 py-2.5 transition hover:border-primary/40 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring`}>
                <span className="grid h-9 w-9 place-items-center rounded-2xl bg-primary/10 text-primary"><a.icon className="h-[18px] w-[18px]" aria-hidden /></span>
                <span className="w-full truncate text-center text-[11px] font-semibold text-foreground">{a.label}</span>
              </button>
            ))}
          </nav>

          {/* C. MEMBERSHIP */}
          {visitorId && <MembershipHomeSection visitorId={visitorId} onGo={(t) => onGo?.(t)} stacked />}

          {/* D. STORAGE */}
          {visitorId && <MusicStorageHomeCard visitorId={visitorId} onManage={() => onStorage?.(false)} onAdd={() => onStorage?.(true)} />}

          {/* E. RINGKASAN AKUN */}
          {visitorId && <WalletCurrencyGrid visitorId={visitorId} hidden={hidden} onGo={(t) => onGo?.(t)} />}
        </div>

        <div className="min-w-0 space-y-4">
          {pendingDeposits.length > 0 && (
            <section aria-label="Top up diproses" className={`${card} p-4 space-y-2`}>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[13px] font-bold tracking-tight text-foreground">Top up diproses</h3>
                <span className="text-xs font-bold text-amber-500">{money(pendingDeposits.reduce((s, d) => s + d.amount, 0))}</span>
              </div>
              {pendingDeposits.slice(0, 3).map((d) => (
                <button type="button" key={d.id} onClick={() => onOpenDeposit?.(d.id)} disabled={!onOpenDeposit} className="flex min-h-10 w-full items-center justify-between gap-2 rounded-xl text-left text-[11px] hover:bg-muted/40">
                  <span className="truncate text-muted-foreground">{d.trx_id} • {when(d.created_at)}</span>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 font-bold ${d.proof_received_at ? "bg-primary/15 text-primary" : "bg-amber-500/15 text-amber-500"}`}>
                    {d.proof_received_at ? "Menunggu admin" : "Menunggu bayar"}
                  </span>
                </button>
              ))}
            </section>
          )}

          {/* F · G · H dalam satu kartu bertab */}
          <section aria-label="Aktivitas, analitik dan voucher" className={`${card} p-4`}>
            <div className="grid grid-cols-3 gap-1 rounded-2xl bg-muted/60 p-1" role="tablist" aria-label="Bagian saldo">
              {([["activity", "Aktivitas"], ["analytics", "Analitik"], ["vouchers", "Voucher"]] as const).map(([id, label]) => (
                <button key={id} type="button" role="tab" aria-selected={section === id} onClick={() => setSection(id)}
                  className={`min-h-10 rounded-xl text-xs font-bold transition-colors ${section === id ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"}`}>{label}</button>
              ))}
            </div>

            {section === "activity" && (
              <div className="mt-3 space-y-3" role="tabpanel" aria-label="Aktivitas terbaru">
                <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
                  {TX_FILTERS.map((f) => (
                    <button key={f.id} type="button" onClick={() => setTxFilter(f.id)} aria-pressed={txFilter === f.id}
                      className={`min-h-9 shrink-0 rounded-full border px-3 text-[11px] font-bold ${txFilter === f.id ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground"}`}>{f.label}</button>
                  ))}
                </div>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden />
                  <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari transaksi atau ID…" aria-label="Cari transaksi"
                    className="h-10 w-full rounded-xl border border-border bg-background pl-9 pr-3 text-xs outline-none focus:border-primary" />
                </div>
                {recent.length === 0 ? (
                  <p className="rounded-2xl bg-muted/40 p-4 text-center text-xs text-muted-foreground">{transactions.length === 0 ? "Belum ada aktivitas saldo." : "Tidak ada transaksi yang cocok."}</p>
                ) : (
                  <ul className="divide-y divide-border">
                    {recent.map((tx) => {
                      const inflow = tx.amount > 0; const zero = Number(tx.amount) === 0;
                      return (
                        <li key={tx.id}>
                          <button type="button" onClick={() => (onOpenTx ? onOpenTx(tx.id) : onHistory())} className="flex w-full items-center gap-3 py-2.5 text-left hover:bg-muted/30">
                            <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${inflow ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}>
                              {inflow ? <ArrowDownLeft className="h-4 w-4" aria-hidden /> : <ArrowUpRight className="h-4 w-4" aria-hidden />}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[13px] font-medium text-foreground">{tx.description || tx.type}</span>
                              <span className="block truncate text-[11px] text-muted-foreground">{when(tx.created_at)} WIB{tx.trx_id ? ` • ${tx.trx_id}` : ""}</span>
                            </span>
                            <span className={`shrink-0 text-[13px] font-bold tabular-nums ${zero ? "text-muted-foreground" : inflow ? "text-primary" : "text-destructive"}`}>
                              {hidden ? "••••" : `${zero ? "" : inflow ? "+" : "-"}${formatPrice(Math.abs(tx.amount))}`}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
                <button type="button" onClick={onHistory} className="inline-flex min-h-11 w-full items-center justify-center gap-1 rounded-2xl border border-border text-xs font-semibold text-primary hover:bg-primary/5">
                  Lihat semua riwayat <ChevronRight className="h-4 w-4" aria-hidden />
                </button>
              </div>
            )}

            {section === "analytics" && (
              <div className="mt-3" role="tabpanel" aria-label="Analitik saldo">
                <BalanceAnalytics balance={balance} transactions={transactions} formatPrice={formatPrice} />
              </div>
            )}

            {section === "vouchers" && (
              <div className="mt-3" role="tabpanel" aria-label="Voucher">
                {visitorId ? <WalletVouchers visitorId={visitorId} formatPrice={formatPrice} onOpen={onVoucher} />
                  : <p className="rounded-2xl bg-muted/40 p-4 text-center text-xs text-muted-foreground">Masuk ke akun saldo untuk melihat voucher.</p>}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
