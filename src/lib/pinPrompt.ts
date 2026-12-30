// Dialog PIN bersama untuk pembayaran Saldo. Server yang memutuskan kapan PIN diperlukan
// (jawaban `needPin`); layar cukup memanggil invokeWithPin sebagai pengganti functions.invoke.
import { supabase } from "@/integrations/supabase/client";

export type PinRequest = { message?: string; resolve: (pin: string | null) => void };
type Handler = (req: PinRequest) => void;

let handler: Handler | null = null;

export function registerPinPrompt(h: Handler): () => void {
  handler = h;
  return () => { if (handler === h) handler = null; };
}

/** Minta PIN 6 digit ke pengguna. null = dibatalkan. */
export function askPin(message?: string): Promise<string | null> {
  if (!handler) return Promise.resolve(null);
  return new Promise((resolve) => handler!({ message, resolve }));
}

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
 * Panggil fungsi pembelian; bila server meminta PIN, tampilkan dialog PIN lalu ulangi.
 * Jawaban error (status 4xx/5xx) yang berisi JSON dikembalikan sebagai `data` agar pesannya bisa ditampilkan.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function invokeWithPin<T = any>(fn: string, body: Record<string, unknown>): Promise<{ data: T | null; error: Error | null }> {
  let pin: string | undefined;
  for (let i = 0; i < 6; i++) {
    const { data, error } = await supabase.functions.invoke(fn, { body: pin ? { ...body, pin } : body });
    const payload = (error ? await errorBody(error) : (data as Payload)) ?? null;
    const step = pinStep(payload);
    if (step.done) {
      if (step.data) return { data: step.data as T, error: null };
      return { data: (payload ?? data) as T | null, error: payload ? null : (error as Error | null) };
    }
    const entered = await askPin(step.message);
    if (!entered) return { data: { error: PIN_CANCELLED_MESSAGE, cancelled: true } as T, error: null };
    pin = entered;
  }
  return { data: { error: "Terlalu banyak percobaan PIN. Coba lagi nanti." } as T, error: null };
}
