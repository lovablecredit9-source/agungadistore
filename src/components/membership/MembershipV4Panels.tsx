import { useState } from "react";
import { Copy, Flame, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import PremiumBadge from "@/components/PremiumBadge";
import { STORE_NAMES, type MembershipConfig, type MembershipState, type StoreTier } from "@/hooks/useStoreMembership";
import { TIER_LOOK } from "@/lib/memberTier";
import { benefitCategories, exclusiveHistory, perkLeft, PRIORITY_LABEL, TIERS, type HistoryKind } from "./memberV4";

const icons: Record<StoreTier, string> = { premium: "👑", plus: "💎", plusplus: "🔱" };
const wib = (iso: string | null | undefined) => iso && !Number.isNaN(Date.parse(iso)) ? new Date(iso).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) + " WIB" : "—";
const gb = (mb: number) => (mb >= 1024 ? `${+(mb / 1024).toFixed(1)} GB` : `${mb} MB`);
const rp = (n: number) => "Rp" + Number(n || 0).toLocaleString("id-ID");

/** Nama akun dengan tampilan sesuai tier. Efek hanya hiasan; username login tidak berubah. */
export function MemberName({ name, tier, effect = true, className = "" }: { name: string; tier: StoreTier | "none"; effect?: boolean; className?: string }) {
  if (tier === "none" || !effect) return <span className={className}>{name}</span>;
  const fx = tier === "plusplus" ? "member-fire-green" : tier === "plus" ? "member-text-glow-red" : "";
  return <span data-member-name={tier} className={`inline-flex min-w-0 items-center font-black ${fx} ${className}`}><span className={`min-w-0 truncate bg-clip-text text-transparent ${TIER_LOOK[tier].name}`}>{name}</span>{tier === "plusplus" && <Flame aria-hidden className="ml-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />}</span>;
}

/** Perbandingan tiga tier per kategori (dari pengaturan server). */
export function BenefitCategories({ configs }: { configs: Record<StoreTier, MembershipConfig> }) {
  const cats = benefitCategories(configs);
  const [open, setOpen] = useState(cats[0]?.title ?? "");
  return (
    <section aria-label="Manfaat per kategori" className="min-w-0 max-w-full rounded-2xl border bg-card p-3">
      <h3 className="text-sm font-black">Manfaat per kategori</h3>
      <div className="mt-2 flex flex-wrap gap-1.5" role="tablist" aria-label="Kategori manfaat">
        {cats.map((c) => <button key={c.title} type="button" role="tab" aria-selected={open === c.title} onClick={() => setOpen(c.title)} className={`min-h-9 rounded-full border px-3 text-[11px] font-bold ${open === c.title ? "border-primary bg-primary/15 text-primary" : "bg-background/60 text-muted-foreground"}`}>{c.title}</button>)}
      </div>
      {cats.filter((c) => c.title === open).map((c) => (
        <div key={c.title} role="tabpanel" className="mt-3 space-y-2">
          {c.rows.map((r) => (
            <div key={r.label} className="rounded-xl border p-2.5">
              <p className="text-xs font-bold">{r.label}</p>
              <dl className="mt-1.5 grid grid-cols-3 gap-2">
                {TIERS.map((t) => <div key={t} className="min-w-0"><dt className="truncate text-[10px] text-muted-foreground">{icons[t]} {STORE_NAMES[t]}</dt><dd className={`mt-0.5 break-words text-[11px] font-bold leading-snug ${r.values[t] === "—" ? "text-muted-foreground" : ""}`}>{r.values[t]}</dd></div>)}
              </dl>
            </div>
          ))}
        </div>
      ))}
      <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">Bonus harian dan bulanan masuk otomatis, sekali per akun per periode. Bila diskon Membership bertemu diskon event atau voucher, potongan terbesar yang dipakai. Produk toko milik admin hanya didiskon jika dipilih admin.</p>
    </section>
  );
}

interface MyProps { tier: StoreTier | "none"; config: MembershipConfig; state: MembershipState | undefined; username?: string; onEffect: (off: boolean) => void; effectBusy: boolean; onCopy: (code: string) => void }
/** Status manfaat akun: bonus otomatis, kuota, akses, dan pengaturan efek nama. */
export function MyMemberPanel({ tier, config, state, username, onEffect, effectBusy, onCopy }: MyProps) {
  const v4 = state?.v4;
  if (tier === "none" || !v4) return null;
  const skip = perkLeft(state, "skip_quest"); const luck = perkLeft(state, "luck_x8");
  const lastFp = v4.grants.find((g) => g.kind === "firepass");
  const stats: [string, string][] = [
    ["Bonus harian hari ini", v4.today_done ? "✅ Sudah masuk" : config.auto_daily_enabled ? "Diproses otomatis" : "Nonaktif"],
    ["Periode manfaat", v4.period ? `${wib(v4.period.start)} → ${wib(v4.period.end)}` : "—"],
    ...(config.m_skip_quests > 0 ? [["Sisa Skip Quest", `${skip} kali`] as [string, string]] : []),
    ...(config.m_luck_x8 > 0 ? [["Kupon Server Luck x8", `${luck} kupon`] as [string, string]] : []),
    ...(config.m_protectors > 0 ? [["Streak Protector dimiliki", `${v4.streak?.protectors ?? 0}`] as [string, string]] : []),
    ...(config.m_anon_days > 0 ? [["Anon Chat Premium aktif sampai", wib(v4.anon_until)] as [string, string]] : []),
    ...(config.firepass_access ? [["Fire Pass", lastFp ? `${lastFp.summary.replace(/^Fire Pass [^:]+: /, "")} · ${wib(lastFp.created_at)}` : "Aktif saat kamu membuka Fire Pass"] as [string, string]] : []),
    ...(v4.deposit_bonus ? [["Bonus deposit bulan ini", `${rp(v4.deposit_bonus.used_month)} diterima · ${v4.deposit_bonus.pct}% per deposit${v4.deposit_bonus.max_month > 0 ? ` · maks. ${rp(v4.deposit_bonus.max_month)}/bulan` : " · tanpa batas"}`] as [string, string]] : []),
    ["Layanan bantuan", PRIORITY_LABEL[tier]],
  ];
  return (
    <section aria-label="Status manfaat" className="rounded-2xl border bg-card p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-black">Status manfaat otomatis</h3>
        <span className="flex items-center gap-1.5 text-xs"><MemberName name={username || "Nama kamu"} tier={tier} effect={!v4.effect_off} /><PremiumBadge tier={tier} size="xs" effect={!v4.effect_off} /></span>
      </div>
      <dl className="mt-2 grid gap-2 sm:grid-cols-2">{stats.map(([k, v]) => <div key={k} className="rounded-xl border p-2.5"><dt className="text-[10px] text-muted-foreground">{k}</dt><dd className="mt-0.5 text-xs font-bold leading-snug">{v}</dd></div>)}</dl>
      {v4.anon_vouchers.length > 0 && <div className="mt-3"><h4 className="text-xs font-bold">Voucher Anon Chat</h4>{v4.anon_vouchers.map((a) => <div key={a.code} className="mt-1.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border p-2.5"><span className="min-w-0 break-all font-mono text-xs">{a.code} · {a.days} hari · {a.used_count >= a.max_uses ? "digunakan" : `berlaku sampai ${wib(a.expires_at)}`}</span><Button variant="outline" size="sm" className="min-h-9 gap-1 text-[11px]" disabled={a.used_count >= a.max_uses} onClick={() => onCopy(a.code)}><Copy className="h-3 w-3" /> Salin</Button></div>)}<p className="mt-1 text-[11px] text-muted-foreground">Pakai di Anon Chat → Premium → Tukar voucher, atau berikan ke teman.</p></div>}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-muted/50 p-2.5">
        <p className="min-w-0 flex-1 text-xs"><Sparkles className="mr-1 inline h-3.5 w-3.5 text-primary" />Efek nama & badge: <b>{v4.effect_off ? "nonaktif" : "aktif"}</b>. Username login tidak berubah.</p>
        <Button variant="outline" size="sm" className="min-h-10 text-xs" disabled={effectBusy} onClick={() => onEffect(!v4.effect_off)}>{v4.effect_off ? "Aktifkan Efek" : "Nonaktifkan Efek"}</Button>
      </div>
    </section>
  );
}

/** Membership → Bonus Storage: kapasitas, status, tanggal aktivasi & berakhir, riwayat. */
export function StorageBonusPanel({ state }: { state: MembershipState | undefined }) {
  if (!state) return null;
  const mb = state.storage_bonus_mb || 0; const p = state.v4?.period;
  const hist = (state.v4?.grants || []).filter((g) => Number(g.items?.storage_mb) > 0);
  const owned = state.storage_items.filter((s) => /^(NY2027|BOX|MEMBER)/.test(s.voucher_code));
  return (
    <section aria-label="Bonus Storage" className="rounded-2xl border bg-card p-3">
      <h3 className="text-sm font-black">Bonus Storage</h3>
      <dl className="mt-2 grid grid-cols-2 gap-2">
        <div className="rounded-xl border p-2.5"><dt className="text-[10px] text-muted-foreground">Kapasitas bonus Membership</dt><dd className="mt-0.5 text-sm font-black">{mb > 0 ? gb(mb) : "—"}</dd></div>
        <div className="rounded-xl border p-2.5"><dt className="text-[10px] text-muted-foreground">Status</dt><dd className="mt-0.5 text-sm font-black">{mb > 0 ? "🟢 Aktif" : "Tidak aktif"}</dd></div>
        <div className="rounded-xl border p-2.5"><dt className="text-[10px] text-muted-foreground">Aktif sejak</dt><dd className="mt-0.5 text-xs font-bold">{mb > 0 ? wib(p?.since) : "—"}</dd></div>
        <div className="rounded-xl border p-2.5"><dt className="text-[10px] text-muted-foreground">Berakhir</dt><dd className="mt-0.5 text-xs font-bold">{mb > 0 ? wib(p?.until) : "—"}</dd></div>
      </dl>
      <h4 className="mt-3 text-xs font-bold">Riwayat bonus storage</h4>
      {!hist.length && !owned.length && <p className="mt-1 text-xs text-muted-foreground">Belum ada bonus storage tercatat.</p>}
      {hist.map((g, i) => <p key={i} className="mt-1.5 text-xs leading-relaxed">{gb(Number(g.items.storage_mb))} · {g.kind === "event" ? "Event Tahun Baru" : "Bonus periode"} · {wib(g.created_at)}</p>)}
      {owned.map((s) => <p key={s.voucher_code} className="mt-1.5 text-xs leading-relaxed">{gb(s.storage_mb)} · {s.voucher_code} · sampai {wib(s.expires_at)}</p>)}
      <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">Kuota mengikuti akun saldo, jadi sama di semua perangkat. Saat bonus berakhir, lagu kamu tidak dihapus; upload baru saja yang ditahan sampai kuota cukup lagi.</p>
    </section>
  );
}

const FILTERS: ("Semua" | HistoryKind)[] = ["Semua", "Pembelian", "Diskon", "Voucher", "Bonus harian", "Bonus bulanan", "Fire Pass", "Bonus deposit", "Pemakaian", "Event", "Klaim"];
/** Membership → Riwayat Eksklusif (data server). */
export function ExclusiveHistory({ state }: { state: MembershipState | undefined }) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("Semua");
  const [limit, setLimit] = useState(15);
  const all = exclusiveHistory(state);
  const rows = all.filter((r) => filter === "Semua" || r.kind === filter);
  const used = FILTERS.filter((f) => f === "Semua" || all.some((r) => r.kind === f));
  return (
    <section aria-label="Riwayat Eksklusif" className="rounded-2xl border bg-card p-3">
      <h3 className="text-sm font-black">Riwayat Eksklusif</h3>
      <div className="mt-2 flex flex-wrap gap-1.5">{used.map((f) => <button key={f} type="button" aria-pressed={filter === f} onClick={() => { setFilter(f); setLimit(15); }} className={`min-h-9 rounded-full border px-3 text-[11px] font-bold ${filter === f ? "border-primary bg-primary/15 text-primary" : "bg-background/60 text-muted-foreground"}`}>{f}</button>)}</div>
      {!rows.length && <p className="mt-3 text-xs text-muted-foreground">Belum ada riwayat.</p>}
      <ul className="mt-2 space-y-1.5">{rows.slice(0, limit).map((r, i) => <li key={i} className="rounded-xl border p-2.5"><p className="text-[10px] font-bold uppercase tracking-wide text-primary">{r.kind}</p><p className="mt-0.5 break-words text-xs leading-relaxed">{r.text}</p><p className="mt-0.5 text-[10px] text-muted-foreground">{wib(r.at)}</p></li>)}</ul>
      {rows.length > limit && <Button variant="outline" className="mt-2 min-h-10 w-full text-xs" onClick={() => setLimit(limit + 15)}>Tampilkan lagi ({rows.length - limit})</Button>}
    </section>
  );
}
