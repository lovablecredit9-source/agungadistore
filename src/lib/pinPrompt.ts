// Dialog PIN bersama untuk semua pembayaran dengan saldo internal. Server yang memutuskan kapan PIN
// diperlukan dan berapa yang dipotong; `PayContext` hanya untuk ditampilkan di layar konfirmasi.
import { supabase } from "@/integrations/supabase/client";

export type PaySource = "main" | "game" | "auto";
/** Rincian transaksi yang DITAMPILKAN di layar PIN. Tidak pernah dipakai server untuk memotong saldo. */
export type PayContext = {
  title: string;
  quantity?: number;
  listPrice?: number;
  discount?: number;
  discountLabel?: string;
  total?: number;
  /** main = Saldo Utama, game = Saldo IN, auto = Saldo IN dulu lalu Saldo Utama. */
  source?: PaySource;
  note?: string;
};
export type PayBalances = { main: number | null; game: number | null };

export const SOURCE_NAME: Record<PaySource, string> = { main: "Saldo Utama", game: "Saldo IN", auto: "Otomatis (Saldo IN dulu)" };

export type PayBreakdown = { fromGame: number; fromMain: number; mainAfter: number | null; gameAfter: number | null; enough: boolean | null };
/** Perkiraan potongan per dompet untuk ditampilkan. null = saldo belum diketahui. */
export function paymentBreakdown(ctx: Pick<PayContext, "total" | "source">, b: PayBalances | null): PayBreakdown | null {
  const total = Math.max(0, Math.round(Number(ctx.total)));
  if (!Number.isFinite(total) || ctx.total == null) return null;
  const source = ctx.source ?? "main";
  const main = b?.main ?? null; const game = b?.game ?? null;
  let fromGame = 0; let fromMain = 0;
  if (source === "game") fromGame = total;
  else if (source === "main") fromMain = total;
  else { fromGame = Math.min(Math.max(0, game ?? 0), total); fromMain = total - fromGame; }
  const known = (fromMain === 0 || main !== null) && (fromGame === 0 || game !== null);
  return {
    fromGame, fromMain,
    mainAfter: main === null ? null : main - fromMain,
    gameAfter: game === null ? null : game - fromGame,
    enough: known ? (main ?? 0) >= fromMain && (game ?? 0) >= fromGame : null,
  };
}

export type PinRequest = { message?: string; context?: PayContext; keepOpen?: boolean; resolve: (pin: string | null) => void };
type Host = { ask: (req: PinRequest) => void; end: () => void };

let host: Host | null = null;

export function registerPinPrompt(h: Host): () => void {
  host = h;
  return () => { if (host === h) host = null; };
}

/** Minta PIN 6 digit ke pengguna. null = dibatalkan. Dengan keepOpen, layar tetap "Memproses" sampai endPin(). */
export function askPin(message?: string, opts?: { context?: PayContext; keepOpen?: boolean }): Promise<string | null> {
  if (!host) return Promise.resolve(null);
  return new Promise((resolve) => host!.ask({ message, context: opts?.context, keepOpen: opts?.keepOpen, resolve }));
}
/** Tutup layar PIN setelah pembayaran selesai (berhasil atau gagal bukan karena PIN). */
export function endPin(): void { host?.end(); }

export const PIN_CANCELLED_MESSAGE = "Pembayaran dibatalkan. Saldo tidak berubah.";
export const PIN_MISSING_MESSAGE = "PIN transaksi belum dibuat. Buat PIN dulu di menu Saldo, lalu ulangi pembelian.";

type Payload = Record<string, unknown> | null;

async function errorBody(error: unknown): Promise<Payload> {
  try {
    const ctx = (error as { context?: Response })?.context;
    if (ctx && typeof ctx.json === "function") return (await ctx.clone().json()) as Payload;
  } catch { /* bukan JSON */ }
  return null;
}

/** Keputusan satu putaran: selesai, atau minta PIN (dengan pesan bila PIN sebelumnya salah). */
export type PinStep = { done: boolean; data?: Record<string, unknown>; message?: string };
export function pinStep(payload: Payload): PinStep {
  if (!payload?.needPin) return { done: true };
  if (payload.pinMissing) return { done: true, data: { ...payload, error: PIN_MISSING_MESSAGE } };
  return { done: false, message: payload.pinError ? String(payload.error || "PIN salah") : undefined };
}

