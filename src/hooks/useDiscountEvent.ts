import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { eventPhase, pickEvent, type DiscountEventRow, type EventPhase } from "@/lib/discountEvent";

/**
 * Jadwal diskon event yang diaktifkan admin + jam yang berdetak tiap detik. Dari beberapa jadwal (mis. tiga hari
 * Tahun Baru) dipilih yang sedang aktif, lalu yang berikutnya. Harga asli tetap dihitung server.
 */
export function useDiscountEvent() {
  const [rows, setRows] = useState<DiscountEventRow[]>([]);
  const [now, setNow] = useState(() => Date.now());
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      const { data } = await supabase
        .from("discount_events")
        .select("id, title, percent, starts_at, ends_at, enabled, max_cut")
        .eq("enabled", true)
        .order("starts_at", { ascending: true });
      if (!alive) return;
      setRows((data as DiscountEventRow[] | null) ?? []);
      setLoaded(true);
    };
    load();
    const refetch = setInterval(load, 60_000);
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => { alive = false; clearInterval(refetch); clearInterval(tick); };
  }, []);

  const event = pickEvent(rows, now);
  const phase: EventPhase = eventPhase(event, now);
  return { event, rows, phase, now, loaded, pct: phase === "active" && event ? event.percent : 0 };
}
