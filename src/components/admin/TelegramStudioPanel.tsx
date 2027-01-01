import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { AlertTriangle, CheckCircle2, Loader2, Send, Sparkles, Trash2 } from "lucide-react";
import AssetLibrary from "./studio/AssetLibrary";
import SlotMapping from "./studio/SlotMapping";
import { PROFILE_LABEL, THEME_LABEL, studio, type LogRow, type Overview, type Profile } from "./studio/api";

const TABS = [
  { key: "ringkasan", label: "Ringkasan" }, { key: "koleksi", label: "Koleksi" }, { key: "menu", label: "Menu & Pesan" },
  { key: "tombol", label: "Tombol" }, { key: "bot", label: "Per Bot" }, { key: "riwayat", label: "Riwayat" },
];
const STATUS_LABEL: Record<string, string> = { sent: "Terkirim", failed: "Gagal", fallback: "Teks saja", skipped: "Dilewati" };
const TOGGLES: { field: keyof Profile; label: string }[] = [
  { field: "enabled", label: "Tampilan visual aktif" }, { field: "headers_enabled", label: "Header menu" }, { field: "animations_enabled", label: "Animasi pesan" },
  { field: "button_colors", label: "Warna tombol" }, { field: "button_icons", label: "Ikon tombol otomatis" }, { field: "use_shared", label: "Pakai koleksi bersama" },
];

