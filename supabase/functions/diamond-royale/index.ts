import { clampVoucherPct } from "../_shared/royale-economy.ts";
import { getEventDiscountPct } from "../_shared/event-discount.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SINGLE_COST = 60;     // gems per single spin
const MULTI_COST = 500;     // 10 spin: bonus 17% (vs 600)
const PITY_HARD = 80;       // tiap 80 spin -> jaminan legendary
const PITY_RARE = 10;       // tiap 10 spin tanpa rare+ -> jaminan rare+

async function getAccountKey(admin: any, visitorId: string): Promise<{ userBalanceId: string | null }> {
  const { data } = await admin.from("balance_login_history").select("user_balance_id").eq("visitor_id", visitorId).order("logged_in_at", { ascending: false }).limit(1).maybeSingle();
  return { userBalanceId: data?.user_balance_id || null };
}

async function applyLuckyVoucherDiscount(admin: any, visitorId: string, cost: number) {
  const nowIso = new Date().toISOString();
  const { userBalanceId } = await getAccountKey(admin, visitorId);
  let q = admin.from("discount_vouchers").select("code, discount_amount").eq("source", "lucky_spin").not("active_expires_at", "is", null).gt("active_expires_at", nowIso);
  q = userBalanceId ? q.or(`visitor_id.eq.${visitorId},user_balance_id.eq.${userBalanceId}`) : q.eq("visitor_id", visitorId);
  const { data: v } = await q.order("active_expires_at", { ascending: false }).limit(1).maybeSingle();
  // Diskon event global (mis. Tahun Baru) tidak ditumpuk dengan voucher: ambil yang terbesar.
  const pct = Math.max(clampVoucherPct(v?.discount_amount), clampVoucherPct(await getEventDiscountPct(admin)));
  const discount = pct > 0 ? Math.floor(cost * pct / 100) : 0;
  return { finalCost: Math.max(1, cost - discount), pct, code: v?.code || null };
}

type Rarity = "common" | "rare" | "epic" | "legendary";
type Prize = {
  kind: "gems" | "coins" | "freeze" | "title" | "skin" | "nothing";
  label: string;
  value: number;
  rarity: Rarity;
  weight: number;
  color: string;
};

// Distribusi berbasis HOKI:
// - Sering ZONK / hadiah kecil (koin) → bikin tegang
// - Gems jarang muncul (premium)
// - Jackpot besar = sangat langka tapi nyata
const PRIZES: Prize[] = [
  // 🎲 ZONK / Sial (~30%) — emang kadang gak dapet apa-apa, namanya juga hoki
  { kind: "nothing", label: "💨 Zonk! Coba lagi",       value: 0,    rarity: "common", weight: 18, color: "#475569" },
  { kind: "coins",   label: "+200 Koin (apes)",         value: 200,  rarity: "common", weight: 12, color: "#64748b" },

  // 🪙 Common (~40%) — mostly KOIN kecil-menengah
  { kind: "coins", label: "+1.000 Koin",  value: 1000,  rarity: "common", weight: 16, color: "#94a3b8" },
  { kind: "coins", label: "+3.000 Koin",  value: 3000,  rarity: "common", weight: 14, color: "#94a3b8" },
  { kind: "coins", label: "+8.000 Koin",  value: 8000,  rarity: "common", weight: 10, color: "#64748b" },

  // 💠 Rare (~20%) — koin lumayan + sedikit freeze, gems mulai langka
  { kind: "coins",  label: "+20.000 Koin",        value: 20000, rarity: "rare", weight: 10, color: "#06b6d4" },
  { kind: "freeze", label: "+3 Streak Freeze",    value: 3,     rarity: "rare", weight: 5,  color: "#10b981" },
  { kind: "gems",   label: "✨ +30 Gems (hoki)",  value: 30,    rarity: "rare", weight: 3,  color: "#22d3ee" },
  { kind: "coins",  label: "+50.000 Koin",        value: 50000, rarity: "rare", weight: 2,  color: "#0ea5e9" },

  // 💎 Epic (~7%) — koin besar dominan, gems sedikit
  { kind: "coins",  label: "+100.000 Koin",       value: 100000, rarity: "epic", weight: 3, color: "#ec4899" },
  { kind: "gems",   label: "💎 +100 Gems",         value: 100,    rarity: "epic", weight: 2, color: "#a855f7" },
  { kind: "freeze", label: "+8 Streak Freeze",    value: 8,      rarity: "epic", weight: 1.5, color: "#f472b6" },

  // 🏆 Legendary (~2.5%) — JACKPOT, butuh hoki dewa
  { kind: "coins",  label: "🎰 +250.000 Koin LEGENDARY",   value: 250000, rarity: "legendary", weight: 1.2, color: "#facc15" },
  { kind: "gems",   label: "🌟 +500 Gems JACKPOT",         value: 500,    rarity: "legendary", weight: 0.6, color: "#fbbf24" },
  { kind: "title",  label: "👑 Title: Diamond Lord",        value: 1,      rarity: "legendary", weight: 0.4, color: "#fde047" },
  { kind: "skin",   label: "💎 Skin Avatar Mythic",         value: 1,      rarity: "legendary", weight: 0.2, color: "#fde047" },

  // 🌈 Mythic Grand Prize (~0.15%) — hoki manusia sejagat
  { kind: "coins",  label: "🌈 +1.000.000 Koin ULTRA JACKPOT", value: 1000000, rarity: "legendary", weight: 0.1, color: "#e879f9" },
  { kind: "gems",   label: "🌈 +2.000 Gems GRAND PRIZE",       value: 2000,    rarity: "legendary", weight: 0.05, color: "#22d3ee" },

  // 👑 ULTRA MYTHIC — Jackpot Utama, paling sulit didapat (~0.015%)
  { kind: "gems",   label: "👑 +10.000 Gems MEGA JACKPOT UTAMA", value: 10000, rarity: "legendary", weight: 0.015, color: "#fef08a" },
];

