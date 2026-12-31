import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Check, Clock, Copy, Crown, Gem, Gift, Loader2, Search, Sparkles, X } from "lucide-react";
import { useStorePlus, type PlusConfig } from "@/hooks/useStorePlus";
import { usePremiumBenefits } from "@/hooks/useStorePremium";
import { useDiscountEvent } from "@/hooks/useDiscountEvent";
import { eventPrice } from "@/lib/discountEvent";
import { invokeWithPin } from "@/lib/pinPrompt";
import { buildBenefits } from "@/components/premium/premiumBenefits";
import { buildPlusBenefits, formatRp } from "./plusBenefits";

interface Plan { id: string; name: string; duration_days: number; price: number; description: string | null; tier: string }
interface Recipient { id: string; username: string; avatar_url: string | null; tier: string; plus_expires_at: string | null }
type ClaimKind = "weekly" | "monthly" | "vouchers" | "giftbox";

const HISTORY_LABEL: Record<string, string> = { plus_weekly: "🎮 Bonus mingguan", plus_monthly: "💎 Bonus bulanan", plus_vouchers: "🎟️ Voucher eksklusif", plus_giftbox: "🎁 Gift Box" };
const fmtDate = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" }) : "-");

interface Props { visitorId: string | null; premiumActive: boolean; onLoginRequired: () => void }

