import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { EMAIL_HOLD_DAYS, emailChangeDecision, holdEndsAt, isHoldOver } from "../../supabase/functions/_shared/email-change";
import { DEVICE_TRUST_AGE_DAYS, deviceTokenHash, isDeviceToken, isTrustedAge, newDeviceToken } from "../../supabase/functions/_shared/trusted-device";
import { activityCategory, isNotifEnabled, NOTIF_CATEGORIES, sanitizePrefs } from "../../supabase/functions/_shared/notif-prefs";
import { verifyTurnstileToken } from "../../supabase/functions/_shared/turnstile";
import { isOtpPurpose, maskEmail, otpPurposeKey, otpTarget } from "../../supabase/functions/_shared/security-otp";
import { buildOtpEmail } from "../../supabase/functions/_shared/auth-mail";
import { buildLoginAlertEmail, LOGIN_ALERT_SUBJECT } from "../../supabase/functions/_shared/security-mail";
import { ACCOUNT_STATUS_SUBJECT, activitySubject, buildActivityEmail, buildTransactionEmail, purchaseCategory } from "../../supabase/functions/_shared/transaction-mail";
import { formatLocation } from "../../supabase/functions/_shared/geo";
import { TERMS_VERSION as SERVER_TERMS } from "../../supabase/functions/_shared/terms";
import { TERMS_VERSION as APP_TERMS, TERMS_CONSENT_TEXT } from "@/lib/terms";

const fn = (name: string) => readFileSync(resolve(__dirname, "../../supabase/functions", name, "index.ts"), "utf8");

describe("ganti email: masa tunggu 30 hari untuk perangkat baru", () => {
  it("perangkat terpercaya langsung diterapkan, perangkat baru/tidak dikenal ditahan", () => {
    expect(emailChangeDecision({ deviceTrusted: true, hasOldEmail: true })).toBe("apply");
    expect(emailChangeDecision({ deviceTrusted: false, hasOldEmail: true })).toBe("hold");
  });
  it("masa tunggu tepat 30 hari dan belum selesai sebelum waktunya", () => {
    expect(EMAIL_HOLD_DAYS).toBe(30);
    const start = Date.UTC(2026, 11, 30, 2, 0, 0);
    const end = holdEndsAt(start);
    expect(new Date(end).getTime() - start).toBe(30 * 86400000);
    expect(isHoldOver(end, start + 29 * 86400000)).toBe(false);
    expect(isHoldOver(end, start + 30 * 86400000)).toBe(true);
    expect(isHoldOver(null)).toBe(false);
  });
});

describe("perangkat terpercaya ditentukan token dari server, bukan IP", () => {
  it("perangkat pertama akun terpercaya; perangkat lain baru terpercaya setelah beberapa hari", () => {
    const now = Date.UTC(2026, 11, 30);
    expect(isTrustedAge(new Date(now).toISOString(), true, now)).toBe(true);
    expect(isTrustedAge(new Date(now - 86400000).toISOString(), false, now)).toBe(false);
    expect(isTrustedAge(new Date(now - DEVICE_TRUST_AGE_DAYS * 86400000).toISOString(), false, now)).toBe(true);
  });
  it("token acak, format diperiksa, dan hash terikat ke akun", async () => {
    const t = newDeviceToken();
    expect(isDeviceToken(t)).toBe(true);
    expect(isDeviceToken("1.2.3.4")).toBe(false);
    expect(isDeviceToken(undefined)).toBe(false);
    expect(newDeviceToken()).not.toBe(t);
    expect(await deviceTokenHash("akun-a", t, "p")).not.toBe(await deviceTokenHash("akun-b", t, "p"));
  });
});