/** Admin → Telegram → 3D Emoji & Animation Studio. Everything here works without Telegram Premium. */
export default function TelegramStudioPanel() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((t) => t.key === params.get("studio")) ? params.get("studio")! : "ringkasan";
  const setTab = (k: string) => setParams((prev) => { const n = new URLSearchParams(prev); n.set("studio", k); return n; }, { replace: true });
  const [busy, setBusy] = useState<string | null>(null);
  const [iconProfile, setIconProfile] = useState("shared");
  const [iconLabel, setIconLabel] = useState("");
  const [iconEmoji, setIconEmoji] = useState("");
  const [errorsOnly, setErrorsOnly] = useState(false);

  const overview = useQuery({ queryKey: ["tg-studio", "overview"], queryFn: () => studio<Overview>("studio_get") });
  const logs = useQuery({ queryKey: ["tg-studio", "log", errorsOnly], queryFn: () => studio<{ items: LogRow[] }>("studio_log", { errors: errorsOnly }), enabled: tab === "riwayat" });

  const run = async (key: string, action: string, body: Record<string, unknown>, ok: string) => {
    setBusy(key);
    try {
      await studio(action, body);
      toast({ title: ok });
      await qc.invalidateQueries({ queryKey: ["tg-studio"] });
      return true;
    } catch (e) {
      toast({ title: "Gagal", description: (e as Error).message, variant: "destructive" });
      return false;
    } finally { setBusy(null); }
  };

  const o = overview.data;
  return (
    <Card data-testid="tg-studio-panel" className="min-w-0 overflow-hidden">
      <CardContent className="p-4 space-y-3 min-w-0">
        <div>
          <p className="font-bold text-sm flex items-center gap-1.5"><Sparkles className="w-4 h-4 text-primary" /> 3D Emoji &amp; Animation Studio</p>
          <p className="text-[11px] text-muted-foreground">Ikon 3D, stiker, GIF, dan header menu buatan toko. Dikirim sebagai gambar dan stiker biasa, jadi jalan tanpa Telegram Premium.</p>
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1" role="tablist" aria-label="Bagian Studio">
          {TABS.map((t) => (
            <Button key={t.key} role="tab" aria-selected={tab === t.key} size="sm" variant={tab === t.key ? "default" : "outline"} className="shrink-0 h-8" onClick={() => setTab(t.key)}>{t.label}</Button>
          ))}
        </div>

        {overview.isLoading ? (
          <p className="text-xs text-muted-foreground flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Memuat Studio...</p>
        ) : overview.isError || !o ? (
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">Studio tidak bisa dimuat.</p>
            <Button size="sm" variant="outline" onClick={() => overview.refetch()}>Coba lagi</Button>
          </div>
        ) : (
          <>
            {tab === "ringkasan" && (
              <div className="space-y-3" data-testid="studio-overview">
                <div className={`rounded-xl border p-3 text-xs flex gap-2 ${o.api.ok ? "border-primary/40 bg-primary/5" : "border-destructive/40 bg-destructive/10"}`} data-testid="studio-api">
                  {o.api.ok ? <CheckCircle2 className="w-4 h-4 shrink-0 text-primary" /> : <AlertTriangle className="w-4 h-4 shrink-0 text-destructive" />}
                  <div className="min-w-0">
                    <p className="font-bold">{o.api.ok ? `Telegram API terhubung (@${o.api.username})` : "Telegram API tidak terhubung"}</p>
                    <p className="text-muted-foreground">{o.api.ok ? (o.owner_set ? "Tes kirim akan masuk ke chat owner." : "ID owner belum diisi, tes kirim belum bisa dipakai.") : o.api.error}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div className="rounded-xl border border-border p-2.5"><p className="text-lg font-bold" data-testid="studio-total">{o.total.toLocaleString("id-ID")}</p><p className="text-[11px] text-muted-foreground">Total aset</p></div>
                  {o.kinds.map((k) => (
                    <div key={k.key} className="rounded-xl border border-border p-2.5"><p className="text-lg font-bold">{k.count.toLocaleString("id-ID")}</p><p className="text-[11px] text-muted-foreground">{k.label}</p></div>
                  ))}
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-muted/50 p-2"><p className="text-sm font-bold">{o.stats.sent_24h}</p><p className="text-[10px] text-muted-foreground">Terkirim 24 jam</p></div>
                  <div className="rounded-xl bg-muted/50 p-2"><p className="text-sm font-bold">{o.stats.failed_24h}</p><p className="text-[10px] text-muted-foreground">Gagal 24 jam</p></div>
                  <div className="rounded-xl bg-muted/50 p-2"><p className="text-sm font-bold">{o.stats.cached_files}</p><p className="text-[10px] text-muted-foreground">File tersimpan di Telegram</p></div>
                </div>
                <p className="text-xs font-bold">Kategori</p>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {o.categories.map((c) => (
                    <li key={c.key} className="min-w-0 flex items-center justify-between gap-2 rounded-xl border border-border px-3 py-2">
                      <span className="text-xs min-w-0 truncate">{c.emoji} {c.name} <span className="text-muted-foreground">({c.count})</span></span>
                      <Switch checked={c.is_active} disabled={!!busy} aria-label={`Aktifkan kategori ${c.name}`}
                        onCheckedChange={(v) => run(`cat-${c.key}`, "studio_category", { key: c.key, is_active: v }, v ? "Kategori diaktifkan" : "Kategori dimatikan")} />
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {tab === "koleksi" && <AssetLibrary overview={o} />}
            {tab === "menu" && <SlotMapping overview={o} busy={busy} run={run} />}

            {tab === "tombol" && (
              <div className="space-y-3" data-testid="studio-buttons">
                <p className="text-[11px] text-muted-foreground">Tombol memakai emoji biasa dan warna bawaan Telegram: biru untuk menu, hijau untuk bayar dan konfirmasi, merah untuk batal dan hapus. Ganti ikon sebuah tombol dengan menulis namanya di bawah.</p>
                <div className="grid sm:grid-cols-[1fr_1fr_5rem_auto] gap-2 items-end">
                  <div className="space-y-1"><Label className="text-xs">Bot</Label>
                    <Select value={iconProfile} onValueChange={setIconProfile}>
                      <SelectTrigger aria-label="Bot untuk ikon tombol"><SelectValue /></SelectTrigger>
                      <SelectContent>{o.profiles.map((p) => <SelectItem key={p.key} value={p.key}>{PROFILE_LABEL[p.key] ?? p.name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1"><Label htmlFor="icon-label" className="text-xs">Nama tombol</Label><Input id="icon-label" value={iconLabel} maxLength={40} onChange={(e) => setIconLabel(e.target.value)} placeholder="Contoh: Saldo" /></div>
                  <div className="space-y-1"><Label htmlFor="icon-emoji" className="text-xs">Ikon</Label><Input id="icon-emoji" value={iconEmoji} maxLength={8} onChange={(e) => setIconEmoji(e.target.value)} placeholder="💰" /></div>
                  <Button disabled={!iconLabel.trim() || !iconEmoji.trim() || !!busy} onClick={async () => { if (await run("icon", "studio_button_icon", { profile: iconProfile, label: iconLabel, emoji: iconEmoji }, "Ikon tombol disimpan")) { setIconLabel(""); setIconEmoji(""); } }}>Simpan</Button>
                </div>
                {o.button_icons.length === 0 ? <p className="text-xs text-muted-foreground">Belum ada ikon yang diganti. Semua tombol memakai ikon bawaannya.</p> : (
                  <ul className="space-y-1.5">
                    {o.button_icons.map((b) => (
                      <li key={`${b.profile}:${b.label}`} className="flex items-center justify-between gap-2 rounded-xl border border-border px-3 py-1.5">
                        <span className="text-xs min-w-0 truncate">{b.emoji} {b.label} <span className="text-muted-foreground">· {PROFILE_LABEL[b.profile] ?? b.profile}</span></span>
                        <Button size="icon" variant="ghost" className="h-8 w-8 shrink-0" aria-label={`Hapus ikon ${b.label}`} disabled={!!busy} onClick={() => run("icon-del", "studio_button_icon", { profile: b.profile, label: b.label, emoji: "" }, "Ikon tombol dihapus")}><Trash2 className="w-4 h-4" /></Button>
                      </li>
                    ))}
                  </ul>
                )}
                <Button variant="outline" className="gap-1.5" disabled={!!busy} onClick={() => run("btn-test", "studio_test", { buttons: true }, "Contoh tombol terkirim ke owner")}>
                  {busy === "btn-test" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />} Kirim contoh tombol ke owner
                </Button>
              </div>
            )}

            {tab === "bot" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3" data-testid="studio-bots">
                {o.profiles.filter((p) => p.key !== "shared").map((p) => (
                  <div key={p.key} className="min-w-0 rounded-xl border border-border p-3 space-y-2" data-testid={`profile-${p.key}`}>
                    <p className="text-xs font-bold">{PROFILE_LABEL[p.key] ?? p.name}</p>
                    {TOGGLES.map((t) => (
                      <div key={t.field} className="flex items-center justify-between gap-2">
                        <Label htmlFor={`${p.key}-${t.field}`} className="text-xs font-normal">{t.label}</Label>
                        <Switch id={`${p.key}-${t.field}`} checked={!!p[t.field]} disabled={!!busy} onCheckedChange={(v) => run(`p-${p.key}`, "studio_profile", { key: p.key, [t.field]: v }, "Pengaturan disimpan")} />
                      </div>
                    ))}
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <div className="space-y-1"><Label className="text-xs">Tema header</Label>
                        <Select value={p.theme} onValueChange={(v) => run(`p-${p.key}`, "studio_profile", { key: p.key, theme: v }, "Tema disimpan")}>
                          <SelectTrigger aria-label={`Tema ${p.name}`}><SelectValue /></SelectTrigger>
                          <SelectContent>{o.themes.map((t) => <SelectItem key={t} value={t}>{THEME_LABEL[t] ?? t}</SelectItem>)}</SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1"><Label htmlFor={`${p.key}-cd`} className="text-xs">Jeda animasi (detik)</Label>
                        <Input id={`${p.key}-cd`} type="number" inputMode="numeric" min={0} max={86400} defaultValue={p.cooldown_seconds} key={p.cooldown_seconds}
                          onBlur={(e) => { const n = Number(e.target.value); if (n !== p.cooldown_seconds) run(`p-${p.key}`, "studio_profile", { key: p.key, cooldown_seconds: n }, "Jeda disimpan"); }} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {tab === "riwayat" && (
              <div className="space-y-2" data-testid="studio-log">
                <div className="flex items-center justify-between">
                  <Label htmlFor="log-errors" className="text-xs">Hanya yang gagal</Label>
                  <Switch id="log-errors" checked={errorsOnly} onCheckedChange={setErrorsOnly} />
                </div>
                {logs.isLoading ? <p className="text-xs text-muted-foreground flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Memuat riwayat...</p>
                  : logs.isError ? <div className="flex items-center justify-between"><p className="text-xs text-muted-foreground">Riwayat tidak bisa dimuat.</p><Button size="sm" variant="outline" onClick={() => logs.refetch()}>Coba lagi</Button></div>
                  : !logs.data?.items.length ? <p className="text-xs text-muted-foreground">{errorsOnly ? "Tidak ada pengiriman yang gagal." : "Belum ada pengiriman."}</p>
                  : (
                    <ul className="space-y-1.5">
                      {logs.data.items.map((l) => (
                        <li key={l.id} className="rounded-xl border border-border px-3 py-2 text-[11px]">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold truncate">{l.asset_code || l.slot}</span>
                            <Badge variant={l.status === "failed" ? "destructive" : "secondary"} className="shrink-0">{STATUS_LABEL[l.status] ?? l.status}</Badge>
                          </div>
                          <p className="text-muted-foreground truncate">{new Date(l.created_at).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })} · {PROFILE_LABEL[l.profile] ?? l.profile} · {l.method.replace("send", "")}{l.detail ? ` · ${l.detail}` : ""}</p>
                        </li>
                      ))}
                    </ul>
                  )}
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
