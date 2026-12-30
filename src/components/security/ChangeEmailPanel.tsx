import { useCallback, useEffect, useState } from "react";
import { Clock, Lock, Mail, ShieldAlert, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { accountSecurity, type SecurityOverview } from "@/lib/accountSecurity";
import { formatWib } from "./loginHistoryFormat";
import SecurityOtpField from "./SecurityOtpField";

type Props = { visitorId: string; currentEmail?: string | null; onChanged: (email: string) => void };

function CodeInput({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  return (
    <Input inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder={label} aria-label={label} value={value}
      onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 6))} className="text-center font-mono text-base font-bold tracking-[0.3em]" />
  );
}

/**
 * Ganti email: kode ke email lama, lalu kode ke email baru. Perangkat terpercaya langsung diterapkan;
 * perangkat baru menunggu 30 hari (email lama tetap dipakai, bisa dibatalkan). Semua keputusan dibuat server.
 */
export default function ChangeEmailPanel({ visitorId, currentEmail, onChanged }: Props) {
  const { toast } = useToast();
  const [info, setInfo] = useState<SecurityOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [newEmail, setNewEmail] = useState("");
  const [oldCode, setOldCode] = useState("");
  const [password, setPassword] = useState("");
  const [newCode, setNewCode] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [busy, setBusy] = useState(false);

  const reload = useCallback(async () => {
    const r = await accountSecurity<SecurityOverview>("overview", visitorId);
    setLoading(false);
    if (r.ok) setInfo(r);
  }, [visitorId]);
  useEffect(() => { setLoading(true); void reload(); }, [reload]);
  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const req = info?.emailChange ?? null;
  const fail = (title: string, message: string) => toast({ title, description: message, variant: "destructive" });

  async function begin() {
    const target = newEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target)) { fail("Format email tidak valid", "Periksa lagi email baru kamu."); return; }
    setBusy(true);
    const r = await accountSecurity<{ sentTo: string; cooldown: number }>("email_change_begin", visitorId, info?.hasEmail ? { newEmail: target, code: oldCode } : { newEmail: target, password });
    setBusy(false);
    if (!r.ok) { fail("Belum bisa lanjut", r.message); return; }
    setSentTo(r.sentTo); setCooldown(r.cooldown || 60); setNewCode(""); setOldCode(""); setPassword("");
    toast({ title: "Email lama terverifikasi ✅", description: "Sekarang masukkan kode yang dikirim ke email baru. Cek Kotak Masuk dan Spam." });
    await reload();
  }

  async function resend(action: "email_change_resend_new" | "email_change_finalize_send") {
    setBusy(true);
    const r = await accountSecurity<{ sentTo: string; cooldown: number }>(action, visitorId);
    setBusy(false);
    if (!r.ok) { if (r.retryAfter) setCooldown(r.retryAfter); fail("Kode belum terkirim", r.message); return; }
    setSentTo(r.sentTo); setCooldown(r.cooldown || 60); setNewCode("");
    toast({ title: "Kode sedang dikirim ke email baru", description: "Cek Kotak Masuk dan folder Spam. Berlaku 5 menit." });
  }

  async function confirm(action: "email_change_confirm" | "email_change_finalize") {
    setBusy(true);
    const r = await accountSecurity<{ step: "done" | "hold"; email?: string; effectiveAt?: string; holdDays?: number }>(action, visitorId, { code: newCode });
    setBusy(false);
    if (!r.ok) { setNewCode(""); fail("Verifikasi gagal", r.message); return; }
    setNewCode(""); setSentTo(null);
    if (r.step === "done" && r.email) {
      toast({ title: "Email berhasil diganti ✅", description: "Pemberitahuan dikirim ke email lama dan email baru." });
      onChanged(r.email);
    } else {
      toast({ title: "Permintaan dicatat", description: `Karena perangkat ini baru untuk akun kamu, email diganti setelah masa tunggu keamanan ${r.holdDays ?? 30} hari.` });
    }
    await reload();
  }

  async function cancel() {
    setBusy(true);
    const r = await accountSecurity("email_change_cancel", visitorId);
    setBusy(false);
    if (!r.ok) { fail("Gagal membatalkan", r.message); return; }
    setSentTo(null); setNewCode("");
    toast({ title: "Permintaan ganti email dibatalkan", description: "Email akun kamu tidak berubah." });
    await reload();
  }

  if (loading) return <div className="h-24 animate-pulse rounded-xl bg-muted/60" />;

  // ===== Masa tunggu 30 hari =====
  if (req?.status === "pending_hold") {
    return (
      <div className="space-y-2 rounded-xl border border-border bg-secondary/40 p-3">
        <p className="flex items-center gap-1.5 text-xs font-bold text-foreground"><Clock className="h-4 w-4 text-primary" aria-hidden /> Masa tunggu keamanan {req.holdDays} hari</p>
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          Permintaan ganti email ke <b className="text-foreground">{req.newEmailMasked}</b> dibuat dari perangkat yang belum terpercaya. Email lama <b className="text-foreground">{currentEmail || "-"}</b> tetap menjadi email akun sampai masa tunggu selesai.
        </p>
        <p className="text-[11px] text-foreground">Berakhir: <b>{formatWib(req.effectiveAt)}</b></p>
        {req.holdOver ? (
          <div className="space-y-1.5">
            <p className="text-[11px] text-muted-foreground">Masa tunggu selesai. Konfirmasi sekali lagi dengan kode yang dikirim ke email baru.</p>
            <Button size="sm" variant="outline" className="w-full text-xs" disabled={busy || cooldown > 0} onClick={() => resend("email_change_finalize_send")}>
              {cooldown > 0 ? `Kirim ulang dalam ${cooldown} detik` : "Kirim Kode ke Email Baru"}
            </Button>
            {sentTo && <p className="text-center text-[10px] text-success">Kode dikirim ke {sentTo}. Cek Kotak Masuk dan Spam.</p>}
            <CodeInput value={newCode} onChange={setNewCode} label="Kode 6 digit dari email baru" />
            <Button size="sm" className="w-full gap-1.5" disabled={busy || newCode.length !== 6} onClick={() => confirm("email_change_finalize")}>
              <Mail className="h-3.5 w-3.5" /> Selesaikan Ganti Email
            </Button>
          </div>
        ) : null}
        <Button size="sm" variant="outline" className="w-full gap-1.5 border-destructive/40 text-xs text-destructive" disabled={busy} onClick={cancel}>
          <ShieldAlert className="h-3.5 w-3.5" /> Bukan saya / Batalkan Permintaan
        </Button>
      </div>
    );
  }

  // ===== Menunggu kode email baru =====
  if (req?.status === "awaiting_new") {
    return (
      <div className="space-y-2">
        <p className="text-[11px] leading-relaxed text-muted-foreground">Langkah 2 dari 2: masukkan kode 6 digit yang dikirim ke email baru <b className="text-foreground">{req.newEmailMasked}</b>.</p>
        <CodeInput value={newCode} onChange={setNewCode} label="Kode 6 digit dari email baru" />
        <Button size="sm" className="w-full gap-1.5" disabled={busy || newCode.length !== 6} onClick={() => confirm("email_change_confirm")}>
          <Mail className="h-3.5 w-3.5" /> {busy ? "Memproses..." : "Verifikasi Email Baru"}
        </Button>
        <div className="grid grid-cols-2 gap-1.5">
          <Button size="sm" variant="outline" className="text-xs" disabled={busy || cooldown > 0} onClick={() => resend("email_change_resend_new")}>{cooldown > 0 ? `Tunggu ${cooldown} dtk` : "Kirim ulang kode"}</Button>
          <Button size="sm" variant="outline" className="text-xs" disabled={busy} onClick={cancel}>Batalkan</Button>
        </div>
      </div>
    );
  }

  // ===== Mulai =====
  return (
    <div className="space-y-2">
      <p className="text-[11px] text-muted-foreground">Email saat ini: <span className="font-medium text-foreground">{currentEmail || "-"}</span></p>
      <p className={`flex items-start gap-1.5 rounded-xl border p-2.5 text-[11px] leading-relaxed ${info?.deviceTrusted ? "border-success/30 bg-success/5 text-foreground" : "border-border bg-secondary/50 text-muted-foreground"}`}>
        {info?.deviceTrusted ? <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" aria-hidden /> : <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />}
        {info?.deviceTrusted
          ? "Perangkat ini terpercaya. Email diganti setelah kode di email lama dan email baru benar."
          : "Perangkat ini baru untuk akun kamu. Setelah kedua kode benar, email baru berlaku sesudah masa tunggu keamanan 30 hari dan bisa dibatalkan kapan saja."}
      </p>
      <div className="relative">
        <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input className="pl-9 text-sm" type="email" autoComplete="email" placeholder="Email baru" aria-label="Email baru" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} />
      </div>
      {info?.hasEmail ? (
        <>
          <p className="text-[11px] font-semibold text-foreground">Langkah 1 dari 2: kode dari email lama</p>
          <SecurityOtpField visitorId={visitorId} purpose="email_change_old" value={oldCode} onChange={setOldCode} />
        </>
      ) : (
        <div className="relative">
          <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-9 text-sm" type="password" placeholder="Kata sandi akun" aria-label="Kata sandi akun" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
      )}
      <Button size="sm" className="w-full gap-1.5" disabled={busy || !newEmail.trim() || (info?.hasEmail ? oldCode.length !== 6 : !password)} onClick={begin}>
        <Mail className="h-3.5 w-3.5" /> {busy ? "Memproses..." : "Lanjut: Kirim Kode ke Email Baru"}
      </Button>
    </div>
  );
}
