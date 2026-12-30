// Token perangkat yang dikeluarkan server saat login. Server memakainya untuk membedakan perangkat baru dari perangkat
// yang sudah dikenal akun (bukan dari alamat IP). Disimpan di perangkat ini saja.
const KEY = "aas_device_token_v1";

export function getDeviceToken(): string | undefined {
  try {
    const t = localStorage.getItem(KEY);
    return t && /^[A-Za-z0-9_-]{40,64}$/.test(t) ? t : undefined;
  } catch {
    return undefined;
  }
}

/** Simpan token yang dikembalikan server pada jawaban login. */
export function rememberDeviceToken(data: unknown): void {
  const t = (data as { deviceToken?: unknown } | null)?.deviceToken;
  if (typeof t !== "string" || !/^[A-Za-z0-9_-]{40,64}$/.test(t)) return;
  try { localStorage.setItem(KEY, t); } catch { /* penyimpanan penuh / mode privat */ }
}
