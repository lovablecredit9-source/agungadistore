import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Send } from "lucide-react";
import AssetThumb from "./AssetThumb";
import AssetLibrary from "./AssetLibrary";
import { PROFILE_LABEL, type Kind, type Overview } from "./api";

const REASON: Record<string, string> = {
  profile_off: "Bot ini dimatikan", headers_off: "Header bot ini mati", animations_off: "Animasi bot ini mati", slot_off: "Dimatikan",
  no_asset: "Belum ada aset", asset_off: "Aset nonaktif", category_off: "Kategori nonaktif",
};
interface Props { overview: Overview; busy: string | null; run: (key: string, action: string, body: Record<string, unknown>, ok: string) => Promise<boolean> }

/** Which header each menu shows and which animation each message type plays, per bot. */
export default function SlotMapping({ overview, busy, run }: Props) {
  const [profile, setProfile] = useState("main");
  const [picking, setPicking] = useState<{ slot: string; label: string; kinds: Kind[] } | null>(null);
  const used = new Map(overview.used_assets.map((a) => [a.id, a]));
  const row = (slot: { key: string; label: string }, kinds: Kind[]) => {
    const r = overview.resolved[profile]?.[slot.key];
    const a = r?.asset_id ? used.get(r.asset_id) : undefined;
    return (
      <li key={slot.key} className="min-w-0 rounded-xl border border-border p-2.5 space-y-2" data-testid={`slot-${slot.key}`}>
        <div className="flex items-center gap-2.5">
          <AssetThumb url={a?.preview_url ?? null} kind={a?.kind ?? "image"} name={a?.name ?? slot.label} className={`${kinds[0] === "image" ? "w-20 h-10" : "w-12 h-12"} rounded-lg bg-muted shrink-0`} />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold truncate">{slot.label}</p>
            <p className="text-[11px] text-muted-foreground truncate">{a ? `${a.name}${r?.custom ? "" : " (bawaan)"}` : REASON[r?.reason ?? ""] ?? "Tidak aktif"}</p>
          </div>
          <Switch checked={r?.enabled !== false} disabled={!!busy} aria-label={`Aktifkan ${slot.label}`}
            onCheckedChange={(v) => run(`sw-${slot.key}`, "studio_slot", { profile, slot: slot.key, asset_id: r?.custom ? r.asset_id : null, enabled: v }, v ? "Diaktifkan" : "Dimatikan")} />
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Button size="sm" variant="outline" className="h-8" disabled={!!busy} onClick={() => setPicking({ slot: slot.key, label: slot.label, kinds })}>Pilih aset</Button>
          {r?.custom && <Button size="sm" variant="ghost" className="h-8" disabled={!!busy} onClick={() => run(`rs-${slot.key}`, "studio_slot", { profile, slot: slot.key, reset: true }, "Kembali ke bawaan")}>Pakai bawaan</Button>}
          <Button size="sm" variant="ghost" className="h-8 gap-1" disabled={!!busy || !a} onClick={() => run(`ts-${slot.key}`, "studio_test", { profile, slot: slot.key }, "Terkirim ke Telegram owner")}>
            {busy === `ts-${slot.key}` ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />} Tes
          </Button>
        </div>
      </li>
    );
  };
  return (
    <div className="space-y-3" data-testid="studio-mapping">
      <Select value={profile} onValueChange={setProfile}>
        <SelectTrigger aria-label="Pilih bot"><SelectValue /></SelectTrigger>
        <SelectContent>{overview.profiles.filter((p) => p.key !== "shared").map((p) => <SelectItem key={p.key} value={p.key}>{PROFILE_LABEL[p.key] ?? p.name}</SelectItem>)}</SelectContent>
      </Select>
      <p className="text-[11px] text-muted-foreground">Header tampil sebagai foto di atas menu. Kalau teks menunya lebih dari 1.024 huruf, menu tetap berupa teks.</p>
      <p className="text-xs font-bold">Header menu</p>
      <ul className="grid grid-cols-1 md:grid-cols-2 gap-2">{overview.menu_slots.map((s) => row(s, ["image"]))}</ul>
      <p className="text-xs font-bold pt-1">Animasi jenis pesan</p>
      <ul className="grid grid-cols-1 md:grid-cols-2 gap-2">{overview.event_slots.map((s) => row(s, ["sticker_video", "sticker_animated", "sticker_static", "gif"]))}</ul>

      <Dialog open={!!picking} onOpenChange={(v) => { if (!v) setPicking(null); }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-base">Pilih aset: {picking?.label}</DialogTitle>
            <DialogDescription className="text-xs">Berlaku untuk {PROFILE_LABEL[profile]}.</DialogDescription>
          </DialogHeader>
          {picking && (
            <AssetLibrary overview={overview} pick={{ kinds: picking.kinds, onPick: async (a) => {
              const slot = picking.slot; setPicking(null);
              await run(`pk-${slot}`, "studio_slot", { profile, slot, asset_id: a.id, enabled: true }, "Aset dipasang");
            } }} />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
