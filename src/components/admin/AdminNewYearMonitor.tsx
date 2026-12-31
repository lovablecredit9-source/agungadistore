import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";

const rp = (n: number) => "Rp " + Number(n || 0).toLocaleString("id-ID");
const wib = (iso: string) => new Date(iso).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) + " WIB";
const FIELDS: [string, string][] = [
  ["voucher_amount", "Voucher (Rp)"], ["voucher_min_purchase", "Min. belanja voucher (Rp)"], ["voucher_valid_days", "Masa berlaku voucher (hari)"],
  ["storage_mb", "Bonus Storage (MB)"], ["storage_days", "Masa berlaku Storage (hari)"], ["free_plus_slots", "Kuota Membership+ gratis"], ["free_plus_days", "Durasi Membership+ gratis (hari)"],
];
interface Report { vouchers: number; vouchers_used: number; storage: number; free_plus: { username: string; slot: number; at: string }[]; days: { id: string; percent: number; starts_at: string; tx: number; revenue: number }[] }

/** Pantauan + pengaturan hadiah Event Tahun Baru (angka dihitung dari seluruh data, bukan daftar terbaru). */
export default function AdminNewYearMonitor() {
  const qc = useQueryClient();
  const [draft, setDraft] = useState<Record<string, number | boolean> | null>(null);
  const report = useQuery({ queryKey: ["admin-ny-report"], refetchInterval: 60_000, queryFn: async () => { const { data, error } = await supabase.rpc("admin_new_year_report"); if (error) throw error; return data as unknown as Report; } });
  const config = useQuery({ queryKey: ["admin-ny-config"], queryFn: async () => { const { data, error } = await supabase.rpc("new_year_config"); if (error) throw error; return data as unknown as Record<string, number | boolean>; } });
  const save = useMutation({ mutationFn: async () => { const { error } = await supabase.rpc("admin_set_new_year_config", { p_config: draft as never }); if (error) throw error; },
    onSuccess: () => { setDraft(null); void qc.invalidateQueries({ queryKey: ["admin-ny-config"] }); toast.success("Pengaturan hadiah disimpan"); }, onError: (e: Error) => toast.error(e.message) });
  const cfg = draft || config.data;
  const r = report.data;
  return (
    <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
      <h3 className="text-sm font-black">Pantauan Event Tahun Baru</h3>
      {report.isError && <p className="text-xs text-destructive">Laporan gagal dimuat. Pastikan masuk sebagai admin.</p>}
      {r && <>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[["Voucher diberikan", r.vouchers], ["Voucher dipakai", r.vouchers_used], ["Storage diklaim", r.storage], ["Membership+ gratis", r.free_plus.length]].map(([k, v]) => <div key={k as string} className="rounded-xl border p-3"><p className="text-[11px] text-muted-foreground">{k}</p><p className="text-lg font-black">{v as number}</p></div>)}
        </div>
        <div className="grid gap-2 sm:grid-cols-3">
          {r.days.map((d) => <div key={d.id} className="rounded-xl border p-3"><p className="text-xs font-bold">{wib(d.starts_at)} · {d.percent}%</p><p className="mt-1 text-sm font-black">{rp(d.revenue)}</p><p className="text-[11px] text-muted-foreground">{d.tx} transaksi saldo · perkiraan potongan {rp(d.percent < 100 ? Math.round((d.revenue * d.percent) / (100 - d.percent)) : 0)}</p></div>)}
        </div>
        <p className="text-[11px] text-muted-foreground">Pendapatan dan jumlah transaksi dihitung dari pembelian memakai Saldo pada jam event. Potongan adalah perkiraan dari persen hari itu (belum dicatat per transaksi).</p>
        <div><p className="text-xs font-bold">Penerima Membership+ gratis</p>{!r.free_plus.length && <p className="text-xs text-muted-foreground">Belum ada.</p>}<ol className="mt-1 space-y-0.5">{r.free_plus.map((w) => <li key={w.slot} className="text-xs">#{w.slot} · @{w.username} · {wib(w.at)}</li>)}</ol></div>
      </>}
      {cfg && <>
        <h3 className="pt-2 text-sm font-black">Pengaturan hadiah 1 Januari</h3>
        <div className="flex items-center justify-between rounded-xl bg-muted/50 p-3"><span className="text-sm font-bold">Klaim hadiah aktif</span><Switch aria-label="Klaim hadiah aktif" checked={!!cfg.enabled} onCheckedChange={(v) => setDraft({ ...cfg, enabled: v })} /></div>
        <div className="grid gap-3 sm:grid-cols-2">{FIELDS.map(([k, label]) => <label key={k} className="block text-xs font-bold">{label}<Input className="mt-1.5" type="number" min={0} value={Number(cfg[k])} onChange={(e) => setDraft({ ...cfg, [k]: Number(e.target.value) })} /></label>)}</div>
        <Button className="min-h-11 w-full" disabled={!draft || save.isPending} onClick={() => save.mutate()}>{save.isPending ? "Menyimpan…" : "Simpan pengaturan hadiah"}</Button>
      </>}
    </div>
  );
}
