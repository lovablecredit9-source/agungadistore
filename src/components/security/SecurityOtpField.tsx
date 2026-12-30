import { useEffect, useState } from "react";
import { Mail, RefreshCw, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { accountSecurity, type OtpChannel, type OtpPurpose } from "@/lib/accountSecurity";

type Props = {
  visitorId: string;
  purpose: OtpPurpose;
  channel?: OtpChannel;
  value: string;
  onChange: (code: string) => void;
  /** Dipanggil saat WhatsApp tidak bisa mengirim, supaya layar bisa menawarkan Gmail. */
  onWaUnavailable?: () => void;
  disabled?: boolean;
};

/** Tombol "Kirim Kode" + kolom kode 6 digit. Kode selalu diperiksa server; layar ini hanya mengirim dan menampung input. */
export default function SecurityOtpField({ visitorId, purpose, channel = "email", value, onChange, onWaUnavailable, disabled }: Props) {
  const [sending, setSending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { setSentTo(null); setError(null); setCooldown(0); }, [purpose, channel]);
  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function send() {
    setSending(true); setError(null);
    const r = await accountSecurity<{ sentTo: string; cooldown: number }>("otp_send", visitorId, { purpose, channel });
    setSending(false);
    if (r.ok) { setSentTo(r.sentTo); setCooldown(r.cooldown || 60); onChange(""); return; }
    if (r.retryAfter) setCooldown(r.retryAfter);
    setError(r.message);
    if (r.code === "wa_unavailable") onWaUnavailable?.();
  }

  const Icon = channel === "wa" ? Smartphone : Mail;
  const target = channel === "wa" ? "WhatsApp" : "Gmail";
  return (
    <div className="space-y-1.5 rounded-xl border border-border bg-secondary/40 p-2.5">
      <Button type="button" size="sm" variant="outline" className="w-full gap-1.5 text-xs" onClick={send} disabled={disabled || sending || cooldown > 0}>
        {sending ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Icon className="h-3.5 w-3.5" />}
        {sending ? "Mengirim kode..." : cooldown > 0 ? `Kirim ulang dalam ${cooldown} detik` : sentTo ? `Kirim ulang kode ke ${target}` : `Kirim Kode ke ${target}`}
      </Button>
      {sentTo && !error && (
        <p className="text-center text-[10px] leading-snug text-success" role="status">
          Kode dikirim ke {sentTo}. {channel === "email" ? "Cek Kotak Masuk dan folder Spam. " : ""}Berlaku 5 menit, maksimal 5 kali salah.
        </p>
      )}
      {error && <p className="text-center text-[10px] leading-snug text-destructive" role="alert">{error}</p>}
      <Input
        inputMode="numeric" autoComplete="one-time-code" maxLength={6} aria-label={`Kode verifikasi 6 digit dari ${target}`}
        placeholder={`Kode 6 digit dari ${target}`} value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 6))}
        className="text-center font-mono text-base font-bold tracking-[0.3em]"
      />
    </div>
  );
}
