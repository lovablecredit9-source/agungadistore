import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { pinStep, PIN_MISSING_MESSAGE } from "@/lib/pinPrompt";
import { pinProblem } from "../../supabase/functions/_shared/saldo-pay";

const FN_DIR = join(process.cwd(), "supabase/functions");
// Fungsi yang mengubah saldo tanpa PIN secara sah: hadiah/kredit masuk, cron, tindakan admin, atau PIN diperiksa di RPC database.
const NO_PIN_ALLOWED = new Set(["admin-reset-user", "cron-scheduled-confess", "ruangku-hub", "store-referral", "seller-checkout", "seller-shop"]);
const DEBIT = /from\("user_balances"\)\.update\(\{[^}]*balance:[^}]*-|consume_main_balance_only|consume_account_balance/;

describe("pembayaran Saldo wajib PIN", () => {
  it("setiap fungsi yang memotong Saldo memeriksa PIN akun", () => {
    const missing: string[] = [];
    for (const name of readdirSync(FN_DIR)) {
      const file = join(FN_DIR, name, "index.ts");
      if (name.startsWith("_") || !existsSync(file) || NO_PIN_ALLOWED.has(name)) continue;
      const src = readFileSync(file, "utf8");
      if (DEBIT.test(src) && !/verifyAccountPin|paySaldoWithPin/.test(src)) missing.push(name);
    }
    expect(missing).toEqual([]);
  });

  it("PIN salah meminta PIN lagi dengan pesannya, PIN belum dibuat tidak membuka dialog", () => {
    expect(pinStep(pinProblem("PIN salah"))).toEqual({ done: false, message: "PIN salah" });
    expect(pinStep({ error: "Masukkan PIN", needPin: true })).toEqual({ done: false, message: undefined });
    const missing = pinStep(pinProblem("PIN belum dibuat. Buat PIN dulu."));
    expect(missing).toMatchObject({ done: true, data: { error: PIN_MISSING_MESSAGE } });
    expect(pinStep({ success: true })).toEqual({ done: true });
  });
});
