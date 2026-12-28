import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Send, Link2, Power, Bell, BellOff, RefreshCw, Trash2, Copy, Check, MessageSquare, Wallet, Coins, Gem, ShieldCheck, Zap, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { getVisitorId } from "@/lib/visitor-id";
import TelegramBotShowcase from "@/components/TelegramBotShowcase";

interface Props {
  visitorId?: string | null;
  onNeedLogin?: () => void;
}

interface Link {
  id: string;
  visitor_id: string;
  telegram_chat_id: string;
  telegram_username: string;
  telegram_first_name: string;
  enabled: boolean;
  notif_deposit: boolean;
  notif_purchase: boolean;
  notif_login: boolean;
  notif_admin_message: boolean;
  notif_balance_change: boolean;
  notif_order?: boolean;
  notif_streak?: boolean;
  notif_quest?: boolean;
  notif_reward?: boolean;
  notif_ticket?: boolean;
  notif_membership?: boolean;
  notif_flash_sale?: boolean;
  notif_announcement?: boolean;
  connected_at: string;
  last_success_at?: string | null;
  last_error?: string | null;
  last_error_at?: string | null;
  last_test_at?: string | null;
  last_test_ok?: boolean | null;
}

const NOTIF_FIELDS: { key: keyof Link; label: string; desc: string; icon: any }[] = [
  { key: "notif_deposit", label: "Deposit", desc: "Notif ketika deposit masuk / diproses.", icon: Wallet },
  { key: "notif_purchase", label: "Pembelian", desc: "Notif ketika ada order produk / gem / membership.", icon: Send },
  { key: "notif_order", label: "Status Pesanan", desc: "Pesanan dibayar, dikirim, selesai.", icon: Send },
  { key: "notif_login", label: "Login Perangkat", desc: "Peringatan saat akun login di perangkat baru.", icon: ShieldCheck },
  { key: "notif_admin_message", label: "Pesan Admin", desc: "Terima pesan / broadcast admin di Telegram.", icon: MessageSquare },
  { key: "notif_balance_change", label: "Perubahan Saldo", desc: "Notif saldo IN / koin / gem berubah.", icon: Coins },
  { key: "notif_streak", label: "Streak", desc: "Pengingat klaim & milestone streak.", icon: Zap },
  { key: "notif_quest", label: "Quest", desc: "Quest selesai & hadiah siap diklaim.", icon: Sparkles },
  { key: "notif_reward", label: "Hadiah", desc: "Hadiah gem, koin, voucher masuk.", icon: Gem },
  { key: "notif_ticket", label: "Tiket & Live CS", desc: "Balasan admin di tiket / chat.", icon: MessageSquare },
  { key: "notif_membership", label: "Membership", desc: "Membership aktif / hampir habis.", icon: ShieldCheck },
  { key: "notif_flash_sale", label: "Flash Sale", desc: "Info flash sale & diskon.", icon: Zap },
  { key: "notif_announcement", label: "Pengumuman", desc: "Pengumuman resmi & broadcast toko.", icon: Bell },
];

function genCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 8; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;

function TelegramAvatar({ visitorId, fallbackChar }: { visitorId: string; fallbackChar: string }) {
  const [failed, setFailed] = useState(false);
  const src = `${SUPABASE_URL}/functions/v1/telegram-avatar?vid=${encodeURIComponent(visitorId)}&t=${Date.now()}`;
  return (
    <div className="w-12 h-12 rounded-full overflow-hidden bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center text-white font-bold shrink-0">
      {failed ? (
        <span>{fallbackChar}</span>
      ) : (
        <img src={src} alt="tg" className="w-full h-full object-cover" onError={() => setFailed(true)} loading="lazy" />
      )}
    </div>
  );
}

type NotifKey = "deposit" | "purchase" | "order" | "login" | "admin_message" | "balance_change" | "streak"
  | "quest" | "reward" | "ticket" | "membership" | "flash_sale" | "announcement";
const TEST_TYPES: { key: NotifKey; label: string; icon: any; prefField: keyof Link }[] = NOTIF_FIELDS.map((f) => ({
  key: String(f.key).replace(/^notif_/, "") as NotifKey, label: f.label, icon: f.icon, prefField: f.key,
}));

