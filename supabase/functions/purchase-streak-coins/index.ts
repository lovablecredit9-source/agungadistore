import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";
import { verifyAccountPin } from "../_shared/pin.ts";
import { applyEventDiscount, getDiscountInfo } from "../_shared/event-discount.ts";
import { discountNote, logDiscount } from "../_shared/discount-log.ts";
import { z } from "https://esm.sh/zod@3.25.76";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const requestSchema = z.object({
  visitorId: z.string().trim().min(1),
  packageId: z.string().uuid().optional(),
  pin: z.string().trim().min(1).optional(),
  action: z.enum(["get_packages", "purchase"]).default("purchase"),
  paymentSource: z.enum(["auto", "game", "main"]).default("auto"),
  /** Nomor permintaan dari layar: permintaan yang sama tidak dipotong dua kali. */
  requestId: z.string().trim().min(8).max(80).optional(),
});

async function sha256Hex(input: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const body = await req.json();
    const parsed = requestSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json({ error: parsed.error.issues[0]?.message || "Permintaan tidak valid" }, { status: 400, headers: corsHeaders });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { visitorId, packageId, pin, action, requestId } = parsed.data;

    if (action === "get_packages") {
      const { data } = await admin
        .from("streak_coin_packages")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true });
      return Response.json({ packages: data || [] }, { headers: corsHeaders });
    }

    if (!packageId) {
      return Response.json({ error: "Paket tidak dipilih" }, { status: 400, headers: corsHeaders });
    }

    const { data: pkg } = await admin
      .from("streak_coin_packages")
      .select("*")
      .eq("id", packageId)
      .eq("is_active", true)
      .maybeSingle();

    if (!pkg) {
      return Response.json({ error: "Paket koin tidak ditemukan" }, { status: 404, headers: corsHeaders });
    }

    // Diskon dihitung di server: event, atau diskon top-up Koin Streak milik tier Membership bila lebih besar (tidak ditumpuk).
    const discount = await getDiscountInfo(admin, visitorId, "coins");
    const listPrice = Math.max(0, Math.round(Number(pkg.price)));
    const finalPrice = applyEventDiscount(listPrice, discount.pct).final;

    // Verify PIN
    if (!pin) return Response.json({ error: "PIN diperlukan", needPin: true }, { status: 403, headers: corsHeaders });
    const pinErr = await verifyAccountPin(admin, visitorId, pin);
    if (pinErr) {
      return Response.json({ error: pinErr, needPin: true }, { status: 403, headers: corsHeaders });
    }

    // Saldo IN hanya untuk produk toko. Koin Streak wajib Saldo Utama.
    const { data: gameBal } = await admin.from("game_balance").select("amount").eq("visitor_id", visitorId).maybeSingle();
    const { data: balanceRow } = await admin.from("user_balances").select("id, balance").eq("visitor_id", visitorId).maybeSingle();
    if (!balanceRow) {
      return Response.json({ error: "Akun saldo tidak ditemukan" }, { status: 404, headers: corsHeaders });
    }
    const gameAmount = gameBal?.amount || 0;
    const payFromGame = 0;
    const payFromMain = finalPrice;
    const sourceLabel = "Saldo Utama";

    // Potong saldo + catat transaksi dalam satu langkah atomik. Permintaan yang sama (klik ganda / kirim ulang) tidak dipotong dua kali.
    const description = `Beli ${pkg.coins.toLocaleString("id-ID")} Koin Streak (${pkg.name}) [${sourceLabel}]${discountNote(listPrice, finalPrice, discount)}`;
    const { data: pay, error: payErr } = await admin.rpc("streak_coin_pay", { p_balance_id: balanceRow.id, p_amount: payFromMain, p_ref: requestId ?? null, p_description: description });
    if (payErr) {
      console.error("purchase-streak-coins pay", payErr.message);
      return Response.json({ error: String(payErr.message || "").includes("REQUEST_CONFLICT") ? "Permintaan ini sudah dipakai untuk transaksi lain." : "Gagal memotong saldo. Saldo kamu tidak berubah." }, { status: 500, headers: corsHeaders });
    }
    if (!pay?.ok) {
      return Response.json({ error: "Saldo Utama tidak cukup. Saldo IN tidak bisa dipakai untuk Koin Streak." }, { status: 400, headers: corsHeaders });
    }
    const newBalance = Number(pay.balance);
    if (pay.duplicate) {
      return Response.json({ success: true, duplicate: true, coins_added: pkg.coins, balance_remaining: newBalance, game_balance_remaining: gameAmount,
        paid_from_game: 0, paid_from_main: Number(pay.paid), source_label: sourceLabel, package_name: pkg.name }, { headers: corsHeaders });
    }
    const refund = async () => {
      if (payFromMain <= 0) return;
      await admin.rpc("consume_main_balance_only", { p_balance_id: balanceRow.id, p_amount: -payFromMain });
      await admin.from("balance_transactions").insert({ visitor_id: visitorId, type: "refund", amount: payFromMain, description: `Refund: Koin Streak (${pkg.name}) gagal ditambahkan` });
    };

    // Add coins to daily_streaks
    const { data: streak } = await admin
      .from("daily_streaks")
      .select("id, streak_coins")
      .eq("visitor_id", visitorId)
      .maybeSingle();

    if (streak) {
      const newCoins = (streak.streak_coins || 0) + pkg.coins;
      const { error: updErr } = await admin
        .from("daily_streaks")
        .update({ streak_coins: newCoins })
        .eq("id", streak.id);
      if (updErr) {
        await refund();
        return Response.json({ error: "Gagal menambah koin streak. Saldo dikembalikan." }, { status: 500, headers: corsHeaders });
      }
    } else {
      const today = new Date(Date.now() + 7 * 3600 * 1000).toISOString().split("T")[0];
      const { error: insErr } = await admin.from("daily_streaks").insert({
        visitor_id: visitorId,
        last_claim_date: today,
        current_streak: 0,
        longest_streak: 0,
        total_claims: 0,
        streak_coins: pkg.coins,
      });
      if (insErr) {
        await refund();
        return Response.json({ error: "Gagal membuat data streak. Saldo dikembalikan." }, { status: 500, headers: corsHeaders });
      }
    }

    await logDiscount(admin, { visitorId, balanceId: balanceRow.id, kind: "coins", item: `${pkg.coins.toLocaleString("id-ID")} Koin Streak (${pkg.name})`, listPrice, paid: finalPrice, info: discount });

    return Response.json({
      success: true,
      coins_added: pkg.coins,
      balance_remaining: newBalance,
      game_balance_remaining: gameAmount - payFromGame,
      paid_from_game: payFromGame,
      paid_from_main: payFromMain,
      source_label: sourceLabel,
      package_name: pkg.name,
      list_price: listPrice, price_paid: finalPrice, discount_pct: discount.pct, discount_source: discount.source, discount_tier: discount.tier,
    }, { headers: corsHeaders });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Terjadi kesalahan";
    return Response.json({ error: message }, { status: 500, headers: corsHeaders });
  }
});
