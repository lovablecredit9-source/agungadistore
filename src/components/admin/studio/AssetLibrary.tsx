import { useEffect, useRef, useState } from "react";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Search, Send, Trash2, Upload, RefreshCw } from "lucide-react";
import AssetThumb from "./AssetThumb";
import { KIND_SHORT, formatBytes, readUpload, studio, type Asset, type Kind, type Overview } from "./api";

type Page = { items: Asset[]; total: number; page: number; page_size: number };
const KIND_TABS: { key: string; label: string; kinds?: Kind[] }[] = [
  { key: "all", label: "Semua" }, { key: "unicode", label: "Emoji", kinds: ["unicode"] }, { key: "png", label: "Ikon 3D", kinds: ["png"] },
  { key: "image", label: "Header", kinds: ["image"] }, { key: "sticker_static", label: "Stiker", kinds: ["sticker_static"] },
  { key: "sticker_animated", label: "Stiker animasi", kinds: ["sticker_animated", "sticker_video"] }, { key: "gif", label: "GIF", kinds: ["gif"] },
];

interface Props {
  overview: Overview;
  /** Picker mode: only these kinds, and tapping an asset returns it instead of opening its details. */
  pick?: { kinds: Kind[]; onPick: (a: Asset) => void };
}

/** Searchable, lazily loaded asset collection with upload, replace, delete and test send. */
export default function AssetLibrary({ overview, pick }: Props) {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [tab, setTab] = useState("all");
  const [category, setCategory] = useState("all");
  const [text, setText] = useState("");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<Asset | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [upName, setUpName] = useState("");
  const [upCat, setUpCat] = useState("custom");
  const [upFile, setUpFile] = useState<File | null>(null);
  const [showUpload, setShowUpload] = useState(false);
  const replaceRef = useRef<HTMLInputElement>(null);
  const [full, setFull] = useState<string | null>(null);

  useEffect(() => { const t = setTimeout(() => setQ(text.trim()), 350); return () => clearTimeout(t); }, [text]);
  const kinds = pick ? pick.kinds : KIND_TABS.find((k) => k.key === tab)?.kinds;
  const list = useInfiniteQuery({
    queryKey: ["tg-studio", "assets", kinds?.join(",") ?? "all", category, q],
    initialPageParam: 0,
    queryFn: ({ pageParam }) => studio<Page>("studio_assets", { kinds, category: category === "all" ? "" : category, q, page: pageParam }),
    getNextPageParam: (last) => ((last.page + 1) * last.page_size < last.total ? last.page + 1 : undefined),
  });
  const items = list.data?.pages.flatMap((p) => p.items) ?? [];
  const total = list.data?.pages[0]?.total ?? 0;
  const refresh = () => { qc.invalidateQueries({ queryKey: ["tg-studio"] }); };

  useEffect(() => {
    setFull(null);
    if (!open || !["gif", "sticker_video", "image"].includes(open.kind)) return;
    let alive = true;
    studio<{ url: string | null }>("studio_asset_url", { id: open.id }).then((r) => { if (alive) setFull(r.url); }).catch(() => null);
    return () => { alive = false; };
  }, [open]);

  const act = async (key: string, fn: () => Promise<unknown>, ok: string, close = false) => {
    setBusy(key);
    try { await fn(); toast({ title: ok }); refresh(); if (close) setOpen(null); }
    catch (e) { toast({ title: "Gagal", description: (e as Error).message, variant: "destructive" }); }
    finally { setBusy(null); }
  };

  const upload = async (file: File, extra: Record<string, unknown>, ok: string) => {
    setUploading(true);
    try {
      const f = await readUpload(file);
      await studio("studio_upload", { filename: file.name, ...f, ...extra });
      toast({ title: ok });
      setShowUpload(false); setUpFile(null); setUpName("");
      refresh();
      return true;
    } catch (e) { toast({ title: "Gagal", description: (e as Error).message, variant: "destructive" }); return false; }
    finally { setUploading(false); }
  };

  return (
    <div className="space-y-3" data-testid="studio-library">
      {!pick && (
        <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
          {KIND_TABS.map((k) => (
            <Button key={k.key} size="sm" variant={tab === k.key ? "default" : "outline"} className="shrink-0 h-8" onClick={() => setTab(k.key)}>{k.label}</Button>
          ))}
        </div>
      )}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Cari nama, contoh: dompet" className="pl-8" aria-label="Cari aset" />
        </div>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger className="sm:w-48" aria-label="Kategori"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua kategori</SelectItem>
            {overview.categories.map((c) => <SelectItem key={c.key} value={c.key}>{c.emoji} {c.name}</SelectItem>)}
          </SelectContent>
        </Select>
        {!pick && <Button variant="outline" className="gap-1.5 shrink-0" onClick={() => setShowUpload(true)}><Upload className="w-4 h-4" /> Unggah aset</Button>}
      </div>

      {list.isLoading ? (
        <p className="text-xs text-muted-foreground flex items-center gap-2 py-6 justify-center"><Loader2 className="w-4 h-4 animate-spin" /> Memuat koleksi...</p>
      ) : list.isError ? (
        <div className="text-xs text-center py-6 space-y-2"><p className="text-muted-foreground">Koleksi tidak bisa dimuat.</p><Button size="sm" variant="outline" onClick={() => list.refetch()}>Coba lagi</Button></div>
      ) : items.length === 0 ? (
        <p className="text-xs text-muted-foreground text-center py-6">Tidak ada aset yang cocok.</p>
      ) : (
        <>
          <p className="text-[11px] text-muted-foreground" data-testid="studio-library-count">{total.toLocaleString("id-ID")} aset</p>
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
            {items.map((a) => (
              <button key={a.id} type="button" onClick={() => (pick ? pick.onPick(a) : setOpen(a))} title={a.name}
                className={`rounded-xl border border-border bg-muted/40 p-1.5 text-left hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${a.is_active ? "" : "opacity-50"}`}>
                <AssetThumb url={a.preview_url} emoji={a.emoji} kind={a.kind} name={a.name} className={`w-full ${a.kind === "image" ? "aspect-[2/1]" : "aspect-square"} rounded-lg`} />
                <span className="block text-[10px] font-medium truncate mt-1">{a.name}</span>
                <span className="block text-[9px] text-muted-foreground truncate">{KIND_SHORT[a.kind]}</span>
              </button>
            ))}
          </div>
          {list.hasNextPage && (
            <Button variant="outline" size="sm" className="w-full" disabled={list.isFetchingNextPage} onClick={() => list.fetchNextPage()}>
              {list.isFetchingNextPage && <Loader2 className="w-4 h-4 animate-spin mr-1" />} Muat lagi
            </Button>
          )}
        </>
      )}

      <Dialog open={!!open} onOpenChange={(v) => { if (!v) setOpen(null); }}>
        <DialogContent className="max-w-sm max-h-[90vh] overflow-y-auto">
          {open && (
            <>
              <DialogHeader>
                <DialogTitle className="text-base">{open.name}</DialogTitle>
                <DialogDescription className="text-xs">ID {open.code} · {KIND_SHORT[open.kind]}{open.bytes ? ` · ${formatBytes(open.bytes)}` : ""}{open.width ? ` · ${open.width}×${open.height}` : ""}</DialogDescription>
              </DialogHeader>
              <div className="rounded-xl bg-muted p-3 flex items-center justify-center min-h-40">
                {full && open.kind === "sticker_video" ? <video src={full} autoPlay loop muted playsInline className="max-h-56" />
                  : full && (open.kind === "gif" || open.kind === "image") && !/\.mp4(\?|$)/.test(full) ? <img src={full} alt={open.name} className="max-h-56 rounded-lg" />
                  : full && open.kind === "gif" ? <video src={full} autoPlay loop muted playsInline className="max-h-56 rounded-lg" />
                  : <AssetThumb url={open.preview_url} emoji={open.emoji} kind={open.kind} name={open.name} className="w-40 h-40 text-7xl" />}
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Badge variant="secondary">{overview.categories.find((c) => c.key === open.category)?.name ?? open.category}</Badge>
                {open.is_builtin && <Badge variant="outline">Bawaan</Badge>}
                {open.emoji && open.kind !== "unicode" && <Badge variant="outline">{open.emoji}</Badge>}
              </div>
              <div className="flex items-center justify-between rounded-lg border border-border p-2.5">
                <Label htmlFor="asset-active" className="text-xs">Aktif (boleh dipakai bot)</Label>
                <Switch id="asset-active" checked={open.is_active} disabled={!!busy}
                  onCheckedChange={(v) => { setOpen({ ...open, is_active: v }); act("active", () => studio("studio_asset_update", { id: open.id, is_active: v }), v ? "Aset diaktifkan" : "Aset dinonaktifkan"); }} />
              </div>
              <div className="grid grid-cols-1 gap-2">
                <Button className="gap-1.5" disabled={!!busy} onClick={() => act("test", () => studio("studio_test", { asset_id: open.id }), "Terkirim ke Telegram owner")}>
                  {busy === "test" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />} Tes kirim ke owner
                </Button>
                {open.kind !== "unicode" && (
                  <Button variant="outline" className="gap-1.5" disabled={!!busy || uploading} onClick={() => replaceRef.current?.click()}>
                    {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Ganti file
                  </Button>
                )}
                <Button variant="destructive" className="gap-1.5" disabled={!!busy} onClick={() => setConfirmDelete(true)}><Trash2 className="w-4 h-4" /> Hapus aset</Button>
              </div>
              <input ref={replaceRef} type="file" className="hidden" accept=".png,.jpg,.jpeg,.webp,.tgs,.webm,.gif,.mp4"
                onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f && await upload(f, { replace_id: open.id, name: open.name, category: open.category }, "File aset diganti")) setOpen(null); }} />
            </>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus aset ini?</AlertDialogTitle>
            <AlertDialogDescription>{open?.name} dihapus dari koleksi. Menu atau pesan yang memakainya kembali ke aset bawaan.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={() => open && act("delete", () => studio("studio_asset_delete", { id: open.id }), "Aset dihapus", true)}>Hapus</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={showUpload} onOpenChange={setShowUpload}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base">Unggah aset baru</DialogTitle>
            <DialogDescription className="text-xs">PNG (ikon), JPG (header), WEBP 512 px (stiker), TGS (stiker animasi), WEBM 512 px maks 3 detik (stiker video), GIF atau MP4.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="up-file" className="text-xs">File</Label>
              <Input id="up-file" type="file" accept=".png,.jpg,.jpeg,.webp,.tgs,.webm,.gif,.mp4"
                onChange={(e) => { const f = e.target.files?.[0] ?? null; setUpFile(f); if (f && !upName) setUpName(f.name.replace(/\.[^.]+$/, "")); }} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="up-name" className="text-xs">Nama</Label>
              <Input id="up-name" value={upName} maxLength={60} onChange={(e) => setUpName(e.target.value)} placeholder="Contoh: Koin Promo" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Kategori</Label>
              <Select value={upCat} onValueChange={setUpCat}>
                <SelectTrigger aria-label="Kategori aset baru"><SelectValue /></SelectTrigger>
                <SelectContent>{overview.categories.map((c) => <SelectItem key={c.key} value={c.key}>{c.emoji} {c.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <Button className="w-full gap-1.5" disabled={!upFile || !upName.trim() || uploading} onClick={() => upFile && upload(upFile, { name: upName.trim(), category: upCat }, "Aset ditambahkan")}>
              {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />} Simpan aset
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
