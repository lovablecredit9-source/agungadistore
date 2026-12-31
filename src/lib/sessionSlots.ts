// Satu browser hanya menyimpan satu sesi login. Panel admin dan akun Saldo memakai sesi yang sama,
// sehingga login admin di perangkat yang sama menimpa sesi akun Saldo (pembelian lalu ditolak
// "Sesi login diperlukan"). Di sini tiap sesi disimpan per akun dan dipulihkan sesuai halaman:
// halaman /admin memakai sesi admin, halaman lain memakai sesi akun Saldo.
import { supabase } from "@/integrations/supabase/client";

export const WALLET_UID_KEY = "aas_wallet_auth_uid";
export const ADMIN_UID_KEY = "aas_admin_auth_uid";
const SLOT_PREFIX = "aas_session_slot:";

export type SessionKind = "wallet" | "admin";
type Slot = { access_token: string; refresh_token: string };

export function contextKind(pathname: string): SessionKind {
  // "/admin-post" adalah halaman toko, bukan panel admin.
  return pathname === "/admin" || pathname.startsWith("/admin/") ? "admin" : "wallet";
}

/**
 * Sesi yang tersimpan hanya dipulihkan bila browser sedang memakai sesi "pihak lain" yang dikenal
 * (atau tidak ada sesi). Sesi akun ketiga berarti login baru sedang berjalan: jangan ditimpa.
 */
export function shouldRestore(wantedUid: string | null, currentUid: string | null, otherUid: string | null, hasSlot: boolean): boolean {
  if (!wantedUid || !hasSlot || currentUid === wantedUid) return false;
  return currentUid === null || currentUid === otherUid;
}

const read = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };

function readSlot(uid: string): Slot | null {
  try {
    const slot = JSON.parse(read(SLOT_PREFIX + uid) || "null") as Slot | null;
    return slot?.access_token && slot.refresh_token ? slot : null;
  } catch { return null; }
}

export function dropSessionSlot(uid: string | null | undefined) {
  if (!uid) return;
  try { localStorage.removeItem(SLOT_PREFIX + uid); } catch { /* penyimpanan tidak tersedia */ }
}

function saveSlot(uid: string, slot: Slot) {
  try {
    localStorage.setItem(SLOT_PREFIX + uid, JSON.stringify({ access_token: slot.access_token, refresh_token: slot.refresh_token }));
    // Hanya akun Saldo, akun admin dan sesi yang sedang dipakai yang disimpan.
    const keep = new Set([uid, read(WALLET_UID_KEY), read(ADMIN_UID_KEY)].filter(Boolean).map((id) => SLOT_PREFIX + id));
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const key = localStorage.key(i);
      if (key?.startsWith(SLOT_PREFIX) && !keep.has(key)) localStorage.removeItem(key);
    }
  } catch { /* penyimpanan tidak tersedia */ }
}

let lastUid: string | null = null;
let started = false;

/** Dipasang sekali saat aplikasi mulai: mencatat sesi tiap akun setiap kali berubah. */
export function initSessionSlots() {
  if (started) return;
  started = true;
  supabase.auth.onAuthStateChange((event, session) => {
    // Hanya menyentuh penyimpanan lokal; memanggil supabase di sini bisa mengunci proses login.
    if (session?.user) { lastUid = session.user.id; saveSlot(session.user.id, session); }
    else if (event === "SIGNED_OUT") { dropSessionSlot(lastUid); lastUid = null; }
  });
  guardFunctionCalls();
  void ensureSession(contextKind(window.location.pathname));
  // Kembali ke tab ini setelah memakai panel admin (atau sebaliknya) di tab lain.
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") void ensureSession(contextKind(window.location.pathname));
  });
}

/** `supabase.functions` membuat klien baru setiap diakses, jadi pengecekan sesi dipasang pada aksesnya. */
function guardFunctionCalls() {
  const getter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(supabase), "functions")?.get;
  if (!getter) return;
  Object.defineProperty(supabase, "functions", {
    configurable: true,
    get() {
      const client = getter.call(supabase);
      const invoke = client.invoke.bind(client);
      client.invoke = async (name: string, options?: unknown) => {
        await ensureSessionForCall(name);
        return invoke(name, options);
      };
      return client;
    },
  });
}

// Satu pemulihan dalam satu waktu; permintaan untuk pihak lain menunggu giliran, bukan menumpang hasilnya.
let queue: Promise<unknown> = Promise.resolve();

/** Pastikan sesi yang aktif milik pihak yang sesuai. false = sesi itu tidak bisa dipulihkan. */
export function ensureSession(kind: SessionKind): Promise<boolean> {
  const run = queue.then(async () => {
    const wanted = read(kind === "admin" ? ADMIN_UID_KEY : WALLET_UID_KEY);
    if (!wanted) return true;
    const other = read(kind === "admin" ? WALLET_UID_KEY : ADMIN_UID_KEY);
    const { data } = await supabase.auth.getSession();
    const current = data.session?.user.id ?? null;
    if (current === wanted) return true;
    const slot = readSlot(wanted);
    if (!shouldRestore(wanted, current, other, !!slot)) return false;
    if (data.session) saveSlot(data.session.user.id, data.session);
    const { error } = await supabase.auth.setSession(slot!);
    if (error) { dropSessionSlot(wanted); return false; }
    return true;
  }).catch(() => false);
  queue = run;
  return run;
}

/** Fungsi login sendiri yang menentukan sesinya; jangan dipulihkan ke akun sebelumnya. */
const LOGIN_FUNCTIONS = new Set(["balance-auth", "auth-email"]);
export function ensureSessionForCall(functionName: string): Promise<boolean> {
  if (LOGIN_FUNCTIONS.has(functionName) || typeof window === "undefined") return Promise.resolve(true);
  return ensureSession(contextKind(window.location.pathname));
}

/** Pindah halaman di dalam aplikasi (mis. dari panel admin ke toko): pakai sesi milik halaman itu. */
export function ensureSessionForPath(pathname: string): void {
  void ensureSession(contextKind(pathname));
}
