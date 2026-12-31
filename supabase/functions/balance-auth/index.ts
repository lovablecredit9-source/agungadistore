import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";
import { isAdminRequest } from "../_shared/admin.ts";
import { resolveWalletIdentity } from "../_shared/wallet-identity.ts";
import { sessionVerdict } from "../_shared/session-check.ts";
import { buildDeviceFields, normalizeHistoryQuery, serverIpFromHeaders } from "../_shared/login-device.ts";
import {
  generateTotpSecret, generateBackupCodes, hashBackupCodes, verifyMfa, markSessionMfa, otpauthUrl,
  MFA_LOCK_MESSAGE, normalizeMfaCode, type MfaResult,
} from "../_shared/mfa.ts";
import { recordSecurityEvent, runInBackground } from "../_shared/security-events.ts";
import { buildLoginAlertEmail, formatWibTime, LOGIN_METHOD_LABEL } from "../_shared/security-mail.ts";
import { touchDevice } from "../_shared/trusted-device.ts";
import { lookupIpLocation } from "../_shared/geo.ts";
import { captchaConfig, requireCaptcha } from "../_shared/turnstile.ts";
import { checkSecurityOtp, type OtpPurpose } from "../_shared/security-otp.ts";
import { setAccountPin } from "../_shared/pin.ts";
import { TERMS_VERSION } from "../_shared/terms.ts";

// Satu tempat pencatatan riwayat login: IP dari header server, detail perangkat terstruktur.
// deno-lint-ignore no-explicit-any
async function insertLoginHistory(admin: any, request: Request, payload: any, userBalanceId: string, accountVisitorId: string, method: string, fallbackDevice: string | null = null, extra: { is_new_device?: boolean } = {}): Promise<{ id: string | null; fields: ReturnType<typeof buildDeviceFields> }> {
  const di = payload?.deviceInfo || {};
  const fields = buildDeviceFields(di.details, request.headers.get("user-agent"));
  const ip = serverIpFromHeaders(request.headers);
  const rawDev = typeof payload?.deviceVisitorId === "string" ? payload.deviceVisitorId : payload?.visitorId;
  const deviceVisitor = typeof rawDev === "string" ? rawDev.trim().slice(0, 80) : null;
  const { data: inserted, error } = await admin.from("balance_login_history").insert({
    user_balance_id: userBalanceId,
    visitor_id: accountVisitorId,
    device_info: di.device || fallbackDevice,
    browser: di.browser || null,
    ip_address: ip,
    ip_source: ip ? "server" : null,
    device_visitor_id: deviceVisitor || null,
    login_method: method,
    ...fields,
    ...extra,
  }).select("id").maybeSingle();
  if (error) console.error("[login_history insert]", error.message);
  return { id: inserted?.id ?? null, fields };
}

// Tiket singkat (60 detik, terikat ke satu identitas login) dari server setelah token Turnstile lolos:
// dipakai saat satu upaya login mencoba dua jalur (akun login baru lalu wallet lama) tanpa meminta verifikasi dua kali.
async function captchaPassSign(identifier: string, exp: number): Promise<string> {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(`${Deno.env.get("LOGIN_CODE_SIGN_SECRET") ?? ""}|captcha-pass`), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(`${exp}:${identifier.trim().toLowerCase()}`));
  return `${exp}.${Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("")}`;
}
async function captchaPassValid(pass: unknown, identifier: string): Promise<boolean> {
  if (typeof pass !== "string" || !identifier) return false;
  const exp = Number(pass.split(".")[0]);
  if (!Number.isFinite(exp) || exp < Date.now() || exp > Date.now() + 120000) return false;
  return (await captchaPassSign(identifier, exp)) === pass;
}

/** Tolak permintaan bila Verifikasi Keamanan (Turnstile) aktif dan tokennya tidak sah. */
async function captchaGate(request: Request, payload: any, identifier = ""): Promise<Response | null> {
  if (identifier && await captchaPassValid(payload?.captchaPass, identifier)) return null;
  const r = await requireCaptcha(payload?.captchaToken, serverIpFromHeaders(request.headers));
  if (r.ok) return null;
  return Response.json({ error: r.error, code: r.code }, { status: r.code === "captcha_unavailable" ? 503 : 403, headers: corsHeaders });
}

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function normalizePhone(value: string) {
  return value.trim().replace(/[\s-]/g, "");
}

function normalizedPhoneVariants(value: string) {
  const cleaned = value.replace(/\D/g, "");
  const variants = new Set<string>();

  if (!cleaned) return [];

  variants.add(cleaned);
  variants.add(`+${cleaned}`);

  if (cleaned.startsWith("62")) {
    variants.add(`0${cleaned.slice(2)}`);
  }

  if (cleaned.startsWith("0")) {
    variants.add(`62${cleaned.slice(1)}`);
    variants.add(`+62${cleaned.slice(1)}`);
  }

  return Array.from(variants);
}

async function findUserByLogin(admin: ReturnType<typeof createClient>, identifier: string, passwordHash: string) {
  const trimmed = identifier.trim();
  const lowered = trimmed.toLowerCase();

  const { data: byEmail } = await admin
    .from("user_balances")
    .select("id, visitor_id, username, phone, email, balance, auth_user_id")
    .eq("email", lowered)
    .eq("password_hash", passwordHash)
    .maybeSingle();

  if (byEmail) return byEmail;

  const { data: byUsername } = await admin
    .from("user_balances")
    .select("id, visitor_id, username, phone, email, balance, auth_user_id")
    .ilike("username", trimmed)
    .eq("password_hash", passwordHash)
    .maybeSingle();

  if (byUsername) return byUsername;

  const phoneVariants = normalizedPhoneVariants(trimmed);
  if (phoneVariants.length > 0) {
    const { data: phoneUsers } = await admin
      .from("user_balances")
      .select("id, visitor_id, username, phone, email, balance, auth_user_id")
      .in("phone", phoneVariants)
      .eq("password_hash", passwordHash)
      .limit(1);

    if (phoneUsers?.[0]) return phoneUsers[0];
  }

  return null;
}

async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
}

// ===== 2FA (TOTP, kode cadangan, pembatasan percobaan) ada di ../_shared/mfa.ts =====
const mfaPepper = () => Deno.env.get("LOGIN_CODE_SIGN_SECRET") ?? "";
const bearerOf = (request: Request) => (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
const deviceLabel = (payload: any) => String(payload?.deviceInfo?.device || payload?.deviceInfo?.browser || "Perangkat tidak dikenal").slice(0, 160);

// Mulai setup 2FA: rahasia baru + 8 kode cadangan (disimpan sebagai hash, teks asli hanya dikirim sekali ke pengguna).
async function startTotpSetup(admin: ReturnType<typeof createClient>, row: { id: string; username?: string | null; email?: string | null; visitor_id?: string | null }) {
  const secret = generateTotpSecret();
  const backupCodes = generateBackupCodes();
  await admin.from("user_balances").update({
    totp_secret: secret,
    totp_enabled: false,
    totp_pending_secret: null,
    totp_backup_codes: await hashBackupCodes(row.id, backupCodes, mfaPepper()),
  }).eq("id", row.id);
  const otpauth = otpauthUrl(String(row.username || row.email || row.visitor_id || "akun"), secret);
  return { otpauth, secret, backupCodes };
}

// Jawaban saat kode 2FA salah / terkunci. Percobaan salah ke-5 mengirim email "aktivitas mencurigakan".
async function mfaDenied(admin: ReturnType<typeof createClient>, row: { id: string; email?: string | null }, v: MfaResult, request: Request, payload: any) {
  if (v.locked) return Response.json({ error: MFA_LOCK_MESSAGE, locked: true }, { status: 429, headers: { ...corsHeaders, "Retry-After": "900" } });
  if (v.justLocked) {
    runInBackground(recordSecurityEvent(admin, {
      walletId: row.id, email: row.email, event: "suspicious_activity", status: "GAGAL",
      device: deviceLabel(payload), ip: serverIpFromHeaders(request.headers),
      detail: "Kode 2FA salah berulang kali. Akun dikunci sementara 15 menit.",
    }));
    return Response.json({ error: MFA_LOCK_MESSAGE, locked: true }, { status: 429, headers: { ...corsHeaders, "Retry-After": "900" } });
  }
  const left = v.attemptsLeft ?? 0;
  return Response.json({ error: `Kode 2FA / kode cadangan salah. Sisa percobaan: ${left}.`, attemptsLeft: left }, { status: 401, headers: corsHeaders });
}


// ===== Proteksi brute-force login (sederhana untuk user, ketat untuk penyerang) =====
const LOGIN_MAX_FAIL = 5;          // 5 kali salah
const LOGIN_WINDOW_MIN = 15;       // dalam 15 menit
const LOGIN_ATTEMPT_ACTION = "balance_login";

async function loginKey(identifier: string): Promise<string> {
  const enc = new TextEncoder().encode(`login:${identifier.trim().toLowerCase()}`);
  const buf = await crypto.subtle.digest("SHA-256", enc);
  return "lg_" + Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 40);
}

async function checkLoginLock(admin: ReturnType<typeof createClient>, identifier: string) {
  try {
    const key = await loginKey(identifier);
    const since = new Date(Date.now() - LOGIN_WINDOW_MIN * 60000).toISOString();
    const { count } = await admin
      .from("pin_attempts")
      .select("id", { count: "exact", head: true })
      .eq("visitor_id", key)
      .eq("action", LOGIN_ATTEMPT_ACTION)
      .eq("succeeded", false)
      .gte("attempted_at", since);
    const fails = count ?? 0;
    return { locked: fails >= LOGIN_MAX_FAIL, remaining: Math.max(0, LOGIN_MAX_FAIL - fails) };
  } catch {
    return { locked: false, remaining: LOGIN_MAX_FAIL };
  }
}

async function logLoginAttempt(
  admin: ReturnType<typeof createClient>,
  identifier: string,
  succeeded: boolean,
  ip: string | null,
) {
  try {
    const key = await loginKey(identifier);
    if (succeeded) {
      // Login berhasil → bersihkan catatan gagal supaya user tidak terkunci
      await admin.from("pin_attempts").delete().eq("visitor_id", key).eq("action", LOGIN_ATTEMPT_ACTION);
      return;
    }
    await admin.from("pin_attempts").insert({
      visitor_id: key,
      action: LOGIN_ATTEMPT_ACTION,
      succeeded: false,
      ip_address: ip,
    });
  } catch { /* best-effort */ }
}

