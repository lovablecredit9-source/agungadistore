// Verifikasi dua langkah (TOTP Google Authenticator) + kode cadangan + pembatasan percobaan.
// Satu-satunya tempat aturan 2FA: dipakai balance-auth, public-api, wallet-identity dan tes.
// Logika murni (tanpa import https) supaya bisa diuji langsung di Vitest.

declare const Deno: { env: { get(k: string): string | undefined } } | undefined;
const B32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function generateTotpSecret(len = 20): string {
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  let bits = "";
  for (const b of bytes) bits += b.toString(2).padStart(8, "0");
  let out = "";
  for (let i = 0; i + 5 <= bits.length; i += 5) out += B32_ALPHABET[parseInt(bits.slice(i, i + 5), 2)];
  return out;
}

export function base32Decode(input: string): Uint8Array {
  const clean = input.replace(/=+$/g, "").toUpperCase().replace(/\s/g, "");
  let bits = "";
  for (const c of clean) {
    const idx = B32_ALPHABET.indexOf(c);
    if (idx === -1) continue;
    bits += idx.toString(2).padStart(5, "0");
  }
  const bytes: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) bytes.push(parseInt(bits.slice(i, i + 8), 2));
  return new Uint8Array(bytes);
}

export async function totpCodeAt(secret: string, counter: number): Promise<string> {
  const keyData = base32Decode(secret);
  const key = await crypto.subtle.importKey("raw", keyData as unknown as ArrayBuffer, { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  const buf = new ArrayBuffer(8);
  const view = new DataView(buf);
  view.setUint32(0, Math.floor(counter / 0x100000000));
  view.setUint32(4, counter >>> 0);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, buf));
  const offset = sig[sig.length - 1] & 0x0f;
  const bin = ((sig[offset] & 0x7f) << 24) | (sig[offset + 1] << 16) | (sig[offset + 2] << 8) | sig[offset + 3];
  return String(bin % 1000000).padStart(6, "0");
}

/** Kode 6 digit dari authenticator; toleransi ±2 langkah (jam perangkat sedikit meleset). */
export async function verifyTotp(secret: string, token: string, nowMs = Date.now()): Promise<boolean> {
  if (!secret || !/^\d{6}$/.test(token || "")) return false;
  const step = Math.floor(nowMs / 1000 / 30);
  for (let w = -2; w <= 2; w++) {
    if (await totpCodeAt(secret, step + w) === token) return true;
  }
  return false;
}

export function otpauthUrl(label: string, secret: string): string {
  return `otpauth://totp/${encodeURIComponent(`Agung Adi Store:${label}`)}?secret=${secret}&issuer=Agung%20Adi%20Store&algorithm=SHA1&digits=6&period=30`;
}

// ===== Kode cadangan =====
export const BACKUP_CODE_COUNT = 8;
export const BACKUP_HASH_PREFIX = "h1:";

/** Kode cadangan baru: 8 digit acak (kode lama 6 digit tetap bisa dipakai sampai habis/diganti). */
export function generateBackupCodes(count = BACKUP_CODE_COUNT): string[] {
  const codes: string[] = [];
  for (let i = 0; i < count; i++) {
    const n = crypto.getRandomValues(new Uint32Array(1))[0] % 100000000;
    codes.push(String(n).padStart(8, "0"));
  }
  return codes;
}

export function isMfaCodeFormat(code: string): boolean {
  return /^\d{6}$/.test(code) || /^\d{8}$/.test(code);
}

/** Normalisasi input pengguna: buang spasi/strip. */
export function normalizeMfaCode(raw: unknown): string {
  return String(raw ?? "").replace(/[\s-]/g, "").trim();
}

async function hmacHex(key: string, message: string): Promise<string> {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(message));
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Kode cadangan disimpan sebagai HMAC (kunci rahasia server + id akun), bukan teks asli. */
export async function hashBackupCode(walletId: string, code: string, pepper: string): Promise<string> {
  return BACKUP_HASH_PREFIX + await hmacHex(`${pepper}|mfa-backup`, `${walletId}:${code}`);
}

export async function hashBackupCodes(walletId: string, codes: string[], pepper: string): Promise<string[]> {
  return Promise.all(codes.map((c) => hashBackupCode(walletId, c, pepper)));
}

/** Pakai satu kode cadangan: cocok dengan hash, atau (data lama) teks asli. Sekali pakai. */
export async function consumeBackupCode(
  stored: string[] | null | undefined,
  walletId: string,
  code: string,
  pepper: string,
): Promise<{ ok: boolean; remaining: string[] }> {
  const list = Array.isArray(stored) ? stored : [];
  if (!isMfaCodeFormat(code) || list.length === 0) return { ok: false, remaining: list };
  const hashed = await hashBackupCode(walletId, code, pepper);
  const idx = list.findIndex((s) => s === hashed || s === code);
  if (idx < 0) return { ok: false, remaining: list };
  return { ok: true, remaining: list.filter((_, i) => i !== idx) };
}

// ===== Pembatasan percobaan =====
export const MFA_MAX_FAIL = 5;
export const MFA_WINDOW_MIN = 15;
const MFA_ACTION = "mfa_verify";

export const mfaAttemptKey = (walletId: string) => `mfa:${walletId}`;

