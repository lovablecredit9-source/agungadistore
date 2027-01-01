import { useEffect, useRef, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Lock, Delete, Loader2, KeyRound, ShieldCheck, Eye, EyeOff, AlertTriangle } from "lucide-react";
import { paymentBreakdown, SOURCE_NAME, type PayBalances, type PayContext } from "@/lib/pinPrompt";

interface Props {
  context: PayContext;
  balances?: PayBalances | null;
  pin: string;
  onPinChange: (pin: string) => void;
  onConfirm: () => void;
  onClose: () => void;
  onForgot: () => void;
  busy: boolean;
  error: string;
  /** Berubah di setiap percobaan gagal untuk memutar ulang animasi goyang. */
  errorKey: number;
}

const rp = (n: number) => "Rp" + Math.round(Number(n) || 0).toLocaleString("id-ID");

function Row({ k, v, strong, tone }: { k: string; v: string; strong?: boolean; tone?: "ok" | "bad" | "muted" }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <dt className="shrink-0 text-muted-foreground">{k}</dt>
      <dd className={`min-w-0 break-words text-right ${strong ? "text-sm font-extrabold text-primary" : "font-semibold"} ${tone === "bad" ? "text-destructive" : tone === "ok" ? "text-emerald-500" : tone === "muted" ? "text-muted-foreground line-through" : ""}`}>{v}</dd>
    </div>
  );
}

/**
 * Satu-satunya layar PIN pembayaran saldo internal (dipasang lewat PinPromptHost dan checkout toko).
 * Hanya tampilan: verifikasi PIN, harga dan pemotongan saldo tetap dilakukan server.
 */
