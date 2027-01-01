import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { Sparkles, Loader2, Send, Download, Trash2, CheckCircle2, AlertTriangle } from "lucide-react";

type Icons = "auto" | "on" | "off";
interface EmojiInfo {
  settings: { enabled: boolean; colors: boolean; icons: Icons; premium: boolean };
  total: number;
  checked_at: string | null;
  packs: { name: string; count: number }[];
  manual: { emoji: string; custom_emoji_id: string }[];
}

const ICON_LABEL: Record<Icons, string> = { auto: "Otomatis", on: "Selalu", off: "Mati" };

/** Admin settings for Telegram premium (animated) emoji and coloured bot buttons. */
export default function TelegramEmojiPanel() {
  const { toast } = useToast();
  const [info, setInfo] = useState<EmojiInfo | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [pack, setPack] = useState("");
  const [emoji, setEmoji] = useState("");
  const [emojiId, setEmojiId] = useState("");

  const call = useCallback(async (action: string, extra: Record<string, unknown> = {}) => {
    const { data, error } = await supabase.functions.invoke("telegram-manage", { body: { action, ...extra } });
    if (error || data?.error) return { error: (data?.error as string) || "Tidak bisa menghubungi server. Coba lagi." };
    return { data };
  }, []);

  const load = useCallback(async () => {
    const r = await call("emoji_get");
    if (r.error) { setFailed(true); return; }
    setFailed(false);
    setInfo(r.data as EmojiInfo);
  }, [call]);

  useEffect(() => { load(); }, [load]);

  const run = async (key: string, action: string, extra: Record<string, unknown>, okMsg: string) => {
    setBusy(key);
    const r = await call(action, extra);
    setBusy(null);
    if (r.error) { toast({ title: "Gagal", description: r.error, variant: "destructive" }); return null; }
    toast({ title: okMsg });
    await load();
    return r.data;
  };

  const save = (patch: Partial<EmojiInfo["settings"]>) => {
    if (!info) return;
    const s = { ...info.settings, ...patch };
    setInfo({ ...info, settings: s });
    run("save", "emoji_save", { enabled: s.enabled, colors: s.colors, icons: s.icons }, "Pengaturan emoji disimpan");
  };

  const test = async () => {
    setBusy("test");
    const r = await call("emoji_test");
    setBusy(null);
    if (r.error) { toast({ title: "Gagal", description: r.error, variant: "destructive" }); return; }
    toast(r.data?.premium
      ? { title: "Emoji premium aktif", description: "Telegram menampilkan emoji animasi dari bot ini." }
      : { title: "Pesan tes terkirim", description: "Telegram masih mengubahnya jadi emoji biasa. Akun pemilik bot perlu Telegram Premium." });
    load();
  };

  if (failed) {
    return (
      <Card><CardContent className="p-4 flex items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">Pengaturan emoji tidak bisa dimuat.</p>
        <Button size="sm" variant="outline" onClick={load}>Coba lagi</Button>
      </CardContent></Card>
    );
  }
  if (!info) return <Card><CardContent className="p-4 flex justify-center"><Loader2 className="w-4 h-4 animate-spin text-muted-foreground" /></CardContent></Card>;

  const s = info.settings;
  return (
    <Card data-testid="tg-emoji-panel">
      <CardContent className="p-4 space-y-3">
        <p className="font-bold text-sm flex items-center gap-1.5"><Sparkles className="w-4 h-4 text-primary" /> Emoji Premium &amp; Warna Tombol</p>

        <div className={`rounded-xl border p-3 text-xs flex gap-2 ${s.premium ? "border-emerald-500/40 bg-emerald-500/10" : "border-amber-500/40 bg-amber-500/10"}`} data-testid="tg-emoji-status">
          {s.premium ? <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" /> : <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />}
          <div className="min-w-0">
            <p className="font-bold">{s.premium ? "Emoji premium tampil di bot" : "Emoji premium belum tampil"}</p>
            <p className="text-muted-foreground">
              {s.premium
                ? "Telegram menerima emoji animasi dari bot ini."
                : "Telegram hanya menampilkan emoji premium bila akun pemilik bot berlangganan Telegram Premium. Sampai itu aktif, pengguna melihat emoji biasa. Bot memeriksa ulang sendiri setiap kali mengirim pesan."}
            </p>
            <p className="text-muted-foreground mt-1">{info.total.toLocaleString("id-ID")} emoji sudah punya versi premium.</p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div><Label className="text-xs">Emoji premium di tulisan</Label><p className="text-[10px] text-muted-foreground">Emoji biasa diganti versi animasi di semua pesan bot.</p></div>
          <Switch checked={s.enabled} onCheckedChange={(v) => save({ enabled: v })} aria-label="Emoji premium di tulisan" />
        </div>
        <div className="flex items-center justify-between gap-3">
          <div><Label className="text-xs">Tombol berwarna</Label><p className="text-[10px] text-muted-foreground">Biru untuk menu, hijau untuk bayar/konfirmasi, merah untuk batal/hapus.</p></div>
          <Switch checked={s.colors} onCheckedChange={(v) => save({ colors: v })} aria-label="Tombol berwarna" />
        </div>
        <div>
          <Label className="text-xs">Ikon premium di tombol</Label>
          <div className="mt-1 grid grid-cols-3 gap-1.5">
            {(Object.keys(ICON_LABEL) as Icons[]).map((k) => (
              <Button key={k} size="sm" variant={s.icons === k ? "default" : "outline"} className="h-8 text-xs" onClick={() => save({ icons: k })}>{ICON_LABEL[k]}</Button>
            ))}
          </div>
          <p className="text-[10px] text-muted-foreground mt-1">Otomatis: ikon dipakai setelah Telegram terbukti menampilkan emoji premium, supaya tombol tidak kehilangan emojinya.</p>
        </div>

        <Button size="sm" variant="outline" className="w-full gap-1.5" onClick={test} disabled={busy === "test"}>
          {busy === "test" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />} Kirim pesan tes ke owner
        </Button>

        <div className="pt-2 border-t space-y-2">
          <Label className="text-xs">Tambah pack emoji dari Telegram</Label>
          <div className="flex gap-2">
            <Input value={pack} onChange={(e) => setPack(e.target.value)} placeholder="https://t.me/addemoji/NamaPack" className="min-w-0" />
            <Button size="sm" className="shrink-0 gap-1" disabled={!pack.trim() || busy === "import"}
              onClick={async () => { if (await run("import", "emoji_import", { pack, replace: true }, "Pack emoji ditambahkan")) setPack(""); }}>
              {busy === "import" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />} Tambah
            </Button>
          </div>
          <p className="text-[10px] text-muted-foreground">Pack yang baru ditambahkan menggantikan emoji yang sama dari pack lama.</p>
          {info.packs.length > 0 && (
            <ul className="space-y-1">
              {info.packs.map((p) => (
                <li key={p.name} className="flex items-center justify-between gap-2 rounded-lg bg-muted/50 px-2.5 py-1.5 text-xs">
                  <span className="truncate font-medium">{p.name}</span>
                  <span className="flex items-center gap-1 shrink-0 text-muted-foreground">
                    {p.count} emoji
                    <Button size="sm" variant="ghost" className="h-7 w-7 p-0" aria-label={`Hapus pack ${p.name}`} disabled={busy === `rm-${p.name}`}
                      onClick={() => run(`rm-${p.name}`, "emoji_remove_pack", { pack: p.name }, "Pack dihapus")}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </span>
                </li>
              ))}
            </ul>
          )}
          <Button size="sm" variant="outline" className="w-full" disabled={busy === "defaults"} onClick={() => run("defaults", "emoji_import", { defaults: true }, "Pack bawaan dimuat")}>
            {busy === "defaults" && <Loader2 className="w-4 h-4 animate-spin mr-1" />} Lengkapi dari pack bawaan
          </Button>
          <p className="text-[10px] text-muted-foreground">Mengisi emoji yang belum punya versi premium tanpa mengubah pilihanmu.</p>
        </div>

        <div className="pt-2 border-t space-y-2">
          <Label className="text-xs">Atur satu emoji sendiri</Label>
          <div className="flex gap-2">
            <Input value={emoji} onChange={(e) => setEmoji(e.target.value)} placeholder="💰" className="w-16 text-center" aria-label="Emoji biasa" />
            <Input value={emojiId} onChange={(e) => setEmojiId(e.target.value.replace(/\D/g, ""))} placeholder="ID emoji premium" inputMode="numeric" className="min-w-0" aria-label="ID emoji premium" />
            <Button size="sm" className="shrink-0" disabled={!emoji.trim() || !emojiId || busy === "set"}
              onClick={async () => { if (await run("set", "emoji_set", { emoji, custom_emoji_id: emojiId }, "Emoji disimpan")) { setEmoji(""); setEmojiId(""); } }}>
              Simpan
            </Button>
          </div>
          {info.manual.length > 0 && (
            <ul className="flex flex-wrap gap-1.5">
              {info.manual.map((m) => (
                <li key={m.emoji} className="flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs">
                  {m.emoji} <span className="text-muted-foreground">{m.custom_emoji_id}</span>
                  <button type="button" className="text-muted-foreground hover:text-destructive" aria-label={`Hapus ${m.emoji}`}
                    onClick={() => run("unset", "emoji_set", { emoji: m.emoji, custom_emoji_id: "" }, "Emoji dikembalikan")}>×</button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