describe("pengaturan notifikasi email", () => {
  it("email keamanan dan transaksi wajib tidak bisa dimatikan", () => {
    const prefs = sanitizePrefs({ security: false, login: false, purchase: false, deposit: false, pin: false, rewards: false });
    expect(prefs).toEqual({ rewards: false });
    for (const key of ["security", "login", "password", "pin", "email_change", "purchase", "deposit", "membership"]) {
      expect(isNotifEnabled({ [key]: false }, key)).toBe(true);
    }
  });
  it("hadiah, aktivitas game dan aktivitas seller bisa dimatikan; bawaan aktif", () => {
    expect(NOTIF_CATEGORIES.filter((c) => !c.locked).map((c) => c.key)).toEqual(["rewards", "game_activity", "seller"]);
    expect(isNotifEnabled({}, "rewards")).toBe(true);
    expect(isNotifEnabled({ rewards: false }, "rewards")).toBe(false);
    expect(activityCategory(-50)).toBe("game_activity");
    expect(activityCategory(120)).toBe("rewards");
  });
});

describe("Turnstile diperiksa di server", () => {
  const reply = (body: unknown, ok = true) => (async () => ({ ok, json: async () => body })) as unknown as typeof fetch;
  it("tanpa token ditolak tanpa memanggil Cloudflare", async () => {
    let called = false;
    const r = await verifyTurnstileToken("s", "", null, (async () => { called = true; return { ok: true, json: async () => ({ success: true }) }; }) as unknown as typeof fetch);
    expect(r).toMatchObject({ ok: false, code: "captcha_missing" });
    expect(called).toBe(false);
  });
  it("token palsu / sudah dipakai ditolak, token sah diterima", async () => {
    expect(await verifyTurnstileToken("s", "palsu", "1.1.1.1", reply({ success: false, "error-codes": ["timeout-or-duplicate"] }))).toMatchObject({ ok: false, code: "captcha_failed" });
    expect(await verifyTurnstileToken("s", "sah", "1.1.1.1", reply({ success: true }))).toEqual({ ok: true });
  });
  it("Cloudflare tidak bisa dihubungi: permintaan ditolak, bukan dibuka", async () => {
    expect(await verifyTurnstileToken("s", "x", null, reply({}, false))).toMatchObject({ ok: false, code: "captcha_unavailable" });
    expect(await verifyTurnstileToken("s", "x", null, (async () => { throw new Error("net"); }) as unknown as typeof fetch)).toMatchObject({ ok: false, code: "captcha_unavailable" });
  });
});

describe("kode keamanan (OTP)", () => {
  it("satu kode per akun per keperluan dan tujuan WhatsApp terpisah dari email", () => {
    expect(otpPurposeKey("pin_reset", "w1")).not.toBe(otpPurposeKey("password_change", "w1"));
    expect(otpPurposeKey("pin_reset", "w1")).not.toBe(otpPurposeKey("pin_reset", "w2"));
    expect(otpTarget("wa", "0812-3456-7890")).toBe("wa:081234567890");
    expect(otpTarget("email", " A@B.com ")).toBe("a@b.com");
    expect(isOtpPurpose("2fa_disable")).toBe(true);
    expect(isOtpPurpose("apa_saja")).toBe(false);
    expect(maskEmail("bananacat292@gmail.com")).not.toContain("bananacat292");
  });
  it("email kode menyebut keperluannya dan tidak memuat PIN/sandi", () => {
    const m = buildOtpEmail("123456", "Reset PIN transaksi");
    expect(m.text).toContain("Reset PIN transaksi");
    expect(m.text).toContain("123456");
    expect(m.html).toContain("KODE VERIFIKASI KEAMANAN");
  });
});

