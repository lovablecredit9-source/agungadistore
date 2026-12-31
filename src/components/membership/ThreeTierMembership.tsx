import MemberExtraGift from "./MemberExtraGift";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { functionError, useStoreMembership, STORE_TIERS, STORE_NAMES, type StoreTier, type MembershipPlan } from "@/hooks/useStoreMembership";
import { TIER_LOOK } from "@/lib/memberTier";
import MembershipCheckout, { type PurchaseDone } from "./MembershipCheckout";
import PremiumBadge from "@/components/PremiumBadge";
import { formatRp } from "./plusBenefits";
import { Check, Gift, Copy } from "lucide-react";
import { BenefitCategories, ExclusiveHistory, MyMemberPanel, StorageBonusPanel } from "./MembershipV4Panels";
import { cardHighlights, TIER_TAG } from "./memberV4";
const icons: Record<StoreTier, string> = { premium: "🟠", plus: "🔴", plusplus: "🟢🔥" };
const date = (iso: string | null) => iso ? new Date(iso).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) + " WIB" : "—";
interface Props { visitorId: string | null; onLoginRequired: () => void }
export default function ThreeTierMembership({ visitorId, onLoginRequired }: Props) {
  const { catalogue, state, info, tier } = useStoreMembership(visitorId);
  const { toast } = useToast(); const qc = useQueryClient();
  const [selected, setSelected] = useState<Partial<Record<StoreTier, string>>>({});
  const [checkout, setCheckout] = useState<{ plan: MembershipPlan; gift: boolean } | null>(null);
  const [receipt, setReceipt] = useState<string | null>(null);
  const refresh = () => { void qc.invalidateQueries({ queryKey: ["store-membership-state"] }); void qc.invalidateQueries({ queryKey: ["store-membership-info"] }); void qc.invalidateQueries({ queryKey: ["purchase-discount"] }); window.dispatchEvent(new Event("refresh-store-premium")); window.dispatchEvent(new Event("balance-updated")); window.dispatchEvent(new Event("game-credits-updated")); window.dispatchEvent(new Event("music-storage-updated")); };
  const fail = (e: Error) => toast({ title: "Tidak bisa diproses", description: e.message, variant: "destructive" });
  const call = async (body: Record<string, unknown>) => {
    const { data, error } = await supabase.functions.invoke("purchase-store-premium", { body: { visitorId, ...body } });
    if (error || data?.error) throw await functionError(error, data);
    return data;
  };
  const purchased = (data: PurchaseDone) => {
    const what = data.gift ? `Gift untuk @${data.recipient}` : `${data.change === "upgrade" ? "Upgrade ke " : data.change === "downgrade" ? "Downgrade ke " : data.change === "renew" ? "Perpanjangan " : ""}${STORE_NAMES[data.tier]} aktif`;
    setReceipt(`${what} · ${data.plan_name} · ${formatRp(data.price_paid)} · #${data.trx_id || "—"} · sampai ${date(data.expires_at)}`); setCheckout(null); refresh();
  };
  const effect = useMutation({ mutationFn: (off: boolean) => call({ action: "set_effect", effectOff: off }), onSuccess: (d) => { toast({ title: d.effect_off ? "Efek dinonaktifkan" : "Efek diaktifkan" }); refresh(); }, onError: fail });
  const claim = useMutation({ mutationFn: (kind: string) => call({ action: "claim", kind }), onSuccess: (data) => { if (!data.ok) return fail(new Error(data.error)); toast({ title: "Manfaat diterima", description: data.summary }); refresh(); }, onError: fail });
  const open = (plan: MembershipPlan, gift: boolean) => { if (!visitorId) return onLoginRequired(); setCheckout({ plan, gift }); };
  if (catalogue.isPending) return <p role="status" className="py-8 text-center text-sm">Memuat paket Membership…</p>;
  if (catalogue.isError || !catalogue.data) return <div className="rounded-xl border p-4 text-sm">Paket tidak bisa dimuat. <Button variant="outline" onClick={() => catalogue.refetch()}>Coba lagi</Button></div>;
  const { plans, configs } = catalogue.data;
  // Tier aktif dari server. Selama belum terbaca (tier === null) tidak dianggap "tidak aktif".
  const active = tier ?? "none";
  const tierPending = !!visitorId && tier === null;
  const effectOn = !(info.data?.effect_off ?? state.data?.v4?.effect_off ?? false);
  const stateError = state.error as (Error & { needLogin?: boolean }) | null;
  const c = configs[active === "none" ? "premium" : active];
  const today = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
  const nowDate = new Date(today + "T00:00:00Z"); const day = nowDate.getUTCDay(); nowDate.setUTCDate(nowDate.getUTCDate() - ((day + 6) % 7)); const week = nowDate.toISOString().slice(0, 10); const month = today.slice(0, 7) + "-01";
  const done = (kind: string) => {
    const keys: Record<string, string[]> = { daily: ["daily_voucher"], weekly: ["member_weekly", "plus_weekly", "weekly_game"], monthly: ["member_monthly", "plus_monthly", "monthly_reward"], vouchers: ["member_vouchers", "plus_vouchers"], giftbox: ["member_giftbox", "plus_giftbox"] };
    return state.data?.claims.some((x) => keys[kind].includes(x.claim_type) && x.claim_date === (kind === "daily" ? today : kind === "weekly" ? week : month));
  };
  const claimCards = [
    { kind: "daily", title: "Voucher Harian", desc: `${formatRp(c.daily_amount)} · 24 jam · reset 00.00 WIB`, enabled: c.daily_enabled && c.daily_amount > 0 },
    { kind: "vouchers", title: "Voucher Bulanan", desc: `${c.voucher_count} × ${formatRp(c.voucher_amount)} · min. ${formatRp(c.voucher_min_purchase)}`, enabled: c.vouchers_enabled && c.voucher_count > 0 },
    { kind: "giftbox", title: "Gift Box", desc: `${c.giftbox_credits} Kredit · ${c.giftbox_gems} Gems${c.giftbox_coins ? ` · ${c.giftbox_coins} Koin` : ""}${c.giftbox_storage_mb ? ` · ${c.giftbox_storage_mb} MB (30 hari)` : ""}${c.giftbox_voucher_amount ? ` · voucher ${formatRp(c.giftbox_voucher_amount)}` : ""}`, enabled: c.giftbox_enabled },
    { kind: "weekly", title: "Bonus Mingguan", desc: `${c.weekly_credits} Kredit Game · reset Senin WIB`, enabled: c.weekly_enabled && c.weekly_credits > 0 },
    { kind: "monthly", title: "Hadiah Bulanan", desc: `${c.monthly_gems} Gems · ${c.monthly_credits} Kredit${c.monthly_coins ? ` · ${c.monthly_coins} Koin Streak` : ""}`, enabled: c.monthly_enabled },
  ];
  return <div className="min-w-0 w-full space-y-4" data-testid="three-tier-membership">
    <header><p className="text-xs font-bold tracking-widest text-muted-foreground">AGUNG ADI STORE</p><h2 className="mt-1 text-xl font-black">Membership Toko</h2><p className="mt-1 text-xs leading-relaxed text-muted-foreground">Pilih tingkatmu, nikmati manfaatnya. Terpisah dari Streak PLUS dan Gem Membership.</p></header>
    {receipt && <div role="status" className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs leading-relaxed">✅ {receipt}</div>}
    <div className="grid gap-3 lg:grid-cols-3">
      {STORE_TIERS.map((tier) => { const cfg = configs[tier]; const options = plans.filter((p) => p.tier === tier).sort((a, b) => a.duration_days - b.duration_days); const plan = options.find((p) => p.id === selected[tier]) || options[0]; return <section key={tier} aria-label={STORE_NAMES[tier]} data-active={active === tier} className={`flex min-w-0 flex-col rounded-2xl border bg-gradient-to-br p-4 ${TIER_LOOK[tier].card} ${active === tier ? `ring-2 ${TIER_LOOK[tier].ring} ${effectOn ? TIER_LOOK[tier].glow : ""}` : ""}`}>
        <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="flex items-center gap-1.5 text-base font-black"><span aria-hidden>{icons[tier]}</span> {STORE_NAMES[tier]}</h3>{active === tier ? <span className="flex items-center gap-1"><PremiumBadge tier={tier} size="xs" showText={false} effect={effectOn} /><span className="rounded-full bg-background/80 px-2 py-1 text-[10px] font-bold">AKTIF</span></span> : <span className="rounded-full bg-background/80 px-2 py-1 text-[10px] font-bold">{TIER_TAG[tier]}</span>}</div>
        {plan && <><p className="mt-3 text-2xl font-black">{formatRp(plan.price)}<span className="ml-1 text-xs font-medium text-muted-foreground">/ {plan.duration_days} hari</span></p><div className="mt-3 flex flex-wrap gap-2" aria-label={`Durasi ${STORE_NAMES[tier]}`}>{options.map((p) => <button key={p.id} type="button" aria-pressed={plan.id === p.id} onClick={() => setSelected({ ...selected, [tier]: p.id })} className={`min-h-10 rounded-lg border px-3 text-xs font-bold ${plan.id === p.id ? "border-primary bg-primary/15" : "bg-background/60"}`}>{p.duration_days} hari</button>)}</div></>}
        <ul className="my-4 flex-1 space-y-2">{cardHighlights(cfg, tier).map((b) => <li key={b} className="flex gap-2 text-xs leading-relaxed"><Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" /><span>{b}</span></li>)}</ul>
        <p className="mb-3 text-[11px] leading-relaxed text-muted-foreground">Rincian lengkap ada di Manfaat per kategori. Voucher opsional; total dikonfirmasi sebelum PIN.</p>
        {plan && cfg.tier_enabled ? <div className="grid grid-cols-2 gap-2"><Button onClick={() => open(plan, false)} className="min-h-11 text-xs font-bold">{active === tier ? "Perpanjang" : "Beli Sekarang"}</Button>{cfg.gift_enabled && <Button variant="outline" onClick={() => open(plan, true)} className="min-h-11 gap-1 text-xs font-bold"><Gift className="h-4 w-4" /> Gift</Button>}</div> : <p className="text-xs text-muted-foreground">Paket dinonaktifkan admin</p>}
      </section>; })}
    </div>
    <BenefitCategories configs={configs} />
    {tierPending && (info.isError
      ? <div role="alert" className="rounded-xl border border-destructive/50 bg-destructive/10 p-3 text-xs leading-relaxed"><p className="font-bold">Status membership belum terbaca.</p><p className="mt-1 break-words">{(info.error as Error | null)?.message || "Server belum menjawab."} Membership kamu tidak berubah.</p><Button variant="outline" size="sm" className="mt-2 min-h-9 text-xs" onClick={() => { void info.refetch(); void state.refetch(); }}>Coba lagi</Button></div>
      : <p role="status" className="text-xs text-muted-foreground">Memuat status membership…</p>)}
    {visitorId && state.isError && <div role="alert" data-testid="membership-state-error" className="rounded-xl border border-amber-500/50 bg-amber-500/10 p-3 text-xs leading-relaxed"><p className="font-bold">Rincian manfaat belum bisa dimuat{active !== "none" ? `, tetapi ${STORE_NAMES[active]} kamu tetap aktif` : ""}.</p><p className="mt-1 break-words">{stateError?.message || "Server belum menjawab."}</p><div className="mt-2 flex flex-wrap gap-2"><Button variant="outline" size="sm" className="min-h-9 text-xs" disabled={state.isFetching} onClick={() => state.refetch()}>{state.isFetching ? "Memuat…" : "Coba lagi"}</Button></div></div>}
    {visitorId && state.data?.session === false && <p role="status" className="rounded-xl border p-3 text-xs leading-relaxed text-muted-foreground">Hak membership kamu terbaca dari akun saldo. Untuk membeli, klaim, atau melihat kode voucher, sesi akun perlu diperbarui. <button type="button" onClick={onLoginRequired} className="font-bold text-primary underline">Masuk lagi</button></p>}
    <section aria-label="Klaim Manfaat"><h3 className="text-sm font-black">Manfaat Saya {active !== "none" && `· ${STORE_NAMES[active]}`}</h3><div className="mt-2 grid gap-2 sm:grid-cols-2">{claimCards.filter((x) => x.enabled).map((x) => <div key={x.kind} className="rounded-xl border bg-card p-3"><h4 className="text-xs font-bold">{x.title}</h4><p className="mt-1 text-xs leading-relaxed text-muted-foreground">{x.desc}</p><Button variant="outline" className="mt-3 min-h-10 w-full text-xs" disabled={active === "none" || !state.data || !!done(x.kind) || claim.isPending} onClick={() => claim.mutate(x.kind)}>{done(x.kind) ? "Sudah diklaim periode ini" : active === "none" ? "Membership aktif diperlukan" : claim.isPending ? "Memproses…" : `Klaim ${x.title}`}</Button></div>)}</div></section>
    <MyMemberPanel tier={active} config={c} state={state.data} username={state.data?.history.find((h) => h.recipient_username)?.recipient_username || undefined} onEffect={(off) => effect.mutate(off)} effectBusy={effect.isPending} onCopy={(code) => navigator.clipboard.writeText(code).then(() => toast({ title: "Kode tersalin" }))} />
    {visitorId && <StorageBonusPanel state={state.data} />}
    <section aria-label="Voucher Saya" className="rounded-2xl border bg-card p-3"><h3 className="text-sm font-black">Voucher Saya</h3><p className="mt-1 text-xs text-muted-foreground">Reset harian 00.00 WIB. Voucher digunakan sekali per transaksi sesuai syaratnya.</p>{!state.data?.vouchers.length && <p className="mt-2 text-xs text-muted-foreground">Belum ada voucher membership.</p>}{state.data?.vouchers.filter((v) => v.source === "premium_daily" || v.source === "member_reward" || v.source === "new_year_2027" || v.source.startsWith("plus_")).map((v) => { const used = v.used_count >= v.max_uses; const expired = !!v.expires_at && new Date(v.expires_at).getTime() < Date.now(); return <div key={v.code} className="mt-2 rounded-xl border p-3"><p className="text-sm font-bold">{formatRp(v.discount_amount)} · {used ? "Digunakan" : expired ? "Kedaluwarsa" : "Belum digunakan"}</p><p className="mt-1 break-all font-mono text-xs">{v.code}</p><p className="mt-1 text-[11px] text-muted-foreground">Min. {formatRp(v.min_purchase)} · {date(v.expires_at)}</p><Button variant="outline" disabled={used || expired} onClick={() => navigator.clipboard.writeText(v.code).then(() => toast({ title: "Kode tersalin" }))} className="mt-2 min-h-10 gap-1 text-xs"><Copy className="h-3.5 w-3.5" /> Salin kode</Button></div>; })}</section>
    <section aria-label="Gift Saya" className="rounded-2xl border bg-card p-3"><h3 className="text-sm font-black">Gift Saya</h3>{!state.data?.gifts.length && <p className="mt-2 text-xs text-muted-foreground">Belum ada gift terkirim. Pilih Gift pada kartu tier untuk teman.</p>}{state.data?.gifts.map((g, i) => <p key={g.trx_id || i} className="mt-2 text-xs leading-relaxed">🎁 {g.plan_name} → @{g.recipient_username} · {formatRp(g.price_paid)} · #{g.trx_id || "—"} · aktif sampai {date(g.expires_at)}</p>)}<MemberExtraGift visitorId={visitorId} config={c} state={state.data} onLoginRequired={onLoginRequired} /></section>
    {visitorId && <ExclusiveHistory state={state.data} />}
    {checkout && visitorId && <MembershipCheckout key={`${checkout.plan.id}-${checkout.gift}`} visitorId={visitorId} plan={checkout.plan} plans={plans.filter((p) => p.tier === checkout.plan.tier).sort((a, b) => a.duration_days - b.duration_days)} gift={checkout.gift} configs={configs} vouchers={state.data?.vouchers} onClose={() => setCheckout(null)} onDone={purchased} onLoginRequired={() => { setCheckout(null); onLoginRequired(); }} />}
  </div>;
}