// Selesaikan login: catat riwayat perangkat + notif WA + kembalikan user
// Login tanpa sandi (kode/barcode) untuk wallet yang memakai akun login email/Google: server membuka sesi login
// asli untuk akun itu (tautan sekali pakai yang langsung ditukar di server, tanpa email), supaya akun tidak
// tampil "sudah login" tetapi setiap pembelian ditolak. null = sesi tidak bisa dibuka.
// deno-lint-ignore no-explicit-any
async function issueWalletSession(admin: any, supabaseUrl: string, authUserId: string): Promise<{ access_token: string; refresh_token: string } | null> {
  try {
    const { data: au } = await admin.auth.admin.getUserById(authUserId);
    const email = au?.user?.email;
    if (!email) return null;
    const { data: link, error: linkErr } = await admin.auth.admin.generateLink({ type: "magiclink", email });
    const tokenHash = link?.properties?.hashed_token;
    if (linkErr || !tokenHash) { console.error("issueWalletSession link", linkErr?.message); return null; }
    const pub = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY") || Deno.env.get("SUPABASE_PUBLISHABLE_KEY") || "", { auth: { autoRefreshToken: false, persistSession: false } });
    const { data: signed, error: otpErr } = await pub.auth.verifyOtp({ token_hash: tokenHash, type: "magiclink" });
    if (otpErr || !signed?.session || signed.session.user.id !== authUserId) { console.error("issueWalletSession verify", otpErr?.message); return null; }
    return { access_token: signed.session.access_token, refresh_token: signed.session.refresh_token };
  } catch (e) {
    console.error("issueWalletSession", (e as Error).message);
    return null;
  }
}

async function finishLogin(admin: ReturnType<typeof createClient>, user: any, payload: any, identifier: string, request: Request, method = "password") {
  // Perangkat baru ditentukan dari token perangkat yang dikeluarkan server (bukan dari IP atau teks perangkat).
  const deviceName = payload.deviceInfo?.device || payload.deviceInfo?.browser || "Perangkat tidak dikenal";
  let isNewDevice = false;
  let firstLogin = false;
  let deviceToken: string | null = null;
  try {
    const { data: known } = await admin
      .from("balance_login_history")
      .select("logged_in_at, device_info, browser, device_visitor_id, login_method")
      .eq("user_balance_id", user.id)
      .order("logged_in_at", { ascending: true })
      .limit(200);
    const history: any[] = Array.isArray(known) ? known : [];
    // Login pertama setelah pendaftaran (baris pendaftaran sendiri tidak dihitung sebagai login).
    firstLogin = history.filter((h: any) => h.login_method !== "register").length === 0;
    // Perangkat yang sudah ada di riwayat sebelum token perangkat diperkenalkan tidak dianggap baru.
    const devVid = typeof payload.deviceVisitorId === "string" ? payload.deviceVisitorId : payload.visitorId;
    const legacy = history.find((h: any) =>
      (devVid && h.device_visitor_id && h.device_visitor_id === devVid) ||
      (h.device_info && h.device_info === payload.deviceInfo?.device && h.browser && h.browser === payload.deviceInfo?.browser));
    const dev = await touchDevice(admin, user.id, payload.deviceToken ?? payload.deviceInfo?.details?.deviceToken, deviceName, mfaPepper(), legacy?.logged_in_at ?? null);
    deviceToken = dev.token;
    isNewDevice = !dev.known;
  } catch (e) { console.error("[device]", (e as Error).message); }

  let historyRow: { id: string | null; fields: ReturnType<typeof buildDeviceFields> } | null = null;
  if (payload.deviceInfo) {
    historyRow = await insertLoginHistory(admin, request, payload, user.id, user.visitor_id, method, null, { is_new_device: isNewDevice });
  }

  // Lokasi perkiraan (dari IP) + email "Aktivitas Login Baru" dikerjakan di latar belakang supaya login tidak menunggu.
  const ipAddr = serverIpFromHeaders(request.headers);
  runInBackground((async () => {
    const loc = await lookupIpLocation(ipAddr);
    if (historyRow?.id && loc) await admin.from("balance_login_history").update({ location: loc.text }).eq("id", historyRow.id);
    if (!(isNewDevice || firstLogin) || !user.email) return;
    const f = historyRow?.fields ?? buildDeviceFields(payload?.deviceInfo?.details, request.headers.get("user-agent"));
    const mail = buildLoginAlertEmail({
      account: String(user.email), time: formatWibTime(), timezone: "WIB (UTC+7)" + (loc?.timezone ? ` · zona waktu lokasi perkiraan: ${loc.timezone}` : ""),
      device: [f.device_brand, f.device_model].filter(Boolean).join(" ") || String(deviceName).slice(0, 80),
      browser: [f.browser_name, f.browser_version].filter(Boolean).join(" "), os: [f.os_name, f.os_version].filter(Boolean).join(" "),
      ip: ipAddr || "", location: loc?.text || "", method: LOGIN_METHOD_LABEL[method] || method, first: firstLogin,
    });
    await recordSecurityEvent(admin, { walletId: user.id, email: user.email, event: firstLogin ? "first_login" : "login_new_device", device: deviceName, ip: ipAddr, mail });
  })().catch((e) => console.error("[login alert]", (e as Error).message)));
  if (isNewDevice && !firstLogin) {
    try {
      await admin.rpc("create_notification", {
        p_visitor_id: user.visitor_id,
        p_title: "🔐 Login dari perangkat baru",
        p_message: `Akun Anda baru saja login dari ${deviceName}. Jika ini bukan Anda, segera ganti sandi & aktifkan 2FA.`,
        p_type: "security",
        p_related_id: null,
      });
    } catch { /* abaikan */ }
  }

  try {
    const url = Deno.env.get("SUPABASE_URL") ?? "";

    const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    const phone = String(user.phone || "");
    const maskedHp = phone.length > 6 ? phone.slice(0, 4) + "****" + phone.slice(-4) : phone;
    const p = fetch(`${url}/functions/v1/send-wa-notification`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": `Bearer ${key}` },
      body: JSON.stringify({
        event_type: "login",
        notify_visitor_id: payload.visitorId || null,
        vars: {
          user: user.username || identifier,
          hp: maskedHp || "-",
          device: payload.deviceInfo?.device || payload.deviceInfo?.browser || "Unknown",
        },
      }),
    }).catch((e) => { console.error("send-wa-notification failed:", e); });
    // @ts-ignore
    if (typeof EdgeRuntime !== "undefined" && EdgeRuntime?.waitUntil) { /* @ts-ignore */ EdgeRuntime.waitUntil(p); } else { await p; }
  } catch (e) { console.error("notif dispatch error:", e); }
  const { totp_secret, totp_backup_codes, ...safeUser } = user;
  return Response.json({ success: true, user: safeUser, action: "logged_in", newDevice: isNewDevice, deviceToken }, { headers: corsHeaders });
}
function randomLoginCode(len = 8): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  for (let i = 0; i < len; i++) out += chars[bytes[i] % chars.length];
  return out;
}

async function generateUniqueLoginCode(admin: ReturnType<typeof createClient>): Promise<string> {
  for (let i = 0; i < 8; i++) {
    const code = randomLoginCode();
    const { data } = await admin.from("user_balances").select("id").eq("login_code", code).maybeSingle();
    if (!data) return code;
  }
  return randomLoginCode(9);
}

function currentPeriod(): string {
  const d = new Date();
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

// ===== Origin allow-list: barcode/kode hanya sah dari website resmi =====
const ALLOWED_ORIGIN_HOSTS = [
  "agungadistore.lovable.app",
  "id-preview--9938d2f7-32f1-4a21-8024-63ca072797fe.lovable.app",
  "9938d2f7-32f1-4a21-8024-63ca072797fe.lovableproject.com",
];
function originAllowed(request: Request): boolean {
  const origin = request.headers.get("origin") || request.headers.get("referer") || "";
  if (!origin) return false;
  try {
    const host = new URL(origin).host;
    if (ALLOWED_ORIGIN_HOSTS.includes(host)) return true;
    if (host.endsWith(".lovable.app")) return true; // preview & published lovable
    if (host.endsWith(".lovableproject.com")) return true; // editor preview resmi Lovable
    if (host.startsWith("localhost") || host.startsWith("127.0.0.1")) return true;
    return false;
  } catch {
    return false;
  }
}

// HMAC signature so a barcode image dibuat di luar website resmi tidak cocok
async function signLoginCode(code: string): Promise<string> {
  const secret = Deno.env.get("LOGIN_CODE_SIGN_SECRET") ?? "";
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(code));
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 20);
}

function gen6DigitCode(): string {
  const n = crypto.getRandomValues(new Uint32Array(1))[0] % 1000000;
  return String(n).padStart(6, "0");
}

function maskPhone(phone: string): string {
  const p = String(phone || "");
  return p.length > 6 ? p.slice(0, 4) + "****" + p.slice(-3) : p;
}

// Kirim teks langsung ke nomor WA terdaftar via bot
async function sendWaText(waNumber: string, text: string) {
  try {
    const url = Deno.env.get("SUPABASE_URL") ?? "";
    const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    await fetch(`${url}/functions/v1/send-wa-notification`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": `Bearer ${key}` },
      body: JSON.stringify({ text, wa_number: waNumber, event_type: "reset" }),
    });
  } catch (e) {
    console.error("sendWaText failed:", e);
  }
}