/**
 * Pesan untuk ditampilkan di layar PIN bila jawaban server berarti "PIN salah, boleh coba lagi".
 * null = bukan masalah PIN (atau PIN belum dibuat), jadi layar PIN ditutup dan pesan ditampilkan pemanggil.
 */
export function wrongPinMessage(p: Payload | string | undefined): string | null {
  if (!p) return null;
  const text = typeof p === "string" ? p : String(p.error ?? p.message ?? "");
  if (typeof p !== "string") {
    if (p.pinMissing) return null;
    const code = String(p.code ?? "").toLowerCase();
    if (p.pinError || code === "pin" || code === "wrong_pin" || code === "pin_invalid") return text || "PIN salah";
  }
  if (/PIN belum/i.test(text)) return null;
  if (/\bPIN\b/i.test(text) && /(salah|tidak cocok|tidak sesuai|invalid|tidak valid|keliru)/i.test(text)) return text;
  return null;
}

export type PinAttempt<T> = { retry: string } | { value: T };
/** `value` hanya terisi bila `cancelled` false. */
export type PayOutcome<T> = { cancelled: boolean; value?: T };

/**
 * Satu alur pembayaran ber-PIN: tampilkan layar PIN bersama, jalankan `attempt(pin)`;
 * bila hasilnya `{ retry }` (PIN salah) layar tetap terbuka dengan pesannya, selain itu ditutup.
 */
export async function payWithPin<T>(context: PayContext, attempt: (pin: string) => Promise<PinAttempt<T>>): Promise<PayOutcome<T>> {
  let message: string | undefined;
  try {
    for (let i = 0; i < 6; i++) {
      const pin = await askPin(message, { context, keepOpen: true });
      if (!pin) return { cancelled: true };
      const r = await attempt(pin);
      if ("value" in r) return { cancelled: false, value: r.value };
      message = r.retry || "PIN salah";
    }
    return { cancelled: true };
  } finally { endPin(); }
}

/**
 * Panggil fungsi pembelian; bila server meminta PIN, tampilkan layar PIN bersama lalu ulangi.
 * Jawaban error (status 4xx/5xx) yang berisi JSON dikembalikan sebagai `data` agar pesannya bisa ditampilkan.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function invokeWithPin<T = any>(fn: string, body: Record<string, unknown>, context?: PayContext): Promise<{ data: T | null; error: Error | null }> {
  let pin: string | undefined;
  try {
    for (let i = 0; i < 6; i++) {
      const { data, error } = await supabase.functions.invoke(fn, { body: pin ? { ...body, pin } : body });
      const payload = (error ? await errorBody(error) : (data as Payload)) ?? null;
      const step = pinStep(payload);
      if (step.done) {
        if (step.data) return { data: step.data as T, error: null };
        return { data: (payload ?? data) as T | null, error: payload ? null : (error as Error | null) };
      }
      const entered = await askPin(step.message, { context, keepOpen: true });
      if (!entered) return { data: { error: PIN_CANCELLED_MESSAGE, cancelled: true } as T, error: null };
      pin = entered;
    }
    return { data: { error: "Terlalu banyak percobaan PIN. Coba lagi nanti." } as T, error: null };
  } finally { endPin(); }
}

/** Isi JSON dari jawaban error fungsi (status 4xx/5xx), atau null. */
export const readFunctionBody = errorBody;

/**
 * Pembelian yang PASTI dibayar saldo: layar PIN muncul dulu, lalu fungsi dipanggil dengan PIN-nya.
 * Bentuk jawaban sama dengan invokeWithPin (`data.cancelled` bila pengguna membatalkan).
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function invokePaid<T = any>(fn: string, body: Record<string, unknown>, context: PayContext): Promise<{ data: T | null; error: Error | null }> {
  const out = await payWithPin(context, async (pin) => {
    const res = await supabase.functions.invoke(fn, { body: { ...body, pin } });
    const payload = ((res.data as Payload) ?? (await errorBody(res.error))) ?? null;
    const wrong = payload?.needPin && !payload?.pinMissing ? String(payload.error || "PIN salah") : wrongPinMessage(payload);
    if (wrong) return { retry: wrong };
    const data = payload?.pinMissing ? { ...payload, error: PIN_MISSING_MESSAGE } : payload;
    return { value: { data: data as T | null, error: payload ? null : (res.error as Error | null) } };
  });
  if (out.cancelled) return { data: { error: PIN_CANCELLED_MESSAGE, cancelled: true } as T, error: null };
  return out.value;
}
