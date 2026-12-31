import { paySaldoWithPin } from "../_shared/saldo-pay.ts";
// deno-lint-ignore-file no-explicit-any
import { applyEventDiscount, getEventDiscountPct } from "../_shared/event-discount.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { resolveWalletIdentity } from "../_shared/wallet-identity.ts";
import { accountPinVisitorId } from "../_shared/pin.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

// Server Luck tier catalog — wajib beli berurutan (x2 → x6 → x8 → x10 → x20)
export const LUCK_TIERS = [
  { tier: 2,  name: "x2 Lumayan",      tagline: "Sedikit lebih hoki",
    durations: [
      { hours: 2,  price: 2000 },
      { hours: 6,  price: 5000 },
      { hours: 10, price: 8000 },
    ] },
  { tier: 6,  name: "x6 Mantap",       tagline: "Hoki naik signifikan",
    durations: [
      { hours: 2,  price: 12000 },
      { hours: 6,  price: 25000 },
      { hours: 10, price: 38000 },
    ] },
  { tier: 8,  name: "x8 Mantap+",      tagline: "Lebih sering jackpot",
    durations: [
      { hours: 2,  price: 20000 },
      { hours: 6,  price: 45000 },
      { hours: 10, price: 70000 },
    ] },
  { tier: 10, name: "x10 Luar Biasa",  tagline: "Hoki ekstrim",
    durations: [
      { hours: 2,  price: 35000 },
      { hours: 6,  price: 80000 },
      { hours: 10, price: 125000 },
    ] },
  { tier: 20, name: "x20 Plus Ultra",  tagline: "Semalam super hoki",
    durations: [
      { hours: 6,  price: 200000 },
      { hours: 10, price: 350000 },
    ] },
];

/** Sisa kupon Server Luck x8 dari Membership+ / ++ pada periode berjalan. */
async function couponLeft(visitorId: string): Promise<number> {
  const { data: active } = await supabase.rpc("get_active_user_balance_id", { p_visitor_id: visitorId });
  const ub = active || (await supabase.from("user_balances").select("id").eq("visitor_id", visitorId).maybeSingle()).data?.id;
  if (!ub) return 0;
  const { data } = await supabase.from("store_member_perks").select("granted, used").eq("user_balance_id", ub).eq("kind", "luck_x8").gt("expires_at", new Date().toISOString());
  return (data || []).reduce((n: number, r: any) => n + Math.max(0, r.granted - r.used), 0);
}

