import { useEffect, useState } from "react";
import { Bell, ShieldAlert } from "lucide-react";
import { fetchSecurityEvents, type ApiError, type SecurityEventRow } from "./securityApi";
import { formatWib } from "./loginHistoryFormat";

export const SECURITY_EVENT_TITLES: Record<string, string> = {
  login_new_device: "Login dari perangkat baru",
  "2fa_enabled": "2FA diaktifkan",
  "2fa_disabled": "2FA dinonaktifkan",
  "2fa_device_changed": "Perangkat authenticator diganti",
  password_reset_requested: "Permintaan reset sandi",
  password_changed: "Sandi diubah",
  email_changed: "Email akun diganti",
  email_change_requested: "Permintaan ganti email (masa tunggu 30 hari)",
  email_change_cancelled: "Permintaan ganti email dibatalkan",
  pin_changed: "PIN transaksi diganti",
  first_login: "Login pertama setelah daftar",
  suspicious_activity: "Aktivitas mencurigakan",
};

/** Riwayat aktivitas keamanan akun (data dari server; hanya pemilik akun yang bisa membaca). */
export default function SecurityEventsPanel({ visitorId, refreshKey = 0 }: { visitorId: string; refreshKey?: number }) {
  const [rows, setRows] = useState<SecurityEventRow[] | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  useEffect(() => {
    let cancelled = false;
    setRows(null);
    void fetchSecurityEvents(visitorId).then((res) => {
      if (cancelled) return;
      if (res.error) { setError(res.error); return; }
      setError(null);
      setRows(res.data?.events ?? []);
    });
    return () => { cancelled = true; };
  }, [visitorId, refreshKey]);

  return (
    <section aria-labelledby="sec-events-title" className="rounded-3xl border border-border bg-card/90 p-4 shadow-sm">
      <h4 id="sec-events-title" className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
        <Bell className="h-4 w-4 text-primary" aria-hidden /> Aktivitas Keamanan
      </h4>
      {error ? (
        <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground" role="alert"><ShieldAlert className="h-4 w-4 text-destructive" aria-hidden /> {error.message}</p>
      ) : rows === null ? (
        <div className="mt-3 space-y-2">{[0, 1].map((i) => <div key={i} className="h-5 animate-pulse rounded bg-muted/70" />)}</div>
      ) : rows.length === 0 ? (
        <p className="mt-3 text-xs text-muted-foreground">Belum ada aktivitas keamanan tercatat.</p>
      ) : (
        <ul className="mt-2 divide-y divide-border/60">
          {rows.slice(0, 8).map((r) => (
            <li key={r.id} className="flex items-start justify-between gap-3 py-2">
              <div className="min-w-0">
                <p className={`text-xs font-semibold ${r.status === "failed" ? "text-destructive" : "text-foreground"}`}>{SECURITY_EVENT_TITLES[r.event_type] ?? r.event_type}</p>
                <p className="break-words text-[11px] text-muted-foreground">{r.device || "Perangkat tidak diketahui"}{r.emailed ? " • email pemberitahuan dikirim ke email akun" : ""}</p>
              </div>
              <time dateTime={r.created_at} className="shrink-0 text-right text-[11px] text-muted-foreground">{formatWib(r.created_at)}</time>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
