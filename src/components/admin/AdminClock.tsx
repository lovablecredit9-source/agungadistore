import { useEffect, useState } from "react";
import { Clock } from "lucide-react";

/** Jam live WIB untuk header admin (zona waktu tetap Asia/Jakarta supaya cocok dengan reset harian 00:00 WIB). */
export default function AdminClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  const time = now.toLocaleTimeString("id-ID", { hour12: false, timeZone: "Asia/Jakarta" }).replace(/\./g, ":");
  const date = now.toLocaleDateString("id-ID", { weekday: "short", day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Jakarta" });
  return (
    <div className="hidden items-center gap-2 rounded-full border border-border bg-muted/40 px-3 py-1.5 md:flex" aria-label="Jam server WIB" data-testid="admin-clock">
      <Clock className="h-4 w-4 text-primary" />
      <div className="leading-tight">
        <p className="font-orbitron text-sm font-black tabular-nums">{time} <span className="text-[9px] font-bold text-muted-foreground">WIB</span></p>
        <p className="text-[10px] text-muted-foreground">{date}</p>
      </div>
    </div>
  );
}
