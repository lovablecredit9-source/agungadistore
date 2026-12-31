// Checkout Membership: pilih durasi dan jumlah, voucher opsional, ringkasan, lalu PIN.
// Harga, masa aktif dan jenis pembelian (baru / perpanjangan / upgrade / downgrade) selalu dari server.
import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { invokeWithPin } from "@/lib/pinPrompt";
import { functionError, STORE_NAMES, type MembershipConfig, type MembershipPlan, type MembershipState, type StoreTier } from "@/hooks/useStoreMembership";
import { type TierChange } from "@/lib/memberTier";
import { ChevronDown, Loader2, Minus, Plus, Ticket, TriangleAlert, Wallet, X } from "lucide-react";
import { formatRp } from "./plusBenefits";
import { changedBenefits, usableMemberVouchers } from "./memberV4";

export interface CheckoutQuote {
  plan_name: string; unit_price: number; quantity: number; duration_days: number; price: number; final_price: number; discount: number;
  voucher_used: boolean; voucher_note: string | null; expires_at: string; current_expires_at: string | null; recipient: string;
  change: TierChange; previous_tier: StoreTier | null; previous_expires_at: string | null; previous_days_left: number | null; balance: number; enough: boolean;
}
export interface PurchaseDone { tier: StoreTier; gift: boolean; recipient: string; plan_name: string; price_paid: number; trx_id: string | null; expires_at: string; change?: TierChange }
interface Recipient { id: string; username: string; tier: string; expires_at: string | null }
interface Props {
  visitorId: string; plan: MembershipPlan; plans: MembershipPlan[]; gift: boolean; configs: Record<StoreTier, MembershipConfig>;
  vouchers: MembershipState["vouchers"] | undefined; onClose: () => void; onDone: (r: PurchaseDone) => void; onLoginRequired: () => void;
}
const MAX_QTY = 12;
const date = (iso: string | null | undefined) => iso ? new Date(iso).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) + " WIB" : "—";
const CHANGE_TITLE: Record<"upgrade" | "downgrade", string> = { upgrade: "⚠️ PERHATIAN — PERUBAHAN MEMBERSHIP", downgrade: "⚠️ PERINGATAN — DOWNGRADE MEMBERSHIP" };
const ACK_TEXT: Record<"upgrade" | "downgrade", string> = {
  upgrade: "Saya telah membaca dan memahami bahwa perubahan tier dapat mengakhiri sisa masa aktif serta benefit membership sebelumnya. Saya menyetujui ketentuan perubahan ini.",
  downgrade: "Saya memahami seluruh konsekuensi downgrade, termasuk perubahan benefit dan kemungkinan hilangnya sisa masa aktif. Saya menyetujui perubahan ini.",
};

