import { describe, it, expect, vi } from "vitest";
import {
  totpCodeAt, verifyTotp, generateTotpSecret, generateBackupCodes, hashBackupCode, hashBackupCodes, consumeBackupCode,
  verifyMfa, sessionIdFromJwt, MFA_MAX_FAIL, BACKUP_HASH_PREFIX, normalizeMfaCode,
} from "../../supabase/functions/_shared/mfa";
import { resolveWalletIdentity } from "../../supabase/functions/_shared/wallet-identity";
import { buildSecurityEmail, buildRawEmail, sendViaGmail, SECURITY_SUBJECT } from "../../supabase/functions/_shared/security-mail";
import { recordSecurityEvent } from "../../supabase/functions/_shared/security-events";

// ---- fake Supabase admin client (cukup untuk query yang dipakai helper 2FA) ----
type Row = Record<string, any>;
function fakeAdmin(tables: Record<string, Row[]>, users: Record<string, { id: string }> = {}) {
  const db = tables;
  function from(name: string) {
    db[name] ||= [];
    const filters: Array<(r: Row) => boolean> = [];
    let op: "select" | "update" | "delete" = "select";
    let patch: Row = {};
    let head = false;
    let returning = false;
    const matches = () => db[name].filter((r) => filters.every((f) => f(r)));
    const run = () => {
      if (op === "delete") { db[name] = db[name].filter((r) => !filters.every((f) => f(r))); return { data: null, count: null }; }
      if (op === "update") {
        const hit = matches();
        hit.forEach((r) => Object.assign(r, patch));
        return { data: returning ? hit.map((r) => ({ id: r.id })) : null, count: null };
      }
      const hit = matches();
      return { data: head ? null : hit, count: hit.length };
    };
    const b: any = {
      select(_c?: string, o?: { head?: boolean }) { if (op === "update") returning = true; head = !!o?.head; return b; },
      insert(r: Row) { db[name].push({ id: crypto.randomUUID(), attempted_at: new Date().toISOString(), ...r }); return Promise.resolve({ data: null, error: null }); },
      upsert(r: Row) { const k = db[name].find((x) => x.session_id && x.session_id === r.session_id); if (k) Object.assign(k, r); else db[name].push(r); return Promise.resolve({ data: null, error: null }); },
      update(p: Row) { op = "update"; patch = p; return b; },
      delete() { op = "delete"; return b; },
      eq(c: string, v: any) {
        filters.push((r) => (Array.isArray(r[c]) && typeof v === "string" && v.startsWith("{") ? `{${r[c].map((s: string) => `"${s}"`).join(",")}}` === v : r[c] === v));
        return b;
      },
      gte(c: string, v: string) { filters.push((r) => String(r[c]) >= v); return b; },
      lt(c: string, v: string) { filters.push((r) => String(r[c]) < v); return b; },
      maybeSingle() { const r = run(); return Promise.resolve({ data: Array.isArray(r.data) ? r.data[0] ?? null : null }); },
      then(res: any, rej: any) { return Promise.resolve(run()).then(res, rej); },
    };
    return b;
  }
  return {
    from,
    auth: { getUser: async (t: string) => (users[t] ? { data: { user: users[t] } } : { data: null, error: new Error("bad") }) },
    db,
  };
}

const PEPPER = "test-pepper";
const jwt = (sid: string) => `h.${btoa(JSON.stringify({ session_id: sid })).replace(/=+$/, "")}.s`;

describe("TOTP & kode cadangan", () => {
  it("menerima kode authenticator yang benar dan menolak yang salah/format salah", async () => {
    const secret = generateTotpSecret();
    const now = Date.now();
    const good = await totpCodeAt(secret, Math.floor(now / 1000 / 30));
    expect(await verifyTotp(secret, good, now)).toBe(true);
    expect(await verifyTotp(secret, good === "000000" ? "000001" : "000000", now)).toBe(false);
    expect(await verifyTotp(secret, "12345", now)).toBe(false);
    expect(await verifyTotp("", good, now)).toBe(false);
  });

  it("kode cadangan baru 8 digit, 8 buah, disimpan sebagai hash (bukan teks asli)", async () => {
    const codes = generateBackupCodes();
    expect(codes).toHaveLength(8);
    codes.forEach((c) => expect(c).toMatch(/^\d{8}$/));
    const hashed = await hashBackupCodes("wallet-1", codes, PEPPER);
    hashed.forEach((h, i) => { expect(h.startsWith(BACKUP_HASH_PREFIX)).toBe(true); expect(h).not.toContain(codes[i]); });
  });

  it("kode cadangan hanya sekali pakai dan terikat ke akun pemiliknya", async () => {
    const codes = ["11112222", "33334444"];
    const stored = await hashBackupCodes("w1", codes, PEPPER);
    const first = await consumeBackupCode(stored, "w1", "11112222", PEPPER);
    expect(first.ok).toBe(true);
    expect(first.remaining).toHaveLength(1);
    expect((await consumeBackupCode(first.remaining, "w1", "11112222", PEPPER)).ok).toBe(false);
    expect((await consumeBackupCode(stored, "w2", "33334444", PEPPER)).ok).toBe(false);
    expect((await consumeBackupCode(stored, "w1", "33334444", "pepper-lain")).ok).toBe(false);
  });

  it("kode cadangan lama (teks asli 6 digit) tetap bisa dipakai sekali", async () => {
    const r = await consumeBackupCode(["061847", "428048"], "w1", "061847", PEPPER);
    expect(r.ok).toBe(true);
    expect(r.remaining).toEqual(["428048"]);
  });

  it("normalisasi input membuang spasi dan strip", () => {
    expect(normalizeMfaCode(" 123 456 ")).toBe("123456");
    expect(normalizeMfaCode("1111-2222")).toBe("11112222");
  });
});

