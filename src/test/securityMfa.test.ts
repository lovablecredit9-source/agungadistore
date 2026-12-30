import { describe, it, expect, vi } from "vitest";
import {
  totpCodeAt, verifyTotp, generateTotpSecret, generateBackupCodes, hashBackupCode, hashBackupCodes, consumeBackupCode,
  verifyMfa, sessionIdFromJwt, MFA_MAX_FAIL, BACKUP_HASH_PREFIX, normalizeMfaCode,
} from "../../supabase/functions/_shared/mfa";
import { resolveWalletIdentity } from "../../supabase/functions/_shared/wallet-identity";
import { buildSecurityEmail, buildRawEmail, sendViaGmail, SECURITY_SUBJECT, quotedPrintable, deliveryFromThread, maskEmail } from "../../supabase/functions/_shared/security-mail";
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

describe("resolveWalletIdentity — 2FA opsional, kode wajib bila aktif", () => {
  const make = (wallet: Row, sessions: Row[] = []) => fakeAdmin(
    { user_balances: [wallet], wallet_mfa_sessions: sessions },
    { "tok-a": { id: "auth-1" } },
  );
  const req = (token?: string) => new Request("https://x.test", { headers: token ? { Authorization: `Bearer ${token}` } : {} });

  it("2FA opsional: sesi login akun tanpa 2FA diterima tanpa kode", async () => {
    const admin = make({ id: "w1", visitor_id: "v1", auth_user_id: "auth-1", totp_enabled: false });
    const r = await resolveWalletIdentity(req("tok-a"), admin, "v1");
    expect(r.ok).toBe(true);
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

  it("wallet lama (visitor_id) diterima dengan atau tanpa 2FA", async () => {
    const off = fakeAdmin({ user_balances: [{ id: "w9", visitor_id: "v9", auth_user_id: null, totp_enabled: false }] });
    const a = await resolveWalletIdentity(req(), off, "v9");
    expect(a.ok).toBe(true);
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

// ---- OTP email & tautan reset lewat Gmail ----
import {
  generateOtp, generateResetToken, hashOtp, hashResetToken, buildOtpEmail, buildResetEmail, resolveAppBase,
  OTP_SUBJECT, RESET_SUBJECT, OTP_TTL_SECONDS, OTP_MAX_ATTEMPTS, MIN_PASSWORD_LENGTH as SERVER_MIN_PW, APP_DEFAULT_BASE,
} from "../../supabase/functions/_shared/auth-mail";

describe("OTP email 6 digit", () => {
  it("kode selalu 6 digit angka dan berlaku 5 menit, maksimal 5 kali salah", () => {
    for (let i = 0; i < 200; i++) expect(generateOtp()).toMatch(/^\d{6}$/);
    expect(OTP_TTL_SECONDS).toBe(300);
    expect(OTP_MAX_ATTEMPTS).toBe(5);
  });

  it("yang disimpan adalah hash, bukan kode asli, dan terikat ke email + tujuan", async () => {
    const h = await hashOtp("signup", "User@Mail.com ", "123456", "pepper");
    expect(h).toMatch(/^[0-9a-f]{64}$/);
    expect(h).not.toContain("123456");
    expect(await hashOtp("signup", "user@mail.com", "123456", "pepper")).toBe(h);
    expect(await hashOtp("signup", "user@mail.com", "123457", "pepper")).not.toBe(h);
    expect(await hashOtp("signup", "lain@mail.com", "123456", "pepper")).not.toBe(h);
    expect(await hashOtp("email_change:abc", "user@mail.com", "123456", "pepper")).not.toBe(h);
    expect(await hashOtp("signup", "user@mail.com", "123456", "pepper-lain")).not.toBe(h);
  });

  it("email OTP memakai subjek dan isi sesuai template", () => {
    const m = buildOtpEmail("048213");
    expect(m.subject).toBe(OTP_SUBJECT);
    expect(m.subject).toBe("🔐 Kode Keamanan Akun Kamu – AGUNG ADI STORE");
    expect(m.text).toContain("048213");
    expect(m.text).toContain("Kode berlaku selama 5 menit");
    expect(m.text).toContain("Jangan pernah membagikan kode OTP");
    expect(m.html).toContain("048213");
    expect(m.html).toContain("Belanja Digital Mudah, Cepat, dan Aman.");
  });
});

describe("Reset sandi lewat tautan email", () => {
  it("token panjang, acak, dan disimpan sebagai hash", async () => {
    const a = generateResetToken(); const b = generateResetToken();
    expect(a).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(a).not.toBe(b);
    const h = await hashResetToken(a, "pepper");
    expect(h).toMatch(/^[0-9a-f]{64}$/);
    expect(h).not.toContain(a);
    expect(await hashResetToken(b, "pepper")).not.toBe(h);
  });

  it("email reset berisi tautan, masa berlaku 30 menit, dan tidak pernah berisi sandi", () => {
    const link = "https://agungadistore.lovable.app/reset-password?token=abc";
    const m = buildResetEmail(link);
    expect(m.subject).toBe(RESET_SUBJECT);
    expect(m.subject).toBe("🔑 Pemulihan Akun & Reset Kata Sandi – AGUNG ADI STORE");
    expect(m.text).toContain(link);
    expect(m.text).toContain("30 menit");
    expect(m.html).toContain(`href="${link}"`);
    expect(m.text).toContain("abaikan email ini");
    expect(SERVER_MIN_PW).toBe(8);
  });

  it("tautan hanya mengarah ke alamat resmi aplikasi", () => {
    expect(resolveAppBase("https://agungadistore.lovable.app")).toBe("https://agungadistore.lovable.app");
    expect(resolveAppBase("https://id-preview--9938d2f7-32f1-4a21-8024-63ca072797fe.lovable.app")).toBe("https://id-preview--9938d2f7-32f1-4a21-8024-63ca072797fe.lovable.app");
    expect(resolveAppBase("https://jahat.lovable.app")).toBe(APP_DEFAULT_BASE);
    expect(resolveAppBase("https://agungadistore.lovable.app.evil.com")).toBe(APP_DEFAULT_BASE);
    expect(resolveAppBase("http://agungadistore.lovable.app")).toBe(APP_DEFAULT_BASE);
    expect(resolveAppBase(null)).toBe(APP_DEFAULT_BASE);
    expect(resolveAppBase("bukan-url")).toBe(APP_DEFAULT_BASE);
  });
});

describe("Bukti pengiriman email Gmail", () => {
  const decodeRaw = (raw: string) => Buffer.from(raw.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8");
  const qpDecode = (v: string) => Buffer.from(v.replace(/=\r\n/g, "").replace(/=([0-9A-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16))), "latin1").toString("utf8");

  it("penerima adalah email pengguna, pengirim adalah Gmail toko dengan nama toko", () => {
    const mime = decodeRaw(buildRawEmail("pembeli@contoh.com", "🔐 Kode", "isi", "<p>isi</p>", "toko@gmail.com"));
    expect(mime).toContain("To: pembeli@contoh.com\r\n");
    expect(mime).toContain("From: AGUNG ADI STORE <toko@gmail.com>\r\n");
    expect(mime).not.toContain("To: toko@gmail.com");
  });

  it("isi email utuh setelah dikodekan dan tiap baris maksimal 76 karakter", () => {
    const text = "💜 HALO! Kode: 123456 = rahasia\nbaris berakhir spasi \n" + "panjang ".repeat(40);
    const qp = quotedPrintable(text);
    for (const line of qp.split("\r\n")) expect(line.length).toBeLessThanOrEqual(76);
    expect(qpDecode(qp).replace(/\r\n/g, "\n")).toBe(text);
  });

  it("membedakan tercatat di Terkirim, ditolak (bounce), dan belum diketahui", () => {
    const own = { id: "m1", labelIds: ["SENT"], payload: { headers: [{ name: "From", value: "AGUNG ADI STORE <toko@gmail.com>" }] } };
    const bounce = { id: "m2", labelIds: ["INBOX"], payload: { headers: [{ name: "From", value: "Mail Delivery Subsystem <mailer-daemon@googlemail.com>" }] } };
    expect(deliveryFromThread([own], "m1")).toBe("sent");
    expect(deliveryFromThread([own, bounce], "m1")).toBe("bounced");
    expect(deliveryFromThread([], "m1")).toBe("unknown");
    expect(deliveryFromThread([{ id: "m1", labelIds: [] }], "m1")).toBe("unknown");
  });

  it("log server tidak memuat alamat email lengkap", () => {
    expect(maskEmail("pembeli@contoh.com")).toBe("pe***@contoh.com");
  });
});

import { buildTransactionEmail, formatRupiah, isMembershipPurchase, txSpec } from "../../supabase/functions/_shared/transaction-mail.ts";
import { passwordStrength } from "@/lib/passwordStrength";

describe("email transaksi", () => {
  it("deposit disetujui: subjek berhasil, memuat nominal, referensi dan status", () => {
    const m = buildTransactionEmail("deposit_approved", { ref: "TRX123", amount: 50000, method: "QRIS" }, { name: "budi" })!;
    expect(m.subject).toBe("💰 Deposit Berhasil – AGUNG ADI STORE");
    expect(m.text).toContain("Rp 50.000");
    expect(m.text).toContain("TRX123");
    expect(m.html).toContain("💜 AGUNG ADI STORE");
  });
  it("deposit yang belum dibayar atau batal tidak pernah memakai kata berhasil", () => {
    for (const ev of ["deposit_created", "deposit_proof", "deposit_cancelled", "deposit_rejected", "deposit_expired"] as const) {
      const m = buildTransactionEmail(ev, { ref: "T1", amount: 1000 })!;
      expect(m.subject.toLowerCase()).not.toContain("berhasil");
      expect(txSpec(ev, {})!.status.toLowerCase()).not.toContain("berhasil");
    }
    expect(buildTransactionEmail("deposit_cancelled", {})!.subject).toBe("❌ Deposit Dibatalkan – AGUNG ADI STORE");
  });
  it("pembelian membership memakai subjek membership, pembelian lain subjek pembelian", () => {
    expect(isMembershipPurchase({ type: "fire_pass_premium", description: "Fire Pass Premium Season 1" })).toBe(true);
    expect(buildTransactionEmail("purchase", { description: "Membership Toko 1 bulan", amount: 20000 })!.subject).toBe("👑 Membership Berhasil Diaktifkan – AGUNG ADI STORE");
    expect(buildTransactionEmail("purchase", { description: "Beli Starter Gem: 100", amount: 3000 })!.subject).toBe("🛒 Pembelian Berhasil – AGUNG ADI STORE");
  });
  it("isi dari pengguna tidak bisa menyisipkan HTML dan peristiwa tak dikenal ditolak", () => {
    const m = buildTransactionEmail("order_created", { product: "<script>x</script>", amount: 10 })!;
    expect(m.html).not.toContain("<script>");
    expect(buildTransactionEmail("apa_saja" as never, {})).toBeNull();
    expect(formatRupiah(-1234567)).toBe("Rp 1.234.567");
  });
});

describe("indikator kekuatan sandi", () => {
  it("di bawah 8 karakter selalu terlalu pendek; campuran panjang dinilai kuat", () => {
    expect(passwordStrength("Ab1!xyz").score).toBe(0);
    expect(passwordStrength("abcdefgh").score).toBe(1);
    expect(passwordStrength("Abcdefgh12").score).toBe(3);
    expect(passwordStrength("Abcdefgh12!@").score).toBe(4);
  });
});
