// Akun saldo yang tampil "sudah login" harus punya sesi login yang sah di server.
// Tanpa pengecekan ini, akun yang hanya dipulihkan dari daftar tersimpan terlihat login,
// tetapi setiap pembelian ditolak "Sesi login diperlukan".
import { supabase } from "@/integrations/supabase/client";
import { ensureSession } from "@/lib/sessionSlots";
import { mustLoginAgain, type SessionVerdict } from "../../supabase/functions/_shared/session-check";

export { mustLoginAgain };
export type { SessionVerdict };

/** Petunjuk untuk formulir login setelah sesi berakhir (hanya email/username, tanpa data rahasia). */
export const RELOGIN_HINT_KEY = "wallet_relogin_hint";
export interface ReloginHint { loginId: string; username: string }

export function saveReloginHint(hint: ReloginHint) {
  try { sessionStorage.setItem(RELOGIN_HINT_KEY, JSON.stringify(hint)); } catch { /* mode privat */ }
  window.dispatchEvent(new CustomEvent("wallet-relogin-hint"));
}

/** Dibaca tanpa dihapus: formulir login bisa dipasang ulang saat akun dikeluarkan. Dihapus setelah login berhasil. */
export function readReloginHint(): ReloginHint | null {
  try {
    const v = JSON.parse(sessionStorage.getItem(RELOGIN_HINT_KEY) || "null");
    return v && typeof v.loginId === "string" ? { loginId: v.loginId, username: String(v.username || "") } : null;
  } catch { return null; }
}

export function clearReloginHint() {
  try { sessionStorage.removeItem(RELOGIN_HINT_KEY); } catch { /* mode privat */ }
}

async function ask(visitorId: string): Promise<SessionVerdict | null> {
  const { data, error } = await supabase.functions.invoke("balance-auth", { body: { action: "session_check", visitorId } });
  if (error || !data || typeof data.valid !== "boolean") return null;
  return data as SessionVerdict;
}

/**
 * null = belum bisa dipastikan (mis. koneksi putus): jangan mengeluarkan akun.
 * Sesi login akun saldo lain yang tertinggal ditutup dulu, lalu dicek sekali lagi.
 */
export async function checkWalletSession(visitorId: string): Promise<SessionVerdict | null> {
  if (!visitorId) return null;
  try {
    await ensureSession("wallet");
    let verdict = await ask(visitorId);
    if (verdict?.reason === "other_account") {
      await supabase.auth.signOut({ scope: "local" });
      verdict = await ask(visitorId);
    }
    return verdict;
  } catch { return null; }
}
