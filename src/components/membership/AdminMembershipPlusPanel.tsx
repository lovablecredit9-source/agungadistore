import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { AlertTriangle, Gem, Loader2, Save } from "lucide-react";
import type { PlusConfig } from "@/hooks/useStorePlus";
import { formatRp, tierPriceWarnings } from "./plusBenefits";

type BoolKey = { [K in keyof PlusConfig]: PlusConfig[K] extends boolean ? K : never }[keyof PlusConfig];
type NumKey = Exclude<keyof PlusConfig, BoolKey>;

const ROWS: { toggle?: BoolKey; label: string; hint: string; nums: { key: NumKey; label: string; suffix: string }[] }[] = [
  { toggle: "discount_enabled", label: "💰 Diskon produk toko", hint: "Hanya produk yang ditandai di daftar bawah. Tidak berlaku pada harga Flash Sale.", nums: [{ key: "discount_pct", label: "Diskon", suffix: "%" }, { key: "discount_max", label: "Maks potongan", suffix: "Rp" }, { key: "discount_min_purchase", label: "Min belanja", suffix: "Rp" }] },
  { toggle: "discount_stack_voucher", label: "➕ Boleh digabung dengan voucher", hint: "OFF: yang terbesar antara diskon Membership+ dan voucher yang dipakai; voucher yang kalah tidak hangus.", nums: [] },
  { toggle: "vouchers_enabled", label: "🎟️ Voucher eksklusif bulanan", hint: "Diklaim 1x per bulan, satu voucher per transaksi", nums: [{ key: "voucher_count", label: "Jumlah", suffix: "voucher" }, { key: "voucher_amount", label: "Nominal", suffix: "Rp" }, { key: "voucher_min_purchase", label: "Min belanja", suffix: "Rp" }, { key: "voucher_valid_days", label: "Berlaku", suffix: "hari" }] },
  { label: "⚡ Flash Sale lebih awal", hint: "Untuk Flash Sale bermode early access (Premium Toko memakai pengaturannya sendiri)", nums: [{ key: "flash_early_minutes", label: "Lebih awal", suffix: "menit" }] },
  { toggle: "chat_priority", label: "💬 Chat prioritas tertinggi", hint: "Tiket Membership+ otomatis berprioritas Darurat dan berlabel 💎", nums: [] },
  { toggle: "weekly_enabled", label: "🎮 Bonus Kredit Game mingguan", hint: "1x per minggu (Senin)", nums: [{ key: "weekly_credits", label: "Kredit", suffix: "kredit" }] },
  { toggle: "monthly_enabled", label: "💎 Bonus bulanan", hint: "1x per bulan kalender", nums: [{ key: "monthly_gems", label: "Gems", suffix: "gems" }, { key: "monthly_credits", label: "Kredit", suffix: "kredit" }] },
  { toggle: "giftbox_enabled", label: "🎁 Gift Box bulanan", hint: "Isi tetap (bukan undian). Isi 0 = tidak diberikan.", nums: [{ key: "giftbox_credits", label: "Kredit", suffix: "kredit" }, { key: "giftbox_gems", label: "Gems", suffix: "gems" }, { key: "giftbox_storage_mb", label: "Storage Musik", suffix: "MB" }, { key: "giftbox_voucher_amount", label: "Voucher toko", suffix: "Rp" }] },
  { toggle: "gift_enabled", label: "🎁 Gift Membership", hint: "Pengguna boleh membelikan Membership+ untuk akun lain", nums: [] },
];

const CLAIM_LABEL: Record<string, string> = { plus_weekly: "Bonus mingguan", plus_monthly: "Bonus bulanan", plus_vouchers: "Voucher eksklusif", plus_giftbox: "Gift Box" };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = Record<string, any>;

