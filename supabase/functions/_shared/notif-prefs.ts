// Pengaturan Notifikasi Email. Email keamanan dan transaksi wajib tidak bisa dimatikan; hanya kategori "optional" yang bisa.
export type NotifCategory = {
  key: string; label: string; description: string; locked: boolean;
};

export const NOTIF_CATEGORIES: NotifCategory[] = [
  { key: "security", label: "Keamanan akun", description: "2FA, percobaan mencurigakan, status akun.", locked: true },
  { key: "login", label: "Aktivitas login", description: "Login dari perangkat baru.", locked: true },
  { key: "password", label: "Perubahan kata sandi", description: "Sandi diganti atau diminta reset.", locked: true },
  { key: "pin", label: "PIN", description: "PIN transaksi diganti atau direset.", locked: true },
  { key: "email_change", label: "Perubahan email", description: "Permintaan dan hasil ganti email.", locked: true },
  { key: "purchase", label: "Transaksi pembelian", description: "Pembelian dengan saldo, pesanan produk, refund.", locked: true },
  { key: "deposit", label: "Deposit", description: "Deposit dibuat, disetujui, ditolak, dibatalkan.", locked: true },
  { key: "membership", label: "Membership", description: "Aktivasi dan perpanjangan membership / langganan.", locked: true },
  { key: "rewards", label: "Voucher dan hadiah", description: "Hadiah, voucher dan bonus yang masuk ke akun.", locked: false },
  { key: "game_activity", label: "Aktivitas game (Gem & Kredit)", description: "Ringkasan pemakaian Gem dan Kredit di Lucky Royale, Lucky Draw, Server Luck, Streak dan toko game.", locked: false },
  { key: "seller", label: "Aktivitas seller", description: "Kabar pesanan untuk toko kamu sebagai penjual.", locked: false },
];

export type NotifPrefs = Record<string, boolean>;

/** Hanya kategori yang boleh dimatikan yang disimpan; nilai lain diabaikan. */
export function sanitizePrefs(input: unknown): NotifPrefs {
  const out: NotifPrefs = {};
  if (!input || typeof input !== "object") return out;
  for (const c of NOTIF_CATEGORIES) {
    if (c.locked) continue;
    const v = (input as Record<string, unknown>)[c.key];
    if (typeof v === "boolean") out[c.key] = v;
  }
  return out;
}

/** Kategori wajib selalu aktif; kategori pilihan aktif kecuali dimatikan pengguna. */
export function isNotifEnabled(prefs: NotifPrefs | null | undefined, key: string): boolean {
  const cat = NOTIF_CATEGORIES.find((c) => c.key === key);
  if (!cat || cat.locked) return true;
  return prefs?.[key] !== false;
}

export function resolvedPrefs(prefs: NotifPrefs | null | undefined): Array<NotifCategory & { enabled: boolean }> {
  return NOTIF_CATEGORIES.map((c) => ({ ...c, enabled: isNotifEnabled(prefs, c.key) }));
}

/** Baris aktivitas Gem/Kredit/Saldo: pengeluaran = game_activity, pemasukan = rewards. */
export function activityCategory(signed: number): "game_activity" | "rewards" {
  return signed < 0 ? "game_activity" : "rewards";
}
