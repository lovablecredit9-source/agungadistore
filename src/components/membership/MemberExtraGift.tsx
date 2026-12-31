import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { invokeWithPin } from "@/lib/pinPrompt";
import type { MembershipConfig, MembershipState } from "@/hooks/useStoreMembership";
const KINDS = { credits: "Kredit Game", gems: "Gems", voucher: "Voucher", storage: "Storage", ticket: "Tiket Lucky Draw" };
type Kind = keyof typeof KINDS;
export default function MemberExtraGift({ visitorId, config, state, onLoginRequired }: { visitorId: string | null; config: MembershipConfig; state?: MembershipState; onLoginRequired: () => void }) {
 const { toast } = useToast(); const qc = useQueryClient();
 const [open, setOpen] = useState(false); const [kind, setKind] = useState<Kind>("credits"); const [username, setUsername] = useState(""); const [recipient, setRecipient] = useState<{ id: string; username: string } | null>(null);
 const [quantity, setQuantity] = useState(1); const [code, setCode] = useState(""); const ref = useRef(crypto.randomUUID());
 const fail = (e: Error) => toast({ title: "Gift belum terkirim", description: e.message, variant: "destructive" });
 const lookup = useMutation({ mutationFn: async () => { const { data, error } = await supabase.functions.invoke("purchase-store-premium", { body: { action: "gift_lookup", visitorId, query: username } }); if (error || !data?.found) throw new Error(data?.error || "Username tidak ditemukan"); return data.recipient; }, onSuccess: setRecipient, onError: fail });
 const send = useMutation({ mutationFn: async () => { const { data, error } = await invokeWithPin("purchase-store-premium", { action: "gift_extra", visitorId, giftUsername: recipient!.username, confirmedRecipientId: recipient!.id, giftKind: kind, quantity: kind === "storage" || kind === "voucher" ? 1 : quantity, itemCode: code || undefined, requestId: ref.current }); if (error || data?.error || !data?.success) throw new Error(data?.error || "Gift belum berhasil"); return data; }, onSuccess: (data) => { toast({ title: "Gift terkirim", description: `${KINDS[kind]} ke @${data.recipient} · #${data.trx_id}` }); setOpen(false); ref.current = crypto.randomUUID(); void qc.invalidateQueries({ queryKey: ["store-membership-state"] }); window.dispatchEvent(new Event("game-credits-updated")); window.dispatchEvent(new Event("music-storage-updated")); }, onError: fail });
 const allowed = (Object.keys(KINDS) as Kind[]).filter((k) => config[`gift_${k}_enabled` as keyof MembershipConfig]);
 return <div className="mt-3 border-t pt-3">
  {allowed.length > 0 && <Button variant="outline" className="min-h-11 w-full" onClick={() => { if (!visitorId) return onLoginRequired(); setOpen(!open); setRecipient(null); setUsername(""); ref.current = crypto.randomUUID(); setKind(allowed[0]); }}>🎁 Gift hadiah yang saya miliki</Button>}
  {open && <div className="mt-3 space-y-3 rounded-xl border p-3"><p className="text-xs leading-relaxed text-muted-foreground">Hadiah dipindahkan dari akunmu, bukan dibuat gratis. Storage yang dipindahkan tetap memakai tanggal kedaluwarsa lama; filemu tidak dihapus.</p><div className="flex flex-wrap gap-2">{allowed.map((k) => <Button key={k} variant={kind === k ? "default" : "outline"} disabled={send.isPending} onClick={() => { setKind(k); setCode(""); ref.current = crypto.randomUUID(); }} className="min-h-10 text-xs">{KINDS[k]}</Button>)}</div>
   <label className="block text-xs font-bold">Username penerima<Input value={username} disabled={send.isPending} onChange={(e) => { setUsername(e.target.value); setRecipient(null); }} className="mt-1" /></label><Button variant="outline" disabled={lookup.isPending || send.isPending || username.trim().length < 3} onClick={() => lookup.mutate()}>Cari penerima hadiah</Button>
   {recipient && <p className="text-xs font-bold">Penerima terverifikasi: @{recipient.username}</p>}
   {kind === "voucher" || kind === "storage" ? <label className="block text-xs font-bold">Kode item milik saya<Input value={code} disabled={send.isPending} onChange={(e) => setCode(e.target.value)} className="mt-1" />{kind === "storage" && <span className="mt-1 block break-all text-[11px] font-normal text-muted-foreground">{state?.storage_items.filter((s) => !s.expires_at || new Date(s.expires_at).getTime() > Date.now()).map((s) => `${s.voucher_code} (${s.storage_mb} MB)`).join(" · ") || "Tidak ada Storage aktif untuk dipindahkan."}</span>}</label> : <label className="block text-xs font-bold">Jumlah hadiah<Input type="number" min={1} max={10000} value={quantity} disabled={send.isPending} onChange={(e) => setQuantity(Number(e.target.value))} className="mt-1" /></label>}
   <Button className="min-h-11 w-full" disabled={!recipient || send.isPending || ((kind === "voucher" || kind === "storage") && !code.trim())} onClick={() => send.mutate()}>{send.isPending ? "Mengirim…" : recipient ? `Konfirmasi kirim ${KINDS[kind]} ke @${recipient.username}` : "Pilih penerima dahulu"}</Button>
  </div>}
  {state?.extra_gifts?.map((g) => <p key={g.trx_id} className="mt-2 text-xs leading-relaxed">{g.quantity} {KINDS[g.kind as Kind] || g.kind} → @{g.recipient_username} · #{g.trx_id} · {g.status === "sent" ? "Terkirim" : g.status}</p>)}
 </div>;
}
