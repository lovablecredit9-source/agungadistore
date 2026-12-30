import { useEffect, useState } from "react";
import { Eye, EyeOff, Lock, Mail, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { accountSecurity, type OtpChannel, type SecurityOverview } from "@/lib/accountSecurity";
import { MIN_PASSWORD_LENGTH } from "@/lib/authBridge";
import PasswordStrengthBar from "./PasswordStrengthBar";
import SecurityOtpField from "./SecurityOtpField";

type Props = { visitorId: string; onDone?: () => void; onReauthGoogle?: () => void };

/** Ganti kata sandi: sandi lama + sandi baru + konfirmasi + kode verifikasi (Gmail atau WhatsApp). */
export default function ChangePasswordPanel({ visitorId, onDone, onReauthGoogle }: Props) {
  const { toast } = useToast();
  const [info, setInfo] = useState<SecurityOverview | null>(null);
  const [oldPw, setOldPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [channel, setChannel] = useState<OtpChannel>("email");
  const [waDown, setWaDown] = useState(false);
  const [code, setCode] = useState("");
  const [signOutOthers, setSignOutOthers] = useState(true);
  const [busy, setBusy] = useState(false);
  const [needReauth, setNeedReauth] = useState(false);

  useEffect(() => {
    let alive = true;
    accountSecurity<SecurityOverview>("overview", visitorId).then((r) => { if (alive && r.ok) setInfo(r); });
    return () => { alive = false; };
  }, [visitorId]);

  const hasPassword = info?.hasPassword !== false;
  const mismatch = confirm.length > 0 && newPw !== confirm;
  const ready = (!hasPassword || oldPw.length > 0) && newPw.length >= MIN_PASSWORD_LENGTH && !mismatch && confirm.length > 0 && code.length === 6;

  async function submit() {
    setBusy(true); setNeedReauth(false);
    const r = await accountSecurity<{ signedOutOthers?: boolean }>("password_change", visitorId, {
      oldPassword: hasPassword ? oldPw : undefined, newPassword: newPw, confirmPassword: confirm, code, channel, signOutOthers: !!info?.linkedLogin && signOutOthers,
    });
    setBusy(false);
    if (!r.ok) {
      if (r.code === "reauth_required") setNeedReauth(true);
      toast({ title: "Sandi belum diganti", description: r.message, variant: "destructive" });
      return;
    }
    setOldPw(""); setNewPw(""); setConfirm(""); setCode("");
    toast({ title: "Kata sandi berhasil diganti ✅", description: r.signedOutOthers ? "Perangkat lain sudah dikeluarkan. Pemberitahuan dikirim ke Gmail kamu." : "Pemberitahuan dikirim ke Gmail kamu." });
    onDone?.();
  }

  return (
    <div className="space-y-2">
      {!hasPassword && (
        <p className="rounded-xl border border-border bg-secondary/50 p-2.5 text-[11px] leading-relaxed text-muted-foreground">
          Akun ini masuk dengan Google dan belum punya kata sandi. Kamu bisa menambahkan kata sandi di sini, selama login Google kamu masih baru (15 menit terakhir).
        </p>
      )}
      {hasPassword && (
        <div className="relative">
          <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-9 text-sm" type="password" autoComplete="current-password" placeholder="Kata sandi lama" aria-label="Kata sandi lama" value={oldPw} onChange={(e) => setOldPw(e.target.value)} />
        </div>
      )}
      <div className="relative">
        <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input className="pl-9 pr-10 text-sm" type={show ? "text" : "password"} autoComplete="new-password" placeholder={`Kata sandi baru (min. ${MIN_PASSWORD_LENGTH})`} aria-label="Kata sandi baru" value={newPw} onChange={(e) => setNewPw(e.target.value)} />
        <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" onClick={() => setShow((v) => !v)} aria-label={show ? "Sembunyikan sandi" : "Tampilkan sandi"}>
          {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      <PasswordStrengthBar password={newPw} />
      <Input className="text-sm" type={show ? "text" : "password"} autoComplete="new-password" placeholder="Konfirmasi kata sandi baru" aria-label="Konfirmasi kata sandi baru" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
      {mismatch && <p className="text-[10px] text-destructive" role="alert">Konfirmasi kata sandi tidak sama.</p>}

      <p className="pt-1 text-[11px] font-semibold text-foreground">Verifikasi tambahan</p>
      <div className="grid grid-cols-2 gap-1.5">
        <Button type="button" size="sm" variant={channel === "email" ? "default" : "outline"} className="gap-1 text-[11px]" onClick={() => { setChannel("email"); setCode(""); }}>
          <Mail className="h-3 w-3" /> Gmail
        </Button>
        <Button type="button" size="sm" variant={channel === "wa" ? "default" : "outline"} className="gap-1 text-[11px]" disabled={!info?.hasPhone || waDown} onClick={() => { setChannel("wa"); setCode(""); }}>
          <Smartphone className="h-3 w-3" /> WhatsApp
        </Button>
      </div>
      {waDown && <p className="text-[10px] text-muted-foreground">WhatsApp sedang tidak tersedia. Gunakan verifikasi Gmail.</p>}
      <SecurityOtpField visitorId={visitorId} purpose="password_change" channel={channel} value={code} onChange={setCode} onWaUnavailable={() => { setWaDown(true); setChannel("email"); setCode(""); }} />

      {info?.linkedLogin && (
        <label className="flex items-start gap-2 text-[11px] text-muted-foreground">
          <input type="checkbox" className="mt-0.5" checked={signOutOthers} onChange={(e) => setSignOutOthers(e.target.checked)} />
          Keluarkan akun ini dari perangkat lain setelah sandi diganti.
        </label>
      )}
      {needReauth && onReauthGoogle && (
        <Button type="button" size="sm" variant="outline" className="w-full text-xs" onClick={onReauthGoogle}>Login ulang dengan Google</Button>
      )}
      <Button size="sm" className="w-full gap-1.5" onClick={submit} disabled={busy || !ready}>
        <Lock className="h-3.5 w-3.5" /> {busy ? "Memproses..." : hasPassword ? "Ganti Kata Sandi" : "Tambahkan Kata Sandi"}
      </Button>
    </div>
  );
}