async function getOrCreateBooster(visitorId: string) {
  let { data } = await supabase.from("server_luck_boosters").select("*").eq("visitor_id", visitorId).maybeSingle();
  if (!data) {
    const { data: created } = await supabase.from("server_luck_boosters").insert({ visitor_id: visitorId }).select().single();
    data = created;
  }
  // expire if past — RESET highest_tier_owned ke 1 supaya wajib mulai dari x2 lagi
  if (data && data.active_until && new Date(data.active_until).getTime() < Date.now() && data.active_tier > 1) {
    const { data: updated } = await supabase.from("server_luck_boosters")
      .update({ active_tier: 1, active_until: null, highest_tier_owned: 1 }).eq("id", data.id).select().single();
    data = updated;
  }
  return data!;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const body = await req.json();
    const { action, visitorId } = body;
    if (!visitorId) return new Response(JSON.stringify({ error: "visitorId required" }), { status: 400, headers: corsHeaders });

    if (action === "status") {
      const booster = await getOrCreateBooster(visitorId);
      return new Response(JSON.stringify({ booster, tiers: LUCK_TIERS, eventDiscountPct: await getEventDiscountPct(supabase, visitorId), coupon: await couponLeft(visitorId) }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "buy") {
      const { tier, hours, paymentSource = "auto" } = body;
      const tierDef = LUCK_TIERS.find(t => t.tier === tier);
      if (!tierDef) return new Response(JSON.stringify({ error: "Tier tidak valid" }), { status: 400, headers: corsHeaders });
      const durDef = tierDef.durations.find(d => d.hours === hours);
      if (!durDef) return new Response(JSON.stringify({ error: "Durasi tidak valid" }), { status: 400, headers: corsHeaders });

      const booster = await getOrCreateBooster(visitorId);

      // Wajib unlock berurutan: tier > highest_tier_owned + 1 lompatan tidak diizinkan
      const tierOrder = LUCK_TIERS.map(t => t.tier);
      const currentIdx = tierOrder.indexOf(booster.highest_tier_owned);
      const targetIdx = tierOrder.indexOf(tier);
      const coupon = body.useCoupon === true; // kupon Membership: gratis 1x Server Luck x8 selama 2 jam, tanpa syarat urutan
      if (coupon && (tier !== 8 || hours !== 2)) return new Response(JSON.stringify({ error: "Kupon hanya berlaku untuk Server Luck x8 durasi 2 jam" }), { status: 400, headers: corsHeaders });
      if (!coupon && targetIdx > currentIdx + 1) {
        const required = LUCK_TIERS[currentIdx + 1];
        return new Response(JSON.stringify({
          error: `Wajib beli ${required.name} dulu sebelum upgrade ke ${tierDef.name}`,
        }), { status: 400, headers: corsHeaders });
      }

      // Saat booster masih aktif: tidak boleh beli tier LEBIH RENDAH dari yang sedang aktif
      const stillActive = booster.active_until && new Date(booster.active_until).getTime() > Date.now();
      if (stillActive && tier < booster.active_tier) {
        return new Response(JSON.stringify({
          error: `Booster x${booster.active_tier} masih aktif. Tidak bisa downgrade ke ${tierDef.name}. Tunggu habis atau beli tier lebih tinggi.`,
        }), { status: 400, headers: corsHeaders });
      }

      // Bayar: ambil dari Saldo IN (game_balance) dulu jika auto, lalu Saldo Utama
      let price = applyEventDiscount(durDef.price, await getEventDiscountPct(supabase, visitorId)).final; // diskon event atau diskon Membership, yang terbesar
      let payFromMain = 0, walletVisitor = visitorId;
      if (coupon) {
        const requestId = String(body.requestId || "");
        if (requestId.length < 8 || requestId.length > 80) return new Response(JSON.stringify({ error: "Permintaan tidak valid" }), { status: 400, headers: corsHeaders });
        const identity = await resolveWalletIdentity(req, supabase, await accountPinVisitorId(supabase, visitorId));
        if (!identity.ok) return new Response(JSON.stringify({ error: identity.error, needLogin: true }), { status: identity.status, headers: corsHeaders });
        const { data: use, error: useErr } = await supabase.rpc("store_member_use_perk", { p_ub: identity.walletId, p_kind: "luck_x8", p_ref: requestId, p_note: `Kupon Server Luck ${tierDef.name} · ${hours} jam` });
        if (useErr || !use?.ok) return new Response(JSON.stringify({ error: use?.error || "Kupon tidak bisa dipakai" }), { status: 400, headers: corsHeaders });
        if (use.duplicate) return new Response(JSON.stringify({ success: true, duplicate: true, booster }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
        price = 0;
      } else {
        // Saldo IN (game_balance) hanya untuk produk toko. Server Luck wajib Saldo Utama.
        // Bayar Saldo: PIN wajib benar, potongan atomik.
        const pay = await paySaldoWithPin(supabase, { visitorId, pin: body.pin, amount: price });
        if (!pay.ok) return new Response(JSON.stringify(pay.body), { status: pay.status, headers: corsHeaders });
        payFromMain = pay.charged; walletVisitor = pay.walletVisitorId || visitorId;
      }
      if (payFromMain > 0) {
        await supabase.from("balance_transactions").insert({
          visitor_id: walletVisitor, amount: -payFromMain, type: "luck_buy",
          description: `Server Luck ${tierDef.name} ${hours}j`,
        });
      }

      // Stack: jika tier sama & masih aktif, tambahkan durasi. Jika upgrade tier, reset waktu.
      const now = Date.now();
      const currentExpire = booster.active_until ? new Date(booster.active_until).getTime() : 0;
      const baseTime = (booster.active_tier === tier && currentExpire > now) ? currentExpire : now;
      const newExpire = new Date(baseTime + hours * 3600 * 1000).toISOString();

      const { data: updated } = await supabase.from("server_luck_boosters").update({
        active_tier: tier,
        active_until: newExpire,
        highest_tier_owned: Math.max(booster.highest_tier_owned, tier),
        total_purchases: booster.total_purchases + 1,
        total_spent: booster.total_spent + price,
      }).eq("id", booster.id).select().single();

      await supabase.from("server_luck_history").insert({
        visitor_id: visitorId, tier, duration_hours: hours, price, payment_source: coupon ? "membership_coupon" : paymentSource,
      });

      return new Response(JSON.stringify({ success: true, booster: updated }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Unknown action" }), { status: 400, headers: corsHeaders });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e.message }), { status: 500, headers: corsHeaders });
  }
});