describe("email login perangkat baru", () => {
  it("memakai subjek yang diminta dan memuat seluruh detail login", () => {
    const m = buildLoginAlertEmail({ account: "a@b.com", time: "30 Desember 2026 pukul 09:00 WIB", timezone: "WIB (UTC+7)", device: "Samsung SM-A546E", browser: "Chrome 120", os: "Android 13", ip: "1.2.3.4", location: "Bandung, Jawa Barat, Indonesia", method: "Google" });
    expect(m.subject).toBe("🚨 Aktivitas Login Baru – AGUNG ADI STORE");
    expect(LOGIN_ALERT_SUBJECT).toBe(m.subject);
    for (const part of ["a@b.com", "09:00 WIB", "WIB (UTC+7)", "Samsung SM-A546E", "Chrome 120", "Android 13", "1.2.3.4", "Bandung, Jawa Barat, Indonesia", "Google"]) expect(m.text).toContain(part);
    expect(m.text).toContain("Lokasi perkiraan");
    expect(m.text.toLowerCase()).not.toContain("gps:");
  });
  it("lokasi kosong ditulis 'Tidak diketahui', tidak dikarang", () => {
    const m = buildLoginAlertEmail({ account: "a@b.com", time: "t", timezone: "WIB", device: "", browser: "", os: "", ip: "", location: "", method: "Email" });
    expect(m.text).toContain("- Lokasi perkiraan: Tidak diketahui");
    expect(formatLocation("", null, undefined)).toBeNull();
    expect(formatLocation("Bandung", "Jawa Barat", "Indonesia")).toBe("Bandung, Jawa Barat, Indonesia");
  });
});

describe("email transaksi per jenis produk", () => {
  const subject = (type: string, description: string) => buildTransactionEmail("purchase", { type, description, amount: 1000 })!.subject;
  it("subjek mengikuti jenis pembelian", () => {
    expect(subject("streak_pass_premium", "Streak Pass Premium - Season 1")).toBe("🔥 Streak Berhasil Dibeli – AGUNG ADI STORE");
    expect(subject("gem_purchase", "Beli Starter Gem: 100 💎")).toBe("💎 Gem Berhasil Dibeli – AGUNG ADI STORE");
    expect(subject("luck_buy", "Server Luck x2 Lumayan 2j")).toBe("🍀 Server Luck Berhasil Diaktifkan – AGUNG ADI STORE");
    expect(subject("purchase", "Beli Jam Hoki Luck Royale (5 Jam)")).toBe("🎮 Lucky Royale – Pembelian Berhasil – AGUNG ADI STORE");
    expect(subject("fire_pass_premium", "Fire Pass Premium")).toBe("🔥 Fire Pass Berhasil Diaktifkan – AGUNG ADI STORE");
    expect(subject("purchase", "Voucher Diskon Lucky Royale 10% (2 jam)")).toBe("🎟️ Voucher Berhasil Diaktifkan – AGUNG ADI STORE");
    expect(subject("purchase", "Membership Premium Toko: Premium 1 Bulan")).toBe("👑 Membership Berhasil Diaktifkan – AGUNG ADI STORE");
    expect(subject("purchase", "Produk digital ABC")).toBe("🛒 Pembelian Berhasil – AGUNG ADI STORE");
    expect(purchaseCategory({ description: "Upgrade Storage 5GB" }).kind).toBe("Storage");
  });
  it("email status akun memakai subjek yang diminta dan memuat status, alasan, durasi", () => {
    const m = buildTransactionEmail("account_status", { status: "Akun ditangguhkan", reason: "Spam", duration: "Sampai 02 Jan 2027 09:00 WIB", note: "Akses dibatasi." }, { name: "budi" })!;
    expect(m.subject).toBe("⚠️ Pemberitahuan Status Akun – AGUNG ADI STORE");
    expect(ACCOUNT_STATUS_SUBJECT).toBe(m.subject);
    for (const part of ["Akun ditangguhkan", "Spam", "Sampai 02 Jan 2027 09:00 WIB", "banding"]) expect(m.text).toContain(part);
  });
  it("ringkasan aktivitas menggabungkan beberapa transaksi satu akun dalam satu email", () => {
    const items = [
      { currency: "Gem", signed: -50, type: "lucky_draw_buy", description: "Beli 5 tiket Lucky Draw" },
      { currency: "Kredit", signed: -5, type: "luck_buy", description: "Server Luck x2 2j" },
      { currency: "Gem", signed: 120, type: "lucky_draw_win", description: "120 Gems" },
    ];
    const m = buildActivityEmail(items, { name: "budi" })!;
    expect(m.subject).toBe("🧾 Ringkasan Transaksi & Hadiah – AGUNG ADI STORE");
    expect(m.text).toContain("Jumlah transaksi: 3");
    expect(m.text).toContain("−50 Gem");
    expect(m.text).toContain("+120 Gem");
    expect(activitySubject([items[0]])).toContain("Lucky Draw");
    expect(buildActivityEmail([{ currency: "Gem", signed: 0 }])).toBeNull();
  });
  it("isi dari pengguna tidak bisa menyisipkan HTML di ringkasan", () => {
    const m = buildActivityEmail([{ currency: "Gem", signed: -1, description: "<img src=x onerror=1>" }, { currency: "Gem", signed: -2, description: "b" }])!;
    expect(m.html).not.toContain("<img src=x");
  });
});

