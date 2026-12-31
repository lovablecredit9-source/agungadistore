import { useEffect, useMemo, useState } from "react";
import {
  Home, ShoppingBag, Gift, Headset, User, Clock, Wallet, Crown, Gem, Flame, HelpCircle, ChevronDown, ChevronRight,
  Settings, Search, X, Music2, Bell, Heart, ArrowUpCircle, MoreHorizontal, Plus, Sun, Moon, Smartphone, Info, LayoutGrid, type LucideIcon, Lock } from "lucide-react";
import { Sheet, SheetContent, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import AccountAvatar from "@/components/AccountAvatar";
import { TIER_NAME } from "@/lib/memberTier";
import { supabase } from "@/integrations/supabase/client";
import { useTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

export interface NavItem { key: string; label: string; icon: LucideIcon; external?: string }
type Select = (item: { key: string; external?: string }) => void;

/** Navigasi bawah HP: Home · Shop · Streak · Saldo (tengah, posisi 4) · Musik · Live Chat + "Lainnya" (tepat 7 item). */
const MOBILE: NavItem[] = [
  { key: "beranda", label: "Home", icon: Home },
  { key: "produk", label: "Shop", icon: ShoppingBag },
  { key: "streak", label: "Streak", icon: Flame },
  { key: "saldo", label: "Saldo", icon: Wallet },
  { key: "musik", label: "Musik", icon: Music2 },
  { key: "tiket", label: "Live Chat", icon: Headset },
];

/** Satu struktur menu untuk sidebar desktop, drawer HP, dan halaman Semua Fitur. */
export const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  { title: "Main", items: [
    { key: "beranda", label: "Beranda", icon: Home },
    { key: "produk", label: "Shop", icon: ShoppingBag },
    { key: "saldo", label: "Saldo & Wallet", icon: Wallet },
    { key: "streak", label: "Reward Harian", icon: Gift },
  ] },
  { title: "Rewards", items: [
    { key: "luckroyale", label: "Lucky Royale", icon: Crown, external: "/lucky-royale" },
    { key: "streakmembership", label: "Membership", icon: Gem },
    { key: "streakshop", label: "Shop Streak", icon: Flame },
  ] },
  { title: "Services", items: [
    { key: "musik", label: "Musik", icon: Music2 },
    { key: "tiket", label: "Live Chat", icon: Headset },
    { key: "notif", label: "Notifikasi", icon: Bell },
  ] },
  { title: "Account", items: [
    { key: "history", label: "Riwayat & Pesanan", icon: Clock },
    { key: "likes", label: "Favorit", icon: Heart },
    { key: "myspace", label: "Profil", icon: User },
    { key: "bantuan", label: "Pusat Bantuan", icon: HelpCircle },
  ] },
];

export const PRIMARY_NAV_KEYS = new Set(NAV_GROUPS.flatMap((g) => g.items.map((i) => i.key)));

const CATEGORY_OF: Record<string, string> = {
  likes: "Marketplace", voucher: "Marketplace",
  game: "Entertainment", musik: "Entertainment", playlist: "Entertainment", spotlight: "Entertainment", firepass: "Entertainment", peringkat: "Entertainment",
  confess: "Community", anonchat: "Community", botgalau: "Community", publik: "Community", adminpost: "Community",
  rodadiskon: "Rewards", streakvoucher: "Rewards", streakevent: "Rewards", plus: "Rewards", questmission: "Rewards",
  storeai: "Tools", update: "Tools", botnotif: "Tools", telegramconnect: "Tools", sewabot: "Tools", apkpremium: "Tools",
  seller: "Business", sponsor: "Business",
};
const CATEGORY_ORDER = ["Marketplace", "Rewards", "Entertainment", "Community", "Business", "Tools", "Lainnya"];

const DESC: Record<string, string> = {
  beranda: "Ringkasan akun & promo", produk: "Belanja produk digital", history: "Pesanan & riwayat beli", saldo: "Saldo, top up & transaksi",
  luckroyale: "Tiket spin & hadiah", streakmembership: "Paket & benefit member", streakshop: "Tukar poin streak", streak: "Klaim reward harian",
  tiket: "Chat admin & tiket bantuan", notif: "Pesan & info akun", bantuan: "FAQ & panduan", myspace: "Profil & ruang pribadi", likes: "Produk & lagu favorit",
  voucher: "Voucher belanja", game: "Main game & kumpulkan poin", musik: "Dengar musik", playlist: "Playlist kamu", spotlight: "Sorotan pilihan",
  firepass: "Pass misi & hadiah", peringkat: "Papan peringkat", confess: "Kirim pesan rahasia", anonchat: "Ngobrol anonim", botgalau: "Teman curhat AI",
  publik: "Upload & dengar lagu publik", adminpost: "Kabar dari admin", rodadiskon: "Putar roda diskon", streakvoucher: "Voucher dari streak",
  streakevent: "Event streak", plus: "Fitur Plus", questmission: "Misi & quest", storeai: "Asisten belanja AI", update: "Catatan pembaruan",
  botnotif: "Notifikasi WhatsApp", telegramconnect: "Hubungkan Telegram", sewabot: "Sewa server bot Telegram", apkpremium: "Downloader, AI & tools premium", seller: "Jualan & toko kamu", sponsor: "Iklan & sponsor",
};

export function groupExtras(extra: NavItem[]) {
  const map = new Map<string, NavItem[]>();
  extra.forEach((it) => {
    const c = CATEGORY_OF[it.key] ?? "Lainnya";
    map.set(c, [...(map.get(c) ?? []), it]);
  });
  return CATEGORY_ORDER.filter((c) => map.has(c)).map((c) => ({ title: c, items: map.get(c)! }));
}

function Row({ it, active, onSelect, badge }: { it: NavItem; active: boolean; onSelect: Select; badge?: number }) {
  return (
    <button onClick={() => onSelect(it)} aria-current={active ? "page" : undefined}
      className={cn("relative flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        active ? "bg-primary/10 font-semibold text-primary" : "text-foreground/80 hover:bg-muted hover:text-foreground")}>
      {active && <span className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-primary" aria-hidden />}
      <it.icon className={cn("h-4 w-4 shrink-0", active ? "text-primary" : "text-muted-foreground")} aria-hidden />
      <span className="flex-1 truncate text-left">{it.label}</span>
      {!!badge && <span className="rounded-full bg-destructive px-1.5 text-[10px] font-bold text-destructive-foreground">{badge}</span>}
    </button>
  );
}

const MEMBER_THEMES = [["gold", "Emas", "bg-amber-400"], ["silver", "Silver", "bg-slate-300"], ["diamond", "Diamond", "bg-cyan-300"], ["purple", "Ungu", "bg-purple-500"], ["platinum", "Platinum", "bg-zinc-200"]] as const;

function SettingsRow() {
  const { theme, setTheme, lockedFor } = useTheme();
  const [open, setOpen] = useState(false);
  /** Nama tier yang dibutuhkan untuk warna yang baru saja ditekan (terkunci). */
  const [lockNote, setLockNote] = useState<string | null>(null);
  const openMembership = () => { window.dispatchEvent(new Event("close-premium-drawer")); window.dispatchEvent(new CustomEvent("open-store-profile", { detail: { tab: "premium" } })); };
  const opts = [["light", "Terang", Sun], ["dark", "Gelap", Moon], ["system", "Perangkat", Smartphone]] as const;
  return (
    <div>
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-foreground/80 hover:bg-muted">
        <Settings className="h-4 w-4 text-muted-foreground" aria-hidden />
        <span className="flex-1 text-left">Pengaturan</span>
        <ChevronDown className={cn("h-3.5 w-3.5 text-muted-foreground transition", open && "rotate-180")} />
      </button>
      {open && (
        <div className="mx-3 mb-1 mt-1 space-y-2 rounded-xl border border-border p-2">
          <p className="text-[11px] text-muted-foreground">Tampilan</p>
          <div className="grid grid-cols-3 gap-1">
            {opts.map(([k, l, I]) => (
              <button key={k} onClick={() => setTheme(k)} className={cn("flex flex-col items-center gap-1 rounded-lg py-1.5 text-[11px]", theme === k ? "bg-primary/10 text-primary font-semibold" : "text-muted-foreground hover:bg-muted")}>
                <I className="h-4 w-4" /> {l}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-muted-foreground">Warna tema · khusus Membership</p>
          <div className="grid grid-cols-5 gap-1" data-testid="member-themes">
            {MEMBER_THEMES.map(([k, l, dot]) => { const need = lockedFor(k); return (
              <button key={k} onClick={() => setLockNote(setTheme(k) ? null : TIER_NAME[need ?? "premium"])} aria-label={`Tema ${l}${need ? ", terkunci" : ""}`} data-locked={!!need} className={cn("relative flex min-h-11 flex-col items-center justify-center gap-1 rounded-lg py-1.5 text-[10px]", theme === k ? "bg-primary/10 font-semibold text-primary" : "text-muted-foreground hover:bg-muted")}>
                <span className={cn("h-4 w-4 rounded-full border border-border", dot, need && "opacity-50")} />{l}
                {need && <Lock className="absolute right-1 top-1 h-3 w-3" aria-hidden />}
              </button>
            ); })}
          </div>
          {lockNote && <p role="status" data-testid="theme-lock-note" className="rounded-lg bg-muted px-2 py-1.5 text-[11px] leading-snug text-muted-foreground">🔒 Warna ini khusus {lockNote} ke atas. <button type="button" onClick={openMembership} className="font-bold text-primary underline">Lihat Membership</button></p>}
          <button onClick={() => window.dispatchEvent(new Event("open-global-menu"))} className="flex w-full items-center gap-2 rounded-lg px-1 py-1 text-[11px] text-muted-foreground hover:text-foreground">
            <Info className="h-3.5 w-3.5" /> Syarat, Privasi & Tentang
          </button>
        </div>
      )}
    </div>
  );
}

/** Isi menu bersama (sidebar & drawer). */
function NavMenu({ active, onSelect, extraItems, badges = {}, onShowAll }: { active: string; onSelect: Select; extraItems: NavItem[]; badges?: Record<string, number>; onShowAll?: () => void }) {
  const [more, setMore] = useState(false);
  const cats = useMemo(() => groupExtras(extraItems), [extraItems]);
  return (
    <div className="space-y-4">
      {NAV_GROUPS.map((g) => (
        <div key={g.title}>
          <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">{g.title}</p>
          <div className="space-y-0.5">
            {g.items.map((it) => <Row key={it.key} it={it} active={!it.external && (active === it.key || (it.key === "musik" && MUSIC_TABS.has(active)))} onSelect={onSelect} badge={badges[it.key]} />)}
            {g.title === "Account" && <SettingsRow />}
          </div>
        </div>
      ))}
      <div>
        <button onClick={() => setMore((m) => !m)} aria-expanded={more} className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm font-medium text-foreground hover:bg-muted">
          <span className="flex items-center gap-3"><LayoutGrid className="h-4 w-4 text-muted-foreground" /> Fitur lainnya</span>
          <ChevronDown className={cn("h-4 w-4 text-muted-foreground transition", more && "rotate-180")} />
        </button>
        {more && (
          <div className="mt-1 space-y-3">
            {cats.map((c) => (
              <div key={c.title}>
                <p className="px-3 pb-0.5 text-[10px] uppercase tracking-wide text-muted-foreground">{c.title}</p>
                {c.items.map((it) => <Row key={it.key} it={it} active={!it.external && active === it.key} onSelect={onSelect} badge={badges[it.key]} />)}
              </div>
            ))}
          </div>
        )}
        {onShowAll && (
          <button onClick={onShowAll} className="mt-1 flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm text-primary hover:bg-primary/5">
            Semua fitur <ChevronRight className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}

/** Navigasi bawah (HP & tablet): Home · Shop · Streak · Saldo · Musik · Live Chat · Lainnya. Warna per item: token --nav-* di index.css. */
const NAV_TONE = ["home", "shop", "streak", "saldo", "music", "chat", "more"] as const;
const MUSIC_TABS = new Set(["musik", "playlist", "publik", "artist"]);
const REWARD_TABS = new Set(["streak", "streakshop", "streakmembership", "streakvoucher", "streakevent", "rodadiskon", "questmission", "firepass"]);
const QUICK: NavItem[] = [
  { key: "notif", label: "Notifikasi", icon: Bell },
  { key: "history", label: "Riwayat", icon: Clock },
  { key: "likes", label: "Favorit", icon: Heart },
  { key: "myspace", label: "Profil", icon: User },
  { key: "voucher", label: "Voucher", icon: Gift },
  { key: "bantuan", label: "Bantuan", icon: HelpCircle },
];
const QUICK_ACTIONS: (NavItem & { hint: string })[] = [
  { key: "deposit", label: "Top Up", icon: ArrowUpCircle, hint: "Deposit saldo" },
  { key: "plus", label: "Plus Hub", icon: Plus, hint: "Kredit, Streak, Storage" },
  { key: "tiket", label: "Live Chat", icon: Headset, hint: "Tanya admin" },
];
const MORE_KEYS = new Set([...QUICK.map((q) => q.key), "plus"]);

function isOn(key: string, active: string) {
  if (key === active) return true;
  if (key === "musik") return MUSIC_TABS.has(active);
  if (key === "streak") return REWARD_TABS.has(active);
  return false;
}

/** Flat at the edges, rising in a smooth arc around the centre (Saldo) slot. */
// Flowing aurora wave (naik–melengkung–naik–turun), puncak di tombol Saldo — bukan garis lurus.
const ARC_PATH = "M0 25 C30 25 44 15 72 15 C100 15 112 26 140 24 C164 22 178 3 200 3 C222 3 236 22 260 24 C288 26 300 15 328 15 C356 15 370 25 400 25";

export function PremiumBottomNav({ active, onSelect, badges = {}, onShowAll }: { active: string; onSelect: Select; badges?: Record<string, number>; onShowAll?: () => void }) {
  const [more, setMore] = useState(false);
  const moreOn = MORE_KEYS.has(active);
  const moreBadge = QUICK.reduce((n, q) => n + (badges[q.key] || 0), 0);
  const pick: Select = (it) => { setMore(false); onSelect(it); };
  const mainIndex = MOBILE.findIndex((it) => isOn(it.key, active));
  const activeIndex = mainIndex >= 0 ? mainIndex : moreOn ? 6 : -1;
  return (
    <>
      <nav aria-label="Navigasi bawah" data-testid="bottom-nav" className="aurora-nav fixed inset-x-0 bottom-0 z-40 lg:hidden" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
        <div className="aurora-nav-bar relative mx-auto mb-1.5 flex h-16 max-w-lg items-stretch justify-between rounded-3xl border border-border/70 px-1 shadow-lg backdrop-blur-xl" style={{ marginInline: "max(0.5rem, calc((100% - 32rem) / 2))" }}>
          <span className="aurora-nav-ambient" aria-hidden />
          {/* Tidak ada border/beam lurus: satu-satunya aksen adalah gelombang aurora melengkung di bawah. */}
          {/* Curved aurora arc that rises into the centre Saldo button; a soft light travels along it. */}
          <span className="aurora-halo" data-on={MOBILE[activeIndex]?.key === "saldo" || undefined} aria-hidden />
          <svg className="aurora-arc" data-testid="bottom-nav-arc" data-on={MOBILE[activeIndex]?.key === "saldo" || undefined} style={{ ["--nav-c" as string]: `var(--nav-${activeIndex >= 0 ? NAV_TONE[activeIndex] : "home"})`, ["--nav-c2" as string]: `var(--nav-${activeIndex >= 0 ? NAV_TONE[activeIndex] : "home"}-2)` }} viewBox="0 0 400 30" preserveAspectRatio="none" aria-hidden focusable="false">
            <defs>
              <linearGradient id="aurora-arc-grad" x1="0" x2="1" y1="0" y2="0">
                <stop offset="0" stopColor="hsl(var(--nav-c))" stopOpacity="0" />
                <stop offset=".2" stopColor="hsl(var(--nav-c))" />
                <stop offset=".5" stopColor="hsl(var(--nav-c2))" />
                <stop offset=".8" stopColor="hsl(var(--nav-c))" />
                <stop offset="1" stopColor="hsl(var(--nav-c))" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path className="aurora-arc-glow" d={ARC_PATH} pathLength={100} />
            <path className="aurora-arc-line" d={ARC_PATH} pathLength={100} />
            <path className="aurora-arc-light" d={ARC_PATH} pathLength={100} />
          </svg>
          {activeIndex >= 0 && (
            <span className="aurora-nav-beam" aria-hidden
              style={{ left: `calc(0.25rem + (100% - 0.5rem) * ${activeIndex} / 7)`, ["--nav-c" as string]: `var(--nav-${NAV_TONE[activeIndex]})` }} />
          )}
          {MOBILE.map((it, i) => {
            const on = isOn(it.key, active);
            const tone = { ["--nav-c" as string]: `var(--nav-${NAV_TONE[i]})` };
            const badge = badges[it.key] || 0;
            if (it.key === "saldo") return (
              <button key={it.key} onClick={() => onSelect(it)} aria-label={it.label} aria-current={on ? "page" : undefined} data-on={on || undefined} style={tone}
                className="aurora-item group relative flex min-w-0 flex-1 basis-0 flex-col items-center justify-end pb-1.5 text-[9.5px] font-semibold leading-tight focus-visible:outline-none">
                <span className="aurora-saldo absolute -top-4 grid h-11 w-11 place-items-center rounded-2xl border-4 border-background group-focus-visible:ring-2 group-focus-visible:ring-ring">
                  <it.icon className="relative h-5 w-5" strokeWidth={2.2} aria-hidden />
                </span>
                <span className="aurora-label">{it.label}</span>
              </button>
            );
            return (
              <button key={it.key} onClick={() => onSelect(it)} aria-label={it.label} aria-current={on ? "page" : undefined} data-on={on || undefined} style={tone}
                className="aurora-item relative flex min-w-0 flex-1 basis-0 flex-col items-center justify-center gap-0.5 whitespace-nowrap rounded-2xl text-[9.5px] font-medium leading-tight tracking-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <span className="aurora-icon relative grid h-8 w-10 max-w-full place-items-center rounded-full">
                  <it.icon className="relative h-5 w-5" strokeWidth={on ? 2.3 : 1.8} aria-hidden />
                </span>
                <span className="aurora-label">{it.label}</span>
                {badge > 0 && <span className="aurora-dot absolute right-[22%] top-1.5 h-2 w-2 rounded-full bg-destructive" aria-hidden />}
              </button>
            );
          })}
          <button onClick={() => setMore(true)} aria-label="Menu lainnya" aria-haspopup="dialog" aria-expanded={more} data-on={moreOn || undefined}
            style={{ ["--nav-c" as string]: "var(--nav-more)" }}
            className="aurora-item relative flex min-w-0 flex-1 basis-0 flex-col items-center justify-center gap-0.5 rounded-2xl text-[9.5px] font-medium leading-tight tracking-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <span className="aurora-icon relative grid h-8 w-10 max-w-full place-items-center rounded-full">
              <MoreHorizontal className="relative h-5 w-5" aria-hidden />
            </span>
            <span className="aurora-label">Lainnya</span>
            {moreBadge > 0 && <span className="absolute right-[18%] top-1 min-w-[16px] rounded-full bg-destructive px-1 text-[9px] font-bold leading-4 text-destructive-foreground">{moreBadge > 99 ? "99+" : moreBadge}</span>}
          </button>
        </div>
      </nav>

      <Sheet open={more} onOpenChange={setMore}>
        <SheetContent side="bottom" className="max-h-[88dvh] gap-0 overflow-y-auto rounded-t-3xl p-0 lg:hidden [&>button]:hidden">
          <div className="mx-auto mt-2 h-1.5 w-10 rounded-full bg-muted" aria-hidden />
          <div className="flex items-center justify-between px-5 pt-3">
            <div>
              <SheetTitle className="text-base font-bold">Menu Cepat</SheetTitle>
              <SheetDescription className="text-xs">Layanan & akun kamu</SheetDescription>
            </div>
            <button onClick={() => setMore(false)} aria-label="Tutup" className="grid h-9 w-9 place-items-center rounded-full bg-muted"><X className="h-4 w-4" /></button>
          </div>
          <div className="grid grid-cols-3 gap-2 px-5 pt-4">
            {QUICK_ACTIONS.map((a) => (
              <button key={a.key} onClick={() => pick(a)} className="flex flex-col items-start gap-1 rounded-2xl border border-primary/20 bg-primary/5 p-3 text-left transition active:scale-95">
                <a.icon className="h-5 w-5 text-primary" aria-hidden />
                <span className="text-xs font-bold text-foreground">{a.label}</span>
                <span className="line-clamp-1 text-[10px] text-muted-foreground">{a.hint}</span>
              </button>
            ))}
          </div>
          <div className="grid grid-cols-4 gap-y-4 px-3 py-5">
            {QUICK.map((it) => {
              const on = isOn(it.key, active); const b = badges[it.key] || 0;
              return (
                <button key={it.key} onClick={() => pick(it)} aria-current={on ? "page" : undefined}
                  className="relative flex flex-col items-center gap-1.5 text-[11px] font-medium text-foreground transition active:scale-95 focus-visible:outline-none">
                  <span className={cn("grid h-12 w-12 place-items-center rounded-2xl border transition", on ? "border-primary bg-primary/10 text-primary" : "border-border bg-card text-foreground")}>
                    <it.icon className="h-5 w-5" aria-hidden />
                  </span>
                  {it.label}
                  {b > 0 && <span className="absolute right-[18%] -top-1 min-w-[18px] rounded-full bg-destructive px-1 text-[10px] font-bold leading-[18px] text-destructive-foreground">{b > 99 ? "99+" : b}</span>}
                </button>
              );
            })}
          </div>
          {onShowAll && (
            <div className="px-5" style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 1.25rem)" }}>
              <button onClick={() => { setMore(false); onShowAll(); }} className="flex w-full items-center justify-between rounded-2xl bg-muted px-4 py-3 text-sm font-semibold text-foreground">
                <span className="flex items-center gap-2"><LayoutGrid className="h-4 w-4" /> Semua Fitur</span>
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </button>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}

/** Sidebar desktop. */
export function PremiumSidebar(props: { active: string; onSelect: Select; extraItems: NavItem[]; badges?: Record<string, number>; onShowAll?: () => void }) {
  return (
    <aside aria-label="Navigasi samping" className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col border-r border-border bg-card lg:flex">
      <div className="px-5 py-5"><p className="text-sm font-bold tracking-tight text-foreground">Agung Adi Store</p><p className="text-[11px] text-muted-foreground">Navigation v3.5</p></div>
      <div className="flex-1 overflow-y-auto px-3 pb-6"><NavMenu {...props} /></div>
    </aside>
  );
}

interface DrawerUser { visitor_id: string; username: string; phone: string; balance: number; avatar_url?: string | null }

/** Drawer HP: struktur sama dengan sidebar desktop. */
export function PremiumMobileDrawer({ open, onOpenChange, user, active, onSelect, extraItems, badges, onShowAll, formatPrice }: {
  open: boolean; onOpenChange: (o: boolean) => void; user: DrawerUser | null; active: string; onSelect: Select; extraItems: NavItem[];
  badges?: Record<string, number>; onShowAll: () => void; formatPrice: (n: number) => string;
}) {
  const [member, setMember] = useState<string | null>(null);
  useEffect(() => {
    if (!open || !user) return;
    supabase.from("streak_user_memberships").select("plan_name").eq("visitor_id", user.visitor_id).eq("is_active", true)
      .gt("expires_at", new Date().toISOString()).order("expires_at", { ascending: false }).limit(1).maybeSingle()
      .then(({ data }) => setMember((data as { plan_name?: string } | null)?.plan_name ?? null));
  }, [open, user]);
  const pick: Select = (it) => { onOpenChange(false); onSelect(it); };
  useEffect(() => {
    const close = () => onOpenChange(false);
    window.addEventListener("close-premium-drawer", close);
    return () => window.removeEventListener("close-premium-drawer", close);
  }, [onOpenChange]);
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="flex w-[86vw] max-w-[340px] flex-col gap-0 p-0 [&>button]:hidden">
        <div className="border-b border-border p-4">
          <div className="flex items-start justify-between gap-2">
            <SheetTitle className="text-sm font-semibold">Menu</SheetTitle>
            <SheetDescription className="sr-only">Navigasi utama aplikasi</SheetDescription>
            <button onClick={() => onOpenChange(false)} aria-label="Tutup menu" className="-mr-1 -mt-1 grid h-9 w-9 place-items-center rounded-full hover:bg-muted"><X className="h-4 w-4" /></button>
          </div>
          {user ? (
            <div className="mt-2 flex items-center gap-3">
              <AccountAvatar visitorId={user.visitor_id} username={user.username} avatarUrl={user.avatar_url} size={44} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-foreground">{user.username}</p>
                <p className="truncate text-[11px] text-muted-foreground">{member ? `Member ${member}` : "Belum member"} · {formatPrice(user.balance)}</p>
              </div>
              <button onClick={() => pick({ key: "myspace" })} className="shrink-0 rounded-full border border-border px-3 py-1 text-[11px] font-medium hover:bg-muted">Profil</button>
            </div>
          ) : (
            <button onClick={() => pick({ key: "saldo" })} className="mt-2 w-full rounded-xl bg-primary py-2 text-sm font-semibold text-primary-foreground">Masuk / Daftar</button>
          )}
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain px-2 py-3">
          <NavMenu active={active} onSelect={pick} extraItems={extraItems} badges={badges} onShowAll={() => { onOpenChange(false); onShowAll(); }} />
        </div>
      </SheetContent>
    </Sheet>
  );
}

/** Halaman "Semua Fitur": cari + kategori, semua fitur lama tetap bisa ditemukan. */
export function AllFeaturesSheet({ open, onOpenChange, onSelect, extraItems }: { open: boolean; onOpenChange: (o: boolean) => void; onSelect: Select; extraItems: NavItem[] }) {
  const [q, setQ] = useState("");
  const sections = useMemo(() => {
    const base = [
      { title: "Main", items: NAV_GROUPS[0].items },
      { title: "Rewards", items: NAV_GROUPS[1].items },
      { title: "Services", items: NAV_GROUPS[2].items },
      { title: "Account", items: NAV_GROUPS[3].items },
    ];
    const merged = new Map(base.map((b) => [b.title, [...b.items]]));
    groupExtras(extraItems).forEach((c) => merged.set(c.title, [...(merged.get(c.title) ?? []), ...c.items]));
    const s = q.trim().toLowerCase();
    return [...merged.entries()].map(([title, items]) => ({ title, items: items.filter((i) => !s || `${i.label} ${DESC[i.key] ?? ""}`.toLowerCase().includes(s)) })).filter((x) => x.items.length);
  }, [extraItems, q]);
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="flex h-[92dvh] flex-col gap-0 rounded-t-3xl p-0">
        <div className="border-b border-border p-4">
          <SheetTitle className="text-base font-semibold">Semua Fitur</SheetTitle>
          <SheetDescription className="text-xs">Temukan semua fitur Agung Adi Store.</SheetDescription>
          <div className="relative mt-3">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari fitur..." aria-label="Cari fitur"
              className="h-10 w-full rounded-xl border border-border bg-background pl-9 pr-3 text-sm outline-none placeholder:text-muted-foreground focus:border-primary" />
          </div>
        </div>
        <div className="flex-1 space-y-5 overflow-y-auto overscroll-contain p-4" style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 1rem)" }}>
          {sections.length === 0 && <p className="py-10 text-center text-sm text-muted-foreground">Fitur tidak ditemukan.</p>}
          {sections.map((s) => (
            <section key={s.title}>
              <h3 className="mb-2 text-xs font-semibold text-muted-foreground">{s.title}</h3>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {s.items.map((it) => (
                  <button key={s.title + it.key} onClick={() => { onOpenChange(false); onSelect(it); }}
                    className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3 text-left transition hover:border-primary/40">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><it.icon className="h-4 w-4" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-foreground">{it.label}</span>
                      <span className="block truncate text-[11px] text-muted-foreground">{DESC[it.key] ?? `Buka ${it.label}`}</span>
                    </span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  );
}
