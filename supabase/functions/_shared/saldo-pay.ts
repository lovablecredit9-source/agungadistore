// Satu pintu untuk memotong Saldo Utama pada pembelian: PIN akun wajib benar, lalu saldo
// dipotong secara atomik di database (baris dikunci, tidak bisa minus / terpotong dobel oleh klik ganda).
import { verifyAccountPin } from "./pin.ts";

export type SaldoPayResult =
  | { ok: true; balanceId: string | null; walletVisitorId: string | null; after: number | null; charged: number }
  | { ok: false; status: number; body: Record<string, unknown> };

export const rupiah = (n: number) => `Rp${Math.round(n).toLocaleString("id-ID")}`;

/** Bentuk jawaban saat PIN bermasalah. Dipakai klien untuk menampilkan dialog PIN. */
export function pinProblem(pinErr: string): Record<string, unknown> {
  const missing = pinErr.startsWith("PIN belum");
  return { error: pinErr, needPin: true, pinMissing: missing, pinError: !missing };
}

// deno-lint-ignore no-explicit-any
async function findWallet(admin: any, visitorId: string, balanceId?: string | null) {
  const cols = "id, visitor_id, balance";
  if (balanceId) {
    const { data } = await admin.from("user_balances").select(cols).eq("id", balanceId).maybeSingle();
    if (data) return data;
  }
  const { data: own } = await admin.from("user_balances").select(cols).eq("visitor_id", visitorId).maybeSingle();
  if (own) return own;
  const { data: gp } = await admin.from("game_profiles").select("user_balance_id").eq("visitor_id", visitorId).maybeSingle();
  let id: string | null = gp?.user_balance_id ?? null;
  if (!id) {
    const { data: h } = await admin.from("balance_login_history").select("user_balance_id").eq("visitor_id", visitorId)
      .order("logged_in_at", { ascending: false }).limit(1).maybeSingle();
    id = h?.user_balance_id ?? null;
  }
  if (!id) return null;
  const { data } = await admin.from("user_balances").select(cols).eq("id", id).maybeSingle();
  return data ?? null;
}

/**
 * Potong Saldo Utama untuk pembelian. PIN diperiksa dulu; saldo tidak berubah bila PIN salah,
 * PIN belum dibuat, akun tidak ditemukan atau saldo kurang.
 */
// deno-lint-ignore no-explicit-any
export async function paySaldoWithPin(admin: any, opts: { visitorId: string; pin: unknown; amount: number; balanceId?: string | null }): Promise<SaldoPayResult> {
  const amount = Math.round(Number(opts.amount));
  if (!Number.isFinite(amount) || amount < 0) return { ok: false, status: 400, body: { error: "Nominal pembayaran tidak valid" } };
  if (amount === 0) return { ok: true, balanceId: null, walletVisitorId: null, after: null, charged: 0 };

  const wallet = await findWallet(admin, opts.visitorId, opts.balanceId);
  if (!wallet) return { ok: false, status: 200, body: { error: "Login akun saldo dulu untuk membayar dengan Saldo.", needLogin: true } };

  const pin = String(opts.pin ?? "").trim();
  if (!pin) return { ok: false, status: 200, body: { error: "Masukkan PIN transaksi untuk membayar dengan Saldo.", needPin: true } };
  const pinErr = await verifyAccountPin(admin, wallet.visitor_id, pin);
  if (pinErr) return { ok: false, status: 200, body: pinProblem(pinErr) };

  const { data: after, error } = await admin.rpc("consume_main_balance_only", { p_balance_id: wallet.id, p_amount: amount });
  if (error) {
    const msg = String(error.message || "");
    if (msg.includes("INSUFFICIENT")) {
      const have = Number(wallet.balance || 0);
      return { ok: false, status: 200, body: { error: `Saldo tidak cukup. Butuh ${rupiah(amount)}, saldo kamu ${rupiah(have)}.`, insufficientBalance: true, shortage: Math.max(0, amount - have) } };
    }
    console.error("consume_main_balance_only error", msg);
    return { ok: false, status: 500, body: { error: "Gagal memotong saldo. Saldo kamu tidak berubah, silakan coba lagi." } };
  }
  return { ok: true, balanceId: wallet.id, walletVisitorId: wallet.visitor_id, after: Number(after), charged: amount };
}

/** Kembalikan saldo bila hadiah gagal diberikan setelah saldo terpotong. */
// deno-lint-ignore no-explicit-any
export async function refundSaldo(admin: any, pay: SaldoPayResult, visitorId: string, reason: string): Promise<void> {
  if (!pay.ok || !pay.balanceId || pay.charged <= 0) return;
  const { error } = await admin.rpc("consume_main_balance_only", { p_balance_id: pay.balanceId, p_amount: -pay.charged });
  if (error) { console.error("refundSaldo failed", error.message); return; }
  await admin.from("balance_transactions").insert({ visitor_id: pay.walletVisitorId || visitorId, type: "refund", amount: pay.charged, description: `Refund: ${reason}` });
}