/** Perbandingan Premium Toko vs Membership+, pembelian, Gift Membership, klaim manfaat dan Voucher Membership+. */
export default function MembershipPlusSection({ visitorId, premiumActive, onLoginRequired }: Props) {
  const { toast } = useToast();
  const plus = useStorePlus(visitorId);
  const { cfg: premiumCfg } = usePremiumBenefits();
  const { pct: eventPct } = useDiscountEvent();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [premiumFrom, setPremiumFrom] = useState<number | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [giftOpen, setGiftOpen] = useState(false);
  const [giftQuery, setGiftQuery] = useState("");
  const [recipient, setRecipient] = useState<Recipient | null>(null);
  const [giftPlan, setGiftPlan] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);
  const requestId = useRef<string>(crypto.randomUUID());

  useEffect(() => {
    supabase.from("store_premium_plans").select("id,name,duration_days,price,description,tier").eq("is_active", true).order("sort_order")
      .then(({ data }) => {
        const all = (data as unknown as Plan[]) || [];
        setPlans(all.filter((p) => p.tier === "plus"));
        const prem = all.filter((p) => p.tier !== "plus").map((p) => p.price);
        setPremiumFrom(prem.length ? Math.min(...prem) : null);
      });
  }, []);

  const cfg: PlusConfig | null = plus.config;
  const benefits = cfg ? buildPlusBenefits(cfg) : [];
  const premiumBenefits = buildBenefits(premiumCfg, true).filter((b) => b.status === "active");
  const price = (p: Plan) => (eventPct > 0 ? eventPrice(p.price, eventPct) : p.price);
  const plusFrom = plans.length ? Math.min(...plans.map(price)) : null;

  const pay = async (plan: Plan, giftTo?: Recipient) => {
    if (!visitorId) { toast({ title: "Login saldo dulu", description: "Masuk ke akun saldo sebelum membeli membership.", variant: "destructive" }); return onLoginRequired(); }
    if (busy) return;
    setBusy(plan.id);
    try {
      const { data, error } = await invokeWithPin("purchase-store-premium", { visitorId, planId: plan.id, requestId: requestId.current, giftTo: giftTo?.id });
      if (error || !data || data.error) {
        toast({ title: data?.cancelled ? "Dibatalkan" : "Pembelian gagal", description: data?.error || "Koneksi bermasalah. Cek riwayat saldo sebelum mencoba lagi.", variant: "destructive" });
        return;
      }
      requestId.current = crypto.randomUUID();
      toast({
        title: giftTo ? "🎁 Gift Membership+ terkirim" : "💎 Membership+ aktif!",
        description: giftTo ? `${data.plan_name} untuk @${giftTo.username}, aktif sampai ${fmtDate(data.expires_at)}.` : `${data.plan_name} aktif sampai ${fmtDate(data.expires_at)}.`,
      });
      setGiftOpen(false); setRecipient(null); setGiftQuery(""); setGiftPlan(null);
      window.dispatchEvent(new Event("refresh-store-premium"));
      window.dispatchEvent(new Event("balance-updated"));
      void plus.refresh();
    } finally { setBusy(null); }
  };

  const lookup = async () => {
    if (giftQuery.trim().length < 3 || searching) return;
    setSearching(true); setRecipient(null);
    const { data, error } = await supabase.functions.invoke("purchase-store-premium", { body: { action: "gift_lookup", query: giftQuery.trim() } });
    setSearching(false);
    if (error || !data?.found) { toast({ title: "Akun tidak ditemukan", description: data?.error || "Periksa lagi username atau ID akunnya.", variant: "destructive" }); return; }
    setRecipient(data.recipient as Recipient);
    setGiftPlan((g) => g ?? plans[0]?.id ?? null);
  };

  const closeGift = () => { if (busy) return; setGiftOpen(false); setRecipient(null); setGiftQuery(""); };

  const claim = async (kind: ClaimKind) => {
    if (!visitorId) return onLoginRequired();
    if (busy) return;
    setBusy(kind);
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (supabase.rpc as any)("claim_store_plus_reward", { p_visitor_id: visitorId, p_kind: kind });
      if (error || !data?.ok) { toast({ title: "Tidak bisa klaim", description: data?.error || "Coba lagi sebentar lagi.", variant: "destructive" }); return; }
      toast({ title: "✅ Berhasil diklaim", description: data.summary });
      window.dispatchEvent(new Event("game-credits-updated"));
      window.dispatchEvent(new Event("music-storage-updated"));
    } finally { setBusy(null); void plus.refresh(); }
  };

  const copy = async (code: string) => {
    await navigator.clipboard.writeText(code);
    toast({ title: "Kode voucher disalin", description: "Tempel di kolom voucher saat membayar produk toko." });
  };

  const claimCards: { kind: ClaimKind; title: string; desc: string; on: boolean; done: boolean; doneText: string }[] = cfg ? [
    { kind: "vouchers", title: "🎟️ Voucher Eksklusif", desc: `${cfg.voucher_count} voucher ${formatRp(cfg.voucher_amount)} · min. belanja ${formatRp(cfg.voucher_min_purchase)}`, on: cfg.vouchers_enabled, done: plus.claims.vouchers, doneText: "Sudah diklaim bulan ini" },
    { kind: "giftbox", title: "🎁 Gift Box Bulanan", desc: benefits.find((b) => b.key === "giftbox")?.desc || "", on: cfg.giftbox_enabled, done: plus.claims.giftbox, doneText: "Sudah dibuka bulan ini" },
    { kind: "weekly", title: "🎮 Bonus Mingguan", desc: `${cfg.weekly_credits} Kredit Game · reset setiap Senin`, on: cfg.weekly_enabled, done: plus.claims.weekly, doneText: "Sudah diklaim minggu ini" },
    { kind: "monthly", title: "💎 Bonus Bulanan", desc: [cfg.monthly_gems > 0 && `${cfg.monthly_gems} Gems`, cfg.monthly_credits > 0 && `${cfg.monthly_credits} Kredit Game`].filter(Boolean).join(" + "), on: cfg.monthly_enabled, done: plus.claims.monthly, doneText: "Sudah diklaim bulan ini" },
  ] : [];

  return (
    <div className="space-y-3">
      {/* Dua kartu utama */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <section aria-label="Premium Toko" className="rounded-2xl border border-amber-500/40 bg-gradient-to-br from-amber-500/10 via-card to-card p-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-1.5 text-sm font-black"><Crown className="h-4 w-4 fill-amber-400 text-amber-500" /> PREMIUM TOKO</h3>
            <span className={`rounded-full px-2 py-0.5 text-[9px] font-black text-white ${premiumActive ? "bg-emerald-500" : "bg-slate-500"}`}>{premiumActive ? "AKTIF" : "BELUM AKTIF"}</span>
          </div>
          <p className="mt-1 text-lg font-black text-amber-600 dark:text-amber-400">{premiumFrom != null ? `Mulai ${formatRp(eventPct > 0 ? eventPrice(premiumFrom, eventPct) : premiumFrom)}` : "-"}</p>
          <ul className="mt-2 space-y-1">
            {premiumBenefits.map((b) => (
              <li key={b.key} className="flex items-start gap-1.5 text-[11px] leading-snug"><Check className="mt-0.5 h-3 w-3 shrink-0 text-amber-500" /><span>{b.name}</span></li>
            ))}
          </ul>
          <p className="mt-2 text-[10px] text-muted-foreground">Paket dan klaim Premium Toko ada di bagian bawah halaman ini.</p>
        </section>

        <section aria-label="Membership+" className="relative rounded-2xl bg-gradient-to-br from-cyan-400 via-violet-500 to-fuchsia-500 p-[2px] shadow-lg shadow-violet-500/25">
          <span className="absolute -top-2 right-3 z-10 rounded-full bg-fuchsia-600 px-2 py-0.5 text-[9px] font-black uppercase tracking-wide text-white shadow">Recommended</span>
          <div className="h-full rounded-[14px] bg-card p-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-1.5 text-sm font-black"><Gem className="h-4 w-4 text-violet-500" /> MEMBERSHIP+</h3>
              <span className={`rounded-full px-2 py-0.5 text-[9px] font-black text-white ${plus.isPlus ? "bg-emerald-500" : "bg-slate-500"}`}>{plus.isPlus ? "AKTIF" : "BELUM AKTIF"}</span>
            </div>
            <p className="mt-1 text-lg font-black text-violet-600 dark:text-violet-300">{plusFrom != null ? `Mulai ${formatRp(plusFrom)}` : "-"}</p>
            {plus.isPlus && <p className="flex items-center gap-1 text-[10px] font-bold text-muted-foreground"><Clock className="h-3 w-3" /> Aktif sampai {fmtDate(plus.plusExpiresAt)} · sisa {plus.plusDaysLeft} hari</p>}
            <ul className="mt-2 space-y-1">
              {benefits.map((b) => (
                <li key={b.key} className={`flex items-start gap-1.5 text-[11px] leading-snug ${b.enabled ? "" : "text-muted-foreground line-through"}`}>
                  {b.enabled ? <Check className="mt-0.5 h-3 w-3 shrink-0 text-violet-500" /> : <X className="mt-0.5 h-3 w-3 shrink-0" />}
                  <span>{b.name}{!b.enabled && " (dinonaktifkan admin)"}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      {/* Paket Membership+ */}
      <section aria-label="Paket Membership+" className="rounded-2xl border border-violet-500/40 bg-gradient-to-br from-violet-500/10 via-card to-cyan-500/10 p-3">
        <h3 className="flex items-center gap-1.5 text-sm font-black"><Sparkles className="h-4 w-4 text-violet-500" /> 💎 AGUNG ADI STORE MEMBERSHIP+</h3>
        <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">Belanja digital lebih hemat: diskon produk, voucher eksklusif, bonus game dan Gift Box setiap bulan.</p>
        <div className="mt-2 space-y-2">
          {plans.map((p) => (
            <div key={p.id} className="flex items-center justify-between gap-2 rounded-xl border bg-card p-2.5">
              <div className="min-w-0">
                <p className="truncate text-xs font-black">{p.name}</p>
                <p className="text-[10px] text-muted-foreground">{p.duration_days} hari · ≈ {formatRp(Math.round(price(p) / p.duration_days))}/hari</p>
              </div>
              <div className="shrink-0 text-right">
                {eventPct > 0 && <p className="text-[10px] text-muted-foreground line-through">{formatRp(p.price)}</p>}
                <p className="text-sm font-black text-violet-600 dark:text-violet-300">{formatRp(price(p))}</p>
                <Button size="sm" disabled={busy !== null} onClick={() => pay(p)} className="mt-1 h-7 bg-gradient-to-r from-cyan-500 to-violet-600 px-3 text-[10px] font-black text-white">
                  {busy === p.id ? <Loader2 className="h-3 w-3 animate-spin" /> : plus.isPlus ? "Perpanjang" : "Beli Sekarang"}
                </Button>
              </div>
            </div>
          ))}
          {plans.length === 0 && <p className="py-3 text-center text-[11px] text-muted-foreground">Paket Membership+ belum tersedia.</p>}
        </div>
        {plans.length > 0 && cfg?.gift_enabled !== false && (
          <Button variant="outline" className="mt-2 h-9 w-full gap-1.5 border-violet-500/50 text-xs font-black" onClick={() => (visitorId ? setGiftOpen(true) : onLoginRequired())}>
            <Gift className="h-4 w-4 text-fuchsia-500" /> Gift Membership+ untuk teman
          </Button>
        )}
        <p className="mt-2 text-[10px] text-muted-foreground">Dibayar dengan Saldo + PIN. Harga dihitung server. Premium Toko yang sudah kamu punya tetap berjalan dengan masa aktifnya sendiri.</p>
      </section>

      {/* Klaim manfaat */}
      {cfg && (
        <section aria-label="Manfaat Membership+">
          <p className="px-1 text-[11px] font-black uppercase tracking-wide text-muted-foreground">Manfaat Membership+</p>
          <div className="mt-1.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {claimCards.filter((c) => c.on).map((c) => (
              <div key={c.kind} className="rounded-2xl border border-violet-500/30 bg-violet-500/5 p-3">
                <p className="text-xs font-black">{c.title}</p>
                <p className="text-[10px] leading-snug text-muted-foreground">{c.desc}</p>
                <Button size="sm" className="mt-2 h-8 w-full text-[11px] font-black" disabled={!plus.isPlus || c.done || busy !== null} onClick={() => claim(c.kind)}>
                  {!plus.isPlus ? "🔒 Khusus Membership+" : c.done ? `✓ ${c.doneText}` : busy === c.kind ? "Mengklaim..." : "Klaim"}
                </Button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Voucher Saya → Voucher Membership+ */}
      {(plus.isPlus || plus.vouchers.length > 0) && (
        <section aria-label="Voucher Membership+" className="rounded-2xl border bg-card p-3">
          <h3 className="text-xs font-black">🎟️ Voucher Saya · Voucher Membership+</h3>
          {plus.vouchers.length === 0 && <p className="mt-1 text-[11px] text-muted-foreground">Belum ada voucher. Klaim Voucher Eksklusif bulan ini di atas.</p>}
          <div className="mt-2 space-y-1.5">
            {plus.vouchers.map((v) => {
              const usable = !v.used && !v.expired && plus.isPlus;
              return (
                <div key={v.code} className={`flex items-center gap-2 rounded-xl border p-2 ${usable ? "border-violet-500/40" : "opacity-60"}`}>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-black">Potongan {formatRp(v.amount)} <span className="font-mono text-[10px] text-muted-foreground">{v.code}</span></p>
                    <p className="text-[10px] text-muted-foreground">Min. belanja {formatRp(v.min_purchase)} · berlaku sampai {fmtDate(v.expires_at)}</p>
                  </div>
                  {usable ? (
                    <Button size="sm" variant="outline" className="h-7 shrink-0 gap-1 px-2 text-[10px] font-bold" onClick={() => copy(v.code)}><Copy className="h-3 w-3" /> Gunakan</Button>
                  ) : (
                    <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[9px] font-black">{v.used ? "SUDAH DIPAKAI" : v.expired ? "KEDALUWARSA" : "PERLU MEMBERSHIP+"}</span>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {plus.history.length > 0 && (
        <section aria-label="Riwayat manfaat Membership+" className="rounded-2xl border bg-card p-3">
          <h3 className="text-xs font-black">Riwayat Manfaat Membership+</h3>
          <ul className="mt-1.5 space-y-1">
            {plus.history.map((h, i) => (
              <li key={`${h.type}-${h.at}-${i}`} className="flex items-start justify-between gap-2 text-[10px]">
                <span className="min-w-0"><b>{HISTORY_LABEL[h.type] || h.type}</b> · {h.summary}</span>
                <span className="shrink-0 text-muted-foreground">{fmtDate(h.at)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Overlay sendiri (bukan Dialog bawaan) supaya tampil di atas jendela profil toko. */}
      {giftOpen && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center bg-background/80 p-4 backdrop-blur-sm" onMouseDown={closeGift}>
          <div role="dialog" aria-modal="true" aria-label="Gift Membership+" className="max-h-[90vh] w-full max-w-sm space-y-3 overflow-y-auto rounded-2xl border bg-card p-4 shadow-2xl" onMouseDown={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="flex items-center gap-2 text-base font-black"><Gift className="h-5 w-5 text-fuchsia-500" /> Gift Membership+</h3>
                <p className="text-xs text-muted-foreground">Masukkan username atau ID akun penerima, periksa namanya, lalu pilih durasi.</p>
              </div>
              <button type="button" onClick={closeGift} aria-label="Tutup" className="rounded-full p-1 text-muted-foreground hover:bg-muted"><X className="h-4 w-4" /></button>
            </div>
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void lookup(); }}>
              <Input value={giftQuery} onChange={(e) => { setGiftQuery(e.target.value); setRecipient(null); }} placeholder="Username atau ID akun" aria-label="Username atau ID akun penerima" maxLength={64} />
              <Button type="submit" variant="outline" disabled={searching || giftQuery.trim().length < 3} aria-label="Cari akun">{searching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}</Button>
            </form>
            {recipient && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 rounded-xl border border-violet-500/40 bg-violet-500/5 p-2.5">
                  {recipient.avatar_url
                    ? <img src={recipient.avatar_url} alt="" className="h-10 w-10 rounded-full object-cover" />
                    : <span className="grid h-10 w-10 place-items-center rounded-full bg-muted text-sm font-black">{recipient.username.slice(0, 1).toUpperCase()}</span>}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-black">@{recipient.username}</p>
                    <p className="text-[10px] text-muted-foreground">{recipient.tier === "plus" ? `Membership+ aktif sampai ${fmtDate(recipient.plus_expires_at)}. Hadiah menambah masa aktifnya.` : "Belum punya Membership+."}</p>
                  </div>
                </div>
                <div className="space-y-1.5">
                  {plans.map((p) => (
                    <button key={p.id} type="button" aria-pressed={giftPlan === p.id} onClick={() => setGiftPlan(p.id)}
                      className={`flex w-full items-center justify-between rounded-xl border-2 p-2 text-left text-xs ${giftPlan === p.id ? "border-violet-500 bg-violet-500/10" : "border-border"}`}>
                      <span className="font-bold">{p.name}</span><span className="font-black">{formatRp(price(p))}</span>
                    </button>
                  ))}
                </div>
                <Button className="w-full bg-gradient-to-r from-fuchsia-500 to-violet-600 font-black text-white" disabled={!giftPlan || busy !== null}
                  onClick={() => { const p = plans.find((x) => x.id === giftPlan); if (p) void pay(p, recipient); }}>
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : `Kirim hadiah ke @${recipient.username}`}
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
