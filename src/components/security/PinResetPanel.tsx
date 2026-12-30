import { useState } from "react";
import { KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { accountSecurity } from "@/lib/accountSecurity";
import SecurityOtpField from "./SecurityOtpField";

/** Lupa PIN: kode 6 digit ke Gmail terdaftar, lalu PIN baru + konfirmasi. PIN tidak pernah dikirim lewat email. */
export default function PinResetPanel({ visitorId, onDone }: { visitorId: string; onDone?: () => void }) {
  const { toast } = useToast();
  const [code, setCode] = useState("");
  const [pin, setPin] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const mismatch = confirm.length === 6 && pin !== confirm;

  async function submit() {
    if (pin !== confirm) { toast({ title: "Konfirmasi PIN tidak sama", variant: "destructive" }); return; }
    setBusy(true);
    const r = await accountSecurity("pin_reset", visitorId, { code, newPin: pin, confirmPin: confirm });
    setBusy(false);
    if (!r.ok) { toast({ title: "PIN belum diganti", description: r.message, variant: "destructive" }); return; }
    setCode(""); setPin(""); setConfirm("");
    toast({ title: "PIN berhasil diganti ✅", description: "Pemberitahuan dikirim ke Gmail kamu." });
    onDone?.();
  }

  return (
    <div className="space-y-2">
      <p className="text-[11px] leading-relaxed text-muted-foreground">
        Lupa PIN transaksi? Minta kode 6 digit ke Gmail terdaftar, lalu buat PIN baru. PIN berbeda dari kata sandi login dan tidak pernah dikirim lewat email.
      </p>
      <SecurityOtpField visitorId={visitorId} purpose="pin_reset" value={code} onChange={setCode} />
      <Input type="password" inputMode="numeric" maxLength={6} placeholder="PIN baru 6 digit" aria-label="PIN baru" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))} className="text-center font-mono text-sm tracking-widest" />
      <Input type="password" inputMode="numeric" maxLength={6} placeholder="Ulangi PIN baru" aria-label="Ulangi PIN baru" value={confirm} onChange={(e) => setConfirm(e.target.value.replace(/\D/g, "").slice(0, 6))} className="text-center font-mono text-sm tracking-widest" />
      {mismatch && <p className="text-center text-[10px] text-destructive" role="alert">Konfirmasi PIN tidak sama.</p>}
      <Button size="sm" className="w-full gap-1.5" onClick={submit} disabled={busy || code.length !== 6 || pin.length !== 6 || confirm.length !== 6 || mismatch}>
        <KeyRound className="h-3.5 w-3.5" /> {busy ? "Memproses..." : "Simpan PIN Baru"}
      </Button>
    </div>
  );
}
