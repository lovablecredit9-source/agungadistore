// Aturan ganti email: perangkat terpercaya langsung diterapkan; perangkat baru/tidak dikenal menunggu 30 hari.
// Akun yang belum punya email lama tidak punya yang perlu dilindungi masa tunggu.
export const EMAIL_HOLD_DAYS = 30;

export function emailChangeDecision(i: { deviceTrusted: boolean; hasOldEmail: boolean }): "apply" | "hold" {
  if (!i.hasOldEmail) return "apply";
  return i.deviceTrusted ? "apply" : "hold";
}

export function holdEndsAt(nowMs = Date.now()): string {
  return new Date(nowMs + EMAIL_HOLD_DAYS * 86400000).toISOString();
}

export function isHoldOver(effectiveAt: string | null | undefined, nowMs = Date.now()): boolean {
  return !!effectiveAt && new Date(effectiveAt).getTime() <= nowMs;
}
