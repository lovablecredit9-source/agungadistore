import { PartyPopper, Sparkles, Timer } from "lucide-react";
import { Link } from "react-router-dom";
import { useDiscountEvent } from "@/hooks/useDiscountEvent";
import { countdownParts, formatWib, pad2 } from "@/lib/discountEvent";

const FIREWORKS = [
  { left: "8%", top: "22%", delay: "0s", color: "#fbbf24" },
  { left: "28%", top: "62%", delay: "0.7s", color: "#f472b6" },
  { left: "52%", top: "18%", delay: "1.3s", color: "#38bdf8" },
  { left: "74%", top: "58%", delay: "0.4s", color: "#a3e635" },
  { left: "90%", top: "24%", delay: "1s", color: "#fb7185" },
];

function Cell({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center rounded-2xl border border-white/15 bg-white/10 px-1 py-2.5 backdrop-blur-md">
      <span className="font-orbitron text-2xl font-black tabular-nums leading-none text-white drop-shadow sm:text-3xl" data-testid={`ny-${label}`}>{value}</span>
      <span className="mt-1 text-[9px] font-bold uppercase tracking-[0.18em] text-amber-200/90">{label}</span>
    </div>
  );
}

/** Kartu Beranda: hitung mundur Tahun Baru → saat 1 Januari 00:00 WIB berubah menjadi banner "DISKON 50% AKTIF". */
export default function NewYearCountdown({ onShop }: { onShop?: () => void }) {
  const { event, phase, now } = useDiscountEvent();
  if (!event || phase === "off" || phase === "ended") return null;

  const active = phase === "active";
  const target = Date.parse(active ? event.ends_at : event.starts_at);
  const c = countdownParts(target, now);

  return (
    <section
      aria-label={active ? "Diskon Tahun Baru aktif" : "Hitung mundur Tahun Baru"}
      className="relative mx-auto max-w-[1400px] overflow-hidden rounded-[26px] border border-amber-300/30 shadow-[0_18px_60px_-18px_rgba(251,191,36,0.55)]"
    >
      <div className="absolute inset-0 bg-gradient-to-br from-[#0b0620] via-[#1b0f3d] to-[#3b0a45]" />
      <div className="ny-glow absolute -left-10 -top-16 h-56 w-56 rounded-full bg-amber-400/30 blur-3xl" />
      <div className="ny-glow absolute -bottom-20 -right-10 h-64 w-64 rounded-full bg-fuchsia-500/30 blur-3xl" />
      {FIREWORKS.map((f, i) => (
        <span key={i} aria-hidden className="ny-burst absolute h-1.5 w-1.5 rounded-full" style={{ left: f.left, top: f.top, animationDelay: f.delay, color: f.color, background: f.color }} />
      ))}

      <div className="relative p-5 text-white sm:p-6">
        <div className="flex items-start gap-3">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-amber-300 to-orange-500 text-[#1b0f3d] shadow-lg">
            {active ? <Sparkles className="h-6 w-6" /> : <PartyPopper className="h-6 w-6" />}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-amber-200/90">{active ? "Event sedang berlangsung" : "Segera hadir"}</p>
            <h2 className="mt-0.5 bg-gradient-to-r from-amber-200 via-white to-pink-200 bg-clip-text text-xl font-black leading-tight tracking-tight text-transparent sm:text-2xl">
              {active ? `🎆 Diskon ${event.percent}% Tahun Baru Aktif!` : "🎉 Selamat Tahun Baru 2027"}
            </h2>
            <p className="mt-1 text-[12px] leading-snug text-white/80">
              {active
                ? "Semua pembelian di Lucky Royale, membership, Gem, kredit, bundel & layanan lain dipotong otomatis. Produk toko/admin tidak termasuk."
                : `Diskon ${event.percent}% aktif otomatis ${formatWib(event.starts_at)}. Tiga hari: 99% (1 Jan), 50% (2 Jan), 20% (3 Jan), plus hadiah klaim di halaman Event.`}
            </p>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-1.5 text-[11px] font-semibold text-amber-100">
          <Timer className="h-3.5 w-3.5" />
          {active ? "Berakhir dalam" : "Dimulai dalam"}
        </div>
        <div className="mt-2 flex items-stretch gap-2" role="timer" aria-live="off">
          <Cell value={pad2(c.days)} label="Hari" />
          <Cell value={pad2(c.hours)} label="Jam" />
          <Cell value={pad2(c.minutes)} label="Menit" />
          <Cell value={pad2(c.seconds)} label="Detik" />
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[10.5px] text-white/60">{active ? `Sampai ${formatWib(event.ends_at)}` : `Mulai ${formatWib(event.starts_at)}`}</p>
          <Link to="/event-tahun-baru" className="inline-flex min-h-11 items-center rounded-full border border-amber-200/50 bg-white/10 px-4 text-xs font-black text-amber-100 active:scale-95">
            🎁 Buka Event
          </Link>
          {onShop && (
            <button type="button" onClick={onShop} className="min-h-11 rounded-full bg-gradient-to-r from-amber-300 to-orange-400 px-4 text-xs font-black text-[#1b0f3d] shadow active:scale-95">
              {active ? "Belanja sekarang" : "Lihat promo"}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