describe("verifyMfa — pembatasan percobaan dan sekali pakai", () => {
  const mk = async () => {
    const secret = generateTotpSecret();
    const codes = ["55556666", "77778888"];
    const stored = await hashBackupCodes("w1", codes, PEPPER);
    const admin = fakeAdmin({ user_balances: [{ id: "w1", totp_secret: secret, totp_backup_codes: stored }], pin_attempts: [] });
    const row = () => admin.db.user_balances[0] as any;
    return { admin, secret, codes, row };
  };

  it("kode benar lolos dan membersihkan catatan gagal", async () => {
    const { admin, secret, row } = await mk();
    await verifyMfa(admin, row(), "000000", { pepperOverride: PEPPER });
    const good = await totpCodeAt(secret, Math.floor(Date.now() / 1000 / 30));
    const r = await verifyMfa(admin, row(), good, { pepperOverride: PEPPER });
    expect(r.ok).toBe(true);
    expect(admin.db.pin_attempts).toHaveLength(0);
  });

  it(`terkunci setelah ${MFA_MAX_FAIL} kode salah, kode benar pun ditolak saat terkunci`, async () => {
    const { admin, secret, row } = await mk();
    let last: any;
    for (let i = 0; i < MFA_MAX_FAIL; i++) last = await verifyMfa(admin, row(), "000000", { pepperOverride: PEPPER });
    expect(last.ok).toBe(false);
    expect(last.justLocked).toBe(true);
    const good = await totpCodeAt(secret, Math.floor(Date.now() / 1000 / 30));
    const blocked = await verifyMfa(admin, row(), good, { pepperOverride: PEPPER });
    expect(blocked.ok).toBe(false);
    expect(blocked.locked).toBe(true);
  });

  it("kode cadangan dihapus setelah dipakai dan tidak bisa dipakai lagi", async () => {
    const { admin, codes, row } = await mk();
    const first = await verifyMfa(admin, row(), codes[0], { pepperOverride: PEPPER });
    expect(first.ok).toBe(true);
    expect(first.usedBackup).toBe(true);
    expect(row().totp_backup_codes).toHaveLength(1);
    const again = await verifyMfa(admin, row(), codes[0], { pepperOverride: PEPPER });
    expect(again.ok).toBe(false);
  });

  it("allowBackup:false menolak kode cadangan (mis. saat aktivasi / lihat barcode)", async () => {
    const { admin, codes, row } = await mk();
    const r = await verifyMfa(admin, row(), codes[0], { pepperOverride: PEPPER, allowBackup: false });
    expect(r.ok).toBe(false);
  });
});

