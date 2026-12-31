// Three store tiers, canonical wallet identity, and atomic purchase/claim RPCs.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";
import { z } from "npm:zod@3.25.76";
import { resolveWalletIdentity } from "../_shared/wallet-identity.ts";
import { accountPinVisitorId, verifyAccountPin } from "../_shared/pin.ts";
import { extendWindow, themeAllowed, tierLabel, type Tier } from "../_shared/store-membership.ts";
const corsHeaders = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: corsHeaders });
const schema = z.object({
  action: z.enum(["purchase", "gift_lookup", "state", "claim", "gift_extra", "set_effect", "set_theme", "event_state", "event_claim"]).default("purchase"),
  quantity_plan: z.number().int().min(1).max(12).optional(), ack: z.boolean().optional(), theme: z.string().max(16).optional(),
  effectOff: z.boolean().optional(), eventKind: z.enum(["voucher", "storage", "free_plus"]).optional(),
  visitorId: z.string().max(128).optional(), planId: z.string().uuid().optional(), query: z.string().max(64).optional(),
  giftUsername: z.string().min(3).max(64).optional(), confirmedRecipientId: z.string().uuid().optional(),
  requestId: z.string().min(8).max(80).optional(), pin: z.string().max(6).optional(),
  quoteOnly: z.boolean().optional(), voucherCode: z.string().max(64).optional(), expectedPrice: z.number().int().nonnegative().optional(),
  kind: z.enum(["daily", "weekly", "monthly", "vouchers", "giftbox"]).optional(),
  giftKind: z.enum(["credits", "gems", "voucher", "storage", "ticket"]).optional(), quantity: z.number().int().min(1).max(10000).optional(), itemCode: z.string().max(128).optional(),
});
const errors: Record<string, string> = {
  PLAN_UNAVAILABLE: "Paket sudah tidak tersedia.", TIER_DISABLED: "Tier sedang dinonaktifkan admin.", GIFT_DISABLED: "Gift sedang dinonaktifkan admin.",
  VOUCHER_INVALID: "Voucher tidak berlaku untuk pembelian ini.", INSUFFICIENT_BALANCE: "Saldo tidak cukup untuk membeli paket ini.", PRICE_CHANGED: "Harga paket telah berubah. Periksa harga lalu konfirmasi ulang.",
  INSUFFICIENT_GIFT: "Jumlah hadiah yang dimiliki tidak cukup.", INSUFFICIENT_GEMS: "Gems yang dimiliki tidak cukup.", GIFT_ITEM_INVALID: "Item hadiah tidak ada, sudah digunakan, atau kedaluwarsa.", RECIPIENT_MEMBERSHIP_REQUIRED: "Penerima harus memiliki Membership+ aktif untuk voucher ini.",
  TIER_CHANGE_ACK: "Baca peringatan perubahan tier dan centang persetujuannya dulu.", QTY_INVALID: "Jumlah paket harus 1 sampai 12.",
  REQUEST_CONFLICT: "Permintaan ini sudah dipakai untuk transaksi berbeda.", BENEFIT_DISABLED: "Manfaat sedang dinonaktifkan admin.", REWARD_NOT_CONFIGURED: "Hadiah belum diatur admin.", ACCOUNT_NOT_FOUND: "Akun saldo tidak ditemukan.",
};
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const parsed = schema.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) return reply({ error: "Data permintaan tidak valid", details: parsed.error.flatten() }, 400);
    const body = parsed.data;
    const admin = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "", { auth: { autoRefreshToken: false, persistSession: false } });
    const account = await accountPinVisitorId(admin, body.visitorId || "");
    let identity = await resolveWalletIdentity(req, admin, account);
    // Membaca hak membership tidak bergantung pada sesi login: tier, masa aktif dan bonus tetap terbaca dari akun saldo.
    // Tanpa sesi, data pribadi (kode voucher, hadiah, catatan diskon) tidak dikirim, dan pembelian/klaim tetap ditolak.
    let limited: string | null = null;
    if (!identity.ok && body.action === "state" && account) {
      const { data: w } = await admin.from("user_balances").select("id,visitor_id").eq("visitor_id", account).maybeSingle();
      if (w) { console.warn("membership state without session", w.id, identity.code); limited = identity.code; identity = { ok: true, via: "legacy", walletId: w.id, visitorId: w.visitor_id }; }
    }
    if (!identity.ok) return reply({ error: identity.error, needLogin: true, code: identity.code }, identity.status);
    const { data: buyer } = await admin.from("user_balances").select("id,visitor_id,username,balance").eq("id", identity.walletId).single();
    if (!buyer) return reply({ error: "Login akun saldo dulu.", needLogin: true }, 401);
    const lookup = async (name: string) => {
      const username = name.trim().replace(/^@/, "");
      if (username.length < 3) return null;
      const { data } = await admin.from("user_balances").select("id,visitor_id,username,avatar_url").ilike("username", username.replace(/[%_\\]/g, (c: string) => `\\${c}`)).limit(2);
      return data?.length === 1 ? data[0] : null;
    };
    if (body.action === "gift_lookup") {
      const r = await lookup(body.query || "");
      if (!r || r.id === buyer.id) return reply({ found: false, error: r ? "Itu akun kamu sendiri." : "Username akun saldo tidak ditemukan." });
      const { data: info } = await admin.rpc("get_store_plus_info", { p_visitor_id: r.visitor_id });
      return reply({ found: true, recipient: { id: r.id, username: r.username, avatar_url: r.avatar_url, tier: info?.tier || "none", expires_at: info?.plus_expires_at || info?.premium_expires_at || null } });
    }
    if (body.action === "set_effect") {
      const { error } = await admin.from("user_balances").update({ member_effect_off: body.effectOff === true }).eq("id", buyer.id);
      if (error) throw error;
      return reply({ ok: true, effect_off: body.effectOff === true });
    }
    if (body.action === "set_theme") {
      const theme = body.theme || "";
      const { data: info } = await admin.rpc("get_store_plus_info", { p_visitor_id: buyer.visitor_id });
      if (!themeAllowed(theme, info?.tier)) return reply({ error: "Tema ini khusus Membership yang sesuai.", locked: true }, 403);
      const { error } = await admin.from("user_balances").update({ theme_pref: theme }).eq("id", buyer.id);
      if (error) throw error;
      return reply({ ok: true, theme });
    }
    if (body.action === "event_state" || body.action === "event_claim") {
      let claim: unknown = null;
      if (body.action === "event_claim") {
        if (!body.eventKind) return reply({ error: "Pilih hadiah event" }, 400);
        const { data, error } = await admin.rpc("new_year_claim", { p_ub: buyer.id, p_kind: body.eventKind });
        if (error) throw error;
        claim = data;
        if (data?.ok) { try { await admin.rpc("txmail_kick"); } catch (_) { /* email dikirim pada antrean berikutnya */ } }
      } else {
        // Voucher Tahun Baru diberikan otomatis sekali per akun (termasuk akun yang baru daftar hari itu).
        try { await admin.rpc("new_year_claim", { p_ub: buyer.id, p_kind: "voucher" }); } catch (_) { /* dicoba lagi saat halaman dibuka */ }
      }
      const { data: st, error: stErr } = await admin.rpc("new_year_state", { p_ub: buyer.id });
      if (stErr) throw stErr;
      const { data: info } = await admin.rpc("get_store_plus_info", { p_visitor_id: buyer.visitor_id });
      return reply({ ...st, tier: info?.tier || "none", claim });
    }
    if (body.action === "state") {
      // Pemulihan: bila jadwal otomatis terlewat, bonus hari/periode ini diberikan di sini (tetap sekali saja).
      try { await admin.rpc("store_membership_grant", { p_ub: buyer.id }); } catch (_) { /* jadwal per jam akan mencoba lagi */ }
      const { data, error } = await admin.rpc("store_membership_state", { p_visitor_id: buyer.visitor_id });
      if (error) throw error;
      const { data: v4 } = await admin.rpc("store_membership_extras", { p_ub: buyer.id });
      if (limited) return reply({ ...data, vouchers: [], gifts: [], extra_gifts: [], storage_items: [], discounts: [], v4: v4 ? { ...v4, anon_vouchers: [] } : null, session: false, session_code: limited });
      const { data: discounts } = await admin.from("purchase_discount_log").select("kind,item,list_price,tier,source,pct,cut,paid,created_at").eq("user_balance_id", buyer.id).order("created_at", { ascending: false }).limit(40);
      const { data: extras } = await admin.from("store_member_gifts").select("trx_id,recipient_username,kind,quantity,created_at,status").eq("buyer_id",buyer.id).order("created_at",{ ascending:false }).limit(40);
      const { data: storage } = await admin.from("user_music_storage").select("voucher_code,storage_mb,expires_at").eq("visitor_id",buyer.visitor_id).order("redeemed_at",{ ascending:false }).limit(40);
      return reply({ ...data, extra_gifts: extras || [], storage_items: storage || [], discounts: discounts || [], v4: v4 || null, session: true });
    }
    if (body.action === "gift_extra") {
      const { data: banned } = await admin.rpc("is_account_banned", { p_visitor_id: buyer.visitor_id });
      if (banned) return reply({error:"Akun diblokir. Gift tidak diizinkan."},403);
      if (!body.giftUsername || !body.confirmedRecipientId || !body.giftKind || !body.quantity || !body.requestId) return reply({error:"Lengkapi hadiah dan penerima."},400);
      const r = await lookup(body.giftUsername);
      if (!r || r.id === buyer.id || r.id !== body.confirmedRecipientId) return reply({error:"Cari dan konfirmasi username penerima lagi."},400);
      if (!body.pin) return reply({needPin:true,error:"Masukkan PIN pengirim hadiah."});
      const pinErr = await verifyAccountPin(admin,buyer.visitor_id,body.pin);
      if (pinErr) return reply({needPin:true,pinMissing:pinErr.startsWith("PIN belum"),pinError:true,error:pinErr});
      const { data,error } = await admin.rpc("store_member_send_gift",{p_buyer:buyer.id,p_recipient:r.id,p_kind:body.giftKind,p_quantity:body.quantity,p_code:body.itemCode || null,p_ref:body.requestId});
      if (error) throw error;
      return reply(data);
    }
    if (["purchase", "gift_extra"].includes(body.action)) {
      const { data: banned } = await admin.rpc("is_account_banned", { p_visitor_id: buyer.visitor_id });
      if (banned) return reply({error:"Akun diblokir. Pembelian dan gift tidak diizinkan."},403);
    }
    if (body.action === "claim") {
      if (!body.kind) return reply({ error: "Pilih manfaat" }, 400);
      const { data, error } = await admin.rpc("store_membership_claim", { p_visitor_id: buyer.visitor_id, p_kind: body.kind });
      if (error) throw error;
      return reply(data);
    }
    if (!body.planId) return reply({ error: "Pilih paket membership" }, 400);
    const { data: plan } = await admin.from("store_premium_plans").select("*").eq("id", body.planId).eq("is_active", true).maybeSingle();
    if (!plan) return reply({ error: errors.PLAN_UNAVAILABLE }, 400);
    const tier = plan.tier as Tier;
    const { data: cfg } = await admin.rpc("get_store_membership_config", { p_tier: tier });
    if (!cfg?.tier_enabled) return reply({ error: errors.TIER_DISABLED }, 400);
    let recipient = buyer;
    if (body.giftUsername) {
      if (!cfg.gift_enabled) return reply({ error: errors.GIFT_DISABLED }, 400);
      const r = await lookup(body.giftUsername);
      if (!r || r.id === buyer.id || r.id !== body.confirmedRecipientId) return reply({ error: "Penerima berubah atau tidak valid. Cari dan konfirmasi username lagi." }, 400);
      recipient = r;
    }
    const qty = body.quantity_plan ?? 1;
    if (body.quoteOnly) {
      // Harga dan voucher dihitung oleh aturan yang sama dengan saat membayar (store_membership_price).
      const { data: price, error: priceErr } = await admin.rpc("store_membership_price", { p_buyer: buyer.id, p_plan: plan.id, p_voucher: body.voucherCode?.trim() || null, p_qty: qty });
      if (priceErr) throw priceErr;
      if (!price?.ok) return reply({ error: price?.reason || errors[price?.code] || errors.VOUCHER_INVALID, voucherError: price?.code === "VOUCHER_INVALID" }, 400);
      // Jenis pembelian (baru / perpanjangan / upgrade / downgrade) dihitung fungsi yang sama dengan saat membayar.
      const { data: change, error: chErr } = await admin.rpc("_store_membership_change", { p_ub: recipient.id, p_tier: tier });
      if (chErr) throw chErr;
      const gift = recipient.id !== buyer.id;
      const kind = gift ? (change?.same_expires_at ? "renew" : "new") : change?.kind || "new";
      const days = plan.duration_days * qty;
      const win = extendWindow(change?.same_expires_at || null, days);
      return reply({ quote: true, tier, plan_name: plan.name, unit_price: plan.price, quantity: qty, duration_days: days, price: price.price, final_price: price.final, discount: price.cut,
        voucher_used: price.voucher_used === true, voucher_note: price.voucher_note || null, expires_at: win.expiresAt, renewal: win.renewal, recipient: recipient.username,
        change: kind, current_expires_at: change?.same_expires_at || null,
        previous_tier: gift ? null : change?.previous_tier || null, previous_expires_at: gift ? null : change?.previous_expires_at || null, previous_days_left: gift ? null : change?.previous_days_left ?? null,
        balance: Number(buyer.balance), enough: Number(buyer.balance) >= Number(price.final) });
    }
    if (!body.pin) return reply({ needPin: true, error: "Masukkan PIN pembeli untuk membayar." });
    const pinErr = await verifyAccountPin(admin, buyer.visitor_id, body.pin);
    if (pinErr) { console.warn("membership purchase rejected", buyer.id, pinErr); return reply({ needPin: true, pinMissing: pinErr.startsWith("PIN belum"), pinError: true, error: pinErr }); }
    if (!body.requestId) return reply({ error: "Konfirmasi pembelian ulang untuk mendapatkan nomor transaksi." }, 400);
    const { data, error } = await admin.rpc("store_membership_purchase", { p_buyer: buyer.id, p_recipient: recipient.id, p_plan: plan.id, p_ref: body.requestId, p_voucher: body.voucherCode?.trim() || null, p_expected: body.expectedPrice ?? null, p_qty: qty, p_ack: body.ack === true });
    if (error) throw error;
    try { await admin.rpc("store_membership_grant", { p_ub: recipient.id }); } catch (_) { /* jadwal per jam akan memberikannya */ }
    return reply({ ...data, label: tierLabel(tier) });
  } catch (e) {
    const msg = String((e as { message?: string })?.message || "");
    const known = Object.keys(errors).find((k) => msg.includes(k));
    // Alasan penolakan voucher dikirim database sebagai "VOUCHER_INVALID|alasan".
    const reason = known === "VOUCHER_INVALID" ? msg.split("VOUCHER_INVALID|")[1]?.trim() : "";
    console.error("purchase-store-premium", known || msg);
    return reply({ error: reason || (known ? errors[known] : "Permintaan gagal diproses. Saldo dan hak membership tidak berubah."), voucherError: known === "VOUCHER_INVALID", code: known || "server_error" }, known ? 400 : 500);
  }
});
