import { useEffect, useState } from "react";
import { PartyPopper, Save, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import AdminNewYearMonitor from "./AdminNewYearMonitor";
import { countdownParts, eventPhase, eventPrice, formatWib, pad2, type DiscountEventRow } from "@/lib/discountEvent";

const COVERED = [
  "Lucky Royale: semua spin, Mystery Box, Akses Token Shop, Jam Hoki, Nyawa Premium, voucher diskon",
  "Membership streak, Membership, Fire Pass (Premium & Misi PRO), Season Pass, Streak Pass, Premium Quest, Power Pack, Premium Anon Chat",
  "Beli Gem, Kredit Game, Koin Streak, Auto-Klaim Streak, Streak Freeze, Paket Bundel, Storage Musik",
  "Game untung-untungan: Scratch Card, Lucky Draw, Slot, Lucky Wheel, Spin Wheel & Mystery Box Streak, Mystery Box Expansion, Faded Wheel, Roda Diskon",
  "Toko koin/gem: Streak Shop, Mystery Shop, Mega Shop (Battle Pass, skin, group buy), Event Shop, Rotating Shop, Flash Deal & Flash Sale (koin, gem, saldo), Booster Poin",
  "Slot Akun, Slot WA, Sewa Bot WA & Telegram, Server Luck",
  "Confess: kirim pesan, langganan 15 nomor, buka identitas",
  "Pembelian paket yang sama lewat Bot Telegram dan Bot WhatsApp",
];
const NOT_COVERED = [
  "Produk toko/admin dan marketplace seller (sengaja tidak didiskon)",
  "Tawaran lelang (nominal ditentukan penawar), taruhan PvP, hadiah Gem di Confess (nominal pilihan pengirim), serangan Boss Raid",
  "Bila dua diskon bertemu (voucher, diskon item, tier member, hadiah roda), yang terbesar dipakai — tidak ditumpuk",
];

// datetime-local ⇄ ISO dalam zona WIB (UTC+7)
const toLocalWib = (iso: string) => new Date(Date.parse(iso) + 7 * 3600_000).toISOString().slice(0, 16);
const fromLocalWib = (v: string) => new Date(Date.parse(v + ":00Z") - 7 * 3600_000).toISOString();

export default function AdminEventTab() {
  const [eventId, setEventId] = useState("new-year-2027");
  const [maxCut, setMaxCut] = useState("");
  const [maxTx, setMaxTx] = useState("");
  const [row, setRow] = useState<DiscountEventRow | null>(null);
  const [title, setTitle] = useState("");
  const [percent, setPercent] = useState(50);
  const [starts, setStarts] = useState("");
  const [ends, setEnds] = useState("");
  const [enabled, setEnabled] = useState(true);
  const [saving, setSaving] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  const load = async () => {
    const { data } = await supabase.from("discount_events").select("id, title, percent, starts_at, ends_at, enabled, max_cut, max_tx_per_account").eq("id", eventId).maybeSingle();
    if (!data) return;
    const r = data as DiscountEventRow & { max_tx_per_account: number | null };
    setMaxCut(r.max_cut ? String(r.max_cut) : ""); setMaxTx(r.max_tx_per_account ? String(r.max_tx_per_account) : "");
    setRow(r); setTitle(r.title); setPercent(r.percent); setStarts(toLocalWib(r.starts_at)); setEnds(toLocalWib(r.ends_at)); setEnabled(r.enabled);
  };
  useEffect(() => { load(); const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, [eventId]);

  const save = async () => {
    if (!row) return;
    setSaving(true);
    const { error } = await supabase.rpc("admin_save_discount_event", {
      p_id: row.id, p_title: title, p_percent: percent, p_starts: fromLocalWib(starts), p_ends: fromLocalWib(ends), p_enabled: enabled,
    });
    // Batas kerugian: potongan maksimal per transaksi & jumlah transaksi diskon per akun (kosong = tanpa batas)
    const limits = error ? { error } : await supabase.rpc("admin_set_event_limits", { p_id: row.id, p_max_cut: maxCut ? Number(maxCut) : null, p_max_tx: maxTx ? Number(maxTx) : null });
    setSaving(false);
    if (error || limits.error) { toast.error((error || limits.error)?.message || "Gagal menyimpan event"); return; }
    toast.success("Event diskon disimpan");
    load();
  };

  const phase = eventPhase(row, now);
  const target = row ? Date.parse(phase === "upcoming" ? row.starts_at : row.ends_at) : now;
  const c = countdownParts(target, now);
  const PHASE_LABEL = { upcoming: "⏳ Menunggu mulai", active: "🟢 SEDANG AKTIF", ended: "⚪ Sudah selesai", off: "⚫ Dimatikan" } as const;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-amber-400/40 bg-gradient-to-br from-[#1b0f3d] to-[#3b0a45] p-4 text-white">
        <div className="flex items-center gap-3">
          <PartyPopper className="h-8 w-8 text-amber-300" />
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-black">Event Diskon Tahun Baru 2027</h2>
            <p className="text-xs text-white/70">Diskon dihitung server dan otomatis tepat waktu — tidak perlu tombol manual.</p>
          </div>
          <span className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-bold">{PHASE_LABEL[phase]}</span>
        </div>
        {row && (phase === "upcoming" || phase === "active") && (
          <p className="mt-3 font-orbitron text-xl font-black tabular-nums text-amber-200" data-testid="admin-event-countdown">
            {phase === "upcoming" ? "Mulai dalam " : "Berakhir dalam "}{c.days}h {pad2(c.hours)}:{pad2(c.minutes)}:{pad2(c.seconds)}
          </p>
        )}
        {row && <p className="mt-1 text-[11px] text-white/60">{formatWib(row.starts_at)} → {formatWib(row.ends_at)}</p>}
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Hari event">
        {[["new-year-2027", "1 Januari"], ["new-year-2027-d2", "2 Januari"], ["new-year-2027-d3", "3 Januari"]].map(([id, label]) => (
          <Button key={id} role="tab" aria-selected={eventId === id} variant={eventId === id ? "default" : "outline"} className="min-h-11" onClick={() => setEventId(id)}>{label}</Button>
        ))}
      </div>
      <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
        <div className="space-y-1.5"><Label htmlFor="ev-title">Judul event</Label><Input id="ev-title" value={title} onChange={(e) => setTitle(e.target.value)} /></div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="space-y-1.5"><Label htmlFor="ev-pct">Diskon (%)</Label><Input id="ev-pct" type="number" min={1} max={99} value={percent} onChange={(e) => setPercent(Number(e.target.value))} /></div>
          <div className="space-y-1.5"><Label htmlFor="ev-start">Mulai (WIB)</Label><Input id="ev-start" type="datetime-local" value={starts} onChange={(e) => setStarts(e.target.value)} /></div>
          <div className="space-y-1.5"><Label htmlFor="ev-end">Selesai (WIB)</Label><Input id="ev-end" type="datetime-local" value={ends} onChange={(e) => setEnds(e.target.value)} /></div>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5"><Label htmlFor="ev-maxcut">Potongan maksimal per transaksi (Rp)</Label><Input id="ev-maxcut" type="number" min={0} placeholder="Kosong = tanpa batas" value={maxCut} onChange={(e) => setMaxCut(e.target.value)} /></div>
          <div className="space-y-1.5"><Label htmlFor="ev-maxtx">Maks. transaksi diskon per akun</Label><Input id="ev-maxtx" type="number" min={0} placeholder="Kosong = tanpa batas" value={maxTx} onChange={(e) => setMaxTx(e.target.value)} /></div>
        </div>
        <div className="flex items-center justify-between rounded-xl bg-muted/50 p-3">
          <div><p className="text-sm font-bold">Event aktif</p><p className="text-[11px] text-muted-foreground">Matikan untuk membatalkan diskon sepenuhnya.</p></div>
          <Switch checked={enabled} onCheckedChange={setEnabled} aria-label="Event aktif" />
        </div>
        <p className="text-[11px] text-muted-foreground">Contoh harga: Rp 25.000 → Rp {eventPrice(25000, percent, maxCut ? Number(maxCut) : null).toLocaleString("id-ID")}; Rp 499.900 → Rp {eventPrice(499900, percent, maxCut ? Number(maxCut) : null).toLocaleString("id-ID")}. Voucher spin Lucky Royale tetap maksimal 50%; diskon event tidak ditumpuk dengan diskon lain.</p>
        <div className="flex gap-2">
          <Button onClick={save} disabled={saving || !row} className="min-h-11 flex-1"><Save className="mr-1.5 h-4 w-4" />{saving ? "Menyimpan…" : "Simpan event"}</Button>
          <Button variant="outline" onClick={load} className="min-h-11" aria-label="Muat ulang"><RefreshCw className="h-4 w-4" /></Button>
        </div>
      </div>

      <AdminNewYearMonitor />

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-4">
          <p className="mb-2 text-xs font-black uppercase tracking-wider text-emerald-600">✅ Ikut diskon</p>
          <ul className="list-disc space-y-1 pl-4 text-[12px] text-muted-foreground">{COVERED.map((t) => <li key={t}>{t}</li>)}</ul>
        </div>
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/5 p-4">
          <p className="mb-2 text-xs font-black uppercase tracking-wider text-rose-600">⛔ Tidak ikut diskon</p>
          <ul className="list-disc space-y-1 pl-4 text-[12px] text-muted-foreground">{NOT_COVERED.map((t) => <li key={t}>{t}</li>)}</ul>
        </div>
      </div>
    </div>
  );
}