export default function PaymentPinModal({ context, balances = null, pin, onPinChange, onConfirm, onClose, onForgot, busy, error, errorKey }: Props) {
  const [show, setShow] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);
  useEffect(() => { contentRef.current?.focus(); }, [errorKey]);

  const press = (d: string) => { if (!busy && pin.length < 6) onPinChange(pin + d); };
  const back = () => { if (!busy) onPinChange(pin.slice(0, -1)); };
  const canSubmit = pin.length === 6 && !busy;
  const source = context.source ?? "main";
  const split = paymentBreakdown(context, balances);
  const hasDiscount = !!context.discount && context.discount > 0;
  const both = !!split && split.fromGame > 0 && split.fromMain > 0;

  const onKey = (e: React.KeyboardEvent) => {
    if (/^\d$/.test(e.key)) { e.preventDefault(); press(e.key); }
    else if (e.key === "Backspace") { e.preventDefault(); back(); }
    else if (e.key === "Enter" && canSubmit) { e.preventDefault(); onConfirm(); }
  };

  return (
    <DialogPrimitive.Root open onOpenChange={(o) => { if (!o && !busy) onClose(); }}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[400] bg-black/70 backdrop-blur-sm data-[state=open]:animate-in data-[state=open]:fade-in" />
        <DialogPrimitive.Content
          ref={contentRef} tabIndex={-1} onKeyDown={onKey} aria-describedby="pay-pin-desc" data-testid="payment-pin-modal"
          onOpenAutoFocus={(e) => { e.preventDefault(); contentRef.current?.focus(); }}
          onInteractOutside={(e) => { if (busy) e.preventDefault(); }}
          onEscapeKeyDown={(e) => { if (busy) e.preventDefault(); }}
          className="fixed inset-x-0 bottom-0 z-[401] mx-auto flex max-h-[100dvh] w-full flex-col rounded-t-3xl border border-border/60 bg-card shadow-2xl outline-none data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom-6 sm:bottom-auto sm:top-1/2 sm:max-h-[94dvh] sm:max-w-sm sm:-translate-y-1/2 sm:rounded-3xl"
        >
          <header className="flex shrink-0 items-center gap-3 border-b border-border/60 px-5 py-3.5">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-primary to-accent shadow-lg shadow-primary/30"><Lock className="h-5 w-5 text-primary-foreground" strokeWidth={2.2} aria-hidden /></span>
            <div className="min-w-0">
              <DialogPrimitive.Title className="text-sm font-extrabold uppercase tracking-wide">Konfirmasi Pembayaran</DialogPrimitive.Title>
              <DialogPrimitive.Description id="pay-pin-desc" className="text-[11px] text-muted-foreground">Periksa rincian, lalu masukkan PIN 6 digit.</DialogPrimitive.Description>
            </div>
          </header>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-3">
            <dl className="space-y-1.5 rounded-2xl border border-border/60 bg-muted/40 p-3 text-xs" data-testid="pay-summary">
              <Row k="Produk" v={context.title} />
              {!!context.quantity && context.quantity > 0 && <Row k="Jumlah" v={`${context.quantity}×`} />}
              {hasDiscount && context.listPrice != null && <Row k="Harga normal" v={rp(context.listPrice)} tone="muted" />}
              {hasDiscount && <Row k={context.discountLabel || "Diskon"} v={`−${rp(context.discount!)}`} tone="ok" />}
              {context.total != null && <div className="border-t border-border/60 pt-1.5"><Row k="Total dibayar" v={rp(context.total)} strong /></div>}
              <Row k="Sumber pembayaran" v={SOURCE_NAME[source]} />
              {split && both && <>
                <Row k="Dari Saldo IN" v={`−${rp(split.fromGame)}`} />
                <Row k="Dari Saldo Utama" v={`−${rp(split.fromMain)}`} />
              </>}
              {split && split.fromMain > 0 && balances?.main != null && <>
                <Row k="Saldo Utama sebelum" v={rp(balances.main)} />
                <Row k="Saldo Utama sesudah" v={rp(Math.max(0, split.mainAfter ?? 0))} tone={(split.mainAfter ?? 0) < 0 ? "bad" : undefined} />
              </>}
              {split && split.fromGame > 0 && balances?.game != null && <>
                <Row k="Saldo IN sebelum" v={rp(balances.game)} />
                <Row k="Saldo IN sesudah" v={rp(Math.max(0, split.gameAfter ?? 0))} tone={(split.gameAfter ?? 0) < 0 ? "bad" : undefined} />
              </>}
            </dl>
            {split?.enough === false && (
              <p role="alert" className="mt-2 flex items-start gap-1.5 rounded-xl bg-destructive/10 px-3 py-2 text-[11px] font-semibold text-destructive">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden /> Saldo tampaknya tidak cukup. Pembayaran akan ditolak server bila saldo kurang.
              </p>
            )}
            {context.note && <p className="mt-2 text-[11px] leading-snug text-muted-foreground">{context.note}</p>}

            <div className="mt-3 flex items-center justify-between">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">PIN 6 digit</p>
              <button type="button" onClick={() => setShow((v) => !v)} aria-pressed={show} className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-semibold text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                {show ? <EyeOff className="h-3.5 w-3.5" aria-hidden /> : <Eye className="h-3.5 w-3.5" aria-hidden />} {show ? "Sembunyikan" : "Tampilkan"}
              </button>
            </div>
            <div key={errorKey} role="group" aria-label={`PIN terisi ${pin.length} dari 6 digit`} className={`mt-1.5 flex justify-center gap-2 ${error ? "pin-shake" : ""}`}>
              {Array.from({ length: 6 }).map((_, i) => {
                const filled = i < pin.length; const active = i === pin.length && !busy;
                return (
                  <div key={i} className={`flex h-12 min-w-0 flex-1 max-w-[46px] items-center justify-center rounded-xl border-2 text-lg font-extrabold tabular-nums transition-colors ${error ? "border-destructive/70" : filled ? "border-primary bg-primary/10" : active ? "border-primary/60" : "border-border"}`}>
                    {filled && (show ? pin[i] : <span className="h-2.5 w-2.5 rounded-full bg-foreground" />)}
                  </div>
                );
              })}
            </div>

            <div className="flex min-h-9 flex-col items-center justify-center py-1 text-center" aria-live="polite">
              {error ? <p role="alert" className="text-xs font-bold leading-tight text-destructive">{error}</p>
                : <p className="flex items-center gap-1 text-[11px] text-muted-foreground"><ShieldCheck className="h-3 w-3" aria-hidden /> PIN diperiksa server dan tidak disimpan di HP</p>}
            </div>

            <div className="mx-auto grid max-w-[300px] grid-cols-3 gap-2">
              {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
                <button key={d} type="button" onClick={() => press(d)} disabled={busy} className="h-11 rounded-2xl bg-muted/60 text-lg font-bold transition hover:bg-muted active:scale-95 active:bg-primary/15 disabled:opacity-50">{d}</button>
              ))}
              <button type="button" onClick={onForgot} disabled={busy} className="flex h-11 flex-col items-center justify-center rounded-2xl text-[10px] font-semibold leading-tight text-accent hover:bg-muted disabled:opacity-50">
                <KeyRound className="h-3.5 w-3.5" aria-hidden /> Lupa PIN
              </button>
              <button type="button" onClick={() => press("0")} disabled={busy} className="h-11 rounded-2xl bg-muted/60 text-lg font-bold transition hover:bg-muted active:scale-95 active:bg-primary/15 disabled:opacity-50">0</button>
              <button type="button" aria-label="Hapus digit" onClick={back} disabled={busy || !pin} className="flex h-11 items-center justify-center rounded-2xl text-muted-foreground transition hover:bg-muted active:scale-95 disabled:opacity-40"><Delete className="h-5 w-5" aria-hidden /></button>
            </div>
          </div>

          <footer className="grid shrink-0 grid-cols-[2fr_3fr] gap-3 border-t border-border/60 px-5 pt-3" style={{ paddingBottom: "calc(0.875rem + env(safe-area-inset-bottom))" }}>
            <button type="button" onClick={onClose} disabled={busy} className="h-12 min-w-0 rounded-2xl border border-border bg-background px-2 text-[13px] font-bold text-foreground transition hover:bg-muted active:scale-[0.98] disabled:opacity-50">Batalkan</button>
            <button type="button" onClick={onConfirm} disabled={!canSubmit} className="flex h-12 min-w-0 items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-r from-primary to-accent px-2 text-[13px] font-bold leading-tight text-primary-foreground shadow-lg shadow-primary/30 transition active:scale-[0.98] disabled:opacity-50 disabled:shadow-none">
              {busy ? <><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Memproses...</> : "Konfirmasi Pembayaran"}
            </button>
          </footer>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
