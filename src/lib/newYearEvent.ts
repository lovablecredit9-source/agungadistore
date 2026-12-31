// Aturan tampilan Event Tahun Baru 2027. Server (new_year_claim) tetap yang memutuskan; ini hanya menentukan label tombol.
export type NyKind = "voucher" | "storage" | "free_plus";
export interface NewYearState {
  config: { enabled: boolean; date: string; voucher_amount: number; voucher_min_purchase: number; voucher_valid_days: number; storage_mb: number; storage_days: number; free_plus_slots: number; free_plus_days: number };
  today: string; claim_open: boolean; free_taken: number; tier?: string;
  winners: { name: string; slot: number; at: string }[];
  claims: { kind: NyKind; summary: string; at: string; items?: { voucher?: string; expires_at?: string } }[];
}
export interface ClaimStatus { claimed: boolean; canClaim: boolean; label: string }

/** Status satu hadiah: sudah diklaim, bisa diklaim sekarang, atau alasan tombol terkunci. */
export function claimStatus(kind: NyKind, s: NewYearState | null, loggedIn: boolean): ClaimStatus {
  if (!loggedIn) return { claimed: false, canClaim: false, label: "Login akun saldo dulu" };
  if (!s) return { claimed: false, canClaim: false, label: "Memuat…" };
  const mine = s.claims.find((c) => c.kind === kind);
  if (mine) return { claimed: true, canClaim: false, label: "Sudah diklaim" + (mine.items?.voucher ? " · kode " + mine.items.voucher : "") };
  if (!s.config.enabled) return { claimed: false, canClaim: false, label: "Event dimatikan admin" };
  if (!s.claim_open) return { claimed: false, canClaim: false, label: s.today < s.config.date ? "Dibuka 1 Januari 2027, 00.00 WIB" : "Masa klaim sudah berakhir" };
  if (kind === "free_plus" && s.free_taken >= s.config.free_plus_slots) return { claimed: false, canClaim: false, label: "Kuota penerima sudah habis" };
  return { claimed: false, canClaim: true, label: "Klaim" };
}