/** Pengelolaan Membership+: pengaturan manfaat, produk yang ikut diskon, pendapatan, hadiah dan riwayat klaim. */
export default function AdminMembershipPlusPanel({ plans, history, nameMap }: { plans: Row[]; history: Row[]; nameMap: Record<string, { username: string }> }) {
  const { toast } = useToast();
  const [cfg, setCfg] = useState<PlusConfig | null>(null);
  const [saving, setSaving] = useState(false);
  const [products, setProducts] = useState<Row[]>([]);
  const [claims, setClaims] = useState<Row[]>([]);
  const [busyProduct, setBusyProduct] = useState<string | null>(null);

  const load = useCallback(async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data } = await (supabase.rpc as any)("get_store_plus_config");
    if (data) setCfg(data as PlusConfig);
    const { data: p } = await supabase.from("products").select("id, title, price, plus_discount_eligible").order("title").limit(500);
    setProducts((p as Row[]) ?? []);
    const { data: c } = await supabase.from("store_premium_voucher_claims").select("id, user_balance_id, claim_type, reward_summary, created_at").like("claim_type", "plus_%").order("created_at", { ascending: false }).limit(60);
    setClaims((c as Row[]) ?? []);
  }, []);
  useEffect(() => { void load(); }, [load]);

  const save = async () => {
    if (!cfg) return;
    setSaving(true);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (supabase.rpc as any)("admin_set_store_plus_config", { p_config: cfg });
    setSaving(false);
    if (error) return toast({ title: "Gagal menyimpan", description: error.message, variant: "destructive" });
    setCfg(data as PlusConfig);
    window.dispatchEvent(new Event("refresh-store-premium"));
    toast({ title: "✅ Pengaturan Membership+ disimpan", description: "Perubahan tercatat di log tindakan admin." });
  };

  const toggleProduct = async (id: string, on: boolean) => {
    setBusyProduct(id);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase.rpc as any)("admin_set_product_plus_eligible", { p_product_id: id, p_on: on });
    setBusyProduct(null);
    if (error) return toast({ title: "Gagal", description: error.message, variant: "destructive" });
    setProducts((list) => list.map((x) => (x.id === id ? { ...x, plus_discount_eligible: on } : x)));
  };

  const stats = useMemo(() => {
    const now = Date.now();
    const sum = (tier: string) => history.filter((h) => (h.tier || "premium") === tier).reduce((a, h) => a + (Number(h.price_paid) || 0), 0);
    const activeKeys = (tier: string) => new Set(history.filter((h) => (h.tier || "premium") === tier && h.is_active && new Date(h.expires_at).getTime() > now).map((h) => h.user_balance_id || h.visitor_id)).size;
    return { plusRevenue: sum("plus"), premiumRevenue: sum("premium"), plusActive: activeKeys("plus"), premiumActive: activeKeys("premium"), gifts: history.filter((h) => h.gifted_by_name) };
  }, [history]);
  const warnings = tierPriceWarnings(plans as never);

  if (!cfg) return <Loader2 className="mx-auto my-6 h-5 w-5 animate-spin text-muted-foreground" />;

  return (
    <div className="space-y-3">
      {warnings.length > 0 && (
        <div className="rounded-xl border border-amber-500/50 bg-amber-500/10 p-3 text-[11px]">
          <p className="flex items-center gap-1.5 font-black text-amber-700 dark:text-amber-400"><AlertTriangle className="h-4 w-4" /> Urutan harga perlu diperiksa</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-4">{warnings.map((w) => <li key={w}>{w}</li>)}</ul>
          <p className="mt-1 text-muted-foreground">Harga tidak diubah otomatis. Ubah lewat tab Paket bila perlu.</p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {[["Pendapatan Membership+", formatRp(stats.plusRevenue)], ["Pendapatan Premium Toko", formatRp(stats.premiumRevenue)], ["Member Membership+ aktif", String(stats.plusActive)], ["Member Premium aktif", String(stats.premiumActive)]].map(([k, v]) => (
          <div key={k} className="rounded-xl border bg-card p-2.5"><p className="text-[10px] text-muted-foreground">{k}</p><p className="text-sm font-black">{v}</p></div>
        ))}
      </div>

      <Card className="border-violet-500/30"><CardContent className="space-y-2 p-4">
        <p className="flex items-center gap-2 text-sm font-black"><Gem className="h-4 w-4 text-violet-500" /> Pengaturan Manfaat Membership+</p>
        <p className="text-[11px] text-muted-foreground">Manfaat yang OFF tidak diterapkan server dan tampil dicoret di halaman pengguna.</p>
        {ROWS.map((r) => (
          <div key={r.label} className="rounded-xl border bg-card p-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0"><p className="text-xs font-bold">{r.label}</p><p className="text-[10px] text-muted-foreground">{r.hint}</p></div>
              {r.toggle && <Switch checked={!!cfg[r.toggle]} onCheckedChange={(c) => setCfg({ ...cfg, [r.toggle!]: c })} aria-label={r.label} />}
            </div>
            {r.nums.length > 0 && (
              <div className="mt-2 grid grid-cols-2 gap-2">
                {r.nums.map((n) => (
                  <label key={n.key} className="text-[10px] text-muted-foreground">{n.label} ({n.suffix})
                    <Input type="number" min={0} value={cfg[n.key]} onChange={(e) => setCfg({ ...cfg, [n.key]: Math.max(0, Math.floor(Number(e.target.value) || 0)) })} className="mt-0.5 h-8 text-xs" />
                  </label>
                ))}
              </div>
            )}
          </div>
        ))}
        <Button onClick={save} disabled={saving} className="w-full">{saving ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Save className="mr-1 h-4 w-4" />} Simpan Pengaturan</Button>
      </CardContent></Card>

      <Card><CardContent className="space-y-2 p-4">
        <p className="text-sm font-black">Produk yang ikut diskon Membership+</p>
        <p className="text-[11px] text-muted-foreground">Hanya produk toko resmi di daftar ini. Produk seller tidak pernah terkena diskon ini. {products.filter((p) => p.plus_discount_eligible).length} dari {products.length} produk aktif.</p>
        <div className="max-h-72 space-y-1 overflow-y-auto">
          {products.map((p) => (
            <div key={p.id} className="flex items-center justify-between gap-2 rounded-lg border p-2">
              <div className="min-w-0"><p className="truncate text-xs font-bold">{p.title}</p><p className="text-[10px] text-muted-foreground">{formatRp(p.price)}</p></div>
              <Switch checked={!!p.plus_discount_eligible} disabled={busyProduct === p.id} onCheckedChange={(c) => toggleProduct(p.id, c)} aria-label={`Diskon Membership+ untuk ${p.title}`} />
            </div>
          ))}
          {products.length === 0 && <p className="py-3 text-center text-[11px] text-muted-foreground">Belum ada produk.</p>}
        </div>
      </CardContent></Card>

      <Card><CardContent className="space-y-2 p-4">
        <p className="text-sm font-black">Gift Membership ({stats.gifts.length})</p>
        {stats.gifts.length === 0 && <p className="text-[11px] text-muted-foreground">Belum ada hadiah membership.</p>}
        {stats.gifts.slice(0, 30).map((g) => (
          <p key={g.id} className="text-[11px]"><b>@{g.gifted_by_name}</b> → <b>@{nameMap[g.user_balance_id]?.username || "pengguna"}</b> · {g.plan_name} · {formatRp(g.price_paid)} · {new Date(g.created_at).toLocaleDateString("id-ID")}</p>
        ))}
      </CardContent></Card>

      <Card><CardContent className="space-y-2 p-4">
        <p className="text-sm font-black">Riwayat pemberian manfaat ({claims.length} terbaru)</p>
        {claims.length === 0 && <p className="text-[11px] text-muted-foreground">Belum ada klaim manfaat Membership+.</p>}
        {claims.map((c) => (
          <p key={c.id} className="text-[11px]"><b>{CLAIM_LABEL[c.claim_type] || c.claim_type}</b> · @{nameMap[c.user_balance_id]?.username || "pengguna"} · {c.reward_summary} · {new Date(c.created_at).toLocaleDateString("id-ID")}</p>
        ))}
      </CardContent></Card>
    </div>
  );
}