describe("resolveWalletIdentity — 2FA wajib di backend", () => {
  const make = (wallet: Row, sessions: Row[] = []) => fakeAdmin(
    { user_balances: [wallet], wallet_mfa_sessions: sessions },
    { "tok-a": { id: "auth-1" } },
  );
  const req = (token?: string) => new Request("https://x.test", { headers: token ? { Authorization: `Bearer ${token}` } : {} });

  it("sesi login tanpa 2FA aktif ditolak (mfa_setup_required)", async () => {
    const admin = make({ id: "w1", visitor_id: "v1", auth_user_id: "auth-1", totp_enabled: false });
    const r = await resolveWalletIdentity(req("tok-a"), admin, "v1");
    expect(r.ok).toBe(false);
    expect((r as { code?: string }).code).toBe("mfa_setup_required");
  });

  it("2FA aktif tetapi sesi belum lolos 2FA ditolak (mfa_required); setelah lolos diterima", async () => {
    const token = jwt("sess-1");
    const admin = fakeAdmin({ user_balances: [{ id: "w1", visitor_id: "v1", auth_user_id: "auth-1", totp_enabled: true }], wallet_mfa_sessions: [] }, { [token]: { id: "auth-1" } });
    const denied = await resolveWalletIdentity(req(token), admin, "v1");
    expect((denied as { code?: string }).code).toBe("mfa_required");
    admin.db.wallet_mfa_sessions.push({ session_id: "sess-1", auth_user_id: "auth-1" });
    const ok = await resolveWalletIdentity(req(token), admin, "v1");
    expect(ok.ok).toBe(true);
  });

  it("penanda sesi milik sesi lain tidak membuka sesi ini", async () => {
    const token = jwt("sess-2");
    const admin = fakeAdmin({ user_balances: [{ id: "w1", visitor_id: "v1", auth_user_id: "auth-1", totp_enabled: true }], wallet_mfa_sessions: [{ session_id: "sess-OTHER", auth_user_id: "auth-1" }] }, { [token]: { id: "auth-1" } });
    const r = await resolveWalletIdentity(req(token), admin, "v1");
    expect(r.ok).toBe(false);
  });

  it("wallet lama (visitor_id) tanpa 2FA ditolak, dengan 2FA diterima; requireMfa:false untuk halaman keamanan", async () => {
    const off = fakeAdmin({ user_balances: [{ id: "w9", visitor_id: "v9", auth_user_id: null, totp_enabled: false }] });
    const a = await resolveWalletIdentity(req(), off, "v9");
    expect((a as { code?: string }).code).toBe("mfa_setup_required");
    const b = await resolveWalletIdentity(req(), off, "v9", { requireMfa: false });
    expect(b.ok).toBe(true);
    const on = fakeAdmin({ user_balances: [{ id: "w9", visitor_id: "v9", auth_user_id: null, totp_enabled: true }] });
    expect((await resolveWalletIdentity(req(), on, "v9")).ok).toBe(true);
  });

  it("wallet yang tertaut akun login tidak bisa dibuka hanya dengan visitor_id", async () => {
    const admin = fakeAdmin({ user_balances: [{ id: "w1", visitor_id: "v1", auth_user_id: "auth-1", totp_enabled: true }] });
    const r = await resolveWalletIdentity(req(), admin, "v1");
    expect((r as { code?: string }).code).toBe("auth_required");
  });

  it("membaca session_id dari JWT", () => {
    expect(sessionIdFromJwt(jwt("abc"))).toBe("abc");
    expect(sessionIdFromJwt("bukan-jwt")).toBeNull();
  });
});

describe("Email pemberitahuan keamanan (Gmail)", () => {
  it("memakai subjek dan susunan isi sesuai permintaan, tanpa OTP/kata sandi", () => {
    const m = buildSecurityEmail({ event: "login_new_device", time: "28 Desember 2026 06:11 WIB", device: "Chrome <Android>", status: "BERHASIL" });
    expect(m.subject).toBe(SECURITY_SUBJECT);
    expect(m.subject).toBe("🛡️ Pemberitahuan Keamanan Akun – AGUNG ADI STORE");
    expect(m.text).toContain("- Aktivitas: Login dari perangkat baru");
    expect(m.text).toContain("- Waktu: 28 Desember 2026 06:11 WIB");
    expect(m.text).toContain("- Status: BERHASIL");
    expect(m.text).toContain("Jangan membagikan OTP, password, Secret Key, maupun Recovery Code.");
    expect(m.html).toContain("Chrome &lt;Android&gt;");
    expect(m.html).not.toContain("<Android>");
  });

  it("menolak header berisi baris baru (injeksi email)", () => {
    expect(() => buildRawEmail("a@b.co\r\nBcc: x@y.z", "s", "t", "h")).toThrow();
    expect(() => buildRawEmail("a@b.co", "s\nBcc: x@y.z", "t", "h")).toThrow();
  });

  it("tanpa konektor Gmail tidak mengirim dan tidak melempar error", async () => {
    const f = vi.fn();
    const r = await sendViaGmail("user@example.com", "s", "t", "<p>h</p>", f as unknown as typeof fetch);
    expect(r.sent).toBe(false);
    expect(f).not.toHaveBeenCalled();
  });

  it("aktivitas tetap dicatat walau pengiriman email gagal (tanpa email penerima)", async () => {
    const admin = fakeAdmin({ account_security_events: [] });
    const r = await recordSecurityEvent(admin, { walletId: "w1", email: null, event: "2fa_enabled", device: "HP" });
    expect(r.emailed).toBe(false);
    expect(admin.db.account_security_events).toHaveLength(1);
    expect(admin.db.account_security_events[0].event_type).toBe("2fa_enabled");
  });
});
