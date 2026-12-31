import { useDiscountEvent } from "@/hooks/useDiscountEvent";
import { countdownParts, pad2 } from "@/lib/discountEvent";

/** Pita tipis di semua halaman saat diskon event berlangsung: "Diskon 50% Tahun Baru · berakhir HH:MM:SS". */
export default function EventDiscountStrip() {
  const { event, phase, now } = useDiscountEvent();
  if (!event || phase !== "active") return null;
  const c = countdownParts(Date.parse(event.ends_at), now);
  return (
    <div role="status" className="relative z-10 flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 bg-gradient-to-r from-amber-400 via-orange-400 to-pink-500 px-3 py-1.5 text-center text-[11px] font-black text-[#2a0f3a]">
      <span>🎆 DISKON {event.percent}% TAHUN BARU AKTIF</span>
      <span className="font-semibold">dipotong otomatis saat bayar{event.max_cut ? ` · maks. Rp ${Number(event.max_cut).toLocaleString("id-ID")}/transaksi` : ""} · kecuali produk admin · berakhir {c.days > 0 ? `${c.days}h ` : ""}{pad2(c.hours)}:{pad2(c.minutes)}:{pad2(c.seconds)}</span>
    </div>
  );
}
