import MemberExtraGift from "./MemberExtraGift";
import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { invokeWithPin } from "@/lib/pinPrompt";
import { useStoreMembership, STORE_TIERS, STORE_NAMES, type StoreTier, type MembershipPlan, type MembershipConfig } from "@/hooks/useStoreMembership";
import { formatRp } from "./plusBenefits";
import { Check, Gift, Loader2, X, Copy } from "lucide-react";
const icons: Record<StoreTier, string> = { premium: "👑", plus: "💎", plusplus: "🔱" };
const accents: Record<StoreTier, string> = { premium: "border-violet-500/50 from-blue-500/15 to-violet-500/10", plus: "border-cyan-500/60 from-cyan-500/15 to-violet-500/15", plusplus: "border-amber-500/70 from-amber-500/20 to-violet-500/15" };
const date = (iso: string | null) => iso ? new Date(iso).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) + " WIB" : "—";
export function membershipSummary(c: MembershipConfig): string[] {
  return [c.daily_enabled && c.daily_amount > 0 && `Voucher ${formatRp(c.daily_amount)}/hari`,
    c.discount_enabled && c.discount_pct > 0 && `Diskon ${c.discount_pct}% · maks. ${formatRp(c.discount_max)}`,
    c.flash_early_minutes > 0 && `Flash Sale ${c.flash_early_minutes} menit lebih awal`,
    c.chat_priority && "Chat & tiket prioritas",
    c.weekly_enabled && c.weekly_credits > 0 && `${c.weekly_credits} Kredit Game/minggu`,
    c.vouchers_enabled && c.voucher_count > 0 && `${c.voucher_count} voucher tambahan/bulan`,
    c.giftbox_enabled && "Gift Box bulanan",
    c.storage_bonus_mb > 0 && `${c.storage_bonus_mb / 1024} GB Storage selama aktif`,
  ].filter(Boolean) as string[];
}
interface Props { visitorId: string | null; onLoginRequired: () => void }
interface Recipient { id: string; username: string; tier: string; expires_at: string | null }
interface Quote { plan_name: string; duration_days: number; final_price: number; expires_at: string; recipient: string; note: string; renewal: boolean }
export default function ThreeTierMembership({ visitorId, onLoginRequired }: Props) {
  const { catalogue, state } = useStoreMembership(visitorId);
  const { toast } = useToast(); const qc = useQueryClient();
  const [selected, setSelected] = useState<Partial<Record<StoreTier, string>>>({});
  const [checkout, setCheckout] = useState<{ plan: MembershipPlan; gift: boolean } | null>(null);
  const [username, setUsername] = useState(""); const [recipient, setRecipient] = useState<Recipient | null>(null);
  const [voucher, setVoucher] = useState(""); const [quote, setQuote] = useState<Quote | null>(null); const [receipt, setReceipt] = useState<string | null>(null);
  const requestId = useRef(crypto.randomUUID());
  const refresh = () => { void qc.invalidateQueries({ queryKey: ["store-membership-state"] }); window.dispatchEvent(new Event("refresh-store-premium")); window.dispatchEvent(new Event("balance-updated")); window.dispatchEvent(new Event("game-credits-updated")); window.dispatchEvent(new Event("music-storage-updated")); };
  const fail = (e: Error) => toast({ title: "Tidak bisa diproses", description: e.message, variant: "destructive" });
  const call = async (body: Record<string, unknown>) => {
    const { data, error } = await supabase.functions.invoke("purchase-store-premium", { body: { visitorId, ...body } });
    if (error || data?.error) { let message = data?.error || error?.message; try { if (error && (error as any).context) message = (await (error as any).context.clone().json()).error || message; } catch {} throw new Error(message || "Koneksi bermasalah"); }
    return data;
  };
  const lookup = useMutation({ mutationFn: () => call({ action: "gift_lookup", query: username }), onSuccess: (data) => { if (!data.found) return fail(new Error("Username tidak ditemukan")); setRecipient(data.recipient); setQuote(null); }, onError: fail });
  const pricing = useMutation({ mutationFn: () => call({ planId: checkout!.plan.id, quoteOnly: true, voucherCode: voucher, ...(checkout!.gift ? { giftUsername: recipient!.username, confirmedRecipientId: recipient!.id } : {}) }), onSuccess: setQuote, onError: fail });
  const payment = useMutation({ mutationFn: async () => {
    const { data, error } = await invokeWithPin("purchase-store-premium", { visitorId, planId: checkout!.plan.id, requestId: requestId.current, expectedPrice: quote!.final_price, voucherCode: voucher, ...(checkout!.gift ? { giftUsername: recipient!.username, confirmedRecipientId: recipient!.id } : {}) });
    if (error || data?.error || !data?.success) throw new Error(data?.error || error?.message || "Transaksi belum berhasil"); return data;
  }, onSuccess: (data) => { setReceipt(`${data.gift ? "Gift untuk @" + data.recipient : STORE_NAMES[data.tier as StoreTier] + " aktif"} · ${data.plan_name} · ${formatRp(data.price_paid)} · #${data.trx_id || "—"} · sampai ${date(data.expires_at)}`); setCheckout(null); refresh(); }, onError: fail });
  const claim = useMutation({ mutationFn: (kind: string) => call({ action: "claim", kind }), onSuccess: (data) => { if (!data.ok) return fail(new Error(data.error)); toast({ title: "Manfaat diterima", description: data.summary }); refresh(); }, onError: fail });
  const open = (plan: MembershipPlan, gift: boolean) => {
    if (!visitorId) return onLoginRequired(); requestId.current = crypto.randomUUID(); setCheckout({ plan, gift }); setRecipient(null); setUsername(""); setVoucher(""); setQuote(null);
  };
  if (catalogue.isPending) return <p role="status" className="py-8 text-center text-sm">Memuat paket Membership…</p>;
  if (catalogue.isError || !catalogue.data) return <div className="rounded-xl border p-4 text-sm">Paket tidak bisa dimuat. <Button variant="outline" onClick={() => catalogue.refetch()}>Coba lagi</Button></div>;
  const { plans, configs } = catalogue.data;
  const active = state.data?.info.tier || "none";
  const c = configs[active === "none" ? "premium" : active];
  const today = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
  const nowDate = new Date(today + "T00:00:00Z"); const day = nowDate.getUTCDay(); nowDate.setUTCDate(nowDate.getUTCDate() - ((day + 6) % 7)); const week = nowDate.toISOString().slice(0, 10); const month = today.slice(0, 7) + "-01";
  const done = (kind: string) => {
    const keys: Record<string, string[]> = { daily: ["daily_voucher"], weekly: ["member_weekly", "plus_weekly", "weekly_game"], monthly: ["member_monthly", "plus_monthly", "monthly_reward"], vouchers: ["member_vouchers", "plus_vouchers"], giftbox: ["member_giftbox", "plus_giftbox"] };
    return state.data?.claims.some((x) => keys[kind].includes(x.claim_type) && x.claim_date === (kind === "daily" ? today : kind === "weekly" ? week : month));
  };
  const comparison: [string, (cfg: MembershipConfig, tier: StoreTier) => string][] = [
    ["Voucher harian", (x) => x.daily_enabled ? formatRp(x.daily_amount) : "Nonaktif"], ["Diskon produk pilihan", (x) => x.discount_enabled ? `${x.discount_pct}% · maks. ${formatRp(x.discount_max)}` : "Nonaktif"],
    ["Flash Sale lebih awal", (x) => `${x.flash_early_minutes} menit`], ["Chat & tiket prioritas", (x, t) => x.chat_priority ? `Level ${STORE_TIERS.indexOf(t) + 1}` : "Nonaktif"],
    ["Badge", (_x, t) => icons[t] + " " + STORE_NAMES[t]], ["Gift Box", (x) => x.giftbox_enabled ? `${x.giftbox_credits} Kredit · ${x.giftbox_gems} Gems` : "Nonaktif"],
    ["Kredit mingguan", (x) => x.weekly_enabled ? String(x.weekly_credits) : "Nonaktif"], ["Bonus bulanan", (x) => x.monthly_enabled ? `${x.monthly_gems} Gems · ${x.monthly_credits} Kredit · ${x.monthly_coins} Koin` : "Nonaktif"],
    ["Voucher tambahan", (x) => x.vouchers_enabled ? `${x.voucher_count} × ${formatRp(x.voucher_amount)}/bulan` : "—"], ["Bonus Storage aktif", (x) => x.storage_bonus_mb ? `${x.storage_bonus_mb} MB` : "—"],
  ];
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
      {STORE_TIERS.map((tier) => { const cfg = configs[tier]; const options = plans.filter((p) => p.tier === tier); const plan = options.find((p) => p.id === selected[tier]) || options[0]; return <section key={tier} aria-label={STORE_NAMES[tier]} className={`flex min-w-0 flex-col rounded-2xl border bg-gradient-to-br p-4 ${accents[tier]}`}>
        <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-base font-black">{icons[tier]} {STORE_NAMES[tier]}</h3><span className="rounded-full bg-background/80 px-2 py-1 text-[10px] font-bold">{active === tier ? "AKTIF" : tier === "plusplus" ? "ULTIMATE" : tier === "plus" ? "EKSKLUSIF" : "KLASIK"}</span></div>
        {plan && <><p className="mt-3 text-2xl font-black">{formatRp(plan.price)}<span className="ml-1 text-xs font-medium text-muted-foreground">/ {plan.duration_days} hari</span></p><div className="mt-3 flex flex-wrap gap-2" aria-label={`Durasi ${STORE_NAMES[tier]}`}>{options.map((p) => <button key={p.id} type="button" aria-pressed={plan.id === p.id} onClick={() => setSelected({ ...selected, [tier]: p.id })} className={`min-h-10 rounded-lg border px-3 text-xs font-bold ${plan.id === p.id ? "border-primary bg-primary/15" : "bg-background/60"}`}>{p.duration_days} hari</button>)}</div></>}
        <ul className="my-4 flex-1 space-y-2">{membershipSummary(cfg).map((b) => <li key={b} className="flex gap-2 text-xs leading-relaxed"><Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" /><span>{b}</span></li>)}</ul>
        <p className="mb-3 text-[11px] leading-relaxed text-muted-foreground">Diskon untuk produk pilihan admin. Harga akhir dikonfirmasi sebelum PIN.</p>
        {plan && cfg.tier_enabled ? <div className="grid grid-cols-2 gap-2"><Button onClick={() => open(plan, false)} className="min-h-11 text-xs font-bold">{active === tier ? "Perpanjang" : "Beli"}</Button>{cfg.gift_enabled && <Button variant="outline" onClick={() => open(plan, true)} className="min-h-11 gap-1 text-xs font-bold"><Gift className="h-4 w-4" /> Gift</Button>}</div> : <p className="text-xs text-muted-foreground">Paket dinonaktifkan admin</p>}
      </section>; })}
    </div>
    <details className="min-w-0 max-w-full rounded-2xl border bg-card p-3" open><summary className="cursor-pointer text-sm font-black">Perbandingan Membership</summary><div className="mt-3 min-w-0 max-w-full overflow-x-auto"><table className="w-full min-w-[600px] text-left text-xs"><thead><tr><th className="p-2">Manfaat</th>{STORE_TIERS.map((t) => <th key={t} className="p-2">{icons[t]} {STORE_NAMES[t]}</th>)}</tr></thead><tbody>{comparison.map(([label, fn]) => <tr key={label} className="border-t"><th className="p-2 font-medium">{label}</th>{STORE_TIERS.map((t) => <td key={t} className="p-2 leading-relaxed">{fn(configs[t], t)}</td>)}</tr>)}</tbody></table></div><p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">Satu voucher harian dan satu klaim per periode, sesuai tier tertinggi. Setelah upgrade, klaim yang sudah diambil tidak diberikan lagi. Bonus Storage berakhir bersama tier; file tidak dihapus, tetapi penyimpanan baru dibatasi jika melebihi kuota.</p></details>
    {visitorId && state.isError && <p role="alert" className="text-xs text-destructive">Hak membership belum bisa dimuat. Login ulang akun saldo atau <button onClick={() => state.refetch()} className="underline">coba lagi</button>.</p>}
    <section aria-label="Klaim Manfaat"><h3 className="text-sm font-black">Manfaat Saya {active !== "none" && `· ${STORE_NAMES[active]}`}</h3><div className="mt-2 grid gap-2 sm:grid-cols-2">{claimCards.filter((x) => x.enabled).map((x) => <div key={x.kind} className="rounded-xl border bg-card p-3"><h4 className="text-xs font-bold">{x.title}</h4><p className="mt-1 text-xs leading-relaxed text-muted-foreground">{x.desc}</p><Button variant="outline" className="mt-3 min-h-10 w-full text-xs" disabled={active === "none" || !!done(x.kind) || claim.isPending} onClick={() => claim.mutate(x.kind)}>{done(x.kind) ? "Sudah diklaim periode ini" : active === "none" ? "Membership aktif diperlukan" : claim.isPending ? "Memproses…" : `Klaim ${x.title}`}</Button></div>)}</div></section>
    <section aria-label="Voucher Saya" className="rounded-2xl border bg-card p-3"><h3 className="text-sm font-black">Voucher Saya</h3><p className="mt-1 text-xs text-muted-foreground">Reset harian 00.00 WIB. Voucher digunakan sekali per transaksi sesuai syaratnya.</p>{!state.data?.vouchers.length && <p className="mt-2 text-xs text-muted-foreground">Belum ada voucher membership.</p>}{state.data?.vouchers.filter((v) => v.source === "premium_daily" || v.source === "member_reward" || v.source.startsWith("plus_")).map((v) => { const used = v.used_count >= v.max_uses; const expired = !!v.expires_at && new Date(v.expires_at).getTime() < Date.now(); return <div key={v.code} className="mt-2 rounded-xl border p-3"><p className="text-sm font-bold">{formatRp(v.discount_amount)} · {used ? "Digunakan" : expired ? "Kedaluwarsa" : "Belum digunakan"}</p><p className="mt-1 break-all font-mono text-xs">{v.code}</p><p className="mt-1 text-[11px] text-muted-foreground">Min. {formatRp(v.min_purchase)} · {date(v.expires_at)}</p><Button variant="outline" disabled={used || expired} onClick={() => navigator.clipboard.writeText(v.code).then(() => toast({ title: "Kode tersalin" }))} className="mt-2 min-h-10 gap-1 text-xs"><Copy className="h-3.5 w-3.5" /> Salin kode</Button></div>; })}</section>
    <section aria-label="Gift Saya" className="rounded-2xl border bg-card p-3"><h3 className="text-sm font-black">Gift Saya</h3>{!state.data?.gifts.length && <p className="mt-2 text-xs text-muted-foreground">Belum ada gift terkirim. Pilih Gift pada kartu tier untuk teman.</p>}{state.data?.gifts.map((g, i) => <p key={g.trx_id || i} className="mt-2 text-xs leading-relaxed">🎁 {g.plan_name} → @{g.recipient_username} · {formatRp(g.price_paid)} · #{g.trx_id || "—"} · aktif sampai {date(g.expires_at)}</p>)}<MemberExtraGift visitorId={visitorId} config={c} state={state.data} onLoginRequired={onLoginRequired} /></section>
    <section aria-label="Riwayat Membership" className="rounded-2xl border bg-card p-3"><h3 className="text-sm font-black">Riwayat Membership</h3>{!state.data?.history.length && <p className="mt-2 text-xs text-muted-foreground">Belum ada riwayat membership.</p>}{state.data?.history.map((h, i) => <div key={h.trx_id || i} className="mt-2 rounded-xl border p-3"><p className="text-xs font-bold">{icons[h.tier]} {h.plan_name}</p><p className="mt-1 text-xs text-muted-foreground">{h.duration_days} hari · {formatRp(h.price_paid)} · #{h.trx_id || "lama"}</p><p className="mt-1 text-[11px] text-muted-foreground">{date(h.starts_at)} → {date(h.expires_at)}{h.gifted_by_name && ` · dari @${h.gifted_by_name}`}</p></div>)}<details className="mt-3"><summary className="text-xs font-bold">Riwayat klaim manfaat</summary>{state.data?.claims.map((h, i) => <p key={i} className="mt-2 text-xs">{h.reward_summary} · {date(h.created_at)}</p>)}</details></section>
    {checkout && <div className="fixed inset-0 z-[150] flex items-center justify-center bg-background/85 p-4 backdrop-blur-sm"><div role="dialog" aria-modal="true" aria-label={checkout.gift ? "Gift Membership" : "Konfirmasi Membership"} className="max-h-[85dvh] w-full max-w-sm space-y-3 overflow-y-auto rounded-2xl border bg-card p-4 shadow-xl"><div className="flex justify-between gap-2"><h3 className="text-base font-black">{checkout.gift ? "🎁 Gift " : "Beli "}{STORE_NAMES[checkout.plan.tier]}</h3><Button size="icon" variant="ghost" aria-label="Tutup konfirmasi" disabled={payment.isPending} onClick={() => setCheckout(null)}><X className="h-4 w-4" /></Button></div><p className="text-sm font-bold">{checkout.plan.name} · {checkout.plan.duration_days} hari</p>
      {checkout.gift && <><label className="block text-xs font-bold" htmlFor="member-recipient">Username akun saldo penerima</label><Input id="member-recipient" value={username} maxLength={64} onChange={(e) => { setUsername(e.target.value); setRecipient(null); setQuote(null); }} placeholder="Contoh: username teman" /><Button variant="outline" onClick={() => lookup.mutate()} disabled={username.trim().length < 3 || lookup.isPending} className="w-full">{lookup.isPending ? "Mencari…" : "Cari penerima"}</Button>{recipient && <p className="rounded-xl border border-primary/40 p-3 text-xs leading-relaxed"><b>@{recipient.username}</b> · akun saldo terverifikasi. {recipient.expires_at ? `Tier aktif sampai ${date(recipient.expires_at)}.` : "Belum ada membership aktif."}</p>}</>}
      <label className="block text-xs" htmlFor="member-voucher">Voucher pembelian membership (opsional)</label><Input id="member-voucher" value={voucher} onChange={(e) => { setVoucher(e.target.value); setQuote(null); }} maxLength={64} />
      {!quote ? <Button className="w-full" disabled={(checkout.gift && !recipient) || pricing.isPending} onClick={() => pricing.mutate()}>{pricing.isPending ? "Menghitung…" : "Periksa harga & masa aktif"}</Button> : <><div className="rounded-xl bg-primary/10 p-3"><p className="text-2xl font-black">{formatRp(quote.final_price)}</p><p className="mt-1 text-xs">{checkout.gift ? `Untuk @${quote.recipient}` : "Untuk akun sendiri"} · aktif sampai {date(quote.expires_at)}</p><p className="mt-2 text-xs leading-relaxed text-muted-foreground">{quote.note}</p></div><Button className="min-h-11 w-full" disabled={payment.isPending} onClick={() => payment.mutate()}>{payment.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : checkout.gift ? `Konfirmasi gift ke @${quote.recipient}` : "Konfirmasi & Bayar dengan PIN"}</Button></>}
      <p className="text-[11px] leading-relaxed text-muted-foreground">PIN yang dipakai adalah PIN pembeli, bukan PIN penerima. Perpanjangan menambah durasi tier yang sama; tier lain tidak dihapus.</p></div></div>}
  </div>;
}