export default function MembershipCheckout({ visitorId, plan: initialPlan, plans, gift, configs, vouchers, onClose, onDone, onLoginRequired }: Props) {
  const [plan, setPlan] = useState(initialPlan);
  const [qty, setQty] = useState(1);
  const [voucherOpen, setVoucherOpen] = useState(false);
  const [voucherInput, setVoucherInput] = useState("");
  /** Voucher hanya dipakai setelah pembeli memilih atau menekan Pakai. */
  const [voucher, setVoucher] = useState("");
  const [voucherErr, setVoucherErr] = useState("");
  const [username, setUsername] = useState("");
  const [recipient, setRecipient] = useState<Recipient | null>(null);
  const [ack, setAck] = useState(false);
  const [step, setStep] = useState<"form" | "confirm">("form");
  const [error, setError] = useState("");
  const requestId = useRef(crypto.randomUUID());
  const giftBody = gift && recipient ? { giftUsername: recipient.username, confirmedRecipientId: recipient.id } : {};
  const call = async (body: Record<string, unknown>) => {
    const { data, error: err } = await supabase.functions.invoke("purchase-store-premium", { body: { visitorId, ...body } });
    if (err || data?.error) throw await functionError(err, data);
    return data;
  };

  // Harga dihitung server setiap pilihan berubah; tidak ada tombol "periksa harga".
  const quote = useQuery({
    queryKey: ["membership-quote", visitorId, plan.id, qty, voucher, recipient?.id || ""], enabled: !gift || !!recipient, retry: false, staleTime: 0, gcTime: 0,
    queryFn: async () => (await call({ planId: plan.id, quantity_plan: qty, quoteOnly: true, voucherCode: voucher, ...giftBody })) as CheckoutQuote,
  });
  // Voucher yang ditolak tidak menghentikan pembelian: alasannya ditampilkan, voucher dilepas, harga normal dimuat lagi.
  const quoteError = quote.error as (Error & { voucherError?: boolean; needLogin?: boolean }) | null;
  useEffect(() => {
    if (quoteError?.voucherError && voucher) { setVoucherErr(quoteError.message); setVoucher(""); setVoucherOpen(true); }
  }, [quoteError, voucher]);
  // Pilihan berubah = transaksi baru: nomor permintaan baru, persetujuan dan konfirmasi diulang.
  useEffect(() => { requestId.current = crypto.randomUUID(); setAck(false); setStep("form"); setError(""); }, [plan.id, qty, voucher, recipient?.id]);

  const lookup = useMutation({
    mutationFn: () => call({ action: "gift_lookup", query: username }),
    onSuccess: (d) => { if (!d.found) { setRecipient(null); setError(d.error || "Username akun saldo tidak ditemukan."); } else { setError(""); setRecipient(d.recipient); } },
    onError: (e: Error) => setError(e.message),
  });
  const q = quote.data;
  const payment = useMutation({
    mutationFn: async () => {
      const { data, error: err } = await invokeWithPin("purchase-store-premium", { visitorId, planId: plan.id, quantity_plan: qty, requestId: requestId.current, expectedPrice: q!.final_price, voucherCode: voucher, ack, ...giftBody });
      if (data?.cancelled) throw Object.assign(new Error(data.error), { cancelled: true });
      if (err || data?.error || !data?.success) throw Object.assign(new Error(data?.error || err?.message || "Transaksi belum berhasil. Saldo tidak berubah."), { voucherError: data?.voucherError === true, code: data?.code });
      return data as PurchaseDone;
    },
    onSuccess: onDone,
    onError: (e: Error & { voucherError?: boolean; code?: string }) => {
      if (e.voucherError) { setVoucherErr(e.message); setVoucher(""); setVoucherOpen(true); setStep("form"); return; }
      setError(e.message); setStep("form");
      if (e.code === "PRICE_CHANGED") void quote.refetch();
    },
  });

  const change = q && !gift && (q.change === "upgrade" || q.change === "downgrade") ? q.change : null;
  const diff = change && q?.previous_tier ? changedBenefits(configs, q.previous_tier, plan.tier) : [];
  const myVouchers = usableMemberVouchers(vouchers, plan.price * qty);
  const busy = payment.isPending;
  const canBuy = !!q && !quote.isFetching && q.enough && (!change || ack) && (!gift || !!recipient);
  const applyVoucher = (code: string) => { const c = code.trim().toUpperCase(); setVoucherErr(""); setVoucherInput(c); setVoucher(c); };
  const removeVoucher = () => { setVoucher(""); setVoucherInput(""); setVoucherErr(""); };

  return (
    <div className="fixed inset-0 z-[150] flex items-end justify-center bg-background/85 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div role="dialog" aria-modal="true" aria-label={gift ? "Gift Membership" : "Beli Membership"} className="max-h-[92dvh] w-full max-w-md space-y-3 overflow-y-auto rounded-t-2xl border bg-card p-4 pb-6 shadow-xl sm:rounded-2xl">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0"><h3 className="text-base font-black">{gift ? "🎁 Gift " : "Beli "}{STORE_NAMES[plan.tier]}</h3><p className="text-xs text-muted-foreground">{formatRp(plan.price)} / {plan.duration_days} hari</p></div>
          <Button size="icon" variant="ghost" aria-label="Tutup" disabled={busy} onClick={onClose}><X className="h-4 w-4" /></Button>
        </div>

        {step === "form" && <>
          <div>
            <p className="text-xs font-bold">Durasi</p>
            <div className="mt-1.5 grid grid-cols-3 gap-2" role="group" aria-label="Pilih durasi">
              {plans.map((p) => <button key={p.id} type="button" aria-pressed={plan.id === p.id} onClick={() => setPlan(p)} className={`min-h-12 rounded-xl border px-2 text-center ${plan.id === p.id ? "border-primary bg-primary/15" : "bg-background/60"}`}><span className="block text-xs font-black">{p.duration_days} hari</span><span className="block text-[10px] text-muted-foreground">{formatRp(p.price)}</span></button>)}
            </div>
          </div>
          <div className="flex items-center justify-between gap-3 rounded-xl border p-2.5">
            <div className="min-w-0"><p className="text-xs font-bold">Jumlah paket</p><p className="text-[11px] text-muted-foreground">Total {plan.duration_days * qty} hari</p></div>
            <div className="flex items-center gap-2">
              <Button size="icon" variant="outline" className="h-10 w-10" aria-label="Kurangi jumlah" disabled={qty <= 1 || busy} onClick={() => setQty(qty - 1)}><Minus className="h-4 w-4" /></Button>
              <span aria-live="polite" data-testid="checkout-qty" className="w-6 text-center text-sm font-black tabular-nums">{qty}</span>
              <Button size="icon" variant="outline" className="h-10 w-10" aria-label="Tambah jumlah" disabled={qty >= MAX_QTY || busy} onClick={() => setQty(qty + 1)}><Plus className="h-4 w-4" /></Button>
            </div>
          </div>

          {gift && <div className="space-y-2">
            <label className="block text-xs font-bold" htmlFor="member-recipient">Username akun saldo penerima</label>
            <div className="flex gap-2"><Input id="member-recipient" value={username} maxLength={64} autoComplete="off" onChange={(e) => { setUsername(e.target.value); setRecipient(null); }} placeholder="Contoh: username teman" /><Button variant="outline" onClick={() => lookup.mutate()} disabled={username.trim().length < 3 || lookup.isPending}>{lookup.isPending ? "Mencari…" : "Cari"}</Button></div>
            {recipient && <p className="rounded-xl border border-primary/40 p-2.5 text-xs leading-relaxed"><b>@{recipient.username}</b> · akun saldo ditemukan. {recipient.expires_at ? `Tier aktif sampai ${date(recipient.expires_at)}.` : "Belum ada membership aktif."} Tier yang sudah dimiliki penerima tidak dihentikan.</p>}
          </div>}

          <div className="rounded-xl border">
            <button type="button" aria-expanded={voucherOpen} onClick={() => setVoucherOpen(!voucherOpen)} className="flex min-h-11 w-full items-center gap-2 px-3 text-left text-xs font-bold">
              <Ticket className="h-4 w-4 text-primary" /><span className="flex-1">🎟️ Punya Kode Voucher?{voucher && q?.voucher_used ? ` · ${voucher}` : ""}</span><span className="text-[10px] font-normal text-muted-foreground">Opsional</span><ChevronDown className={`h-4 w-4 transition ${voucherOpen ? "rotate-180" : ""}`} />
            </button>
            {voucherOpen && <div className="space-y-2 border-t p-3">
              <div className="flex gap-2"><Input aria-label="Kode voucher" name="member-voucher-code" autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="Masukkan kode" value={voucherInput} maxLength={64} onChange={(e) => { setVoucherInput(e.target.value.toUpperCase()); setVoucherErr(""); }} /><Button variant="outline" disabled={!voucherInput.trim() || quote.isFetching} onClick={() => applyVoucher(voucherInput)}>Pakai</Button></div>
              {myVouchers.length > 0 && <div className="flex flex-wrap gap-1.5" aria-label="Voucher milik saya">{myVouchers.map((v) => <button key={v.code} type="button" aria-pressed={voucher === v.code} onClick={() => applyVoucher(v.code)} className={`min-h-9 rounded-full border px-2.5 text-[11px] font-bold ${voucher === v.code ? "border-primary bg-primary/15" : "border-border"}`}>{formatRp(v.discount_amount)} · {v.code}</button>)}</div>}
              {voucherErr && <p role="alert" className="rounded-lg border border-destructive/50 bg-destructive/10 p-2 text-xs leading-relaxed"><b className="text-destructive">Voucher tidak dipakai.</b> {voucherErr} Kamu tetap bisa membeli tanpa voucher.</p>}
              {voucher && <div className="flex items-center justify-between gap-2 text-xs"><span className="min-w-0 break-words">{q?.voucher_note || `Voucher ${voucher} sedang diperiksa…`}</span><Button variant="ghost" size="sm" className="min-h-9 shrink-0 text-xs" onClick={removeVoucher}>Hapus voucher</Button></div>}
            </div>}
          </div>

          {gift && !recipient ? <p className="rounded-xl bg-muted/50 p-3 text-xs text-muted-foreground">Cari username penerima untuk melihat total harga.</p>
            : quote.isPending ? <p role="status" className="flex items-center gap-2 rounded-xl bg-muted/50 p-3 text-xs"><Loader2 className="h-4 w-4 animate-spin" /> Menghitung harga…</p>
            : !q ? <div role="alert" className="rounded-xl border border-destructive/50 bg-destructive/10 p-3 text-xs leading-relaxed"><p>{quoteError?.message || "Harga belum bisa dimuat."}</p><div className="mt-2 flex gap-2"><Button variant="outline" size="sm" className="min-h-9 text-xs" onClick={() => quote.refetch()}>Coba lagi</Button>{quoteError?.needLogin && <Button size="sm" className="min-h-9 text-xs" onClick={() => { window.dispatchEvent(new CustomEvent("wallet-session-recheck")); onClose(); onLoginRequired(); }}>Masuk lagi</Button>}</div></div>
            : <Summary q={q} gift={gift} fetching={quote.isFetching} />}

          {change && q && <section aria-label="Peringatan perubahan tier" className={`space-y-2 rounded-xl border p-3 text-xs leading-relaxed ${change === "downgrade" ? "border-destructive/60 bg-destructive/10" : "border-amber-500/60 bg-amber-500/10"}`}>
            <h4 className="flex items-center gap-1.5 text-xs font-black"><TriangleAlert className="h-4 w-4 shrink-0" /> {CHANGE_TITLE[change]}</h4>
            <p>{change === "upgrade" ? "Kamu sedang mengubah tier membership. Membership lama kamu masih memiliki masa aktif." : "Kamu akan menurunkan tingkat membership."} Jika melanjutkan:</p>
            <ul className="list-disc space-y-0.5 pl-4">
              <li>{STORE_NAMES[q.previous_tier!]} dihentikan setelah pembayaran berhasil.</li>
              <li>Sisa masa aktif {q.previous_days_left} hari (sampai {date(q.previous_expires_at)}) hangus dan tidak dapat dipulihkan.</li>
              <li>{change === "upgrade" ? "Benefit lama yang tidak termasuk dalam tier baru berhenti." : "Bonus harian, voucher, diskon, kuota Storage, prioritas chat dan akses eksklusif mengikuti tier baru."}</li>
              <li>Proses yang sudah dikonfirmasi tidak dapat dibatalkan otomatis.</li>
            </ul>
            <dl className="grid grid-cols-2 gap-1.5">
              <div className="rounded-lg bg-background/70 p-2"><dt className="text-[10px] text-muted-foreground">Tier sebelumnya</dt><dd className="font-bold">{STORE_NAMES[q.previous_tier!]}</dd></div>
              <div className="rounded-lg bg-background/70 p-2"><dt className="text-[10px] text-muted-foreground">Tier baru</dt><dd className="font-bold">{STORE_NAMES[plan.tier]}</dd></div>
            </dl>
            {diff.length > 0 && <div className="overflow-x-auto rounded-lg bg-background/70"><table className="w-full text-left text-[11px]"><thead><tr className="text-muted-foreground"><th className="p-1.5 font-medium">Manfaat</th><th className="p-1.5 font-medium">Sekarang</th><th className="p-1.5 font-medium">Setelah</th></tr></thead><tbody>{diff.map((r) => <tr key={r.label} className="border-t border-border/60"><td className="p-1.5">{r.label}</td><td className="p-1.5">{r.before}</td><td className="p-1.5 font-bold">{r.after}</td></tr>)}</tbody></table></div>}
            <label className="flex cursor-pointer items-start gap-2 rounded-lg bg-background/70 p-2"><input type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 accent-primary" checked={ack} onChange={(e) => setAck(e.target.checked)} /><span>{ACK_TEXT[change]}</span></label>
          </section>}

          {q && !q.enough && <p role="alert" className="rounded-xl border border-destructive/50 bg-destructive/10 p-2.5 text-xs">Saldo Utama kurang {formatRp(q.final_price - q.balance)}. Isi saldo dulu, lalu ulangi pembelian.</p>}
          {error && <p role="alert" className="rounded-xl border border-destructive/50 bg-destructive/10 p-2.5 text-xs leading-relaxed">{error}</p>}
          <Button className="min-h-12 w-full text-sm font-black" disabled={!canBuy} onClick={() => { setError(""); setStep("confirm"); }}>BELI SEKARANG{q ? ` · ${formatRp(q.final_price)}` : ""}</Button>
        </>}

        {step === "confirm" && q && <>
          <h4 className="text-sm font-black">Konfirmasi pembelian</h4>
          <Summary q={q} gift={gift} fetching={false} />
          {change && <p className="rounded-xl border border-amber-500/60 bg-amber-500/10 p-2.5 text-xs leading-relaxed">{change === "upgrade" ? "Upgrade" : "Downgrade"} dari {STORE_NAMES[q.previous_tier!]} ke {STORE_NAMES[plan.tier]}. Tier lama dihentikan setelah pembayaran berhasil.</p>}
          <div className="grid grid-cols-2 gap-2"><Button variant="outline" className="min-h-11" disabled={busy} onClick={() => setStep("form")}>Kembali</Button><Button className="min-h-11 font-bold" disabled={busy} onClick={() => payment.mutate()}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Konfirmasi & PIN"}</Button></div>
          <p className="text-[11px] leading-relaxed text-muted-foreground">PIN yang dipakai adalah PIN pembeli. Membership aktif setelah server mengonfirmasi pembayaran.</p>
        </>}
      </div>
    </div>
  );
}