// deno-lint-ignore no-explicit-any
export async function mfaIsLocked(admin: any, walletId: string): Promise<boolean> {
  const since = new Date(Date.now() - MFA_WINDOW_MIN * 60000).toISOString();
  const { count } = await admin.from("pin_attempts").select("id", { count: "exact", head: true })
    .eq("visitor_id", mfaAttemptKey(walletId)).eq("action", MFA_ACTION).eq("succeeded", false).gte("attempted_at", since);
  return (count ?? 0) >= MFA_MAX_FAIL;
}

// deno-lint-ignore no-explicit-any
async function mfaRecord(admin: any, walletId: string, ok: boolean) {
  try {
    if (ok) { await admin.from("pin_attempts").delete().eq("visitor_id", mfaAttemptKey(walletId)).eq("action", MFA_ACTION); return; }
    await admin.from("pin_attempts").insert({ visitor_id: mfaAttemptKey(walletId), action: MFA_ACTION, succeeded: false });
  } catch { /* best-effort */ }
}

export type MfaRow = { id: string; totp_secret?: string | null; totp_backup_codes?: string[] | null };
export type MfaResult = { ok: boolean; locked?: boolean; usedBackup?: boolean; justLocked?: boolean; attemptsLeft?: number };

export const MFA_LOCK_MESSAGE = `Terlalu banyak kode 2FA yang salah. Coba lagi dalam ${MFA_WINDOW_MIN} menit.`;

function pepper(): string {
  return (typeof Deno !== "undefined" ? Deno?.env.get("LOGIN_CODE_SIGN_SECRET") : "") ?? "";
}

/**
 * Verifikasi kode 2FA (authenticator 6 digit atau kode cadangan 8/6 digit) dengan batas percobaan.
 * Kode cadangan dihapus saat dipakai (sekali pakai, aman terhadap permintaan paralel).
 */
// deno-lint-ignore no-explicit-any
export async function verifyMfa(admin: any, row: MfaRow, rawCode: unknown, opts: { allowBackup?: boolean; pepperOverride?: string } = {}): Promise<MfaResult> {
  const code = normalizeMfaCode(rawCode);
  if (await mfaIsLocked(admin, row.id)) return { ok: false, locked: true };
  const allowBackup = opts.allowBackup !== false;

  let ok = false;
  let usedBackup = false;
  if (/^\d{6}$/.test(code) && row.totp_secret) ok = await verifyTotp(row.totp_secret, code);
  if (!ok && allowBackup && isMfaCodeFormat(code)) {
    const stored = Array.isArray(row.totp_backup_codes) ? row.totp_backup_codes : [];
    const used = await consumeBackupCode(stored, row.id, code, opts.pepperOverride ?? pepper());
    if (used.ok) {
      // Hanya berhasil bila daftar kode belum berubah (cegah pemakaian ganda secara paralel).
      const literal = `{${stored.map((s) => `"${s.replace(/"/g, '\\"')}"`).join(",")}}`;
      const { data: upd } = await admin.from("user_balances").update({ totp_backup_codes: used.remaining })
        .eq("id", row.id).eq("totp_backup_codes", literal).select("id");
      if (Array.isArray(upd) && upd.length === 1) { ok = true; usedBackup = true; }
    }
  }
  await mfaRecord(admin, row.id, ok);
  if (ok) return { ok: true, usedBackup };
  const since = new Date(Date.now() - MFA_WINDOW_MIN * 60000).toISOString();
  const { count } = await admin.from("pin_attempts").select("id", { count: "exact", head: true })
    .eq("visitor_id", mfaAttemptKey(row.id)).eq("action", MFA_ACTION).eq("succeeded", false).gte("attempted_at", since);
  const fails = count ?? 0;
  return { ok: false, attemptsLeft: Math.max(0, MFA_MAX_FAIL - fails), justLocked: fails === MFA_MAX_FAIL };
}

// ===== Sesi login yang sudah lolos 2FA =====
/** session_id dari JWT. Hanya dipercaya setelah token divalidasi server auth (getUser). */
export function sessionIdFromJwt(token: string): string | null {
  try {
    const part = token.split(".")[1];
    if (!part) return null;
    const json = atob(part.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(part.length / 4) * 4, "="));
    const claims = JSON.parse(json);
    return typeof claims.session_id === "string" ? claims.session_id : null;
  } catch {
    return null;
  }
}

// deno-lint-ignore no-explicit-any
export async function markSessionMfa(admin: any, token: string, authUserId: string): Promise<boolean> {
  const sid = sessionIdFromJwt(token);
  if (!sid) return false;
  await admin.from("wallet_mfa_sessions").upsert({ session_id: sid, auth_user_id: authUserId, verified_at: new Date().toISOString() });
  // Bersihkan penanda lama (sesi > 60 hari) sesekali.
  if (Math.random() < 0.02) {
    await admin.from("wallet_mfa_sessions").delete().lt("verified_at", new Date(Date.now() - 60 * 86400000).toISOString());
  }
  return true;
}

// deno-lint-ignore no-explicit-any
export async function isSessionMfaVerified(admin: any, token: string, authUserId: string): Promise<boolean> {
  const sid = sessionIdFromJwt(token);
  if (!sid) return false;
  const { data } = await admin.from("wallet_mfa_sessions").select("session_id").eq("session_id", sid).eq("auth_user_id", authUserId).maybeSingle();
  return !!data;
}