type TestResult = { status: "pass" | "skipped" | "fail"; text: string };

/** Read a function response even when it returned non-2xx (supabase-js puts the body in error.context). */
async function invokeFn(name: string, body: Record<string, unknown>): Promise<any> {
  const { data, error } = await supabase.functions.invoke(name, { body });
  if (!error) return data;
  try { const j = await (error as { context?: Response }).context?.json(); if (j) return j; } catch { /* ignore */ }
  return { error: "Gagal menghubungi server." };
}

function TestNotifPanel({ visitorId, enabled, link, onDone }: { visitorId: string; enabled: boolean; link: Link; onDone: () => void }) {
  const [busy, setBusy] = useState<NotifKey | null>(null);
  const [usage, setUsage] = useState<Record<string, number>>({});
  const [totalUsed, setTotalUsed] = useState(0);
  const [results, setResults] = useState<Record<string, TestResult>>({});
  const PER_TYPE = 2;
  const TOTAL = 15;

  const loadUsage = useCallback(async () => {
    const d = await invokeFn("telegram-test-notif", { visitor_id: visitorId, action: "usage" });
    if (d?.usage) { setUsage(d.usage); setTotalUsed(d.total_used ?? 0); }
  }, [visitorId]);
  useEffect(() => { loadUsage(); }, [loadUsage]);

  const runTest = async (type: NotifKey) => {
    setBusy(type);
    try {
      const d = await invokeFn("telegram-test-notif", { visitor_id: visitorId, type });
      let r: TestResult;
      if (d?.status === "pass") r = { status: "pass", text: `PASS — Telegram menerima pesan (ID ${d.message_id})` };
      else if (d?.status === "skipped") r = { status: "skipped", text: `SKIPPED — ${d.error || d.reason}` };
      else r = { status: "fail", text: `FAIL — ${d?.error || "Telegram menolak pesan."}` };
      setResults((p) => ({ ...p, [type]: r }));
      if (r.status === "pass") toast.success(r.text); else if (r.status === "skipped") toast.warning(r.text); else toast.error(r.text);
      await loadUsage();
      onDone();
    } finally { setBusy(null); }
  };

  const totalRemaining = Math.max(0, TOTAL - totalUsed);
  const tone = (s?: TestResult["status"]) => s === "pass" ? "text-emerald-600" : s === "fail" ? "text-red-600" : "text-amber-600";

  return (
    <div className="relative rounded-3xl p-4 bg-card/80 backdrop-blur-xl border border-fuchsia-500/20 space-y-3 shadow-xl">
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="font-orbitron font-black text-sm uppercase tracking-wider text-foreground">Test Notif Telegram</div>
          <div className="text-[10px] text-muted-foreground">Pesan TEST dikirim sungguhan ke Telegram. Saldo & pesanan tidak berubah.</div>
        </div>
        <div className={`shrink-0 px-2.5 py-1 rounded-lg text-[10px] font-bold border ${totalRemaining === 0 ? "bg-red-500/10 text-red-600 border-red-500/30" : "bg-emerald-500/10 text-emerald-600 border-emerald-500/30"}`}>
          {totalRemaining}/{TOTAL} /jam
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {TEST_TYPES.map((t) => {
          const prefOn = !!(link as any)[t.prefField];
          const remaining = Math.max(0, PER_TYPE - (usage[t.key] ?? 0));
          const disabled = !enabled || !prefOn || busy !== null || remaining === 0 || totalRemaining === 0;
          const res = results[t.key];
          return (
            <button
              key={t.key}
              onClick={() => runTest(t.key)}
              disabled={disabled}
              aria-label={`Test ${t.label}`}
              className="min-h-[64px] text-left rounded-xl border border-border/50 bg-muted/40 p-2.5 flex flex-col gap-1 disabled:opacity-45 disabled:cursor-not-allowed active:scale-95 transition hover:bg-muted/70"
              title={!enabled ? "Telegram OFF" : !prefOn ? "Preferensi ini OFF" : remaining === 0 ? "Limit tombol ini tercapai" : `Test ${t.label}`}
            >
              <span className="flex items-center gap-1.5 text-[11px] font-bold text-foreground">
                {busy === t.key ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <t.icon className="w-3.5 h-3.5" />}
                {t.label}
                <span className="ml-auto text-[9px] font-semibold text-muted-foreground">{remaining}/{PER_TYPE}</span>
              </span>
              {res ? <span className={`text-[9px] leading-tight ${tone(res.status)}`}>{res.text}</span>
                : !prefOn ? <span className="text-[9px] text-muted-foreground">Preferensi OFF</span> : null}
            </button>
          );
        })}
      </div>
      <p className="text-[10px] text-muted-foreground">PASS = Telegram menerima pesan · SKIPPED = OFF/belum terhubung · FAIL = Telegram menolak.</p>
    </div>
  );
}





