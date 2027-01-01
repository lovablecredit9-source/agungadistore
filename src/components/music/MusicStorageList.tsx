import { CalendarClock, HardDrive, History } from "lucide-react";
import { daysLeft, formatMb, formatRupiah, storageSummary, type StorageRow } from "./musicStorageLogic";

const date = (iso: string) => new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" });
const sourceName = (r: StorageRow) => r.package_name || (String(r.voucher_code || "").startsWith("STORAGE-") ? "Pembelian" : "Voucher / hadiah");

/** Kapasitas tambahan milik akun: yang aktif (dengan masa berlaku) dan riwayat yang sudah berakhir. Data dari database. */
export default function MusicStorageList({ rows, membershipMb = 0 }: { rows: StorageRow[]; membershipMb?: number }) {
  const { active, expired } = storageSummary(rows);
  if (!rows.length && !membershipMb) return null;
  return (
    <section aria-label="Kapasitas storage" className="rounded-2xl border border-border bg-card p-4 space-y-3">
      <h3 className="flex items-center gap-1.5 text-xs font-bold"><HardDrive className="h-4 w-4 text-primary" aria-hidden /> Kapasitas aktif</h3>
      {active.length === 0 && !membershipMb && <p className="rounded-xl bg-muted/40 p-3 text-center text-[11px] text-muted-foreground">Belum ada kapasitas tambahan yang aktif.</p>}
      <ul className="space-y-2">
        {membershipMb > 0 && (
          <li className="flex items-center justify-between gap-2 rounded-xl border border-primary/15 bg-primary/5 px-3 py-2 text-[11px]">
            <span className="min-w-0"><b className="block">+{formatMb(membershipMb)}</b><span className="text-muted-foreground">Bonus Membership</span></span>
            <span className="shrink-0 text-right text-muted-foreground">Selama membership aktif</span>
          </li>
        )}
        {active.map((r) => {
          const left = r.expires_at ? daysLeft(r.expires_at) : null;
          return (
            <li key={r.id} data-testid="storage-active-row" className="flex items-center justify-between gap-2 rounded-xl border border-primary/15 bg-primary/5 px-3 py-2 text-[11px]">
              <span className="min-w-0">
                <b className="block">+{formatMb(Number(r.storage_mb))}{r.duration_days ? ` · ${r.duration_days} hari` : ""}</b>
                <span className="block truncate text-muted-foreground">{sourceName(r)}{r.price_paid ? ` · ${formatRupiah(r.price_paid)}` : ""}</span>
              </span>
              <span className="shrink-0 text-right">
                {r.expires_at ? <>
                  <span className={`flex items-center justify-end gap-1 font-semibold ${left !== null && left <= 3 ? "text-destructive" : ""}`}><CalendarClock className="h-3 w-3" aria-hidden />{left} hari lagi</span>
                  <span className="block text-muted-foreground">s/d {date(r.expires_at)}</span>
                </> : <span className="text-muted-foreground">Permanen</span>}
              </span>
            </li>
          );
        })}
      </ul>
      {expired.length > 0 && (
        <details className="rounded-xl border border-border">
          <summary className="flex min-h-10 cursor-pointer items-center gap-1.5 px-3 text-[11px] font-semibold text-muted-foreground"><History className="h-3.5 w-3.5" aria-hidden /> Riwayat yang sudah berakhir ({expired.length})</summary>
          <ul className="space-y-1.5 border-t border-border p-3">
            {expired.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                <span className="min-w-0 truncate">+{formatMb(Number(r.storage_mb))}{r.duration_days ? ` · ${r.duration_days} hari` : ""} · {sourceName(r)}</span>
                <span className="shrink-0">Berakhir {r.expires_at ? date(r.expires_at) : "-"}</span>
              </li>
            ))}
          </ul>
          <p className="border-t border-border px-3 py-2 text-[10px] text-muted-foreground">Lagu yang sudah tersimpan tidak dihapus saat masa aktif berakhir.</p>
        </details>
      )}
    </section>
  );
}
