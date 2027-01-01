import { useEffect, useState } from "react";
import { Ticket, ChevronRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";

export type WalletVoucher = { id: string; code: string; discount_amount: number | null; expires_at: string | null; used_count: number | null; max_uses: number | null; is_active: boolean | null };
export type VoucherGroup = "available" | "used" | "expired";

/** Kelompok voucher: sudah dipakai menang atas kedaluwarsa; nonaktif dianggap kedaluwarsa. */
export function voucherGroup(v: Pick<WalletVoucher, "expires_at" | "used_count" | "max_uses" | "is_active">, now = Date.now()): VoucherGroup {
  if ((v.used_count ?? 0) >= (v.max_uses ?? 1)) return "used";
  if (v.is_active === false || (v.expires_at && new Date(v.expires_at).getTime() <= now)) return "expired";
  return "available";
}

const LABEL: Record<VoucherGroup, string> = { available: "Tersedia", used: "Dipakai", expired: "Kedaluwarsa" };
const EMPTY: Record<VoucherGroup, string> = { available: "Belum ada voucher yang bisa dipakai.", used: "Belum ada voucher yang dipakai.", expired: "Tidak ada voucher kedaluwarsa." };
const date = (iso: string) => new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" });

/** Voucher milik akun di halaman Saldo: Tersedia / Dipakai / Kedaluwarsa, dibaca dari database. */
export default function WalletVouchers({ visitorId, formatPrice, onOpen }: { visitorId: string; formatPrice: (n: number) => string; onOpen: () => void }) {
  const [rows, setRows] = useState<WalletVoucher[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [group, setGroup] = useState<VoucherGroup>("available");

  useEffect(() => {
    let alive = true;
    setRows(null); setFailed(false);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- kolom voucher tidak lengkap di tipe bawaan
    (supabase as any).from("discount_vouchers").select("id, code, discount_amount, expires_at, used_count, max_uses, is_active")
      .eq("visitor_id", visitorId).order("created_at", { ascending: false }).limit(60)
      .then(({ data, error }: { data: WalletVoucher[] | null; error: unknown }) => { if (!alive) return; if (error) setFailed(true); else setRows(data || []); });
    return () => { alive = false; };
  }, [visitorId]);

  const list = (rows || []).filter((v) => voucherGroup(v) === group);
  const count = (g: VoucherGroup) => (rows || []).filter((v) => voucherGroup(v) === g).length;

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-1.5" role="tablist" aria-label="Kelompok voucher">
        {(Object.keys(LABEL) as VoucherGroup[]).map((g) => (
          <button key={g} type="button" role="tab" aria-selected={group === g} onClick={() => setGroup(g)}
            className={`min-h-10 rounded-xl border px-1 text-[11px] font-bold transition-colors ${group === g ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground"}`}>
            {LABEL[g]}{rows ? ` (${count(g)})` : ""}
          </button>
        ))}
      </div>
      {failed ? <p role="alert" className="rounded-2xl bg-destructive/10 p-3 text-center text-xs font-semibold text-destructive">Voucher belum bisa dimuat. Coba lagi nanti.</p>
        : rows === null ? <div className="space-y-2">{[0, 1].map((i) => <Skeleton key={i} className="h-14 w-full rounded-2xl" />)}</div>
        : list.length === 0 ? <p className="rounded-2xl bg-muted/40 p-4 text-center text-xs text-muted-foreground">{EMPTY[group]}</p>
        : (
          <ul className="space-y-2">
            {list.slice(0, 8).map((v) => (
              <li key={v.id} className={`flex items-center gap-3 rounded-2xl border p-3 ${group === "available" ? "border-dashed border-primary/40 bg-primary/5" : "border-border bg-muted/30 opacity-70"}`}>
                <Ticket className={`h-5 w-5 shrink-0 ${group === "available" ? "text-primary" : "text-muted-foreground"}`} aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-foreground">{v.discount_amount ? `${formatPrice(v.discount_amount)} OFF` : "Voucher"}</p>
                  <p className="truncate font-mono text-[11px] text-muted-foreground">{v.code}</p>
                </div>
                {v.expires_at && <p className="shrink-0 text-right text-[10px] text-muted-foreground">{group === "expired" ? "Berakhir" : "Berlaku s/d"}<br />{date(v.expires_at)}</p>}
              </li>
            ))}
          </ul>
        )}
      <button type="button" onClick={onOpen} className="inline-flex min-h-11 w-full items-center justify-center gap-1 rounded-2xl border border-border text-xs font-semibold text-primary hover:bg-primary/5">
        Buka halaman Voucher <ChevronRight className="h-4 w-4" aria-hidden />
      </button>
    </div>
  );
}
