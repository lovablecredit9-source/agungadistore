// Wraps a Bot API call: prepareTg() adds button colours and Unicode icons for the bot's profile,
// settleTg() says whether the plain payload must be sent instead. No premium/custom emoji anywhere.
import { decoratePayload, isDecorationError, type Prepared } from "./tg-emoji.ts";
import { buttonSettings } from "./tg-visual-store.ts";
import type { ProfileKey } from "./tg-visual.ts";

/** Rented bots use the "rental" profile. */
export type TgScope = { rentalBotId: string };
export type PreparedTg = Prepared & { original: unknown };

export async function prepareTg(method: string, payload: unknown, scope?: TgScope | ProfileKey): Promise<PreparedTg> {
  const profile: ProfileKey = typeof scope === "string" ? scope : scope ? "rental" : "main";
  try {
    return { ...decoratePayload(method, payload, await buttonSettings(profile)), original: payload };
  } catch {
    return { payload: payload as Record<string, unknown>, changed: false, original: payload };
  }
}

/** Call with the Bot API JSON answer. "retry" = send prep.original instead. */
// deno-lint-ignore no-explicit-any
export async function settleTg(prep: PreparedTg, json: any): Promise<"ok" | "retry"> {
  if (!prep.changed || json?.ok) return "ok";
  if (json?.error_code === 400 && isDecorationError(json.description)) {
    console.warn("tg-buttons: Telegram menolak gaya tombol, kirim polos:", String(json.description).slice(0, 160));
    return "retry";
  }
  return "ok";
}