function Summary({ q, gift, fetching }: { q: CheckoutQuote; gift: boolean; fetching: boolean }) {
  const rows: [string, string][] = [
    ["Paket", `${q.plan_name}${q.quantity > 1 ? ` × ${q.quantity}` : ""}`],
    ["Durasi", `${q.duration_days} hari`],
    ...(q.discount > 0 ? [["Harga awal", formatRp(q.price)] as [string, string], [q.voucher_used ? "Potongan voucher" : "Potongan diskon", `−${formatRp(q.discount)}`] as [string, string]] : []),
    [gift ? "Penerima" : "Masa aktif saat ini", gift ? `@${q.recipient}` : q.change === "renew" ? `sampai ${date(q.current_expires_at)}` : q.previous_tier ? `${STORE_NAMES[q.previous_tier]} sampai ${date(q.previous_expires_at)}` : "Belum ada membership aktif"],
    ["Masa aktif setelah pembelian", `sampai ${date(q.expires_at)}`],
    ["Metode pembayaran", `Saldo Utama · ${formatRp(q.balance)}`],
  ];
  return (
    <section aria-label="Ringkasan harga" className={`rounded-xl bg-primary/10 p-3 ${fetching ? "opacity-60" : ""}`}>
      <dl className="space-y-1.5">{rows.map(([k, v]) => <div key={k} className="flex items-start justify-between gap-3 text-xs"><dt className="shrink-0 text-muted-foreground">{k}</dt><dd className="min-w-0 break-words text-right font-bold">{v}</dd></div>)}</dl>
      <div className="mt-2 flex items-baseline justify-between gap-3 border-t border-dashed border-border pt-2"><span className="flex items-center gap-1.5 text-xs font-black"><Wallet className="h-3.5 w-3.5" /> Total harga</span><span data-testid="checkout-total" className="text-xl font-black tabular-nums">{formatRp(q.final_price)}</span></div>
    </section>
  );
}
