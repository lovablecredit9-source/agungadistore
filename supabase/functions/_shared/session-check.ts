// Apakah sesi login browser ini benar-benar milik akun saldo yang ditampilkan di layar.
// Murni (tanpa akses jaringan) supaya aturan yang sama diuji Vitest dan dipakai balance-auth.
export type SessionReason = "ok" | "needs_login" | "other_account" | "not_found";
export interface SessionVerdict { valid: boolean; linked: boolean; reason: SessionReason }

type Identity = { ok: true; via: "auth" | "legacy"; visitorId: string } | { ok: false; code: string };

/** `claimed` = ID akun saldo yang sedang tampil sebagai "sudah login" di layar. */
export function sessionVerdict(who: Identity, claimed: string): SessionVerdict {
  if (who.ok === true) {
    if (who.visitorId === claimed) return { valid: true, linked: who.via === "auth", reason: "ok" };
    // Sesi login milik akun lain: server akan bertindak atas akun itu, bukan akun yang tampil.
    return { valid: false, linked: true, reason: "other_account" };
  }
  const failed = who as { ok: false; code: string };
  if (failed.code === "wallet_not_found") return { valid: false, linked: false, reason: "not_found" };
  return { valid: false, linked: true, reason: "needs_login" };
}

/** Layar hanya boleh menganggap akun "sudah login" bila sesi itu sah. */
export function mustLoginAgain(v: SessionVerdict | null): boolean {
  return !!v && !v.valid;
}