function pickWeighted(pool: Prize[]): Prize {
  const total = pool.reduce((s, p) => s + p.weight, 0);
  let r = (crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296) * total;
  for (const p of pool) {
    r -= p.weight;
    if (r <= 0) return p;
  }
  return pool[0];
}

function rollPrize(pityHard: number, pityRare: number): { prize: Prize; pityBreak: boolean } {
  if (pityHard >= PITY_HARD - 1) {
    return { prize: pickWeighted(PRIZES.filter(p => p.rarity === "legendary")), pityBreak: true };
  }
  if (pityRare >= PITY_RARE - 1) {
    return { prize: pickWeighted(PRIZES.filter(p => ["rare", "epic", "legendary"].includes(p.rarity))), pityBreak: true };
  }
  return { prize: pickWeighted(PRIZES), pityBreak: false };
}

async function applyPrize(admin: any, visitorId: string, prize: Prize) {
  if (prize.kind === "nothing") return; // zonk - no reward
  if (prize.kind === "gems") {
    const { error } = await admin.rpc("add_account_gems", { p_visitor_id: visitorId, p_amount: prize.value });
    if (error) throw error;
  } else if (prize.kind === "coins") {
    const { data: streak } = await admin.from("daily_streaks").select("id, streak_coins").eq("visitor_id", visitorId).maybeSingle();
    if (streak) {
      await admin.from("daily_streaks").update({ streak_coins: (streak.streak_coins || 0) + prize.value }).eq("id", streak.id);
    } else {
      await admin.from("daily_streaks").insert({ visitor_id: visitorId, streak_coins: prize.value, last_claim_date: new Date().toISOString().split("T")[0] });
    }
  } else if (prize.kind === "freeze") {
    const { data: streak } = await admin.from("daily_streaks").select("id, freeze_count").eq("visitor_id", visitorId).maybeSingle();
    if (streak) {
      await admin.from("daily_streaks").update({ freeze_count: (streak.freeze_count || 0) + prize.value }).eq("id", streak.id);
    } else {
      await admin.from("daily_streaks").insert({ visitor_id: visitorId, freeze_count: prize.value, last_claim_date: new Date().toISOString().split("T")[0] });
    }
  }
  // title/skin: hanya catat di history (bisa dipakai untuk showcase)
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { visitorId, action, spinType } = await req.json();
    if (!visitorId) return Response.json({ ok: false, error: "Akun tidak dikenali. Silakan login ulang.", code: "INVALID_VISITOR" }, { status: 400, headers: corsHeaders });

    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    // Ensure state row
    let { data: state } = await admin.from("diamond_royale_state").select("*").eq("visitor_id", visitorId).maybeSingle();
    if (!state) {
      const { data: created } = await admin.from("diamond_royale_state").insert({ visitor_id: visitorId }).select("*").single();
      state = created;
    }

    if (action === "check") {
      const { data: history } = await admin
        .from("diamond_royale_history").select("id, reward_label, rarity, reward_kind, reward_value, spin_type, is_pity_break, created_at")
        .eq("visitor_id", visitorId).order("created_at", { ascending: false }).limit(15);
      const { data: gems } = await admin.rpc("get_account_gems", { p_visitor_id: visitorId });
      return Response.json({
        ok: true, state, history: history || [], prizes: PRIZES, gems: gems || 0,
        cost: { single: SINGLE_COST, multi: MULTI_COST }, pity: { hard: PITY_HARD, rare: PITY_RARE },
      }, { headers: corsHeaders });
    }

    // Spin action
    const count = spinType === "multi" ? 10 : 1;
    const baseCost = spinType === "multi" ? MULTI_COST : SINGLE_COST;
    const { finalCost: cost } = await applyLuckyVoucherDiscount(admin, visitorId, baseCost);

    const { data: gemsBefore } = await admin.rpc("get_account_gems", { p_visitor_id: visitorId });
    if ((gemsBefore || 0) < cost) {
      return Response.json({ ok: false, error: `Butuh ${cost} Gems (kamu punya ${gemsBefore || 0})` }, { status: 400, headers: corsHeaders });
    }

    // Kunci optimistik per pemain: hanya satu spin yang boleh memakai snapshot pity ini.
    // Request ganda/tab lain akan gagal di sini SEBELUM gem dipotong.
    const prevTotal = state.total_spins || 0;
    const { data: locked } = await admin.from("diamond_royale_state")
      .update({ total_spins: prevTotal + count, updated_at: new Date().toISOString() })
      .eq("visitor_id", visitorId).eq("total_spins", prevTotal).select("id");
    if (!locked || locked.length === 0) {
      return Response.json({ ok: false, error: "Spin sebelumnya masih diproses. Coba lagi." }, { status: 409, headers: corsHeaders });
    }

    // Potong gem atomik; bila gagal, lepaskan kunci dan jangan beri hadiah.
    const { error: deductErr } = await admin.rpc("add_account_gems", { p_visitor_id: visitorId, p_amount: -cost });
    if (deductErr) {
      await admin.from("diamond_royale_state").update({ total_spins: prevTotal }).eq("visitor_id", visitorId).eq("total_spins", prevTotal + count);
      return Response.json({ ok: false, error: `Gems tidak cukup (butuh ${cost})` }, { status: 400, headers: corsHeaders });
    }

    let pityHard = state.pity_counter || 0;
    let pityRare = state.rare_pity_counter || 0;
    let totalSpins = prevTotal;
    let totalLeg = state.total_legendary || 0;
    const results: any[] = [];
    const rows: any[] = [];

    for (let i = 0; i < count; i++) {
      const { prize, pityBreak } = rollPrize(pityHard, pityRare);
      pityHard = prize.rarity === "legendary" ? 0 : pityHard + 1;
      pityRare = ["rare", "epic", "legendary"].includes(prize.rarity) ? 0 : pityRare + 1;
      totalSpins += 1;
      if (prize.rarity === "legendary") totalLeg += 1;
      rows.push({
        visitor_id: visitorId, spin_type: spinType || "single",
        cost_gems: i === 0 ? cost : 0,
        reward_kind: prize.kind, reward_label: prize.label, reward_value: prize.value,
        rarity: prize.rarity, is_pity_break: pityBreak,
      });
      results.push({ ...prize, pityBreak });
    }

    // Beri hadiah. Jika gagal sebelum hadiah pertama masuk → refund penuh.
    let applied = 0;
    try {
      for (const r of results) { await applyPrize(admin, visitorId, r); applied++; }
    } catch (e) {
      console.error("[diamond-royale] applyPrize gagal", e);
      if (applied === 0) {
        await admin.rpc("add_account_gems", { p_visitor_id: visitorId, p_amount: cost });
        await admin.from("diamond_royale_state").update({ total_spins: prevTotal }).eq("visitor_id", visitorId).eq("total_spins", prevTotal + count);
        return Response.json({ ok: false, error: "Hadiah gagal diproses, Gems dikembalikan" }, { status: 500, headers: corsHeaders });
      }
    }
    const { error: histErr } = await admin.from("diamond_royale_history").insert(rows.slice(0, applied));
    if (histErr) console.error("[diamond-royale] history gagal", histErr);

    await admin.from("diamond_royale_state").update({
      pity_counter: pityHard, rare_pity_counter: pityRare,
      total_spins: totalSpins, total_legendary: totalLeg,
    }).eq("visitor_id", visitorId);

    const { data: gemsAfter } = await admin.rpc("get_account_gems", { p_visitor_id: visitorId });

    const summary = results.map(r => r.label).join(", ");
    await admin.from("notifications").insert({
      visitor_id: visitorId,
      title: `💎 Diamond Royale (${count}x)`,
      message: summary.length > 200 ? summary.slice(0, 200) + "..." : summary,
      type: "diamond_royale",
    });

    return Response.json({
      ok: true, success: true, results,
      gemsAfter: gemsAfter || 0,
      state: { pity_counter: pityHard, rare_pity_counter: pityRare, total_spins: totalSpins, total_legendary: totalLeg },
    }, { headers: corsHeaders });
  } catch (e) {
    return Response.json({ ok: false, error: e instanceof Error ? e.message : "Error" }, { status: 500, headers: corsHeaders });
  }
});