export default function TelegramConnectTab({ visitorId, onNeedLogin }: Props) {
  const vid = visitorId || null;
  const [loading, setLoading] = useState(true);
  const [link, setLink] = useState<Link | null>(null);
  const [botUsername, setBotUsername] = useState<string>("");
  const [input, setInput] = useState<string>("");
  const [editing, setEditing] = useState(false);

  const [connecting, setConnecting] = useState(false);
  const [stats, setStats] = useState({ saldoIn: 0, coins: 0, gems: 0 });

  const [botEnabled, setBotEnabled] = useState(false);
  const load = useCallback(async () => {
    if (!vid) { setLoading(false); return; }
    setLoading(true);
    // Link + bot status come from the owner-checked edge function (no direct table access).
    const [st, balQ, profQ, coinQ] = await Promise.all([
      invokeFn("telegram-link-direct", { visitor_id: vid, action: "status" }),
      supabase.from("game_balance" as any).select("amount").eq("visitor_id", vid).maybeSingle(),
      // game_profiles tidak punya kolom coins; koin diambil dari daily_streaks.
      supabase.from("game_profiles" as any).select("gems").eq("visitor_id", vid).maybeSingle(),
      supabase.from("daily_streaks").select("streak_coins").eq("visitor_id", vid).maybeSingle(),
    ]);
    if (st?.error) toast.error(st.error);
    setLink(st?.link ? ({ ...st.link, visitor_id: vid } as Link) : null);
    setBotUsername(st?.bot_username || "");
    setBotEnabled(!!st?.bot_enabled);
    setStats({
      saldoIn: ((balQ.data as any)?.amount as number) || 0,
      coins: ((coinQ.data as any)?.streak_coins as number) || 0,
      gems: ((profQ.data as any)?.gems as number) || 0,
    });
    setLoading(false);
  }, [vid]);

  useEffect(() => { load(); }, [load]);

  const handleConnect = async () => {
    if (!vid) { onNeedLogin?.(); return; }
    const val = input.trim();
    if (!val) { toast.error("Masukkan ID atau username Telegram-mu."); return; }
    setConnecting(true);
    try {
      const d = await invokeFn("telegram-link-direct", { visitor_id: vid, action: "link", input: val });
      if (!d?.ok) { toast.error(d?.error || "Gagal menghubungkan."); return; }
      toast.success("Telegram terhubung — pesan verifikasi diterima Telegram.");
      setInput("");
      await load();
    } finally {
      setConnecting(false);
    }
  };

  const handleToggle = async (field: keyof Link, value: boolean) => {
    if (!link || !vid) return;
    const prev = link;
    setLink({ ...link, [field]: value } as Link);
    const d = await invokeFn("telegram-link-direct", { visitor_id: vid, action: "set_pref", field, value });
    if (!d?.ok) { toast.error(d?.error || "Gagal menyimpan."); setLink(prev); return; }
    setLink({ ...d.link, visitor_id: vid } as Link);
  };

  const handleUnlink = async () => {
    if (!link || !vid) return;
    if (!confirm("Yakin hapus koneksi Telegram? Notifikasi tidak akan dikirim lagi.")) return;
    const d = await invokeFn("telegram-link-direct", { visitor_id: vid, action: "unlink" });
    if (!d?.ok) { toast.error(d?.error || "Gagal hapus."); return; }
    setLink(null);
    toast.success("Koneksi Telegram dihapus.");
  };
  const healthy = !!link?.enabled && botEnabled && link?.last_test_ok !== false;
  const fmt = (s?: string | null) => s ? new Date(s).toLocaleString("id-ID", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "—";

  if (!vid) {
    return (
      <div className="space-y-4 pb-8">
        <TelegramBotShowcase />
        <div className="p-6 rounded-2xl bg-card/70 backdrop-blur border border-border/40 text-center">
          <Send className="w-10 h-10 mx-auto mb-3 text-primary" />
          <h3 className="text-lg font-bold mb-1">Konek Telegram</h3>
          <p className="text-sm text-muted-foreground mb-4">Login akun saldo dulu untuk menghubungkan Telegram-mu.</p>
          <button onClick={onNeedLogin} className="px-5 py-2 rounded-full bg-gradient-to-r from-blue-500 to-cyan-500 text-white font-semibold">Ke Login Saldo</button>
        </div>
      </div>
    );
  }

  

  return (
    <div className="space-y-4 pb-8 relative">
      {/* Ambient glow background */}
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-20 -left-16 w-64 h-64 rounded-full bg-sky-500/20 blur-3xl animate-pulse" />
        <div className="absolute top-40 -right-20 w-72 h-72 rounded-full bg-indigo-500/20 blur-3xl animate-pulse [animation-delay:800ms]" />
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-80 h-80 rounded-full bg-cyan-400/10 blur-3xl" />
      </div>

      <TelegramBotShowcase />

      {/* HERO — Cyber Neon */}
      <div className="relative rounded-[28px] overflow-hidden shadow-2xl shadow-indigo-500/40">
        {/* base gradient */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#0b1e3d] via-[#1e1b4b] to-[#0e7490]" />
        {/* animated grid */}
        <div className="absolute inset-0 tg-grid-bg opacity-60" />
        {/* neon orbs */}
        <div className="absolute -top-16 -right-10 w-56 h-56 rounded-full bg-cyan-400/40 blur-3xl" />
        <div className="absolute -bottom-20 -left-12 w-64 h-64 rounded-full bg-fuchsia-500/30 blur-3xl" />
        {/* scanline */}
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-fuchsia-300 to-transparent" />

        <div className="relative p-5 text-white">
          <div className="flex items-center gap-3">
            {/* Rotating conic border icon */}
            <div className="relative w-16 h-16 rounded-2xl tg-conic-border">
              <div className="absolute inset-[2px] rounded-[14px] bg-[#0b1e3d] flex items-center justify-center z-10">
                <Send className="w-7 h-7 -rotate-12 text-cyan-300 drop-shadow-[0_0_10px_rgba(103,232,249,0.9)]" />
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-orbitron text-[22px] font-black uppercase bg-gradient-to-r from-cyan-200 via-white to-fuchsia-200 bg-clip-text text-transparent drop-shadow">
                  Konek Telegram
                </h2>
                <span className={`font-orbitron px-2 py-0.5 rounded-md text-[9px] font-bold border tracking-widest ${healthy ? "bg-emerald-400/20 border-emerald-300/70 text-emerald-100 shadow-[0_0_10px_rgba(52,211,153,0.5)]" : "bg-white/10 border-white/30 text-white/80"}`}>
                  {link ? (!link.enabled ? "○ OFF" : !botEnabled ? "BOT OFF" : link.last_test_ok === false ? "⚠ ERROR" : "◉ CONNECTED") : "IDLE"}
                </span>
              </div>
              <p className="font-space text-[11px] text-cyan-100/90 mt-1 tracking-wide">
                &gt; realtime_sync • neural_notify • secure_link
              </p>
            </div>
          </div>
          {botUsername && (
            <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/40 backdrop-blur border border-cyan-300/40 text-[11px] font-space">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-300 shadow-[0_0_8px_rgba(52,211,153,1)] animate-pulse" />
              <span className="text-cyan-100/80">bot online</span>
              <span className="font-orbitron font-bold text-white">@{botUsername}</span>
            </div>
          )}
        </div>
      </div>

      {/* STATS — Holo cards */}
      <div className="grid grid-cols-3 gap-2">
        {[
          { label: "SALDO", value: `Rp${stats.saldoIn.toLocaleString("id-ID")}`, icon: Wallet, grad: "from-emerald-400 to-teal-600", ring: "ring-emerald-300/50" },
          { label: "KOIN", value: stats.coins.toLocaleString("id-ID"), icon: Coins, grad: "from-amber-400 to-orange-600", ring: "ring-amber-300/50" },
          { label: "GEM", value: stats.gems.toLocaleString("id-ID"), icon: Gem, grad: "from-fuchsia-400 to-purple-600", ring: "ring-fuchsia-300/50" },
        ].map((s) => (
          <div key={s.label} className={`relative rounded-2xl p-3 bg-gradient-to-br ${s.grad} text-white shadow-lg overflow-hidden ring-1 ${s.ring}`}>
            <div className="absolute inset-0 opacity-30 bg-[radial-gradient(circle_at_30%_20%,white_1px,transparent_1px)] [background-size:14px_14px]" />
            <div className="absolute -top-4 -right-4 w-16 h-16 rounded-full bg-white/25 blur-xl" />
            <div className="relative">
              <div className="w-7 h-7 rounded-lg bg-white/25 backdrop-blur flex items-center justify-center mb-1.5 border border-white/30">
                <s.icon className="w-4 h-4" />
              </div>
              <div className="font-orbitron text-[9px] tracking-[0.2em] opacity-90 font-bold">{s.label}</div>
              <div className="font-orbitron text-[13px] font-black truncate mt-0.5 drop-shadow">{s.value}</div>
            </div>
          </div>
        ))}
      </div>


      {loading ? (
        <div className="p-8 text-center text-sm text-muted-foreground rounded-2xl bg-card/60 border border-border/40 backdrop-blur">
          <div className="w-8 h-8 mx-auto mb-2 rounded-full border-2 border-sky-500 border-t-transparent animate-spin" />
          Memuat…
        </div>
      ) : link ? (
        <>
          {/* Linked card */}
          <div className="relative rounded-3xl p-4 bg-card/80 backdrop-blur-xl border border-border/40 space-y-4 shadow-xl">
            {link.enabled && (
              <div className="absolute inset-x-0 -top-px h-px bg-gradient-to-r from-transparent via-emerald-400 to-transparent" />
            )}
            <div className="flex items-center gap-3">
              <div className="relative">
                {link.enabled && <div className="absolute inset-0 rounded-full bg-emerald-400/50 blur-md animate-pulse" />}
                <div className="relative">
                  <TelegramAvatar
                    visitorId={link.visitor_id}
                    fallbackChar={(link.telegram_first_name || link.telegram_username || "T").charAt(0).toUpperCase()}
                  />
                  <div className={`absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full border-2 border-card ${link.enabled ? "bg-emerald-500" : "bg-muted-foreground"}`} />
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-bold truncate flex items-center gap-1.5">
                  {link.telegram_first_name || "Telegram User"}
                  <ShieldCheck className="w-3.5 h-3.5 text-sky-500" />
                </div>
                <div className="text-xs text-muted-foreground truncate">
                  {link.telegram_username ? `@${link.telegram_username}` : `ID: ${link.telegram_chat_id}`}
                </div>
                <div className="text-[10px] text-muted-foreground/80 mt-0.5">
                  Terhubung {new Date(link.connected_at).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
                </div>
              </div>
              <button
                onClick={() => { setEditing((v) => !v); setInput(link.telegram_username || String(link.telegram_chat_id || "")); }}
                className="shrink-0 px-3 py-1.5 rounded-xl border border-sky-400/40 bg-sky-500/10 text-[11px] font-bold text-sky-300 hover:bg-sky-500/20"
              >
                {editing ? "Batal" : "✏️ Ubah"}
              </button>
            </div>

            {editing && (
              <div className="rounded-2xl border border-sky-400/30 bg-sky-500/5 p-3 space-y-2">
                <div className="text-[11px] font-bold text-sky-200">Ganti akun Telegram</div>
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value.replace(/^@/, ""))}
                  placeholder="username atau 123456789"
                  className="w-full bg-background/60 border border-border rounded-xl px-3 py-2 text-sm outline-none focus:border-sky-400/60"
                />
                <button
                  onClick={async () => { await handleConnect(); setEditing(false); }}
                  disabled={connecting || !input.trim()}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-500 text-white text-[12px] font-bold disabled:opacity-50"
                >
                  {connecting ? "Menyimpan…" : "Simpan Akun Baru"}
                </button>
              </div>
            )}


            <button
              onClick={() => handleToggle("enabled", !link.enabled)}
              className={`group relative w-full py-3 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 overflow-hidden transition-all ${link.enabled ? "bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 text-white shadow-lg shadow-emerald-500/30" : "bg-muted text-foreground hover:bg-muted/70"}`}
            >
              {link.enabled && (
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/25 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
              )}
              <Power className="w-4 h-4 relative" />
              <span className="font-orbitron tracking-wider relative">{link.enabled ? (botEnabled ? "TELEGRAM AKTIF — TAP OFF" : "BOT NONAKTIF — TAP OFF") : "NONAKTIF — TAP ON"}</span>
            </button>

            <div className="grid grid-cols-2 gap-2 text-[10px]" aria-label="Kesehatan koneksi Telegram">
              <div className="rounded-xl border border-border/40 bg-muted/30 p-2">
                <div className="text-muted-foreground">Terakhir berhasil</div>
                <div className="font-bold text-foreground">{fmt(link.last_success_at)}</div>
              </div>
              <div className="rounded-xl border border-border/40 bg-muted/30 p-2">
                <div className="text-muted-foreground">Test terakhir</div>
                <div className={`font-bold ${link.last_test_ok === false ? "text-red-600" : link.last_test_ok ? "text-emerald-600" : "text-foreground"}`}>
                  {link.last_test_at ? `${link.last_test_ok ? "PASS" : "FAIL"} · ${fmt(link.last_test_at)}` : "Belum pernah"}
                </div>
              </div>
              {link.last_error && link.last_error_at && (!link.last_success_at || link.last_error_at > link.last_success_at) && (
                <div className="col-span-2 rounded-xl border border-red-500/30 bg-red-500/10 p-2 text-red-600">
                  Error terakhir ({fmt(link.last_error_at)}): {link.last_error}
                </div>
              )}
            </div>

            {/* Toggle notifikasi */}
            <div className="pt-1 space-y-2">
              <div className="font-orbitron text-[11px] font-bold text-muted-foreground uppercase tracking-[0.2em] flex items-center gap-1.5">
                <Bell className="w-3.5 h-3.5" /> Preferensi Notifikasi
                <div className="flex-1 h-px bg-gradient-to-r from-border to-transparent ml-1" />
              </div>
              {NOTIF_FIELDS.map((f) => {
                const active = !!(link as any)[f.key];
                return (
                  <button
                    key={f.key}
                    onClick={() => handleToggle(f.key, !active)}
                    disabled={!link.enabled}
                    className={`w-full flex items-center gap-3 p-3 rounded-2xl border transition-all ${active && link.enabled ? "bg-gradient-to-r from-sky-500/10 via-blue-500/5 to-transparent border-sky-500/40 shadow-sm" : "bg-muted/30 border-border/30 hover:bg-muted/50"} ${!link.enabled ? "opacity-50" : ""}`}
                  >
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-all ${active ? "bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-md shadow-sky-500/40" : "bg-muted text-muted-foreground"}`}>
                      <f.icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 text-left min-w-0">
                      <div className="text-sm font-bold">{f.label}</div>
                      <div className="text-[10px] text-muted-foreground line-clamp-1">{f.desc}</div>
                    </div>
                    <div className={`w-11 h-6 rounded-full relative transition shrink-0 ${active ? "bg-gradient-to-r from-emerald-500 to-teal-500" : "bg-muted-foreground/30"}`}>
                      <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-md transition-all ${active ? "left-[calc(100%-1.375rem)]" : "left-0.5"}`} />
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex gap-2 pt-1">
              <button
                onClick={handleUnlink}
                className="flex-1 py-2.5 rounded-2xl bg-red-500/10 hover:bg-red-500/15 text-red-600 font-bold text-sm flex items-center justify-center gap-1.5 border border-red-500/20 transition"
              >
                <Trash2 className="w-4 h-4" /> Hapus Koneksi
              </button>
            </div>
          </div>

          {/* TEST NOTIFIKASI — max 2x/jam */}
          <TestNotifPanel visitorId={link.visitor_id} enabled={link.enabled && botEnabled} link={link} onDone={load} />
        </>

      ) : (
        <div className="relative rounded-3xl p-6 bg-card/80 backdrop-blur-xl border border-border/40 space-y-4 shadow-xl overflow-hidden">
          <div className="absolute -top-16 -right-16 w-40 h-40 rounded-full bg-sky-500/10 blur-3xl" />
          <div className="relative text-center space-y-2">
            <div className="relative w-16 h-16 mx-auto">
              <div className="absolute inset-0 rounded-2xl bg-sky-500/30 blur-xl animate-pulse" />
              <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-sky-500 to-blue-600 flex items-center justify-center shadow-xl shadow-sky-500/40">
                <Link2 className="w-8 h-8 text-white" />
              </div>
            </div>
            <h3 className="font-orbitron font-black text-xl uppercase tracking-wider bg-gradient-to-r from-sky-500 to-indigo-600 bg-clip-text text-transparent">Belum Terkoneksi</h3>
            <p className="text-xs text-muted-foreground max-w-xs mx-auto">Hubungkan Telegram untuk terima notif deposit, pembelian, login perangkat, dan pesan admin langsung ke chat.</p>
          </div>

          <div className="relative space-y-3 text-left">
            <label className="font-orbitron text-[11px] font-bold text-muted-foreground uppercase tracking-[0.2em] flex items-center gap-1.5">
              <Send className="w-3.5 h-3.5" /> ID atau Username Telegram
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-3 flex items-center text-muted-foreground text-sm font-mono">@</div>
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value.replace(/^@/, ""))}
                placeholder="username atau 123456789"
                className="w-full pl-8 pr-4 py-3.5 rounded-2xl bg-muted/50 border-2 border-border/40 text-sm font-mono focus:outline-none focus:border-sky-500 focus:bg-background transition"
                disabled={connecting}
              />
            </div>
            <div className="rounded-2xl bg-gradient-to-br from-sky-500/5 to-blue-500/5 border border-sky-500/20 p-3 space-y-1.5">
              {[
                { n: 1, t: <>Buka bot {botUsername ? <span className="font-bold text-foreground">@{botUsername}</span> : "Telegram"} lalu ketik <code className="px-1 rounded bg-muted font-mono text-[10px]">/start</code></> },
                { n: 2, t: <>Masukkan <b>@username</b> atau <b>ID numerik</b> Telegram di atas</> },
                { n: 3, t: <>Ketuk <b>Hubungkan</b> — bot langsung kirim konfirmasi</> },
              ].map((s) => (
                <div key={s.n} className="flex gap-2.5 items-start text-xs text-muted-foreground">
                  <div className="w-5 h-5 shrink-0 rounded-full bg-sky-500 text-white text-[10px] font-bold flex items-center justify-center mt-0.5">{s.n}</div>
                  <div className="leading-relaxed pt-0.5">{s.t}</div>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleConnect}
                disabled={connecting || !input.trim()}
                className="group relative flex-1 py-3.5 rounded-2xl bg-gradient-to-r from-sky-500 via-blue-600 to-indigo-600 text-white font-bold flex items-center justify-center gap-2 disabled:opacity-50 overflow-hidden shadow-lg shadow-blue-500/40"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/25 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
                {connecting ? (
                  <><RefreshCw className="w-4 h-4 animate-spin relative" /><span className="relative">Menghubungkan…</span></>
                ) : (
                  <><Link2 className="w-4 h-4 relative" /><span className="font-orbitron tracking-widest relative">HUBUNGKAN</span></>
                )}
              </button>
              {botUsername && (
                <a
                  href={`https://t.me/${botUsername}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-3.5 rounded-2xl bg-muted hover:bg-muted/70 text-foreground font-bold text-sm flex items-center justify-center gap-1.5 border border-border/40 transition"
                >
                  <Send className="w-4 h-4" /> Buka Bot
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="flex items-center gap-2 text-[10px] text-muted-foreground text-center px-4 justify-center">
        <BellOff className="w-3 h-3" />
        Notifikasi Telegram bisa diaktifkan/dimatikan kapan saja.
      </div>
    </div>
  );
}
