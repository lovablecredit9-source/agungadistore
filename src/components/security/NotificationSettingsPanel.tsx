import { useEffect, useState } from "react";
import { Bell, Lock } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { accountSecurity, type NotifCategory } from "@/lib/accountSecurity";

/** Profil → Pengaturan → Notifikasi Email. Email keamanan dan transaksi wajib selalu dikirim; sisanya bisa dimatikan. */
export default function NotificationSettingsPanel({ visitorId }: { visitorId: string }) {
  const { toast } = useToast();
  const [cats, setCats] = useState<NotifCategory[] | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setCats(null); setError(null);
    accountSecurity<{ categories: NotifCategory[]; emailMasked: string | null }>("notif_prefs_get", visitorId).then((r) => {
      if (!alive) return;
      if (r.ok) { setCats(r.categories); setEmail(r.emailMasked); } else setError(r.message);
    });
    return () => { alive = false; };
  }, [visitorId]);

  async function toggle(key: string, enabled: boolean) {
    setSaving(key);
    const r = await accountSecurity<{ categories: NotifCategory[] }>("notif_prefs_set", visitorId, { prefs: { [key]: enabled } });
    setSaving(null);
    if (!r.ok) { toast({ title: "Pengaturan belum tersimpan", description: r.message, variant: "destructive" }); return; }
    setCats(r.categories);
  }

  return (
    <div className="space-y-2">
      <p className="flex items-center gap-1.5 text-xs font-bold text-foreground"><Bell className="h-4 w-4 text-primary" aria-hidden /> Notifikasi Email</p>
      <p className="text-[11px] leading-relaxed text-muted-foreground">
        Dikirim ke {email ? <b className="text-foreground">{email}</b> : "email akun kamu"}. Email keamanan dan transaksi penting selalu dikirim dan tidak bisa dimatikan.
      </p>
      {error ? (
        <p className="rounded-xl border border-destructive/30 bg-destructive/5 p-2.5 text-[11px] text-foreground" role="alert">{error}</p>
      ) : !cats ? (
        <div className="space-y-1.5">{[0, 1, 2, 3].map((i) => <div key={i} className="h-11 animate-pulse rounded-xl bg-muted/60" />)}</div>
      ) : (
        <ul className="divide-y divide-border/60 rounded-xl border border-border">
          {cats.map((c) => (
            <li key={c.key} className="flex items-center gap-3 px-3 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-foreground">{c.label}</p>
                <p className="text-[10px] leading-snug text-muted-foreground">{c.description}</p>
              </div>
              {c.locked ? (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-muted px-2 py-1 text-[10px] font-semibold text-muted-foreground"><Lock className="h-3 w-3" aria-hidden /> Wajib</span>
              ) : (
                <Switch checked={c.enabled} disabled={saving === c.key} onCheckedChange={(v) => toggle(c.key, v)} aria-label={`Notifikasi email ${c.label}`} />
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
