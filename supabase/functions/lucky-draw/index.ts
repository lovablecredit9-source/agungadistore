// deno-lint-ignore-file no-explicit-any
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { applyEventDiscount, getEventDiscountPct } from "../_shared/event-discount.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

// Rebalanced. Hadiah max: gems 10, kredit 15, streak coins 20, saldo 5.000.
// Zonk diturunkan dari 45→30 base; booster sangat efektif menekan zonk + naikkan epic/legendary.
// Rebalanced (v2): Saldo dipangkas drastis (max Rp 500), kredit diperbanyak.
// Walau booster Server Luck naik, saldo tetap dibatasi & langka.
const PRIZES = [
  // ZONK base 20% tanpa booster (diturunkan biar lebih sering menang)
  { type: "none",         value: 0,     label: "Zonk! Coba lagi",          rarity: "common",    weight: 20 },

  // Hadiah kecil — kredit + gems + streak coins diperbanyak
  { type: "game_credits", value: 1,     label: "1 Game Credit",            rarity: "common",    weight: 18 },
  { type: "game_credits", value: 2,     label: "2 Game Credits",           rarity: "common",    weight: 16 },
  { type: "game_credits", value: 3,     label: "3 Game Credits",           rarity: "common",    weight: 14 },
  { type: "streak_coins", value: 25,    label: "25 Streak Coins",          rarity: "common",    weight: 12 },
  { type: "streak_coins", value: 50,    label: "50 Streak Coins",          rarity: "common",    weight: 9  },
  { type: "gems",         value: 30,    label: "30 Gems",                  rarity: "common",    weight: 9  },
  { type: "gems",         value: 60,    label: "60 Gems",                  rarity: "common",    weight: 6  },
  { type: "game_credits", value: 4,     label: "4 Game Credits",           rarity: "rare",      weight: 8  },
  { type: "streak_coins", value: 100,   label: "100 Streak Coins",         rarity: "rare",      weight: 6  },
  { type: "streak_coins", value: 200,   label: "200 Streak Coins",         rarity: "rare",      weight: 4  },
  { type: "gems",         value: 120,   label: "120 Gems",                 rarity: "rare",      weight: 5  },
  { type: "gems",         value: 250,   label: "250 Gems",                 rarity: "rare",      weight: 3  },

  // Saldo IN — diperbanyak & sedikit lebih mudah didapat
  { type: "game_balance", value: 2000,  label: "Saldo IN Rp 2.000",        rarity: "rare",      weight: 2   },
  { type: "game_balance", value: 5000,  label: "Saldo IN Rp 5.000",        rarity: "epic",      weight: 1   },

  // Hadiah menengah (langka)
  { type: "game_credits", value: 5,     label: "5 Game Credits (MAX)",     rarity: "epic",      weight: 2   },
  { type: "gems",         value: 400,   label: "400 Gems",                 rarity: "epic",      weight: 1.5 },
  { type: "streak_coins", value: 500,   label: "500 Streak Coins",         rarity: "epic",      weight: 1.2 },
  { type: "game_balance", value: 10000, label: "Saldo IN Rp 10.000",       rarity: "epic",      weight: 0.6 },
  { type: "gems",         value: 750,   label: "750 Gems",                 rarity: "epic",      weight: 0.5 },

  // Mega prize (super langka) — nominal dinaikkan
  { type: "gems",         value: 1000,  label: "JACKPOT! 1.000 Gems",      rarity: "legendary", weight: 0.3 },
  { type: "game_balance", value: 20000, label: "MEGA! Saldo IN Rp 20.000", rarity: "legendary", weight: 0.15 },
  { type: "gems",         value: 2000,  label: "MEGA JACKPOT! 2.000 Gems", rarity: "legendary", weight: 0.08 },
  { type: "game_balance", value: 50000, label: "SUPER MEGA! Saldo IN Rp 50.000", rarity: "legendary", weight: 0.05 },
  { type: "game_balance", value: 100000, label: "ULTRA MEGA! Saldo IN Rp 100.000", rarity: "legendary", weight: 0.02 },
];