describe("Syarat dan Ketentuan", () => {
  it("versi di aplikasi sama dengan versi di server dan teks persetujuan sesuai permintaan", () => {
    expect(APP_TERMS).toBe(SERVER_TERMS);
    expect(TERMS_CONSENT_TEXT).toBe("Saya telah membaca dan menyetujui Syarat dan Ketentuan AGUNG ADI STORE.");
  });
  it("pendaftaran ditolak server bila belum menyetujui", () => {
    expect(fn("auth-email")).toMatch(/acceptTerms !== true[\s\S]{0,160}terms_required/);
    expect(fn("balance-auth")).toMatch(/acceptTerms !== true[\s\S]{0,200}terms_required/);
  });
});

describe("jalur lama tanpa verifikasi sudah ditutup", () => {
  const auth = fn("balance-auth");
  it("ganti sandi/email lama dan ganti email lewat kode WA tidak lagi mengubah data", () => {
    expect(auth).toMatch(/action === "change_password" \|\| action === "change_email"[\s\S]{0,300}status: 410/);
    expect(auth).not.toMatch(/update\(\{ email: newValue/);
    expect(fn("auth-email")).toMatch(/email_change_start" \|\| action === "email_change_verify"[\s\S]{0,300}410/);
  });
  it("2FA: aktivasi, ganti perangkat dan penonaktifan memeriksa kode Gmail", () => {
    for (const purpose of ["2fa_enable", "2fa_rotate", "2fa_disable"]) expect(auth).toContain(`emailOtpGate("${purpose}")`);
    expect(auth).toMatch(/payload\.confirm !== true[\s\S]{0,120}confirm_required/);
  });
  it("2FA: penonaktifan cukup kode Gmail, tetapi hanya dari sesi yang sudah lolos 2FA", () => {
    const start = auth.indexOf('if (action === "disable_2fa") {');
    const block = auth.slice(start, auth.indexOf("// Aksi berikut butuh 2FA aktif", start));
    expect(block).toContain('emailOtpGate("2fa_disable")');
    expect(block).toContain("confirm_required");
    expect(block).not.toContain("verifyMfa(");
    expect(block).not.toContain("totpCode");
    expect(auth).toContain('requireMfa: action === "disable_2fa"');
  });
  it("Login Google: tantangan tersendiri diperiksa server sebelum diarahkan", () => {
    expect(auth).toContain('if (action === "captcha_check")');
  });

  it("PIN disimpan lewat set_account_pin (bcrypt), tidak ada penulisan pin_hash langsung", () => {
    for (const name of ["balance-auth", "manage-pin", "public-api", "telegram-webhook", "account-security"]) {
      expect(fn(name)).not.toMatch(/pin_hash:\s*(hash|hh|pinHash)\b/);
    }
    expect(fn("account-security")).toContain("setAccountPin(");
  });
});
