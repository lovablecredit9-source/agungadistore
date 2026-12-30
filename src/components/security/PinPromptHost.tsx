import { useEffect, useRef, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { registerPinPrompt, type PinRequest } from "@/lib/pinPrompt";

/** Dipasang sekali di App. Menampilkan dialog PIN di atas semua layar saat pembayaran Saldo memerlukannya. */
export default function PinPromptHost() {
  const [req, setReq] = useState<PinRequest | null>(null);
  const [pin, setPin] = useState("");
  const reqRef = useRef<PinRequest | null>(null);

  useEffect(() => registerPinPrompt((r) => {
    reqRef.current?.resolve(null);
    reqRef.current = r;
    setPin("");
    setReq(r);
  }), []);

  const finish = (value: string | null) => {
    reqRef.current?.resolve(value);
    reqRef.current = null;
    setReq(null);
    setPin("");
  };

  return (
    <DialogPrimitive.Root open={!!req} onOpenChange={(o) => { if (!o) finish(null); }}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[400] bg-black/60 backdrop-blur-sm" />
        <DialogPrimitive.Content
          className="fixed left-1/2 top-1/2 z-[401] w-[calc(100vw-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-border/50 bg-background p-5 shadow-2xl"
          aria-describedby="pin-prompt-desc"
        >
          <form
            className="space-y-4"
            onSubmit={(e) => { e.preventDefault(); if (pin.length === 6) finish(pin); }}
          >
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary"><Lock className="h-5 w-5" aria-hidden /></span>
              <div className="min-w-0">
                <DialogPrimitive.Title className="text-base font-bold">Masukkan PIN Transaksi</DialogPrimitive.Title>
                <DialogPrimitive.Description id="pin-prompt-desc" className="text-xs text-muted-foreground">
                  Pembayaran dengan Saldo memerlukan PIN 6 digit.
                </DialogPrimitive.Description>
              </div>
            </div>
            {req?.message && <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">{req.message}</p>}
            <input
              autoFocus
              type="password"
              inputMode="numeric"
              autoComplete="one-time-code"
              aria-label="PIN transaksi 6 digit"
              maxLength={6}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="••••••"
              className="h-12 w-full rounded-xl border border-input bg-background text-center text-2xl tracking-[0.5em] outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            <div className="grid grid-cols-2 gap-2">
              <Button type="button" variant="outline" onClick={() => finish(null)}>Batal</Button>
              <Button type="submit" disabled={pin.length !== 6}>Bayar</Button>
            </div>
          </form>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
