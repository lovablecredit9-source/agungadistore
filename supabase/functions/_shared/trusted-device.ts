// Perangkat terpercaya: token acak yang dikeluarkan server dan disimpan di perangkat; server hanya menyimpan HMAC-nya.
// "Perangkat baru" ditentukan dari token ini, BUKAN dari alamat IP atau teks perangkat kiriman browser.
export const DEVICE_TRUST_AGE_DAYS = 3;
const TOKEN_RE = /^[A-Za-z0-9_-]{40,64}$/;

export function isDeviceToken(v: unknown): v is string {
  return typeof v === "string" && TOKEN_RE.test(v);
}

export function newDeviceToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function deviceTokenHash(walletId: string, token: string, pepper: string): Promise<string> {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(`${pepper}|trusted-device`), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(`${walletId}:${token}`));
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Terpercaya = perangkat pertama akun ini, atau sudah dikenal minimal DEVICE_TRUST_AGE_DAYS hari. */
export function isTrustedAge(firstSeenAt: string | Date, isFirstDevice: boolean, nowMs = Date.now()): boolean {
  if (isFirstDevice) return true;
  return nowMs - new Date(firstSeenAt).getTime() >= DEVICE_TRUST_AGE_DAYS * 86400000;
}

export type DeviceState = { known: boolean; trusted: boolean; firstSeenAt: string | null };

/** Hanya membaca: apakah token ini milik perangkat yang dikenal akun ini? */
// deno-lint-ignore no-explicit-any
export async function checkDevice(admin: any, walletId: string, token: unknown, pepper: string): Promise<DeviceState> {
  if (!isDeviceToken(token)) return { known: false, trusted: false, firstSeenAt: null };
  const { data: row } = await admin.from("trusted_devices").select("id, first_seen_at")
    .eq("token_hash", await deviceTokenHash(walletId, token, pepper)).eq("user_balance_id", walletId).is("revoked_at", null).maybeSingle();
  if (!row) return { known: false, trusted: false, firstSeenAt: null };
  const { data: first } = await admin.from("trusted_devices").select("id").eq("user_balance_id", walletId).order("first_seen_at", { ascending: true }).limit(1).maybeSingle();
  return { known: true, trusted: isTrustedAge(row.first_seen_at, first?.id === row.id), firstSeenAt: row.first_seen_at };
}

/**
 * Dipanggil saat login berhasil. Perangkat dikenal -> perbarui waktu terakhir. Belum dikenal -> daftarkan dan
 * kembalikan token untuk disimpan perangkat. seedFirstSeen dipakai sekali untuk perangkat yang sudah ada di riwayat
 * login sebelum fitur ini ada, supaya tidak dianggap baru.
 */
// deno-lint-ignore no-explicit-any
export async function touchDevice(admin: any, walletId: string, token: unknown, label: string | null, pepper: string, seedFirstSeen: string | null = null): Promise<DeviceState & { token: string }> {
  const now = new Date().toISOString();
  if (isDeviceToken(token)) {
    const state = await checkDevice(admin, walletId, token, pepper);
    if (state.known) {
      await admin.from("trusted_devices").update({ last_seen_at: now, ...(label ? { label: label.slice(0, 160) } : {}) })
        .eq("token_hash", await deviceTokenHash(walletId, token, pepper));
      return { ...state, token };
    }
  }
  const tok = isDeviceToken(token) ? token : newDeviceToken();
  const { count } = await admin.from("trusted_devices").select("id", { count: "exact", head: true }).eq("user_balance_id", walletId);
  const isFirst = (count ?? 0) === 0;
  const firstSeen = seedFirstSeen && isFirst ? seedFirstSeen : now;
  await admin.from("trusted_devices").insert({
    user_balance_id: walletId, token_hash: await deviceTokenHash(walletId, tok, pepper), label: label ? label.slice(0, 160) : null,
    first_seen_at: firstSeen, last_seen_at: now,
  });
  const known = !!seedFirstSeen && isFirst;
  return { known, trusted: known && isTrustedAge(firstSeen, true), firstSeenAt: firstSeen, token: tok };
}