// Cek kepercayaan perangkat: perangkat utama (pembuat akun) atau sudah nempel >= 30 hari
async function deviceTrust(
  admin: ReturnType<typeof createClient>,
  user: { id: string; visitor_id: string; device_bound_at?: string | null },
  visitorId: string,
): Promise<{ trusted: boolean; ageDays: number; known: boolean; isPrimary: boolean }> {
  if (user.visitor_id === visitorId) {
    const boundAt = user.device_bound_at ? new Date(user.device_bound_at).getTime() : Date.now();
    return { trusted: true, ageDays: (Date.now() - boundAt) / 86400000, known: true, isPrimary: true };
  }
  const { data } = await admin
    .from("balance_login_history")
    .select("logged_in_at")
    .eq("user_balance_id", user.id)
    .eq("visitor_id", visitorId)
    .order("logged_in_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (!data) return { trusted: false, ageDays: 0, known: false, isPrimary: false };
  const ageDays = (Date.now() - new Date(data.logged_in_at).getTime()) / 86400000;
  return { trusted: ageDays >= 30, ageDays, known: true, isPrimary: false };
}

// Catat pelanggaran/percobaan; 10x dalam 60 menit -> blokir sementara 3 hari
async function registerAbuse(
  admin: ReturnType<typeof createClient>,
  user: { id: string; visitor_id: string } | null,
  visitorId: string,
): Promise<boolean> {
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  await admin.from("balance_wa_reset_codes").insert({
    user_balance_id: user?.id ?? null,
    visitor_id: visitorId,
    purpose: "abuse",
    code: "-",
    expires_at: new Date().toISOString(),
    is_used: true,
  });
  const { count } = await admin
    .from("balance_wa_reset_codes")
    .select("id", { count: "exact", head: true })
    .eq("visitor_id", visitorId)
    .eq("purpose", "abuse")
    .gte("created_at", since);
  if ((count ?? 0) >= 10) {
    const { data: existingBan } = await admin
      .from("account_bans")
      .select("id")
      .eq("visitor_id", visitorId)
      .eq("is_active", true)
      .maybeSingle();
    if (!existingBan) {
      await admin.from("account_bans").insert({
        visitor_id: visitorId,
        user_balance_id: user?.id ?? null,
        reason: "Terlalu banyak percobaan reset/aktivitas mencurigakan pada perangkat tidak dikenal.",
        is_permanent: false,
        banned_until: new Date(Date.now() + 3 * 86400000).toISOString(),
        banned_by: "system",
        is_active: true,
      });
    }
    return true;
  }
  return false;
}

// Cari akun tanpa sandi (untuk reset via WA) berdasarkan email/username/no HP
async function findAccountByIdentifier(admin: ReturnType<typeof createClient>, identifier: string) {
  const trimmed = identifier.trim();
  const lowered = trimmed.toLowerCase();
  const cols = "id, visitor_id, username, phone, email, balance, device_bound_at";
  const { data: byEmail } = await admin.from("user_balances").select(cols).eq("email", lowered).maybeSingle();
  if (byEmail) return byEmail;
  const { data: byUsername } = await admin.from("user_balances").select(cols).ilike("username", trimmed).maybeSingle();
  if (byUsername) return byUsername;
  const variants = normalizedPhoneVariants(trimmed);
  if (variants.length > 0) {
    const { data: byPhone } = await admin.from("user_balances").select(cols).in("phone", variants).limit(1);
    if (byPhone?.[0]) return byPhone[0];
  }
  return null;
}





Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const payload = await request.json();
    const { action } = payload;

    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    if (!supabaseUrl || !serviceRoleKey) {
      return Response.json({ error: "Konfigurasi backend belum lengkap" }, { status: 500, headers: corsHeaders });
    }

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // === VERIFIKASI MANUSIA (Cloudflare Turnstile) ===
    if (action === "captcha_config") {
      return Response.json({ success: true, ...captchaConfig(), termsVersion: TERMS_VERSION }, { headers: corsHeaders });
    }

    // Tantangan tersendiri sebelum diarahkan ke Google: token diperiksa di sini dan hangus, tidak berlaku untuk form login.
    if (action === "captcha_check") {
      const gate = await captchaGate(request, payload);
      if (gate) return gate;
      return Response.json({ success: true }, { headers: corsHeaders });
    }

    // Login email + sandi lewat server, supaya token Turnstile diperiksa SEBELUM sandi dicoba.
    if (action === "password_login") {
      const gate = await captchaGate(request, payload);
      if (gate) return gate;
      const em = String(payload.email || "").trim().toLowerCase();
      const pw = String(payload.password || "");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em) || !pw || pw.length > 72) {
        return Response.json({ error: "Email dan sandi wajib diisi" }, { status: 400, headers: corsHeaders });
      }
      const lock = await checkLoginLock(admin, em);
      if (lock.locked) {
        return Response.json({ error: `Terlalu banyak percobaan login gagal. Coba lagi dalam ${LOGIN_WINDOW_MIN} menit atau reset sandi.`, locked: true }, { status: 429, headers: corsHeaders });
      }
      const pub = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY") || Deno.env.get("SUPABASE_PUBLISHABLE_KEY") || "", { auth: { autoRefreshToken: false, persistSession: false } });
      const { data: signed, error: signErr } = await pub.auth.signInWithPassword({ email: em, password: pw });
      if (signErr || !signed?.session) {
        const notConfirmed = /not confirmed/i.test(signErr?.message || "");
        if (!notConfirmed) await logLoginAttempt(admin, em, false, serverIpFromHeaders(request.headers));
        // Sandi tidak cocok di akun login baru: browser boleh mencoba wallet lama sekali dengan tiket ini (tanpa verifikasi ulang).
        const captchaPass = notConfirmed ? undefined : await captchaPassSign(em, Date.now() + 60000);
        return Response.json({ error: notConfirmed ? "Email belum diverifikasi." : "Email atau sandi salah.", code: notConfirmed ? "email_not_confirmed" : "invalid_credentials", captchaPass }, { status: 401, headers: corsHeaders });
      }
      await logLoginAttempt(admin, em, true, null);
      return Response.json({ success: true, session: { access_token: signed.session.access_token, refresh_token: signed.session.refresh_token } }, { headers: corsHeaders });
    }

    // Cek ringan: apakah sesi login browser ini sah untuk akun saldo yang tampil di layar (tanpa mengembalikan data akun).
    if (action === "session_check") {
      const claimed = typeof payload.visitorId === "string" ? payload.visitorId.trim().slice(0, 80) : "";
      if (!claimed) return Response.json({ error: "visitorId wajib diisi" }, { status: 400, headers: corsHeaders });
      const who = await resolveWalletIdentity(request, admin, claimed, { requireMfa: false });
      return Response.json(sessionVerdict(who, claimed), { headers: corsHeaders });
    }

    // === AUTH BRIDGE: login account (Supabase Auth) -> existing wallet (user_balances) ===
    // Identity comes ONLY from the verified bearer token; never from the request body.
    if (action === "auth_link") {
      const token = (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
      const { data: authData, error: authErr } = await admin.auth.getUser(token);
      const authUser = authData?.user;
      if (authErr || !authUser) {
        return Response.json({ error: "Sesi login tidak valid. Silakan login ulang." }, { status: 401, headers: corsHeaders });
      }
      const authEmail = (authUser.email || "").toLowerCase();
      const emailConfirmed = Boolean(authUser.email_confirmed_at);
      if (!emailConfirmed) {
        return Response.json({ error: "Silakan verifikasi email terlebih dahulu.", code: "email_not_confirmed" }, { status: 403, headers: corsHeaders });
      }
      const cols = "id, visitor_id, username, phone, email, balance, totp_secret, totp_enabled, totp_backup_codes, auth_user_id";
      let { data: row } = await admin.from("user_balances").select(cols).eq("auth_user_id", authUser.id).maybeSingle();
      let linked = false;
      if (!row && await isAdminRequest(request, admin)) {
        // Admin login accounts never get or claim a user wallet.
        return Response.json({ error: "Akun admin tidak bisa dipakai sebagai wallet pengguna.", code: "admin_conflict" }, { status: 409, headers: corsHeaders });
      }
      if (!row && authEmail) {
        // Email match alone is NOT proof of wallet ownership: never auto-link, never duplicate.
        const { data: byEmail } = await admin.from("user_balances").select("id, auth_user_id").ilike("email", authEmail.replace(/[\\%_]/g, "\\$&")).limit(1).maybeSingle();
        if (byEmail) {
          return Response.json({
            error: byEmail.auth_user_id
              ? "Email ini sudah terhubung ke akun lain. Hubungi admin."
              : "Email ini sudah dipakai wallet lama. Hubungkan dengan memasukkan data login wallet lama.",
            code: byEmail.auth_user_id ? "already_linked" : "link_required",
          }, { status: 409, headers: corsHeaders });
        }
      }
      if (!row) {
        // Brand-new account: create its wallet once.
        const meta = (authUser.user_metadata || {}) as Record<string, unknown>;
        const base = String(meta.username || meta.full_name || meta.name || authEmail.split("@")[0] || "user")
          .replace(/[^A-Za-z0-9_.]/g, "").slice(0, 20) || "user";
        let uname = base.length >= 3 ? base : `${base}user`;
        for (let i = 0; i < 5; i++) {
          const { data: taken } = await admin.from("user_balances").select("id").ilike("username", uname).maybeSingle();
          if (!taken) break;
          uname = `${base}${Math.floor(1000 + Math.random() * 9000)}`;
        }
        const phone = typeof meta.phone === "string" ? normalizePhone(meta.phone) : "";
        const { data: created, error: insErr } = await admin.from("user_balances").insert({
          visitor_id: crypto.randomUUID(), username: uname, phone, email: authEmail, auth_user_id: authUser.id,
        }).select(cols).single();
        if (insErr || !created) {
          console.error("auth_link insert failed", insErr);
          return Response.json({ error: "Gagal membuat akun saldo." }, { status: 500, headers: corsHeaders });
        }
        row = created;
        linked = true;
        // Persetujuan S&K saat daftar dicatat per email sebelum akun saldo ada: sambungkan ke akun ini.
        await admin.from("terms_acceptances").update({ user_balance_id: created.id, auth_user_id: authUser.id }).eq("email", authEmail).is("user_balance_id", null);
      }
      // Keep wallet email in sync with the confirmed login email (after email-change confirmation).
      if (authEmail && row.email !== authEmail) {
        const { data: clash } = await admin.from("user_balances").select("id").ilike("email", authEmail.replace(/[\\%_]/g, "\\$&")).neq("id", row.id).limit(1).maybeSingle();
        if (!clash) { await admin.from("user_balances").update({ email: authEmail }).eq("id", row.id); row.email = authEmail; }
      }
      // 2FA opsional: hanya akun yang sudah mengaktifkannya yang diminta kode; akun lain langsung masuk.
      if (row.totp_enabled) {
        const mfaCode = normalizeMfaCode(payload.totpCode);
        if (!mfaCode) return Response.json({ success: true, needTotp: true }, { headers: corsHeaders });
        const v = await verifyMfa(admin, row, mfaCode);
        if (!v.ok) return await mfaDenied(admin, row, v, request, payload);
        await markSessionMfa(admin, token, authUser.id);
      }
      const { totp_secret: _s, totp_backup_codes: _b, auth_user_id: _a, ...safe } = row as any;
      const res = await finishLogin(admin, safe, payload, authEmail, request, (authUser.app_metadata as any)?.provider === "google" ? "google" : "auth");
      if (linked) console.log("auth_link linked wallet", row.id);
      return res;
    }

    // === LEGACY MIGRATION: DISABLED ===
    // It created a pre-confirmed login account from the old wallet password alone,
    // without proving the user controls the email. Old wallets keep using the legacy
    // "login" action until they link via "claim_link" (two proofs).
    if (action === "legacy_migrate") {
      return Response.json({ error: "Migrasi otomatis dinonaktifkan. Login seperti biasa.", code: "migration_disabled" }, { status: 410, headers: corsHeaders });
    }

    // === SECURE CLAIM: link an existing wallet to the signed-in login account ===
    // Requires BOTH proofs: (1) a login account whose email is verified by the auth
    // system, and (2) the existing wallet password. Wallet email must equal the
    // verified email. Admin accounts are never linked. Never creates a wallet.
    if (action === "claim_link") {
      const token = (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
      const { data: authData } = await admin.auth.getUser(token);
      const authUser = authData?.user;
      if (!authUser) return Response.json({ error: "Sesi login tidak valid. Silakan login ulang." }, { status: 401, headers: corsHeaders });
      if (!authUser.email_confirmed_at) return Response.json({ error: "Verifikasi email login terlebih dahulu.", code: "email_not_confirmed" }, { status: 403, headers: corsHeaders });
      if (await isAdminRequest(request, admin)) {
        return Response.json({ error: "Akun admin tidak bisa dihubungkan ke wallet pengguna.", code: "admin_conflict" }, { status: 409, headers: corsHeaders });
      }
      const { loginId, password } = payload;
      if (!loginId || !password) return Response.json({ error: "Isi username/email/no HP dan sandi wallet lama." }, { status: 400, headers: corsHeaders });
      const lock = await checkLoginLock(admin, loginId);
      if (lock.locked) return Response.json({ error: `Terlalu banyak percobaan. Coba lagi dalam ${LOGIN_WINDOW_MIN} menit.` }, { status: 429, headers: corsHeaders });
      const clientIp = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? null;
      const wallet = await findUserByLogin(admin, loginId, await hashPassword(password));
      if (!wallet) {
        await logLoginAttempt(admin, loginId, false, clientIp);
        return Response.json({ error: "Data wallet lama salah.", code: "invalid_credentials" }, { status: 401, headers: corsHeaders });
      }
      await logLoginAttempt(admin, loginId, true, clientIp);
      const authEmail = (authUser.email || "").toLowerCase();
      if (!wallet.email || wallet.email.toLowerCase() !== authEmail) {
        return Response.json({ error: "Email wallet berbeda dengan email login. Hubungi admin untuk verifikasi manual.", code: "email_mismatch" }, { status: 409, headers: corsHeaders });
      }
      if (wallet.auth_user_id) {
        return Response.json({ error: wallet.auth_user_id === authUser.id ? "Wallet sudah terhubung." : "Wallet ini sudah terhubung ke akun login lain.", code: "already_linked" }, { status: 409, headers: corsHeaders });
      }
      const { data: other } = await admin.from("user_balances").select("id").eq("auth_user_id", authUser.id).maybeSingle();
      if (other) return Response.json({ error: "Akun login ini sudah punya wallet lain.", code: "auth_has_wallet" }, { status: 409, headers: corsHeaders });
      const { data: upd, error: linkErr } = await admin.from("user_balances").update({ auth_user_id: authUser.id }).eq("id", wallet.id).is("auth_user_id", null).select("id");
      if (linkErr || !upd?.length) return Response.json({ error: "Gagal menghubungkan wallet. Coba lagi." }, { status: 500, headers: corsHeaders });
      console.log("claim_link linked wallet", wallet.id);
      return Response.json({ success: true }, { headers: corsHeaders });
    }

    // === REGISTER ===
    if (action === "register") {
      const { username, phone, email, password } = payload;
      {
        const gate = await captchaGate(request, payload);
        if (gate) return gate;
      }
      if (payload.acceptTerms !== true) {
        return Response.json({ error: "Setujui Syarat dan Ketentuan AGUNG ADI STORE untuk mendaftar.", code: "terms_required" }, { status: 400, headers: corsHeaders });
      }

      if (!username || username.trim().length < 3) {
        return Response.json({ error: "Username minimal 3 karakter" }, { status: 400, headers: corsHeaders });
      }
      if (!phone || phone.trim().length < 7) {
        return Response.json({ error: "Nomor HP tidak valid" }, { status: 400, headers: corsHeaders });
      }
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        return Response.json({ error: "Format email tidak valid" }, { status: 400, headers: corsHeaders });
      }
      if (!password || password.length < 6) {
        return Response.json({ error: "Sandi minimal 6 karakter" }, { status: 400, headers: corsHeaders });
      }

      const normalizedEmail = email.trim().toLowerCase();
      const normalizedPhone = normalizePhone(phone);
      const normalizedUsername = username.trim();
      const passwordHash = await hashPassword(password);
      const visitorId = payload.visitorId || crypto.randomUUID();

      const { data: existingByVisitor } = await admin
        .from("user_balances")
        .select("id, visitor_id, username, phone, email, balance, password_hash")
        .eq("visitor_id", visitorId)
        .maybeSingle();

      const { data: existingByEmail } = await admin
        .from("user_balances")
        .select("id, visitor_id, username, phone, email, balance, password_hash")
        .eq("email", normalizedEmail)
        .neq("email", "")
        .maybeSingle();

      const { data: existingUsername } = await admin
        .from("user_balances")
        .select("id")
        .eq("username", normalizedUsername)
        .maybeSingle();

      if (existingUsername && existingUsername.id !== existingByVisitor?.id && existingUsername.id !== existingByEmail?.id) {
        return Response.json({ error: "Username sudah dipakai. Pilih username lain." }, { status: 400, headers: corsHeaders });
      }

      const phoneVariants = normalizedPhoneVariants(normalizedPhone);

      const phoneQuery = admin
        .from("user_balances")
        .select("id")
        .neq("phone", "");

      const { data: existingPhone } = await (phoneVariants.length > 0
        ? phoneQuery.in("phone", phoneVariants).limit(1).maybeSingle()
        : phoneQuery.eq("phone", normalizedPhone).maybeSingle());

      if (existingPhone && existingPhone.id !== existingByVisitor?.id && existingPhone.id !== existingByEmail?.id) {
        return Response.json({ error: "Nomor HP sudah terdaftar. Silakan login." }, { status: 400, headers: corsHeaders });
      }

      if (existingByEmail && existingByVisitor && existingByEmail.id !== existingByVisitor.id) {
        const visitorAlreadyRegistered = Boolean(existingByVisitor.email && existingByVisitor.password_hash);
        if (visitorAlreadyRegistered) {
          return Response.json({ error: "Perangkat ini sudah dipakai akun lain. Logout dulu atau login ke akun yang sudah ada." }, { status: 400, headers: corsHeaders });
        }

        const { error: releaseVisitorError } = await admin
          .from("user_balances")
          .update({ visitor_id: crypto.randomUUID() })
          .eq("id", existingByVisitor.id);

        if (releaseVisitorError) {
          return Response.json({ error: "Gagal menyiapkan perangkat untuk akun ini. Coba lagi." }, { status: 500, headers: corsHeaders });
        }
      }

      if (existingByEmail) {
        const alreadyRegistered = Boolean(existingByEmail.email && existingByEmail.password_hash);
        if (alreadyRegistered) {
          return Response.json({ error: "Email sudah terdaftar. Silakan login." }, { status: 400, headers: corsHeaders });
        }

        const { data: upgradedUser, error: upgradeError } = await admin
          .from("user_balances")
          .update({
            visitor_id: visitorId,
            username: normalizedUsername,
            phone: normalizedPhone,
            email: normalizedEmail,
            password_hash: passwordHash,
          })
          .eq("id", existingByEmail.id)
          .select("id, visitor_id, username, phone, email, balance")
          .single();

        if (upgradeError || !upgradedUser) {
          return Response.json({ error: "Gagal melengkapi akun: " + (upgradeError?.message || "unknown") }, { status: 500, headers: corsHeaders });
        }

        if (payload.deviceInfo) {
          await insertLoginHistory(admin, request, payload, upgradedUser.id, visitorId, "register", null);
        }

        return Response.json({ success: true, user: upgradedUser, action: "registered" }, { headers: corsHeaders });
      }

      if (existingByVisitor) {
        const alreadyRegistered = Boolean(existingByVisitor.email && existingByVisitor.password_hash);
        if (alreadyRegistered) {
          return Response.json({ error: "Perangkat ini sudah memiliki akun. Silakan login." }, { status: 400, headers: corsHeaders });
        }

        const { data: upgradedGuest, error: upgradeGuestError } = await admin
          .from("user_balances")
          .update({
            username: normalizedUsername,
            phone: normalizedPhone,
            email: normalizedEmail,
            password_hash: passwordHash,
          })
          .eq("id", existingByVisitor.id)
          .select("id, visitor_id, username, phone, email, balance")
          .single();

        if (upgradeGuestError || !upgradedGuest) {
          return Response.json({ error: "Gagal melengkapi akun: " + (upgradeGuestError?.message || "unknown") }, { status: 500, headers: corsHeaders });
        }

        if (payload.deviceInfo) {
          await insertLoginHistory(admin, request, payload, upgradedGuest.id, visitorId, "register", null);
        }
        await admin.from("terms_acceptances").insert({ user_balance_id: upgradedGuest.id, email: normalizedEmail, version: TERMS_VERSION, source: "register", ip_address: serverIpFromHeaders(request.headers), user_agent: (request.headers.get("user-agent") || "").slice(0, 300) });

        return Response.json({ success: true, user: upgradedGuest, action: "registered" }, { headers: corsHeaders });
      }

      const { data: newUser, error: insertError } = await admin
        .from("user_balances")
        .insert({
          visitor_id: visitorId,
          username: normalizedUsername,
          phone: normalizedPhone,
          email: normalizedEmail,
          password_hash: passwordHash,
        })
        .select("id, visitor_id, username, phone, email, balance")
        .single();

      if (insertError) {
        return Response.json({ error: "Gagal mendaftar: " + insertError.message }, { status: 500, headers: corsHeaders });
      }

      if (payload.deviceInfo) {
        await insertLoginHistory(admin, request, payload, newUser.id, visitorId, "register", null);
      }
      await admin.from("terms_acceptances").insert({ user_balance_id: newUser.id, email: normalizedEmail, version: TERMS_VERSION, source: "register", ip_address: serverIpFromHeaders(request.headers), user_agent: (request.headers.get("user-agent") || "").slice(0, 300) });

      return Response.json({ success: true, user: newUser, action: "registered" }, { headers: corsHeaders });
    }

    // === LOGIN (supports email, username, or phone) ===
    if (action === "login" || action === "verify_totp" || action === "confirm_totp_setup") {
      const { email, password, loginId } = payload;
      const identifier = loginId || email; // support both old 'email' field and new 'loginId'

      if (!identifier || !password) {
        return Response.json({ error: "Email/Username/No HP dan sandi wajib diisi" }, { status: 400, headers: corsHeaders });
      }

      const clientIp =
        request.headers.get("x-forwarded-for")?.split(",")[0].trim() ??
        request.headers.get("cf-connecting-ip") ??
        null;

      // Langkah pertama login wajib lolos Verifikasi Keamanan; langkah kode 2FA sudah dijaga sandi + batas percobaan.
      if (action === "login") {
        const gate = await captchaGate(request, payload, String(identifier));
        if (gate) return gate;
      }

      const lock = await checkLoginLock(admin, identifier);
      if (lock.locked) {
        return Response.json(
          { error: `Terlalu banyak percobaan login gagal. Demi keamanan, coba lagi dalam ${LOGIN_WINDOW_MIN} menit atau reset sandi.`, locked: true },
          { status: 429, headers: { ...corsHeaders, "Retry-After": String(LOGIN_WINDOW_MIN * 60) } },
        );
      }

      const passwordHash = await hashPassword(password);
      const baseUser = await findUserByLogin(admin, identifier, passwordHash);

      if (!baseUser) {
        await logLoginAttempt(admin, identifier, false, clientIp);
        const left = Math.max(0, lock.remaining - 1);
        if (left === 0) {
          const target = await findAccountByIdentifier(admin, identifier);
          if (target) runInBackground(recordSecurityEvent(admin, { walletId: target.id, email: target.email, event: "suspicious_activity", status: "GAGAL", device: deviceLabel(payload), ip: serverIpFromHeaders(request.headers), detail: `Sandi salah ${LOGIN_MAX_FAIL} kali. Login dikunci sementara ${LOGIN_WINDOW_MIN} menit.` }));
        }
        return Response.json(
          {
            error: left > 0
              ? `Email/Username/No HP atau sandi salah. Sisa ${left} percobaan sebelum akun dikunci sementara.`
              : "Email/Username/No HP atau sandi salah. Akun dikunci sementara demi keamanan.",
            attemptsLeft: left,
          },
          { status: 401, headers: corsHeaders },
        );
      }

      // Wallet sudah pindah ke login baru: sandi lama tidak berlaku lagi di jalur ini.
      if ((baseUser as any).auth_user_id) {
        return Response.json({ error: "Akun ini sudah memakai login baru. Silakan login dengan email & sandi.", code: "use_auth_login" }, { status: 409, headers: corsHeaders });
      }
      await logLoginAttempt(admin, identifier, true, clientIp);
      delete (baseUser as any).auth_user_id;


      // Ambil status 2FA
      const { data: sec } = await admin
        .from("user_balances")
        .select("totp_secret, totp_enabled, totp_backup_codes")
        .eq("id", baseUser.id)
        .maybeSingle();
      const user = { ...baseUser, ...(sec || {}) };

      // ── STEP 1: login (verifikasi sandi) — tentukan langkah 2FA ──
      if (action === "login") {
        if (user.totp_enabled) {
          return Response.json({ success: true, needTotp: true, action: "need_totp" }, { headers: corsHeaders });
        }
        // 2FA opsional: sandi benar dan 2FA tidak aktif -> langsung masuk.
        return await finishLogin(admin, user, payload, identifier, request);
      }

      // ── STEP 2a: konfirmasi setup 2FA (scan lalu masukkan kode) ──
      if (action === "confirm_totp_setup") {
        if (user.totp_enabled) return Response.json({ error: "2FA sudah aktif. Masukkan kode dari authenticator." }, { status: 400, headers: corsHeaders });
        if (!user.totp_secret) return Response.json({ error: "Rahasia 2FA belum dibuat. Ulangi login." }, { status: 400, headers: corsHeaders });
        const v = await verifyMfa(admin, user, payload.totpCode, { allowBackup: false });
        if (!v.ok) return await mfaDenied(admin, user, v, request, payload);
        await admin.from("user_balances").update({ totp_enabled: true }).eq("id", user.id);
        runInBackground(recordSecurityEvent(admin, { walletId: user.id, email: user.email, event: "2fa_enabled", device: deviceLabel(payload), ip: serverIpFromHeaders(request.headers) }));
        return await finishLogin(admin, user, payload, identifier, request);
      }

      // ── STEP 2b: verifikasi 2FA saat login (kode authenticator / kode cadangan sekali pakai) ──
      if (action === "verify_totp") {
        if (!user.totp_enabled) {
          // Akun tanpa 2FA tidak boleh memakai langkah ini untuk melewati Verifikasi Keamanan.
          const gate = await captchaGate(request, payload, String(identifier));
          if (gate) return gate;
          return await finishLogin(admin, user, payload, identifier, request);
        }
        const v = await verifyMfa(admin, user, payload.totpCode);
        if (!v.ok) return await mfaDenied(admin, user, v, request, payload);
        return await finishLogin(admin, user, payload, identifier, request);
      }
    }


    // === CHANGE PASSWORD / CHANGE EMAIL lama: dipindahkan ke fungsi account-security ===
    // Ganti sandi kini wajib sandi lama + kode verifikasi (Gmail/WhatsApp); ganti email wajib kode di email lama dan baru.
    if (action === "change_password" || action === "change_email") {
      return Response.json({ error: "Perubahan ini sekarang memerlukan kode verifikasi. Muat ulang halaman lalu ulangi dari Profil > Keamanan.", code: "verification_required" }, { status: 410, headers: corsHeaders });
    }

    // === RESET PASSWORD (using admin token) ===
    if (action === "reset_password") {
      const { visitorId, resetToken, newPassword } = payload;
      if (!visitorId || !resetToken || !newPassword) {
        return Response.json({ error: "Token dan sandi baru diperlukan" }, { status: 400, headers: corsHeaders });
      }
      if (newPassword.length < 8) {
        return Response.json({ error: "Sandi baru minimal 8 karakter" }, { status: 400, headers: corsHeaders });
      }

      const { data: tokenRow } = await admin.from("password_reset_tokens")
        .select("*")
        .eq("token", resetToken.toString().trim())
        .eq("visitor_id", visitorId)
        .eq("is_used", false)
        .maybeSingle();

      if (!tokenRow) {
        return Response.json({ error: "Token reset tidak valid atau sudah dipakai" }, { status: 400, headers: corsHeaders });
      }

      if (new Date(tokenRow.expires_at) < new Date()) {
        return Response.json({ error: "Token reset sudah expired" }, { status: 400, headers: corsHeaders });
      }

      const newHash = await hashPassword(newPassword);
      await admin.from("user_balances").update({ password_hash: newHash }).eq("visitor_id", visitorId);
      await admin.from("password_reset_tokens").update({ is_used: true }).eq("id", tokenRow.id);
      {
        const { data: rw } = await admin.from("user_balances").select("id, email").eq("visitor_id", visitorId).maybeSingle();
        if (rw) runInBackground(recordSecurityEvent(admin, { walletId: rw.id, email: rw.email, event: "password_changed", device: deviceLabel(payload), ip: serverIpFromHeaders(request.headers), detail: "Sandi direset memakai token reset." }));
      }

      return Response.json({ success: true, message: "Sandi berhasil direset" }, { headers: corsHeaders });
    }

    // === UPDATE PROFILE (username, phone) ===
    if (action === "update_profile") {
      const { visitorId, username, phone } = payload;
      if (!visitorId) {
        return Response.json({ error: "ID tidak ditemukan" }, { status: 400, headers: corsHeaders });
      }

      // Load current account to check name-change quota
      const { data: current } = await admin
        .from("user_balances")
        .select("id, username, name_change_count, name_change_period")
        .eq("visitor_id", visitorId)
        .maybeSingle();

      const updates: Record<string, string | number> = {};
      const period = currentPeriod();
      let nameChanged = false;

      if (username && username.trim().length >= 3 && current && username.trim() !== current.username) {
        // Enforce max 3 name changes per calendar month
        const usedThisPeriod = (current.name_change_period === period) ? (current.name_change_count || 0) : 0;
        if (usedThisPeriod >= 3) {
          return Response.json({ error: "Batas ganti nama tercapai (maks 3x per bulan). Coba lagi bulan depan." }, { status: 400, headers: corsHeaders });
        }
        // Check unique username
        const { data: existingUsername } = await admin
          .from("user_balances")
          .select("id")
          .eq("username", username.trim())
          .neq("visitor_id", visitorId)
          .maybeSingle();
        if (existingUsername) {
          return Response.json({ error: "Username sudah dipakai" }, { status: 400, headers: corsHeaders });
        }
        updates.username = username.trim();
        updates.name_change_count = usedThisPeriod + 1;
        updates.name_change_period = period;
        nameChanged = true;
      }
      if (phone && phone.trim().length >= 7) {
        updates.phone = normalizePhone(phone);
      }

      if (Object.keys(updates).length === 0) {
        return Response.json({ error: "Tidak ada perubahan" }, { status: 400, headers: corsHeaders });
      }

      const { data: updated, error: updateErr } = await admin
        .from("user_balances")
        .update(updates)
        .eq("visitor_id", visitorId)
        .select("id, visitor_id, username, phone, email, balance, name_change_count, name_change_period")
        .single();

      if (updateErr || !updated) {
        return Response.json({ error: "Gagal memperbarui profil" }, { status: 500, headers: corsHeaders });
      }

      const remaining = nameChanged || (updated.name_change_period === period)
        ? Math.max(0, 3 - (updated.name_change_period === period ? (updated.name_change_count || 0) : 0))
        : 3;

      return Response.json({ success: true, user: updated, nameChangesLeft: remaining, message: "Profil berhasil diperbarui" }, { headers: corsHeaders });
    }

    // === 2FA MANAGEMENT (pemilik dibuktikan server: sesi login -> wallet; visitor_id hanya untuk wallet lama) ===
    if (["get_2fa_status", "start_2fa_setup", "confirm_2fa_setup", "regen_backup_codes", "view_2fa_barcode", "disable_2fa", "rotate_2fa_start", "rotate_2fa_confirm"].includes(action)) {
      // Menonaktifkan 2FA hanya dengan kode Gmail, jadi sesi loginnya sendiri harus sudah lolos 2FA.
      const who = await resolveWalletIdentity(request, admin, payload.visitorId, { requireMfa: action === "disable_2fa" });
      if (!who.ok) return Response.json({ error: who.error, code: who.code }, { status: who.status, headers: corsHeaders });
      const claimedVid = typeof payload.visitorId === "string" ? payload.visitorId.trim() : "";
      if (claimedVid && claimedVid !== who.visitorId) {
        return Response.json({ error: "Sesi login milik akun lain. Silakan login ulang akun ini.", code: "account_mismatch" }, { status: 409, headers: corsHeaders });
      }
      const { data: u } = await admin
        .from("user_balances")
        .select("id, username, email, visitor_id, totp_enabled, totp_secret, totp_pending_secret, totp_backup_codes")
        .eq("id", who.walletId)
        .maybeSingle();
      if (!u) return Response.json({ error: "Akun tidak ditemukan" }, { status: 404, headers: corsHeaders });
      const ev = { walletId: u.id, email: u.email, device: deviceLabel(payload), ip: serverIpFromHeaders(request.headers) };
      // Bukti kepemilikan lewat kode Gmail (sekali pakai) untuk setiap perubahan 2FA.
      let lastOtpId: string | null = null;
      // Kode Gmail sudah hangus tetapi langkah berikutnya gagal (mis. kode authenticator salah): kode Gmail boleh dipakai lagi.
      const restoreOtp = async () => { if (lastOtpId) await admin.from("email_otp_codes").update({ consumed_at: null }).eq("id", lastOtpId); };
      const emailOtpGate = async (purpose: OtpPurpose): Promise<Response | null> => {
        if (!u.email) return Response.json({ error: "Akun ini belum punya email. Tambahkan email dulu di Profil.", code: "no_email" }, { status: 400, headers: corsHeaders });
        const otp = await checkSecurityOtp(admin, { walletId: u.id, purpose, channel: "email", to: u.email, code: payload.emailOtp, pepper: mfaPepper() || serviceRoleKey });
        if (otp.ok) { lastOtpId = otp.id; return null; }
        return Response.json({ error: otp.code === "otp_format" ? "Masukkan kode 6 digit yang dikirim ke Gmail kamu." : `Kode Gmail: ${otp.error}`, code: otp.code }, { status: otp.status, headers: corsHeaders });
      };
      const markIfSession = async () => {
        if (who.via !== "auth") return;
        const t = bearerOf(request);
        const { data: au } = await admin.auth.getUser(t).catch(() => ({ data: null }));
        if (au?.user) await markSessionMfa(admin, t, au.user.id);
      };

      if (action === "get_2fa_status") {
        return Response.json({
          success: true,
          enabled: !!u.totp_enabled,
          mandatory: false,
          canDisable: true,
          hasEmail: !!u.email,
          backupCount: Array.isArray(u.totp_backup_codes) ? u.totp_backup_codes.length : 0,
        }, { headers: corsHeaders });
      }

      if (action === "start_2fa_setup") {
        if (u.totp_enabled) return Response.json({ error: "2FA sudah aktif" }, { status: 400, headers: corsHeaders });
        const denied = await emailOtpGate("2fa_enable");
        if (denied) return denied;
        const setup = await startTotpSetup(admin, u);
        return Response.json({ success: true, ...setup }, { headers: corsHeaders });
      }

      if (action === "confirm_2fa_setup") {
        if (u.totp_enabled) return Response.json({ error: "2FA sudah aktif" }, { status: 400, headers: corsHeaders });
        if (!u.totp_secret) return Response.json({ error: "Rahasia 2FA belum dibuat. Ulangi setup." }, { status: 400, headers: corsHeaders });
        const v = await verifyMfa(admin, u, payload.totpCode, { allowBackup: false });
        if (!v.ok) return await mfaDenied(admin, u, v, request, payload);
        await admin.from("user_balances").update({ totp_enabled: true }).eq("id", u.id);
        await markIfSession();
        runInBackground(recordSecurityEvent(admin, { ...ev, event: "2fa_enabled" }));
        // Kode cadangan sudah dikirim saat setup dimulai (hanya tersimpan sebagai hash).
        return Response.json({ success: true, backupCodes: [] }, { headers: corsHeaders });
      }

      if (action === "disable_2fa") {
        // Nonaktifkan 2FA: sesi login yang sudah lolos 2FA + kode Gmail sekali pakai (5 menit, maks. 5 salah, terikat akun & tindakan) + konfirmasi akhir.
        // Keputusan owner 30 Des 2026: kode authenticator tidak diminta lagi di langkah ini.
        if (!u.totp_enabled) return Response.json({ error: "2FA belum aktif" }, { status: 400, headers: corsHeaders });
        if (payload.confirm !== true) return Response.json({ error: "Konfirmasi penonaktifan diperlukan.", code: "confirm_required" }, { status: 400, headers: corsHeaders });
        if (!/^\d{6}$/.test(String(payload.emailOtp ?? "").trim())) return Response.json({ error: "Masukkan kode 6 digit yang dikirim ke Gmail kamu.", code: "otp_format" }, { status: 400, headers: corsHeaders });
        const denied = await emailOtpGate("2fa_disable");
        if (denied) return denied;
        await admin.from("user_balances").update({ totp_enabled: false, totp_secret: null, totp_pending_secret: null, totp_backup_codes: [] }).eq("id", u.id);
        if (who.via === "auth") {
          const { data: au } = await admin.auth.getUser(bearerOf(request)).catch(() => ({ data: null }));
          if (au?.user) await admin.from("wallet_mfa_sessions").delete().eq("auth_user_id", au.user.id);
        }
        runInBackground(recordSecurityEvent(admin, { ...ev, event: "2fa_disabled", detail: "Verifikasi 2 Langkah dinonaktifkan setelah kode Gmail diverifikasi." }));
        return Response.json({ success: true, enabled: false }, { headers: corsHeaders });
      }

      // Aksi berikut butuh 2FA aktif + kode valid.
      if (!u.totp_enabled) return Response.json({ error: "2FA belum aktif" }, { status: 400, headers: corsHeaders });

      if (action === "regen_backup_codes") {
        const v = await verifyMfa(admin, u, payload.totpCode, { allowBackup: false });
        if (!v.ok) return await mfaDenied(admin, u, v, request, payload);
        const backupCodes = generateBackupCodes();
        await admin.from("user_balances").update({ totp_backup_codes: await hashBackupCodes(u.id, backupCodes, mfaPepper()) }).eq("id", u.id);
        return Response.json({ success: true, backupCodes }, { headers: corsHeaders });
      }

      if (action === "view_2fa_barcode") {
        const v = await verifyMfa(admin, u, payload.totpCode, { allowBackup: false });
        if (!v.ok) return await mfaDenied(admin, u, v, request, payload);
        return Response.json({ success: true, otpauth: otpauthUrl(String(u.username || u.email || u.visitor_id), u.totp_secret || ""), secret: u.totp_secret }, { headers: corsHeaders });
      }

      if (action === "rotate_2fa_start") {
        // Pindah ke HP baru: wajib kode Gmail + kode authenticator lama atau kode cadangan. 2FA lama tetap aktif sampai yang baru terkonfirmasi.
        if (!/^\d{6}$/.test(String(payload.emailOtp ?? "").trim())) return Response.json({ error: "Masukkan kode 6 digit yang dikirim ke Gmail kamu.", code: "otp_format" }, { status: 400, headers: corsHeaders });
        const denied = await emailOtpGate("2fa_rotate");
        if (denied) return denied;
        const v = await verifyMfa(admin, u, payload.totpCode);
        if (!v.ok) { await restoreOtp(); return await mfaDenied(admin, u, v, request, payload); }
        const pending = generateTotpSecret();
        await admin.from("user_balances").update({ totp_pending_secret: pending }).eq("id", u.id);
        return Response.json({ success: true, otpauth: otpauthUrl(String(u.username || u.email || u.visitor_id), pending), secret: pending }, { headers: corsHeaders });
      }

      if (action === "rotate_2fa_confirm") {
        if (!u.totp_pending_secret) return Response.json({ error: "Tidak ada penggantian authenticator yang sedang berjalan. Mulai lagi." }, { status: 400, headers: corsHeaders });
        const v = await verifyMfa(admin, { id: u.id, totp_secret: u.totp_pending_secret, totp_backup_codes: [] }, payload.totpCode, { allowBackup: false });
        if (!v.ok) return await mfaDenied(admin, u, v, request, payload);
        const backupCodes = generateBackupCodes();
        await admin.from("user_balances").update({
          totp_secret: u.totp_pending_secret, totp_pending_secret: null,
          totp_backup_codes: await hashBackupCodes(u.id, backupCodes, mfaPepper()),
        }).eq("id", u.id);
        runInBackground(recordSecurityEvent(admin, { ...ev, event: "2fa_device_changed" }));
        return Response.json({ success: true, backupCodes }, { headers: corsHeaders });
      }
    }

    if (action === "get_login_code" || action === "regenerate_login_code") {
      const { visitorId } = payload;
      if (!visitorId) {
        return Response.json({ error: "ID tidak ditemukan" }, { status: 400, headers: corsHeaders });
      }
      const { data: user } = await admin
        .from("user_balances")
        .select("id, login_code, email, password_hash")
        .eq("visitor_id", visitorId)
        .maybeSingle();
      if (!user) {
        return Response.json({ error: "Akun tidak ditemukan" }, { status: 404, headers: corsHeaders });
      }
      let code = user.login_code;
      if (action === "regenerate_login_code" || !code) {
        code = await generateUniqueLoginCode(admin);
        await admin.from("user_balances").update({ login_code: code }).eq("id", user.id);
      }
      const sig = await signLoginCode(code);
      return Response.json({ success: true, code, sig }, { headers: corsHeaders });

    }

    // === LOGIN WITH CODE (barcode / kode perangkat web) ===
    if (action === "login_with_code") {
      // Kode perangkat hanya bisa dipakai dari website resmi. Barcode memakai tanda tangan tambahan.
      if (!originAllowed(request)) {
        return Response.json({ error: "Kode/barcode hanya bisa dipakai dari website resmi Agung Adi Store." }, { status: 403, headers: corsHeaders });
      }
      const rawCode = String(payload.code || "").trim().toUpperCase();
      const sig = String(payload.sig || "").trim();
      if (!/^[A-Z0-9]{6,12}$/.test(rawCode)) {
        return Response.json({ error: "Kode login tidak valid" }, { status: 400, headers: corsHeaders });
      }
      if (sig) {
        const expectedSig = await signLoginCode(rawCode);
        if (sig !== expectedSig) {
          return Response.json({ error: "Barcode tidak sah / bukan dari website resmi." }, { status: 403, headers: corsHeaders });
        }
      }

      const { data: user } = await admin
        .from("user_balances")
        .select("id, visitor_id, username, phone, email, balance, totp_secret, totp_enabled, totp_backup_codes, auth_user_id")
        .eq("login_code", rawCode)
        .maybeSingle();
      // Verifikasi Keamanan wajib, kecuali langkah kedua (kode 2FA) milik akun yang memang memakai 2FA.
      if (!(user?.totp_enabled && normalizeMfaCode(payload.totpCode))) {
        const gate = await captchaGate(request, payload);
        if (gate) return gate;
      }
      if (!user) {
        return Response.json({ error: "Kode login tidak ditemukan atau sudah diganti" }, { status: 401, headers: corsHeaders });
      }

      // Login kode/barcode: kode 2FA hanya diminta bila akun sudah mengaktifkannya.
      if (user.totp_enabled) {
        const totpCode = normalizeMfaCode(payload.totpCode);
        if (!totpCode) {
          return Response.json({ success: true, needTotp: true, action: "need_totp" }, { headers: corsHeaders });
        }
        const v = await verifyMfa(admin, user, totpCode);
        if (!v.ok) return await mfaDenied(admin, user, v, request, payload);
      }

      // Wallet yang memakai akun login email/Google: buka sesi login asli, atau tolak (jangan pura-pura login).
      let codeSession: { access_token: string; refresh_token: string } | null = null;
      const codeAuthUserId = (user as any).auth_user_id as string | null;
      if (codeAuthUserId) {
        codeSession = await issueWalletSession(admin, supabaseUrl, codeAuthUserId);
        if (!codeSession) {
          return Response.json({ error: "Akun ini masuk dengan email atau Google. Sesi login belum bisa dibuka lewat kode; silakan masuk dengan email & sandi atau Google.", code: "use_auth_login" }, { status: 409, headers: corsHeaders });
        }
        if (user.totp_enabled) await markSessionMfa(admin, codeSession.access_token, codeAuthUserId);
      }

      if (payload.deviceInfo) {
        await insertLoginHistory(admin, request, payload, user.id, user.visitor_id, "code", null);
      }

      try {
        const url = Deno.env.get("SUPABASE_URL") ?? "";
        const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
        const phone = String(user.phone || "");
        const maskedHp = phone.length > 6 ? phone.slice(0, 4) + "****" + phone.slice(-4) : phone;
        const p = fetch(`${url}/functions/v1/send-wa-notification`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "Authorization": `Bearer ${key}` },
          body: JSON.stringify({
            event_type: "login",
            notify_visitor_id: user.visitor_id,
            vars: { user: user.username || "-", hp: maskedHp || "-", device: (payload.deviceInfo?.device || "Kode/Barcode") + " (kode)" },
          }),
        }).catch(() => {});
        // @ts-ignore
        if (typeof EdgeRuntime !== "undefined" && EdgeRuntime?.waitUntil) { /* @ts-ignore */ EdgeRuntime.waitUntil(p); } else { await p; }
      } catch (_) { /* ignore */ }

      const { totp_secret: _ts, totp_backup_codes: _bc, totp_enabled: _te, auth_user_id: _au, ...safeCodeUser } = user as any;
      return Response.json({ success: true, user: safeCodeUser, action: "logged_in", ...(codeSession ? { session: codeSession } : {}) }, { headers: corsHeaders });
    }

    // === LOGIN WITH WHATSAPP TOKEN (.logintoken dari bot WA) ===
    if (action === "verify_wa_login_token") {
      const inputCode = String(payload.code || "").trim().toUpperCase();
      const visitorId = String(payload.visitorId || "").trim();
      if (!/^[A-Z0-9]{6,32}$/.test(inputCode)) {
        return Response.json({ error: "Token login WA tidak valid" }, { status: 400, headers: corsHeaders });
      }

      const { data: row } = await admin
        .from("balance_wa_reset_codes")
        .select("*, user_balances:user_balance_id(id, visitor_id, username, phone, email, balance, totp_secret, totp_enabled, totp_backup_codes)")
        .eq("purpose", "wa_login")
        .eq("code", inputCode)
        .eq("is_used", false)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!row) return Response.json({ error: "Token tidak ditemukan / sudah dipakai" }, { status: 404, headers: corsHeaders });
      if (new Date(row.expires_at) < new Date()) {
        await admin.from("balance_wa_reset_codes").update({ is_used: true }).eq("id", row.id);
        return Response.json({ error: "Token sudah kedaluwarsa. Minta .logintoken lagi di WA." }, { status: 400, headers: corsHeaders });
      }
      if ((row.attempts || 0) >= (row.max_attempts || 3)) {
        await admin.from("balance_wa_reset_codes").update({ is_used: true }).eq("id", row.id);
        return Response.json({ error: "Percobaan token habis. Minta token baru." }, { status: 429, headers: corsHeaders });
      }

      // Token .logintoken TIDAK mengikuti nomor WA / akun WA lama.
      // Akun yang dipakai selalu akun saldo yang sedang login di web saat menekan "Ya".
      const accountVisitorId = String(payload.accountVisitorId || payload.account_visitor_id || "").trim();
      if (!accountVisitorId) {
        return Response.json({ error: "Token WA harus dikonfirmasi dari akun saldo yang sudah login di web." }, { status: 400, headers: corsHeaders });
      }
      const { data: approvingUser } = await admin
        .from("user_balances")
        .select("id, visitor_id, username, phone, email, balance, totp_secret, totp_enabled, totp_backup_codes")
        .eq("visitor_id", accountVisitorId)
        .maybeSingle();
      if (!approvingUser?.id) return Response.json({ error: "Akun saldo web tidak ditemukan." }, { status: 404, headers: corsHeaders });
      // Yang menyetujui harus benar-benar login sebagai akun itu (sesi login sah untuk akun email/Google).
      const approver = await resolveWalletIdentity(request, admin, accountVisitorId, { requireMfa: false });
      if (!approver.ok || approver.walletId !== approvingUser.id) {
        return Response.json({ error: "Sesi login akun ini sudah berakhir. Masuk lagi di menu Saldo, lalu konfirmasi token WA.", code: "auth_required" }, { status: 401, headers: corsHeaders });
      }
      const user = approvingUser;

      if (user.totp_enabled) {
        const totpCode = normalizeMfaCode(payload.totpCode);
        if (!totpCode) return Response.json({ success: true, needTotp: true, action: "need_totp" }, { headers: corsHeaders });
        const v = await verifyMfa(admin, user, totpCode);
        if (!v.ok) return await mfaDenied(admin, user, v, request, payload);
      }

      if (visitorId) {
        await insertLoginHistory(admin, request, payload, user.id, user.visitor_id, "wa_token", "Login Token WhatsApp");
      }
      await admin.from("balance_wa_reset_codes").update({ user_balance_id: user.id, visitor_id: user.visitor_id, is_used: true }).eq("id", row.id);

      // Notifikasi sukses dikirim oleh bot ke chat WA peminta token lewat polling status.
      // Jangan kirim ke nomor profil akun, karena nomor WA peminta token boleh berbeda.

      const { totp_secret: _ts, totp_backup_codes: _bc, totp_enabled: _te, ...safeUser } = user as any;
      return Response.json({ success: true, user: safeUser, action: "logged_in" }, { headers: corsHeaders });
    }


    // === NOTIFIKASI KEAMANAN ===
    // Sandi diganti lewat akun login (identitas dari token, bukan dari body).
    if (action === "security_notice_self") {
      const event = String(payload.event || "");
      if (event !== "password_changed") return Response.json({ error: "Jenis notifikasi tidak dikenal" }, { status: 400, headers: corsHeaders });
      const t = bearerOf(request);
      const { data: au } = await admin.auth.getUser(t).catch(() => ({ data: null }));
      if (!au?.user) return Response.json({ error: "Sesi login tidak valid." }, { status: 401, headers: corsHeaders });
      const { data: w } = await admin.from("user_balances").select("id, email").eq("auth_user_id", au.user.id).maybeSingle();
      const target = w ?? null;
      const mail = (au.user.email || target?.email || "").toLowerCase();
      if (target) {
        runInBackground(recordSecurityEvent(admin, { walletId: target.id, email: mail, event: "password_changed", device: deviceLabel(payload), ip: serverIpFromHeaders(request.headers), detail: String(payload.detail || "").slice(0, 120) || undefined }));
      }
      return Response.json({ success: true }, { headers: corsHeaders });
    }

    // Permintaan reset sandi (tanpa login): selalu menjawab sama, paling banyak 1 email per 15 menit per akun.
    if (action === "notify_password_reset_requested") {
      const em = String(payload.email || "").trim().toLowerCase();
      if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) {
        const { data: w } = await admin.from("user_balances").select("id, email").ilike("email", em.replace(/[\\%_]/g, "\\$&")).limit(1).maybeSingle();
        if (w) runInBackground(recordSecurityEvent(admin, { walletId: w.id, email: w.email, event: "password_reset_requested", device: deviceLabel(payload), ip: serverIpFromHeaders(request.headers) }));
      }
      return Response.json({ success: true }, { headers: corsHeaders });
    }

    if (action === "security_events") {
      const who = await resolveWalletIdentity(request, admin, payload.visitorId, { requireMfa: false });
      if (!who.ok) return Response.json({ error: who.error, code: who.code }, { status: who.status, headers: corsHeaders });
      const claimedV = typeof payload.visitorId === "string" ? payload.visitorId.trim() : "";
      if (claimedV && claimedV !== who.visitorId) return Response.json({ error: "Sesi login milik akun lain. Silakan login ulang akun ini.", code: "account_mismatch" }, { status: 409, headers: corsHeaders });
      const { data: rows, error: evErr } = await admin.from("account_security_events").select("id, event_type, status, device, emailed, created_at")
        .eq("user_balance_id", who.walletId).order("created_at", { ascending: false }).limit(30);
      if (evErr) return Response.json({ error: "Riwayat aktivitas keamanan gagal dimuat." }, { status: 500, headers: corsHeaders });
      return Response.json({ success: true, events: rows || [] }, { headers: corsHeaders });
    }

    // === LOGIN HISTORY (owner-only) ===
    // Pemilik dibuktikan server-side lewat resolveWalletIdentity (sesi login -> wallet; visitor_id hanya
    // untuk wallet lama yang belum ditautkan). userBalanceId dari browser TIDAK dipakai sebagai otoritas.
    if (action === "login_history" || action === "security_summary") {
      const who = await resolveWalletIdentity(request, admin, payload.visitorId, { requireMfa: false });
      if (!who.ok) return Response.json({ error: who.error, code: who.code }, { status: who.status, headers: corsHeaders });
      const claimed = typeof payload.visitorId === "string" ? payload.visitorId.trim() : "";
      if (claimed && claimed !== who.visitorId) {
        // Sesi login milik akun lain (mis. baru ganti akun): jangan tampilkan data akun lain.
        return Response.json({ error: "Sesi login milik akun lain. Silakan login ulang akun ini.", code: "account_mismatch" }, { status: 409, headers: corsHeaders });
      }
      const deviceVisitor = typeof payload.deviceVisitorId === "string" ? payload.deviceVisitorId.trim() : "";
      const cols = "id, logged_in_at, device_info, browser, ip_address, ip_source, device_visitor_id, device_brand, device_model, os_name, os_version, browser_name, browser_version, network_type, login_method, location, is_new_device, status";

      if (action === "security_summary") {
        const since = new Date(Date.now() - 30 * 86400000).toISOString();
        const [{ data: recent }, { data: acct }] = await Promise.all([
          admin.from("balance_login_history").select("logged_in_at, device_visitor_id, device_info, browser").eq("user_balance_id", who.walletId).gte("logged_in_at", since).order("logged_in_at", { ascending: false }).limit(200),
          admin.from("user_balances").select("totp_enabled, totp_backup_codes, auth_user_id").eq("id", who.walletId).maybeSingle(),
        ]);
        const { data: pinRow } = await admin.from("user_pins").select("id").eq("visitor_id", who.visitorId).maybeSingle();
        let emailVerified: boolean | null = null;
        if (acct?.auth_user_id) {
          const { data: au } = await admin.auth.admin.getUserById(acct.auth_user_id).catch(() => ({ data: null }));
          emailVerified = au?.user ? !!au.user.email_confirmed_at : null;
        }
        const keys = new Set((recent || []).map((r: any) => r.device_visitor_id || `${r.device_info || ""}|${r.browser || ""}`));
        return Response.json({
          success: true,
          pinActive: !!pinRow,
          twoFaEnabled: !!acct?.totp_enabled,
          twoFaMandatory: false,
          backupCodesLeft: Array.isArray(acct?.totp_backup_codes) ? acct.totp_backup_codes.length : 0,
          emailVerified, // null = tidak ada akun login email yang tertaut (status tidak diketahui)
          linkedLogin: !!acct?.auth_user_id,
          devices30d: keys.size,
          lastLoginAt: recent?.[0]?.logged_in_at ?? null,
          globalSignOutSupported: !!acct?.auth_user_id,
        }, { headers: corsHeaders });
      }

      const q = normalizeHistoryQuery(payload);
      const since = new Date(Date.now() - q.days * 86400000).toISOString();
      let query = admin.from("balance_login_history").select(cols).eq("user_balance_id", who.walletId).gte("logged_in_at", since);
      if (q.before) query = query.lt("logged_in_at", q.before);
      if (q.scope === "this") query = deviceVisitor ? query.eq("device_visitor_id", deviceVisitor) : query.eq("id", "00000000-0000-0000-0000-000000000000");
      if (q.scope === "other" && deviceVisitor) query = query.or(`device_visitor_id.is.null,device_visitor_id.neq.${deviceVisitor.replace(/[^A-Za-z0-9_-]/g, "")}`);
      const { data: rows, error: hErr } = await query.order("logged_in_at", { ascending: false }).limit(q.limit + 1);
      if (hErr) {
        console.error("[login_history]", hErr.message);
        return Response.json({ error: "Riwayat login gagal dimuat dari server. Coba lagi." }, { status: 500, headers: corsHeaders });
      }
      const list = rows || [];
      const hasMore = list.length > q.limit;
      const history = list.slice(0, q.limit).map((r: any) => ({ ...r, is_this_device: !!deviceVisitor && r.device_visitor_id === deviceVisitor }));
      return Response.json({ success: true, history, hasMore, nextBefore: hasMore ? history[history.length - 1].logged_in_at : null }, { headers: corsHeaders });
    }

    // === REQUEST WA RESET CODE (password / pin / email) ===
    if (action === "request_reset_code") {
      const purpose = String(payload.purpose || "").trim(); // password | pin
      if (purpose === "email") {
        return Response.json({ error: "Ganti email sekarang memakai kode di email lama dan email baru. Ulangi dari Profil > Keamanan.", code: "verification_required" }, { status: 410, headers: corsHeaders });
      }
      if (!["password", "pin"].includes(purpose)) {
        return Response.json({ error: "Jenis reset tidak valid" }, { status: 400, headers: corsHeaders });
      }
      const requesterVisitor = String(payload.visitorId || "").trim();
      if (!requesterVisitor) {
        return Response.json({ error: "Perangkat tidak dikenal" }, { status: 400, headers: corsHeaders });
      }

      // Cari akun: password -> boleh via identifier (lupa sandi); pin/email -> via visitorId (login)
      let user: any = null;
      if (payload.loginId) {
        user = await findAccountByIdentifier(admin, String(payload.loginId));
      } else {
        const { data } = await admin
          .from("user_balances")
          .select("id, visitor_id, username, phone, email, balance, device_bound_at")
          .eq("visitor_id", requesterVisitor)
          .maybeSingle();
        user = data;
      }

      // Cek ban aktif
      const { data: activeBan } = await admin
        .from("account_bans")
        .select("id, banned_until")
        .eq("visitor_id", requesterVisitor)
        .eq("is_active", true)
        .maybeSingle();
      if (activeBan) {
        return Response.json({ error: "Perangkat diblokir sementara. Hubungi admin untuk membuka blokir." }, { status: 403, headers: corsHeaders });
      }

      if (!user || !user.phone) {
        // tetap catat sebagai percobaan agar spam tetap kena limit
        await registerAbuse(admin, null, requesterVisitor);
        return Response.json({ error: "Akun / nomor WA terdaftar tidak ditemukan." }, { status: 404, headers: corsHeaders });
      }

      // Batas permintaan (spam) -> ban 3 hari
      const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
      const { count: reqCount } = await admin
        .from("balance_wa_reset_codes")
        .select("id", { count: "exact", head: true })
        .eq("visitor_id", requesterVisitor)
        .neq("purpose", "abuse")
        .gte("created_at", since);
      if ((reqCount ?? 0) >= 10) {
        await registerAbuse(admin, user, requesterVisitor);
        return Response.json({ error: "Terlalu banyak permintaan. Perangkat diblokir 3 hari. Hubungi admin." }, { status: 429, headers: corsHeaders });
      }

      // Untuk pin & email wajib perangkat terpercaya (utama / >= 30 hari)
      if (purpose === "pin" || purpose === "email") {
        const trust = await deviceTrust(admin, user, requesterVisitor);
        if (!trust.trusted) {
          const banned = await registerAbuse(admin, user, requesterVisitor);
          const sisa = trust.known ? Math.ceil(30 - trust.ageDays) : 30;
          return Response.json({
            error: banned
              ? "Perangkat diblokir sementara 3 hari karena aktivitas mencurigakan. Hubungi admin."
              : `Ubah ${purpose === "pin" ? "PIN" : "email"} hanya bisa dari perangkat utama atau perangkat yang sudah terhubung 30 hari. Lakukan dari perangkat sebelumnya (perlu ~${sisa} hari lagi).`,
          }, { status: 403, headers: corsHeaders });
        }
      }

      // Nonaktifkan kode lama utk purpose ini, buat kode baru 5 menit
      await admin.from("balance_wa_reset_codes").update({ is_used: true }).eq("user_balance_id", user.id).eq("purpose", purpose).eq("is_used", false);
      const code = gen6DigitCode();
      await admin.from("balance_wa_reset_codes").insert({
        user_balance_id: user.id,
        visitor_id: requesterVisitor,
        purpose,
        code,
        expires_at: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
        max_attempts: 3,
      });

      const label = purpose === "password" ? "reset sandi" : purpose === "pin" ? "reset PIN" : "ganti email";
      await sendWaText(String(user.phone), `🔐 Kode ${label} Agung Adi Store: ${code}\nBerlaku 5 menit, maksimal 3x percobaan. Jangan berikan kode ini ke siapa pun.`);

      return Response.json({ success: true, message: "Kode dikirim ke WhatsApp terdaftar", phoneMasked: maskPhone(String(user.phone)) }, { headers: corsHeaders });
    }

    // === APPLY WA RESET (verifikasi kode + terapkan perubahan) ===
    if (action === "apply_reset_code") {
      const purpose = String(payload.purpose || "").trim();
      if (purpose === "email") {
        return Response.json({ error: "Ganti email sekarang memakai kode di email lama dan email baru. Ulangi dari Profil > Keamanan.", code: "verification_required" }, { status: 410, headers: corsHeaders });
      }
      if (!["password", "pin"].includes(purpose)) {
        return Response.json({ error: "Jenis reset tidak valid" }, { status: 400, headers: corsHeaders });
      }
      const requesterVisitor = String(payload.visitorId || "").trim();
      const inputCode = String(payload.code || "").trim();
      const newValue = String(payload.newValue || "").trim();
      if (!requesterVisitor || !inputCode || !newValue) {
        return Response.json({ error: "Data tidak lengkap" }, { status: 400, headers: corsHeaders });
      }

      let user: any = null;
      if (payload.loginId) {
        user = await findAccountByIdentifier(admin, String(payload.loginId));
      } else {
        const { data } = await admin
          .from("user_balances")
          .select("id, visitor_id, username, phone, email, balance, device_bound_at")
          .eq("visitor_id", requesterVisitor)
          .maybeSingle();
        user = data;
      }
      if (!user) {
        return Response.json({ error: "Akun tidak ditemukan" }, { status: 404, headers: corsHeaders });
      }

      const { data: codeRow } = await admin
        .from("balance_wa_reset_codes")
        .select("*")
        .eq("user_balance_id", user.id)
        .eq("purpose", purpose)
        .eq("is_used", false)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!codeRow) {
        return Response.json({ error: "Kode tidak ditemukan. Minta kode baru." }, { status: 400, headers: corsHeaders });
      }
      if (new Date(codeRow.expires_at) < new Date()) {
        await admin.from("balance_wa_reset_codes").update({ is_used: true }).eq("id", codeRow.id);
        return Response.json({ error: "Kode sudah kedaluwarsa (5 menit). Minta kode baru." }, { status: 400, headers: corsHeaders });
      }
      if (codeRow.attempts >= codeRow.max_attempts) {
        await admin.from("balance_wa_reset_codes").update({ is_used: true }).eq("id", codeRow.id);
        await registerAbuse(admin, user, requesterVisitor);
        return Response.json({ error: "Percobaan habis (3x). Minta kode baru." }, { status: 429, headers: corsHeaders });
      }
      if (inputCode !== codeRow.code) {
        const attempts = (codeRow.attempts || 0) + 1;
        await admin.from("balance_wa_reset_codes").update({ attempts }).eq("id", codeRow.id);
        const left = Math.max(0, codeRow.max_attempts - attempts);
        return Response.json({ error: `Kode salah. Sisa percobaan: ${left}.` }, { status: 400, headers: corsHeaders });
      }

      // Kode benar -> terapkan
      if (purpose === "password") {
        if (newValue.length < 8) return Response.json({ error: "Sandi baru minimal 8 karakter" }, { status: 400, headers: corsHeaders });
        await admin.from("user_balances").update({ password_hash: await hashPassword(newValue) }).eq("id", user.id);
        runInBackground(recordSecurityEvent(admin, { walletId: user.id, email: user.email, event: "password_changed", device: deviceLabel(payload), ip: serverIpFromHeaders(request.headers), detail: "Sandi direset memakai kode WhatsApp." }));
      } else if (purpose === "pin") {
        if (!/^\d{6}$/.test(newValue)) return Response.json({ error: "PIN harus 6 digit angka" }, { status: 400, headers: corsHeaders });
        if (!(await setAccountPin(admin, user.visitor_id, newValue))) return Response.json({ error: "PIN gagal disimpan. Coba lagi." }, { status: 500, headers: corsHeaders });
        runInBackground(recordSecurityEvent(admin, { walletId: user.id, email: user.email, event: "pin_changed", device: deviceLabel(payload), ip: serverIpFromHeaders(request.headers), detail: "PIN transaksi direset memakai kode WhatsApp." }));
      }

      await admin.from("balance_wa_reset_codes").update({ is_used: true }).eq("id", codeRow.id);
      return Response.json({ success: true, message: "Berhasil diperbarui" }, { headers: corsHeaders });
    }

    // === CHANGE PHONE (tanpa sandi, hanya perangkat terpercaya) ===
    if (action === "change_phone") {
      const requesterVisitor = String(payload.visitorId || "").trim();
      const newPhone = normalizePhone(String(payload.newPhone || ""));
      if (!requesterVisitor || newPhone.length < 7) {
        return Response.json({ error: "Nomor baru tidak valid" }, { status: 400, headers: corsHeaders });
      }

      const { data: activeBan } = await admin
        .from("account_bans")
        .select("id")
        .eq("visitor_id", requesterVisitor)
        .eq("is_active", true)
        .maybeSingle();
      if (activeBan) {
        return Response.json({ error: "Perangkat diblokir sementara. Hubungi admin." }, { status: 403, headers: corsHeaders });
      }

      const { data: user } = await admin
        .from("user_balances")
        .select("id, visitor_id, username, phone, email, balance, device_bound_at")
        .eq("visitor_id", requesterVisitor)
        .maybeSingle();
      if (!user) {
        return Response.json({ error: "Akun tidak ditemukan" }, { status: 404, headers: corsHeaders });
      }

      const trust = await deviceTrust(admin, user, requesterVisitor);
      if (!trust.trusted) {
        const banned = await registerAbuse(admin, user, requesterVisitor);
        const sisa = trust.known ? Math.ceil(30 - trust.ageDays) : 30;
        return Response.json({
          error: banned
            ? "Perangkat diblokir sementara 3 hari. Hubungi admin untuk buka blokir."
            : `Anda tidak bisa melakukan aktivitas ini dari perangkat ini. Ganti nomor hanya bisa dari perangkat utama atau perangkat yang sudah terhubung 30 hari (perlu ~${sisa} hari lagi). Lakukan dari perangkat sebelumnya.`,
        }, { status: 403, headers: corsHeaders });
      }

      const variants = normalizedPhoneVariants(newPhone);
      const { data: existingPhone } = await admin.from("user_balances").select("id").in("phone", variants.length ? variants : [newPhone]).neq("id", user.id).limit(1);
      if (existingPhone?.[0]) {
        return Response.json({ error: "Nomor sudah dipakai akun lain" }, { status: 400, headers: corsHeaders });
      }

      await admin.from("user_balances").update({ phone: newPhone }).eq("id", user.id);
      return Response.json({ success: true, message: "Nomor WhatsApp berhasil diganti" }, { headers: corsHeaders });
    }

    return Response.json({ error: "Action tidak valid" }, { status: 400, headers: corsHeaders });

  } catch (error) {
    const message = error instanceof Error ? error.message : "Terjadi kesalahan";
    return Response.json({ error: message }, { status: 500, headers: corsHeaders });
  }
});
