import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Cloud, HardDrive, Loader2, Sparkles, Tag, CheckCircle2, Headphones, Wallet, ChevronDown, CalendarClock } from "lucide-react";
import storageBanner from "@/assets/music-storage-banner.jpg";
import { payWithPin, readFunctionBody, PIN_MISSING_MESSAGE, type PaySource } from "@/lib/pinPrompt";
import { formatRupiah, formatMb, pickBadges, capacities, durationsFor, durationLabel, pricePerGb, pricePer30Days, type StoragePkg } from "./musicStorageLogic";

type Step = "select" | "success";
type Quote = { package_id: string; price: number; list_price: number; event_discount: number; discount: number; final_price: number; voucher_error: string | null; duration_days: number };
type PurchaseResult = { trx_id?: string; tier_name: string; storage_mb: number; duration_days?: number; final_price: number; source_label: string; expires_at: string; storage_after_mb?: number };

const SOURCE_LABEL: Record<PaySource, string> = { auto: "Otomatis", main: "Saldo Utama", game: "Saldo IN" };
const SOURCE_HINT: Record<PaySource, string> = { auto: "Saldo IN dipakai dulu, sisanya dari Saldo Utama.", main: "Seluruhnya dari Saldo Utama.", game: "Seluruhnya dari Saldo IN." };
const fullDate = (iso: string) => new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" });

export function MusicStorageBanner({ onClick }: { onClick: () => void }) {
  return (
    <div className="ms-banner relative overflow-hidden rounded-2xl border border-primary/30">
      <img src={storageBanner} alt="Headphone dan cloud storage musik" width={1600} height={640} loading="lazy" className="absolute inset-0 h-full w-full object-cover object-right" />
      <div className="ms-banner-shade absolute inset-0" />
      <div className="relative z-10 flex flex-col gap-2 p-4 sm:p-6 max-w-[70%] sm:max-w-[55%]">
        <span className="inline-flex w-fit items-center gap-1 rounded-full bg-primary/25 px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest text-primary-foreground border border-primary/40"><Headphones className="h-3 w-3" /> Music Offline</span>
        <h3 className="ms-banner-title text-base sm:text-2xl font-black leading-tight">STORAGE MUSIK PREMIUM</h3>
        <p className="ms-banner-sub text-[11px] sm:text-sm leading-snug">Pilih kapasitas dan masa aktif 30 sampai 365 hari.</p>
        <Button size="sm" onClick={onClick} className="mt-1 w-fit gap-1.5 rounded-full text-xs font-bold shadow-lg shadow-primary/40"><Cloud className="h-3.5 w-3.5" /> Tambah Storage</Button>
      </div>
    </div>
  );
}

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  packages: StoragePkg[];
  currentMaxBytes: number;
  usedBytes: number;
  getVisitorId: () => Promise<string>;
  online: boolean;
  onPurchased: () => void;
}

