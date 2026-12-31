// Aturan kepemilikan percakapan (tiket & chat admin): daftar mengikuti akun saldo yang sedang login,
// bukan satu daftar per perangkat, supaya riwayat akun A tidak tampil di akun B. Murni, diuji Vitest.

/** Daftar ID tiket lama yang tersimpan di perangkat (format lama, tanpa pemilik). */
export function chatLocalIds(raw: string | null): string[] {
  try { const v = JSON.parse(raw || "[]"); return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && x.length > 0).slice(-200) : []; } catch { return []; }
}

const normName = (s: string) => String(s || "").trim().toLowerCase().replace(/\s+/g, " ");
const normPhone = (s: string) => { let d = String(s || "").replace(/\D/g, ""); if (d.startsWith("0")) d = "62" + d.slice(1); else if (d.startsWith("8")) d = "62" + d; return d; };

export interface OwnedTicket { id: string; visitor_id?: string | null; name?: string | null; phone?: string | null; created_at: string }

/**
 * Tiket yang boleh tampil untuk pemilik ini. `owner` = ID akun saldo yang login (atau ID perangkat bila belum login).
 * Tiket lama tanpa pemilik hanya ikut bila nama dan nomor HP-nya sama dengan akun yang login
 * (atau bila tidak ada akun yang login: milik perangkat ini).
 */
export function ticketsForAccount<T extends OwnedTicket>(list: T[], owner: string, account: { username: string; phone: string } | null): T[] {
  const seen = new Set<string>();
  return list.filter((t) => {
    if (!t?.id || seen.has(t.id)) return false;
    const mine = t.visitor_id ? t.visitor_id === owner
      : account ? normName(t.name || "") === normName(account.username) && normPhone(t.phone || "") === normPhone(account.phone) : true;
    if (mine) seen.add(t.id);
    return mine;
  }).sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
}

const GUEST_KEY = "chat_guest_id";
/**
 * Pemilik percakapan saat tidak ada akun yang login. ID perangkat dipakai kecuali ID itu milik sebuah akun saldo
 * (maka dipakai ID tamu terpisah); selama belum diketahui, tidak ada percakapan yang dimuat.
 */
export function guestChatOwner(deviceId: string, deviceIsAccount: boolean | null, store: Pick<Storage, "getItem" | "setItem"> = localStorage): string {
  if (deviceIsAccount === false) return deviceId;
  if (deviceIsAccount === null) return "";
  let id = store.getItem(GUEST_KEY);
  if (!id) { id = `guest-${crypto.randomUUID()}`; store.setItem(GUEST_KEY, id); }
  return id;
}
