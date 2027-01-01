import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import PaymentPinModal from "@/components/wallet/PaymentPinModal";
import PinResetPanel from "@/components/security/PinResetPanel";
import { registerPinPrompt, type PayBalances, type PayContext, type PinRequest } from "@/lib/pinPrompt";

const DEFAULT_CONTEXT: PayContext = { title: "Pembayaran dengan Saldo" };
const accountId = () => { try { return localStorage.getItem("balance_logged_in") ? localStorage.getItem("balance_visitor_id") || "" : ""; } catch { return ""; } };

/** Dipasang sekali di App. Satu layar PIN untuk semua pembayaran saldo; tidak pernah ada dua layar PIN sekaligus. */
export default function PinPromptHost() {
  const [req, setReq] = useState<PinRequest | null>(null);
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [errorKey, setErrorKey] = useState(0);
  const [balances, setBalances] = useState<PayBalances | null>(null);
  const [forgot, setForgot] = useState<string | null>(null);
  const reqRef = useRef<PinRequest | null>(null);

  const loadBalances = useCallback(async () => {
    const vid = accountId();
    if (!vid) { setBalances(null); return; }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- view tidak ada di tipe bawaan
    const db = supabase as any;
    const [m, g] = await Promise.all([
      db.from("user_balances_public").select("balance").eq("visitor_id", vid).maybeSingle(),
      db.from("game_balance").select("amount").eq("visitor_id", vid).maybeSingle(),
    ]);
    setBalances({ main: m.error || !m.data ? null : Number(m.data.balance || 0), game: g.error ? null : Number(g.data?.amount || 0) });
  }, []);

  const close = useCallback(() => { reqRef.current = null; setReq(null); setPin(""); setBusy(false); }, []);

  useEffect(() => registerPinPrompt({
    ask: (r) => {
      if (reqRef.current && reqRef.current !== r) reqRef.current.resolve(null);
      const first = !reqRef.current;
      reqRef.current = r;
      setPin(""); setBusy(false); setReq(r);
      if (r.message) setErrorKey((k) => k + 1);
      if (first) void loadBalances();
    },
    end: close,
  }), [close, loadBalances]);

  const finish = (value: string | null) => {
    const r = reqRef.current;
    if (!r) return;
    if (value && r.keepOpen) { setBusy(true); r.resolve(value); return; }
    r.resolve(value); close();
  };

  return (
    <>
      {req && (
        <PaymentPinModal
          context={req.context ?? DEFAULT_CONTEXT}
          balances={balances}
          pin={pin}
          onPinChange={(v) => { setPin(v); if (req.message) setReq({ ...req, message: undefined }); }}
          onConfirm={() => { if (pin.length === 6 && !busy) finish(pin); }}
          onClose={() => { if (!busy) finish(null); }}
          onForgot={() => { if (busy) return; const vid = accountId(); finish(null); setForgot(vid || ""); }}
          busy={busy}
          error={req.message || ""}
          errorKey={errorKey}
        />
      )}
      <Dialog open={forgot !== null} onOpenChange={(o) => { if (!o) setForgot(null); }}>
        <DialogContent className="z-[410] max-h-[90dvh] w-[calc(100vw-2rem)] max-w-sm overflow-y-auto rounded-2xl">
          <DialogHeader>
            <DialogTitle>Lupa PIN</DialogTitle>
            <DialogDescription>Pembayaran dibatalkan dan saldo tidak berubah. Buat PIN baru, lalu ulangi pembelian.</DialogDescription>
          </DialogHeader>
          {forgot ? <PinResetPanel visitorId={forgot} onDone={() => setForgot(null)} />
            : <p className="text-xs text-muted-foreground">Masuk ke akun saldo dulu di menu Saldo untuk mengganti PIN.</p>}
        </DialogContent>
      </Dialog>
    </>
  );
}