/** Checkout Storage Musik: kapasitas → durasi → voucher (opsional) → ringkasan → sumber saldo → layar PIN bersama → bukti. */
export default function MusicStoragePurchase({ open, onOpenChange, packages, currentMaxBytes, usedBytes, getVisitorId, online, onPurchased }: Props) {
  const [step, setStep] = useState<Step>("select");
  const [capacity, setCapacity] = useState<number | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [voucherOpen, setVoucherOpen] = useState(false);
  const [voucher, setVoucher] = useState("");
  const [applied, setApplied] = useState("");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoteErr, setQuoteErr] = useState("");
  const [quoting, setQuoting] = useState(false);
  const [source, setSource] = useState<PaySource>("auto");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<PurchaseResult | null>(null);
  const requestIdRef = useRef<string>("");
  const inFlight = useRef(false);
  const quoteSeq = useRef(0);

  const pkgKey = packages.map(p => `${p.id}:${p.price}:${p.storage_mb}:${p.duration_days}:${p.is_recommended}:${p.is_best_value}`).join("|");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const badges = useMemo(() => pickBadges(packages), [pkgKey]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const caps = useMemo(() => capacities(packages), [pkgKey]);
  const options = capacity == null ? [] : durationsFor(packages, capacity);
  const pkg = packages.find(p => p.id === selectedId) || null;
  const curMb = Math.round(currentMaxBytes / 1048576);
  const usedPct = currentMaxBytes > 0 ? Math.min(100, (usedBytes / currentMaxBytes) * 100) : 0;
  const voucherOk = !!applied && !!quote && !quote.voucher_error && quote.discount > 0;
  const listPrice = quote?.list_price ?? pkg?.price ?? 0;
  const finalPrice = quote ? quote.final_price : pkg?.price ?? 0;
  const totalDiscount = Math.max(0, listPrice - finalPrice);

  useEffect(() => {
    if (!open) return;
    setStep("select"); setResult(null); setError(""); setVoucher(""); setApplied(""); setVoucherOpen(false);
    const start = packages.find(p => p.id === badges.recommendedId) || packages[0] || null;
    setCapacity(start?.storage_mb ?? null); setSelectedId(start?.id ?? null);
  }, [open, pkgKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // Harga selalu dari server: paket, diskon event dan voucher dihitung ulang setiap pilihan berubah.
  useEffect(() => {
    if (!open || !selectedId) { setQuote(null); return; }
    const my = ++quoteSeq.current;
    requestIdRef.current = crypto.randomUUID(); // satu referensi per pilihan → klik ganda tidak memotong dua kali
    setQuoting(true); setQuoteErr(""); setError("");
    supabase.functions.invoke("upgrade-storage", { body: { action: "quote", packageId: selectedId, voucherCode: applied || undefined } }).then(async ({ data, error: err }) => {
      if (my !== quoteSeq.current) return;
      const body = data ?? (await readFunctionBody(err));
      setQuoting(false);
      if (!body || body.error) { setQuote(null); setQuoteErr(String(body?.error || "Harga belum bisa dimuat. Coba lagi.")); return; }
      setQuote(body as Quote);
    });
  }, [open, selectedId, applied]);

  function pickCapacity(mb: number) {
    setCapacity(mb);
    const list = durationsFor(packages, mb);
    const same = list.find(p => p.duration_days === pkg?.duration_days);
    setSelectedId((same || list[0])?.id ?? null);
  }

  async function purchase() {
    if (!pkg || !quote || inFlight.current) return;
    inFlight.current = true; setBusy(true); setError("");
    try {
      const visitorId = await getVisitorId();
      // PIN, saldo dan storage milik akun saldo yang sedang login, bukan milik HP ini.
      const accountVisitorId = localStorage.getItem("balance_logged_in") ? localStorage.getItem("balance_visitor_id") || undefined : undefined;
      const out = await payWithPin(
        { title: `Storage Musik ${formatMb(pkg.storage_mb)} · ${durationLabel(pkg.duration_days)}`, quantity: 1, listPrice, discount: totalDiscount, discountLabel: voucherOk ? "Diskon + voucher" : "Diskon", total: finalPrice, source },
        async (pin) => {
          const res = await supabase.functions.invoke("upgrade-storage", {
            body: { visitorId, accountVisitorId, packageId: pkg.id, voucherCode: voucherOk ? applied : undefined, paymentSource: source, pin, requestId: requestIdRef.current },
          });
          const body = res.data ?? (await readFunctionBody(res.error)) ?? { error: "Koneksi bermasalah. Cek riwayat sebelum mencoba lagi." };
          if (body.needPin && !body.pinMissing) return { retry: String(body.error || "PIN salah") };
          return { value: body };
        });
      if (out.cancelled) return;
      const body = out.value;
      if (body.error) { setError(body.pinMissing ? PIN_MISSING_MESSAGE : String(body.error)); return; }
      setResult(body as PurchaseResult); setStep("success");
      window.dispatchEvent(new CustomEvent("balance-updated"));
      onPurchased();
    } finally { inFlight.current = false; setBusy(false); }
  }

  const close = (v: boolean) => { if (busy) return; onOpenChange(v); };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="ms-dialog max-w-md max-h-[92dvh] w-[calc(100vw-1rem)] overflow-y-auto overflow-x-hidden rounded-2xl p-0 gap-0">
        <div className="relative h-24 overflow-hidden">
          <img src={storageBanner} alt="" width={1600} height={640} className="absolute inset-0 h-full w-full object-cover object-right" />
          <div className="ms-banner-shade absolute inset-0" />
          <DialogHeader className="relative z-10 p-4 text-left">
            <DialogTitle className="ms-banner-title flex items-center gap-2 text-lg font-black"><HardDrive className="h-5 w-5" /> Storage Musik</DialogTitle>
            <DialogDescription className="ms-banner-sub text-xs">Harga dan masa aktif dihitung server.</DialogDescription>
          </DialogHeader>
        </div>

        <div className="space-y-4 p-4">
          {step === "select" && (<>
            <div className="ms-glass rounded-2xl p-3 space-y-1.5">
              <div className="flex justify-between text-xs"><span className="text-muted-foreground">Kuota saat ini</span><span className="font-extrabold text-primary">{formatMb(curMb)}</span></div>
              <div className="h-2 rounded-full bg-muted overflow-hidden"><div className="ms-progress h-full" style={{ width: `${usedPct}%` }} /></div>
              {pkg && <p className="text-[11px] text-muted-foreground">Setelah beli: <b className="text-foreground" data-testid="storage-after">{formatMb(curMb + pkg.storage_mb)}</b> (+{formatMb(pkg.storage_mb)} selama {durationLabel(pkg.duration_days)})</p>}
            </div>

            {packages.length === 0 && <p className="rounded-2xl bg-muted/40 p-6 text-center text-xs text-muted-foreground">Belum ada paket storage aktif.</p>}

            {caps.length > 0 && (
              <section aria-label="Pilih kapasitas" className="space-y-2">
                <h4 className="text-[11px] font-black uppercase tracking-widest text-muted-foreground">1. Kapasitas</h4>
                <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Kapasitas">
                  {caps.map(mb => (
                    <button key={mb} type="button" role="radio" aria-checked={capacity === mb} onClick={() => pickCapacity(mb)}
                      className={`min-h-12 rounded-2xl border-2 px-3 py-2 text-left transition-colors ${capacity === mb ? "border-primary ms-pkg-active" : "border-border hover:border-primary/50"}`}>
                      <span className="block text-lg font-black leading-tight">{formatMb(mb)}</span>
                      <span className="block text-[10px] text-muted-foreground">mulai {formatRupiah(Math.min(...durationsFor(packages, mb).map(p => p.price)))}</span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {options.length > 0 && (
              <section aria-label="Pilih durasi" className="space-y-2">
                <h4 className="text-[11px] font-black uppercase tracking-widest text-muted-foreground">2. Masa aktif</h4>
                <div className="grid grid-cols-1 gap-2 min-[380px]:grid-cols-2" role="radiogroup" aria-label="Masa aktif">
                  {options.map(p => {
                    const sel = p.id === selectedId;
                    const badge = badges.recommendedId === p.id ? "Recommended" : badges.bestValueId === p.id ? "Best Value" : null;
                    return (
                      <button key={p.id} type="button" role="radio" aria-checked={sel} data-testid={`storage-option-${p.storage_mb}-${p.duration_days}`} onClick={() => setSelectedId(p.id)}
                        className={`ms-pkg relative rounded-2xl border-2 p-3 text-left transition-colors ${sel ? "border-primary ms-pkg-active" : "border-border hover:border-primary/50"}`}>
                        {badge && <span className={`absolute -top-2 right-2 rounded-full px-2 py-0.5 text-[9px] font-bold ${badge === "Recommended" ? "bg-primary text-primary-foreground" : "bg-accent text-accent-foreground"}`}>{badge}</span>}
                        <span className="flex items-center gap-1 text-xs font-bold"><CalendarClock className="h-3.5 w-3.5 text-primary" aria-hidden />{durationLabel(p.duration_days)}</span>
                        <span className="mt-0.5 block text-base font-black text-primary">{formatRupiah(p.price)}</span>
                        <span className="block text-[10px] leading-snug text-muted-foreground">{formatRupiah(pricePerGb(p))}/GB · ±{formatRupiah(pricePer30Days(p))}/30 hari</span>
                        <span className="block text-[10px] leading-snug text-muted-foreground">Total kuota jadi {formatMb(curMb + p.storage_mb)}</span>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {pkg && (<>
              <section aria-label="Voucher" className="rounded-2xl border border-border">
                <button type="button" onClick={() => setVoucherOpen(v => !v)} aria-expanded={voucherOpen} className="flex min-h-11 w-full items-center justify-between gap-2 px-3 text-xs font-semibold">
                  <span className="flex items-center gap-1.5"><Tag className="h-3.5 w-3.5" aria-hidden /> Punya kode voucher? <span className="font-normal text-muted-foreground">(opsional)</span></span>
                  <ChevronDown className={`h-4 w-4 transition-transform ${voucherOpen ? "rotate-180" : ""}`} aria-hidden />
                </button>
                {voucherOpen && (
                  <div className="space-y-1.5 border-t border-border p-3">
                    <div className="flex gap-2">
                      <Input aria-label="Kode voucher" placeholder="Masukkan kode" value={voucher} onChange={e => { setVoucher(e.target.value.toUpperCase()); if (applied) setApplied(""); }} className="h-10 font-mono text-xs" />
                      <Button variant="outline" className="h-10 shrink-0 text-xs" onClick={() => setApplied(voucher.trim())} disabled={!voucher.trim() || quoting}>{quoting && applied ? <Loader2 className="h-4 w-4 animate-spin" /> : "Pakai"}</Button>
                    </div>
                    {applied && quote?.voucher_error && <p role="alert" className="text-[11px] font-semibold text-destructive">{quote.voucher_error}. Pembelian bisa dilanjutkan tanpa voucher.</p>}
                    {voucherOk && <p className="text-[11px] font-bold text-primary">Voucher dipakai: −{formatRupiah(quote!.discount)}</p>}
                  </div>
                )}
              </section>

              <section aria-label="Sumber pembayaran" className="space-y-2">
                <h4 className="flex items-center gap-1 text-[11px] font-black uppercase tracking-widest text-muted-foreground"><Wallet className="h-3 w-3" aria-hidden /> Sumber pembayaran</h4>
                <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Sumber pembayaran">
                  {(Object.keys(SOURCE_LABEL) as PaySource[]).map(s => (
                    <button key={s} type="button" role="radio" aria-checked={source === s} onClick={() => setSource(s)} disabled={busy}
                      className={`min-h-11 rounded-xl border px-1.5 text-[11px] font-semibold transition-colors ${source === s ? "border-primary bg-primary/10 text-primary" : "border-border"}`}>{SOURCE_LABEL[s]}</button>
                  ))}
                </div>
                <p className="text-[10px] text-muted-foreground">{SOURCE_HINT[source]}</p>
              </section>

              <section aria-label="Ringkasan pembelian" className="ms-glass rounded-2xl p-3 text-xs space-y-1.5" data-testid="storage-summary">
                <p className="text-sm font-bold">Ringkasan</p>
                <Row k="Kapasitas" v={`+${formatMb(pkg.storage_mb)}`} />
                <Row k="Masa aktif" v={durationLabel(quote?.duration_days ?? pkg.duration_days)} />
                <Row k="Harga normal" v={formatRupiah(listPrice)} strike={totalDiscount > 0} />
                {!!quote && quote.event_discount > 0 && <Row k="Diskon" v={`−${formatRupiah(quote.event_discount)}`} />}
                {voucherOk && <Row k="Voucher" v={`−${formatRupiah(quote!.discount)}`} />}
                <div className="border-t border-border pt-1.5"><Row k="Total dibayar" v={quoting ? "Menghitung…" : formatRupiah(finalPrice)} bold testId="storage-total" /></div>
              </section>
            </>)}

            {(quoteErr || error) && <p role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs font-semibold text-destructive">{quoteErr || error}</p>}

            <Button className="h-12 w-full gap-2 rounded-2xl font-bold" disabled={!pkg || !quote || quoting || busy || !online} onClick={purchase}>
              {busy ? <><Loader2 className="h-4 w-4 animate-spin" /> Memproses...</> : !online ? "Offline" : <><Sparkles className="h-4 w-4" /> Beli Sekarang · {formatRupiah(finalPrice)}</>}
            </Button>
            <p className="text-center text-[10px] text-muted-foreground">PIN diminta di langkah berikutnya. Kuota yang masih aktif tidak hilang dan lagu tidak dihapus saat masa aktif berakhir.</p>
          </>)}

          {step === "success" && result && (
            <div className="ms-success text-center space-y-3 py-2" data-testid="storage-receipt">
              <div className="ms-success-icon mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary/15"><CheckCircle2 className="h-9 w-9 text-primary" /></div>
              <p className="text-lg font-black">Storage berhasil ditambah!</p>
              <div className="ms-glass rounded-2xl p-3 text-xs space-y-1.5 text-left">
                <Row k="ID Transaksi" v={result.trx_id || "-"} />
                <Row k="Paket" v={result.tier_name} />
                <Row k="Kapasitas" v={`+${formatMb(result.storage_mb)}`} />
                {!!result.duration_days && <Row k="Masa aktif" v={durationLabel(result.duration_days)} />}
                <Row k="Dibayar" v={`${formatRupiah(result.final_price)} (${result.source_label})`} />
                <Row k="Aktif sampai" v={fullDate(result.expires_at)} testId="storage-expiry" />
              </div>
              <Button className="h-11 w-full rounded-2xl" onClick={() => onOpenChange(false)}>Selesai</Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Row({ k, v, bold, strike, testId }: { k: string; v: string; bold?: boolean; strike?: boolean; testId?: string }) {
  return <div className="flex justify-between gap-2"><span className="text-muted-foreground">{k}</span><span data-testid={testId} className={`${bold ? "font-black text-primary text-sm" : "font-semibold"} ${strike ? "line-through opacity-60" : ""} text-right`}>{v}</span></div>;
}