function pickPrize(luckMultiplier = 1) {
  // Booster: ZONK turun drastis (kuadrat), epic linear, legendary kuadrat
  const adjusted = PRIZES.map(p => {
    let w = p.weight;
    if (p.type === "none") w = w / (luckMultiplier * luckMultiplier);
    // Saldo IN tidak ikut booster (tetap langka walau luck x20)
    else if (p.type === "game_balance") w = w;
    else if (p.rarity === "rare") w = w * Math.sqrt(luckMultiplier);
    else if (p.rarity === "epic") w = w * luckMultiplier;
    else if (p.rarity === "legendary") w = w * luckMultiplier * luckMultiplier;
    return { ...p, _w: w };
  });
  const total = adjusted.reduce((s, r) => s + r._w, 0);
  let roll = Math.random() * total;
  for (const r of adjusted) {
    roll -= r._w;
    if (roll <= 0) return r;
  }
  return adjusted[0];
}

async function getOrCreateTickets(visitorId: string) {
  let { data } = await supabase.from("lucky_draw_tickets").select("*").eq("visitor_id", visitorId).maybeSingle();
  if (!data) {
    const { data: created } = await supabase.from("lucky_draw_tickets").insert({ visitor_id: visitorId }).select().single();
    data = created;
  }
  return data!;
}

async function getActiveLuck(visitorId: string): Promise<number> {
  const { data } = await supabase.from("server_luck_boosters").select("active_tier, active_until").eq("visitor_id", visitorId).maybeSingle();
  if (!data) return 1;
  if (!data.active_until) return 1;
  if (new Date(data.active_until).getTime() < Date.now()) return 1;
  return data.active_tier || 1;
}

async function addGameBalance(visitorId: string, value: number, label: string) {
  const { data: gb } = await supabase.from("game_balance").select("id, amount, total_earned").eq("visitor_id", visitorId).maybeSingle();
  if (gb) {
    await supabase.from("game_balance")
      .update({ amount: (gb.amount || 0) + value, total_earned: (gb.total_earned || 0) + value })
      .eq("id", gb.id);
  } else {
    await supabase.from("game_balance").insert({ visitor_id: visitorId, amount: value, total_earned: value });
  }
  await supabase.from("game_balance_transactions").insert({
    visitor_id: visitorId, amount: value, type: "lucky_draw_win", description: `Lucky Draw: ${label}`,
  });
}

// Promo harian: masing-masing hanya 1x per hari per akun. Reset 00:00 WIB.
const PROMOS = [
  { code: "promo_1", tickets: 1, cost: 20 },
  { code: "promo_3", tickets: 3, cost: 50 },
  { code: "promo_5", tickets: 5, cost: 60 },
];

function wibDateStr(): string {
  // Tanggal berjalan di zona WIB (UTC+7)
  const now = new Date(Date.now() + 7 * 60 * 60 * 1000);
  return now.toISOString().slice(0, 10);
}

