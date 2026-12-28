import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { eventPhase, type DiscountEventRow, type EventPhase } from "@/lib/discountEvent";

/** Event diskon terbaru yang diaktifkan admin + jam yang berdetak tiap detik. Harga asli tetap dihitung server. */
export function useDiscountEvent() {
  const [event, setEvent] = useState<DiscountEventRow | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      const { data } = await supabase
        .from("discount_events")
        .select("id, title, percent, starts_at, ends_at, enabled")
        .eq("enabled", true)
        .order("ends_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (!alive) return;
      setEvent((data as DiscountEventRow | null) ?? null);
      setLoaded(true);
    };
    load();
    const refetch = setInterval(load, 60_000);
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => { alive = false; clearInterval(refetch); clearInterval(tick); };
  }, []);

  const phase: EventPhase = eventPhase(event, now);
  return { event, phase, now, loaded, pct: phase === "active" && event ? event.percent : 0 };
}
