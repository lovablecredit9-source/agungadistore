import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Check, Crown, Gift, HardDrive, Loader2, Ticket, Timer } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useDiscountEvent } from "@/hooks/useDiscountEvent";
import { countdownParts, eventPhase, pad2 } from "@/lib/discountEvent";
import { getRoyaleVisitorId } from "@/components/royale/useRoyaleWallet";
import { claimStatus, type NewYearState, type NyKind } from "@/lib/newYearEvent";

const rp = (n: number) => "Rp" + Number(n || 0).toLocaleString("id-ID");
const wib = (iso: string) => new Date(iso).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) + " WIB";
const dayLabel = (iso: string) => new Date(iso).toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "long", year: "numeric" });

/** Halaman Event Tahun Baru 2027: jadwal diskon harian + tiga hadiah klaim. Semua klaim diputuskan server. */
export default function NewYearEvent() {
  const visitorId = useMemo(getRoyaleVisitorId, []);
  const { toast } = useToast();
  const qc = useQueryClient();
  const { rows, event, phase, now } = useDiscountEvent();
  const days = rows.filter((r) => r.id.startsWith("new-year-2027"));

  const publicCfg = useQuery({ queryKey: ["ny-config"], queryFn: async () => {
    const { data, error } = await supabase.rpc("new_year_config");
    if (error) throw error;
    return data as unknown as NewYearState["config"];
  } });
  const state = useQuery({ queryKey: ["ny-state", visitorId], enabled: !!visitorId, refetchInterval: 30_000, queryFn: async () => {
    const { data, error } = await supabase.functions.invoke("purchase-store-premium", { body: { action: "event_state", visitorId } });
    if (error || data?.error) throw new Error(data?.error || "Status event belum bisa dimuat");
    return data as NewYearState;
  } });
  const claim = useMutation({ mutationFn: async (kind: NyKind) => {
    const { data, error } = await supabase.functions.invoke("purchase-store-premium", { body: { action: "event_claim", visitorId, eventKind: kind } });
    if (error || data?.error) throw new Error(data?.error || "Klaim belum berhasil");
    if (!data?.claim?.ok) throw new Error(data?.claim?.error || "Klaim belum berhasil");
    return data as NewYearState & { claim: { summary: string } };
  }, onSuccess: (data) => {
    qc.setQueryData(["ny-state", visitorId], data);
    toast({ title: "🎉 Berhasil diklaim", description: data.claim.summary });
    window.dispatchEvent(new Event("refresh-store-premium")); window.dispatchEvent(new Event("music-storage-updated")); window.dispatchEvent(new Event("game-credits-updated"));
  }, onError: (e: Error) => { toast({ title: "Belum bisa diklaim", description: e.message, variant: "destructive" }); void qc.invalidateQueries({ queryKey: ["ny-state", visitorId] }); } });

  const cfg = state.data?.config ?? publicCfg.data;
  const target = event ? Date.parse(phase === "active" ? event.ends_at : event.starts_at) : now;
  const c = countdownParts(target, now);
  const slotsLeft = cfg && state.data ? Math.max(0, cfg.free_plus_slots - state.data.free_taken) : null;

  const rewards: { kind: NyKind; icon: JSX.Element; title: string; desc: string; cta: string }[] = cfg ? [
    { kind: "voucher", icon: <Ticket className="h-5 w-5" />, title: `Voucher Tahun Baru ${rp(cfg.voucher_amount)}`, desc: `Masuk otomatis ke Voucher Saya pada 1 Januari. Sekali pakai, berlaku ${cfg.voucher_valid_days} hari${cfg.voucher_min_purchase ? `, min. belanja ${rp(cfg.voucher_min_purchase)}` : ""}.`, cta: "Ambil voucher" },
    { kind: "storage", icon: <HardDrive className="h-5 w-5" />, title: `Bonus Storage Musik ${Math.round(cfg.storage_mb / 1024)} GB`, desc: `Berlaku ${cfg.storage_days} hari sejak diklaim, di semua perangkat. Storage lama dan lagu kamu tidak dihapus.`, cta: `🎁 KLAIM BONUS STORAGE ${Math.round(cfg.storage_mb / 1024)} GB` },
    { kind: "free_plus", icon: <Crown className="h-5 w-5" />, title: "Free Membership+ New Year", desc: `Membership+ gratis ${cfg.free_plus_days} hari untuk ${cfg.free_plus_slots} akun pertama.${slotsLeft != null ? ` Sisa ${slotsLeft} dari ${cfg.free_plus_slots} slot.` : ""}`, cta: "🎁 KLAIM MEMBERSHIP+ GRATIS" },
  ] : [];

  return (
    <main className="min-h-dvh bg-background pb-24">
      <div className="mx-auto w-full max-w-3xl space-y-4 px-4 py-4">
        <Link to="/" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-muted-foreground"><ArrowLeft className="h-4 w-4" /> Beranda</Link>

        <section aria-label="Event Tahun Baru 2027" className="relative overflow-hidden rounded-[26px] border border-amber-300/30 bg-gradient-to-br from-[#0b0620] via-[#1b0f3d] to-[#3b0a45] p-5 text-white shadow-[0_18px_60px_-18px_rgba(251,191,36,0.55)]">
          <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-amber-200/90">Agung Adi Store</p>
          <h1 className="mt-1 bg-gradient-to-r from-amber-200 via-white to-pink-200 bg-clip-text text-2xl font-black leading-tight text-transparent">🎆 New Year Sale 2027</h1>
          <p className="mt-1 text-xs leading-relaxed text-white/80" role="status">
            {!event || phase === "off" ? "Event sedang dimatikan admin." : phase === "active" ? `Diskon ${event.percent}% sedang aktif dan dipotong otomatis saat bayar.` : phase === "upcoming" ? `Diskon ${event.percent}% dimulai ${wib(event.starts_at)}.` : "Event sudah berakhir. Terima kasih sudah ikut merayakan!"}
          </p>
          {event && (phase === "active" || phase === "upcoming") && (
            <>
              <p className="mt-4 flex items-center gap-1.5 text-[11px] font-semibold text-amber-100"><Timer className="h-3.5 w-3.5" />{phase === "active" ? "Diskon hari ini berakhir dalam" : "Dimulai dalam"}</p>
              <div className="mt-2 grid grid-cols-4 gap-2" role="timer" aria-live="off">
                {[[c.days, "Hari"], [c.hours, "Jam"], [c.minutes, "Menit"], [c.seconds, "Detik"]].map(([v, l]) => (
                  <div key={l as string} className="rounded-2xl border border-white/15 bg-white/10 py-2.5 text-center backdrop-blur-md">
                    <span className="block font-orbitron text-2xl font-black tabular-nums leading-none">{pad2(v as number)}</span>
                    <span className="mt-1 block text-[9px] font-bold uppercase tracking-[0.18em] text-amber-200/90">{l}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>

        <section aria-label="Jadwal diskon harian" className="space-y-2">
          <h2 className="text-sm font-black">Diskon harian (WIB)</h2>
          <div className="grid gap-2 sm:grid-cols-3">
            {days.map((d) => { const ph = eventPhase(d, now); return (
              <div key={d.id} className={`rounded-2xl border p-3 ${ph === "active" ? "border-primary bg-primary/10" : "bg-card"}`}>
                <p className="text-xs font-bold text-muted-foreground">{dayLabel(d.starts_at)}</p>
                <p className="mt-1 text-3xl font-black">{d.percent}%</p>
                <p className="mt-1 text-[11px] font-bold">{ph === "active" ? "🟢 Sedang aktif" : ph === "upcoming" ? "⏳ Akan datang" : "⚪ Selesai"}</p>
                {d.max_cut ? <p className="mt-1 text-[11px] text-muted-foreground">Potongan maks. {rp(Number(d.max_cut))} per transaksi</p> : null}
              </div>
            ); })}
            {!days.length && <p className="text-xs text-muted-foreground">Jadwal diskon belum tersedia.</p>}
          </div>
          <p className="text-[11px] leading-relaxed text-muted-foreground">Berlaku untuk Membership, Gems, Kredit, Koin Streak, Storage, Lucky Royale, Lucky Draw, Fire Pass, Anon Chat, Server Luck, dan layanan digital lain. Produk toko milik admin, deposit, dan transfer saldo tidak ikut. Bila bertemu diskon Membership atau voucher, potongan terbesar yang dipakai.</p>
        </section>

        <section aria-label="Hadiah Tahun Baru" className="space-y-2">
          <h2 className="text-sm font-black">Hadiah 1 Januari 2027</h2>
          {!visitorId && <div className="rounded-2xl border bg-card p-4 text-sm">Login akun saldo dulu untuk mengklaim hadiah. <Link to="/saldo" className="font-bold text-primary underline">Login</Link></div>}
          {visitorId && state.isError && <p role="alert" className="text-xs text-destructive">Status hadiah belum bisa dimuat. <button className="underline" onClick={() => state.refetch()}>Coba lagi</button></p>}
          {rewards.map((r) => { const st = claimStatus(r.kind, state.data ?? null, !!visitorId); return (
            <div key={r.kind} className="rounded-2xl border bg-card p-4">
              <div className="flex items-start gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary">{r.icon}</span>
                <div className="min-w-0 flex-1"><h3 className="text-sm font-black">{r.title}</h3><p className="mt-1 text-xs leading-relaxed text-muted-foreground">{r.desc}</p></div>
              </div>
              {st.claimed
                ? <p className="mt-3 flex items-center gap-1.5 rounded-xl bg-emerald-500/10 p-2.5 text-xs font-bold text-emerald-600 dark:text-emerald-400"><Check className="h-4 w-4" /> {st.label}</p>
                : <Button className="mt-3 min-h-11 w-full text-xs font-black" disabled={!st.canClaim || claim.isPending} onClick={() => claim.mutate(r.kind)}>
                    {claim.isPending && claim.variables === r.kind ? <Loader2 className="h-4 w-4 animate-spin" /> : st.canClaim ? r.cta : st.label}
                  </Button>}
            </div>
          ); })}
        </section>

        {visitorId && (
          <section aria-label="Riwayat klaim" className="rounded-2xl border bg-card p-4">
            <h2 className="text-sm font-black">Riwayat klaim saya</h2>
            {!state.data?.claims.length && <p className="mt-2 text-xs text-muted-foreground">Belum ada hadiah yang diklaim.</p>}
            {state.data?.claims.map((h) => <p key={h.kind} className="mt-2 text-xs leading-relaxed"><Gift className="mr-1 inline h-3.5 w-3.5 text-primary" />{h.summary}{h.items?.voucher ? ` · kode ${h.items.voucher}` : ""} · {wib(h.at)}</p>)}
            <h3 className="mt-4 text-xs font-black">Penerima Membership+ gratis</h3>
            {!state.data?.winners.length && <p className="mt-1 text-xs text-muted-foreground">Belum ada penerima.</p>}
            <ol className="mt-1 space-y-1">{state.data?.winners.map((w) => <li key={w.slot} className="text-xs">#{w.slot} · {w.name} · {wib(w.at)}</li>)}</ol>
          </section>
        )}
      </div>
    </main>
  );
}
