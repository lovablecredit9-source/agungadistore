import { useCallback, useEffect, useState } from "react";
import { HardDrive, Plus, Settings2, CalendarClock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { daysLeft, formatMb, FREE_STORAGE_MB, storageSummary, type StorageRow } from "./musicStorageLogic";

interface Props { visitorId: string; onManage: () => void; onAdd: () => void; className?: string }
type State = { totalMb: number; nearest: string | null; extras: number } | null;

const date = (iso: string) => new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" });
const bytes = (b: number) => (b >= 1073741824 ? `${(b / 1073741824).toFixed(b % 1073741824 ? 1 : 0)} GB` : `${Math.round(b / 1048576)} MB`);

/**
 * Ringkasan Music Storage untuk Beranda dan Saldo. Kapasitas dibaca dari database (kuota gratis + tambahan
 * aktif milik akun + bonus membership); "terpakai" adalah lagu offline di HP ini, dilaporkan pemutar musik.
 */
export default function MusicStorageHomeCard({ visitorId, onManage, onAdd, className = "" }: Props) {
  const [state, setState] = useState<State>(null);
  const [failed, setFailed] = useState(false);
  const [usedBytes, setUsedBytes] = useState<number | null>(null);

  const load = useCallback(async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- RPC tidak ada di tipe bawaan
    const db = supabase as any;
    const [rows, member] = await Promise.all([
      db.from("user_music_storage").select("id, storage_mb, expires_at, duration_days, package_name, voucher_code").eq("visitor_id", visitorId),
      db.rpc("store_membership_storage_mb", { p_visitor_id: visitorId }),
    ]);
    if (rows.error) { setFailed(true); return; }
    const sum = storageSummary((rows.data || []) as StorageRow[]);
    setFailed(false);
    setState({ totalMb: FREE_STORAGE_MB + sum.activeMb + (member.error ? 0 : Number(member.data) || 0), nearest: sum.nearestExpiry, extras: sum.active.length });
  }, [visitorId]);

  useEffect(() => {
    void load();
    const on = () => void load();
    const onUsed = (e: Event) => { const d = (e as CustomEvent<{ used?: number }>).detail; if (d && typeof d.used === "number") setUsedBytes(d.used); };
    window.addEventListener("music-storage-updated", on);
    window.addEventListener("refresh-store-premium", on);
    window.addEventListener("focus", on);
    window.addEventListener("music:storage", onUsed);
    window.dispatchEvent(new Event("music:storage-request"));
    return () => {
      window.removeEventListener("music-storage-updated", on);
      window.removeEventListener("refresh-store-premium", on);
      window.removeEventListener("focus", on);
      window.removeEventListener("music:storage", onUsed);
    };
  }, [load]);

  const totalBytes = state ? state.totalMb * 1048576 : 0;
  const used = usedBytes ?? 0;
  const pct = totalBytes > 0 ? Math.min(100, (used / totalBytes) * 100) : 0;

  return (
    <section aria-label="Music Storage" data-testid="storage-home-card" className={`min-w-0 rounded-3xl border border-border bg-card p-4 shadow-sm ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-[13px] font-bold tracking-tight text-foreground">
          <span className="grid h-8 w-8 place-items-center rounded-xl bg-primary/10 text-primary"><HardDrive className="h-4 w-4" aria-hidden /></span> Music Storage
        </h3>
        {state && <span className="text-sm font-extrabold tabular-nums text-foreground" data-testid="storage-home-total">{formatMb(state.totalMb)}</span>}
      </div>

      {failed ? (
        <div role="alert" className="mt-3 flex items-center justify-between gap-2 rounded-2xl border border-destructive/30 bg-destructive/5 p-3 text-xs">
          <span>Data storage belum bisa dimuat.</span>
          <button type="button" onClick={() => void load()} className="shrink-0 rounded-full border border-border px-3 py-1.5 font-semibold hover:bg-muted">Coba lagi</button>
        </div>
      ) : !state ? (
        <div className="mt-3 space-y-2"><Skeleton className="h-2 w-full rounded-full" /><Skeleton className="h-4 w-2/3" /></div>
      ) : (<>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)} aria-label="Storage terpakai">
          <div className="h-full rounded-full bg-gradient-to-r from-primary to-accent transition-[width] duration-500" style={{ width: `${pct}%` }} />
        </div>
        <dl className="mt-2 grid grid-cols-3 gap-2 text-center">
          {[["Total", formatMb(state.totalMb)], ["Terpakai", usedBytes === null ? "…" : bytes(used)], ["Tersedia", usedBytes === null ? "…" : bytes(Math.max(0, totalBytes - used))]].map(([k, v]) => (
            <div key={k} className="min-w-0 rounded-2xl bg-muted/50 px-1.5 py-2">
              <dt className="truncate text-[10px] text-muted-foreground">{k}</dt>
              <dd className="truncate text-xs font-bold tabular-nums text-foreground">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-2 flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <CalendarClock className="h-3.5 w-3.5 shrink-0" aria-hidden />
          {state.nearest ? <span>Masa aktif terdekat: <b className="text-foreground">{date(state.nearest)}</b> ({daysLeft(state.nearest)} hari lagi)</span>
            : state.extras > 0 ? "Kapasitas tambahan tanpa batas waktu." : "Belum ada kapasitas tambahan. Kuota gratis 2 GB."}
        </p>
      </>)}

      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" onClick={onManage} className="inline-flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-2xl border border-border bg-background px-2 text-xs font-semibold text-foreground transition hover:bg-muted active:scale-[0.98]">
          <Settings2 className="h-4 w-4 shrink-0" aria-hidden /> <span className="truncate">Kelola Storage</span>
        </button>
        <button type="button" onClick={onAdd} className="inline-flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-2xl bg-primary px-2 text-xs font-semibold text-primary-foreground transition hover:opacity-90 active:scale-[0.98]">
          <Plus className="h-4 w-4 shrink-0" aria-hidden /> <span className="truncate">Tambah Storage</span>
        </button>
      </div>
    </section>
  );
}