async function getClaimedPromosToday(visitorId: string): Promise<string[]> {
  const { data } = await supabase
    .from("lucky_draw_promo_claims")
    .select("promo_code")
    .eq("visitor_id", visitorId)
    .eq("claim_date", wibDateStr());
  return (data || []).map((r: any) => r.promo_code);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const body = await req.json();
    const { action, visitorId } = body;
    if (!visitorId) return new Response(JSON.stringify({ error: "visitorId required" }), { status: 400, headers: corsHeaders });

    if (action !== "status") {
      const { data: banned } = await supabase.rpc("is_account_banned", { p_visitor_id: visitorId });
      if (banned) return new Response(JSON.stringify({ error: "Akun Anda dibanned. Tidak bisa bermain." }), { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    if (action === "status") {
      const tickets = await getOrCreateTickets(visitorId);
      const luck = await getActiveLuck(visitorId);
      const claimed = await getClaimedPromosToday(visitorId);
      const evPct = await getEventDiscountPct(supabase, visitorId);
      const promos = PROMOS.map((p) => ({ ...p, list_cost: p.cost, cost: applyEventDiscount(p.cost, evPct).final, available: !claimed.includes(p.code) }));
      return new Response(JSON.stringify({ tickets, luck, promos, event_pct: evPct }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // Beli tiket promo harian (1x/hari/akun per kode)
    if (action === "buy_promo") {
      const { promoCode } = body;
      const promo = PROMOS.find((p) => p.code === promoCode);
      if (!promo) return new Response(JSON.stringify({ error: "Promo tidak ditemukan" }), { status: 404, headers: corsHeaders });

      const today = wibDateStr();
      const claimed = await getClaimedPromosToday(visitorId);
      if (claimed.includes(promo.code)) {
        return new Response(JSON.stringify({ error: "Promo ini sudah kamu beli hari ini. Coba lagi besok." }), { status: 400, headers: corsHeaders });
      }

      const evPct = await getEventDiscountPct(supabase, visitorId);
      const promoCost = applyEventDiscount(promo.cost, evPct).final;
      const { data: totalGems } = await supabase.rpc("get_account_gems", { p_visitor_id: visitorId });
      if ((totalGems || 0) < promoCost) {
        return new Response(JSON.stringify({ error: `Gems tidak cukup. Butuh ${promoCost} 💎, kamu punya ${totalGems || 0} 💎` }), { status: 400, headers: corsHeaders });
      }

      // Kunci klaim harian dulu (unik) supaya tidak bisa dobel
      const { error: claimErr } = await supabase.from("lucky_draw_promo_claims").insert({
        visitor_id: visitorId, promo_code: promo.code, claim_date: today,
      });
      if (claimErr) {
        return new Response(JSON.stringify({ error: "Promo ini sudah kamu beli hari ini. Coba lagi besok." }), { status: 400, headers: corsHeaders });
      }

      const { error: deductErr } = await supabase.rpc("add_account_gems", { p_visitor_id: visitorId, p_amount: -promoCost });
      if (deductErr) {
        await supabase.from("lucky_draw_promo_claims").delete().eq("visitor_id", visitorId).eq("promo_code", promo.code).eq("claim_date", today);
        return new Response(JSON.stringify({ error: deductErr.message || "Gagal potong gems" }), { status: 400, headers: corsHeaders });
      }
      await supabase.from("gem_transactions").insert({
        visitor_id: visitorId, amount: -promoCost, type: "lucky_draw_buy",
        description: `Beli ${promo.tickets} tiket Lucky Draw (Promo harian)`,
      });

      const ticketsRow = await getOrCreateTickets(visitorId);
      const { data: updated } = await supabase.from("lucky_draw_tickets").update({
        ticket_count: ticketsRow.ticket_count + promo.tickets,
        total_purchased: ticketsRow.total_purchased + promo.tickets,
      }).eq("id", ticketsRow.id).select().single();

      const promos = PROMOS.map((p) => ({ ...p, list_cost: p.cost, cost: applyEventDiscount(p.cost, evPct).final, available: !(claimed.includes(p.code) || p.code === promo.code) }));
      return new Response(JSON.stringify({ success: true, tickets: updated, promos }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }



    if (action === "buy") {
      const { packageId } = body;
      const { data: pkg } = await supabase.from("lucky_draw_ticket_packages").select("*").eq("id", packageId).eq("is_active", true).maybeSingle();
      if (!pkg) return new Response(JSON.stringify({ error: "Paket tidak ditemukan" }), { status: 404, headers: corsHeaders });

      const ticketsRow = await getOrCreateTickets(visitorId);
      const evPct = await getEventDiscountPct(supabase, visitorId);
      const effectiveCost = applyEventDiscount(pkg.cost_amount, evPct).final;

      if (pkg.cost_currency === "gems") {
        const { data: totalGems } = await supabase.rpc("get_account_gems", { p_visitor_id: visitorId });
        if ((totalGems || 0) < effectiveCost) {
          return new Response(JSON.stringify({ error: `Gems tidak cukup. Butuh ${effectiveCost} 💎, kamu punya ${totalGems || 0} 💎` }), { status: 400, headers: corsHeaders });
        }
        const { error: deductErr } = await supabase.rpc("add_account_gems", { p_visitor_id: visitorId, p_amount: -effectiveCost });
        if (deductErr) {
          return new Response(JSON.stringify({ error: deductErr.message || "Gagal potong gems" }), { status: 400, headers: corsHeaders });
        }
        await supabase.from("gem_transactions").insert({
          visitor_id: visitorId, amount: -effectiveCost, type: "lucky_draw_buy",
          description: `Beli ${pkg.tickets} tiket Lucky Draw`,
        });
      } else {
        const { data: s } = await supabase.from("daily_streaks").select("id, streak_coins").eq("visitor_id", visitorId).maybeSingle();
        if (!s || (s.streak_coins || 0) < effectiveCost) {
          return new Response(JSON.stringify({ error: "Coins tidak cukup" }), { status: 400, headers: corsHeaders });
        }
        await supabase.from("daily_streaks").update({ streak_coins: s.streak_coins - effectiveCost }).eq("id", s.id);
      }


      const tickets = ticketsRow;
      const { data: updated } = await supabase.from("lucky_draw_tickets").update({
        ticket_count: tickets.ticket_count + pkg.tickets,
        total_purchased: tickets.total_purchased + pkg.tickets,

      }).eq("id", tickets.id).select().single();

      return new Response(JSON.stringify({ success: true, tickets: updated }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    if (action === "draw") {
      const tickets = await getOrCreateTickets(visitorId);
      if ((tickets.ticket_count || 0) < 1) {
        return new Response(JSON.stringify({ error: "Tidak punya tiket" }), { status: 400, headers: corsHeaders });
      }

      const luck = await getActiveLuck(visitorId);
      const prize = pickPrize(luck);
      let voucherCode: string | null = null;

      if (prize.type === "game_balance") {
        await addGameBalance(visitorId, prize.value, prize.label);
      } else if (prize.type === "gems") {
        await supabase.rpc("add_account_gems", { p_visitor_id: visitorId, p_amount: prize.value });
        await supabase.from("gem_transactions").insert({ visitor_id: visitorId, amount: prize.value, type: "lucky_draw_win", description: prize.label });
      } else if (prize.type === "streak_coins") {
        const { data: s } = await supabase.from("daily_streaks").select("id, streak_coins").eq("visitor_id", visitorId).maybeSingle();
        if (s) await supabase.from("daily_streaks").update({ streak_coins: (s.streak_coins || 0) + prize.value }).eq("id", s.id);
      } else if (prize.type === "game_credits") {
        const { data: gc } = await supabase.from("user_game_credits").select("id, credits").eq("visitor_id", visitorId).maybeSingle();
        if (gc) {
          await supabase.from("user_game_credits").update({ credits: (gc.credits || 0) + prize.value }).eq("id", gc.id);
        } else {
          await supabase.from("user_game_credits").insert({ visitor_id: visitorId, credits: prize.value });
        }
      }
      // type === "none" → tidak apply apapun, tetap konsumsi tiket

      await supabase.from("lucky_draw_tickets").update({
        ticket_count: tickets.ticket_count - 1,
        total_used: tickets.total_used + 1,
      }).eq("id", tickets.id);

      const { data: hist } = await supabase.from("lucky_draw_history").insert({
        visitor_id: visitorId,
        reward_type: prize.type, reward_value: prize.value, reward_label: prize.label, rarity: prize.rarity,
        voucher_code: voucherCode,
      }).select().single();

      return new Response(JSON.stringify({ success: true, prize: hist, luck }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    return new Response(JSON.stringify({ error: "Unknown action" }), { status: 400, headers: corsHeaders });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e.message }), { status: 500, headers: corsHeaders });
  }
});
