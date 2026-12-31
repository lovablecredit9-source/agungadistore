// Pembelian membership toko: Premium Toko 👑 dan Membership+ 💎 (untuk diri sendiri atau sebagai hadiah).
// Harga, diskon, penerima dan masa aktif dihitung di server; saldo dipotong atomik setelah PIN benar.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";
import { applyEventDiscount, getEventDiscountPct } from "../_shared/event-discount.ts";
import { paySaldoWithPin, refundSaldo, rupiah } from "../_shared/saldo-pay.ts";
import { extendWindow, giftTargetQuery, tierLabel, type Tier } from "../_shared/store-membership.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: corsHeaders });
const wib = (d: Date) => d.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" });

// deno-lint-ignore no-explicit-any
async function findRecipient(admin: any, raw: unknown) {
  const q = giftTargetQuery(raw);
  if (!q) return null;
  const cols = "id, visitor_id, username, avatar_url";
  if (q.kind === "id") {
    const { data } = await admin.from("user_balances").select(cols).eq("id", q.value).maybeSingle();
    return data ?? null;
  }
  const { data } = await admin.from("user_balances").select(cols).ilike("username", q.value.replace(/[%_\\]/g, (c: string) => `\\${c}`)).limit(2);
  return data?.length === 1 ? data[0] : null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const body = await req.json().catch(() => ({}));
    const visitorId = String(body.visitorId || "").trim();
    const admin = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "", { auth: { autoRefreshToken: false, persistSession: false } });

    // Cari akun penerima hadiah (hanya nama & foto yang ditampilkan untuk konfirmasi).
    if (body.action === "gift_lookup") {
      const r = await findRecipient(admin, body.query);
      if (!r) return reply({ found: false, error: "Akun tidak ditemukan. Periksa lagi username atau ID akunnya." });
      const { data: info } = await admin.rpc("get_store_plus_info", { p_visitor_id: r.visitor_id });
      return reply({ found: true, recipient: { id: r.id, username: r.username, avatar_url: r.avatar_url, tier: info?.tier ?? "none", plus_expires_at: info?.plus_expires_at ?? null } });
    }

    const planId = String(body.planId || "").trim();
    const requestId = String(body.requestId || "").trim().slice(0, 80) || null;
    if (!visitorId || !planId) return reply({ error: "Data tidak lengkap" }, 400);

    const { data: plan } = await admin.from("store_premium_plans").select("*").eq("id", planId).eq("is_active", true).maybeSingle();
    if (!plan) return reply({ error: "Paket tidak ditemukan atau sudah tidak aktif" }, 400);
    const tier: Tier = plan.tier === "plus" ? "plus" : "premium";

    // Pembeli = akun saldo yang sedang login (ID perangkat diterjemahkan ke akunnya).
    const { data: accVid } = await admin.rpc("pin_account_visitor_id", { p_visitor_id: visitorId });
    const { data: buyer } = await admin.from("user_balances").select("id, visitor_id, username").eq("visitor_id", accVid || visitorId).maybeSingle();
    if (!buyer) return reply({ error: "Login akun saldo dulu untuk membeli membership.", needLogin: true });

    // Penerima: diri sendiri, atau akun lain (Gift Membership+).
    let recipient = buyer;
    const isGift = body.giftTo != null && String(body.giftTo).trim() !== "";
    if (isGift) {
      if (tier !== "plus") return reply({ error: "Gift Membership hanya tersedia untuk paket Membership+." }, 400);
      const { data: cfg } = await admin.rpc("get_store_plus_config");
      if (cfg && cfg.gift_enabled === false) return reply({ error: "Gift Membership sedang dinonaktifkan admin." }, 400);
      const r = await findRecipient(admin, body.giftTo);
      if (!r) return reply({ error: "Akun penerima tidak ditemukan." }, 400);
      if (r.id === buyer.id) return reply({ error: "Itu akun kamu sendiri. Pakai tombol Beli Sekarang untuk akun sendiri." }, 400);
      recipient = r;
    }

    // Permintaan yang sama (klik ganda / kirim ulang) tidak diproses dua kali.
    if (requestId) {
      const { data: dup } = await admin.from("store_premium_subscriptions").select("plan_name, expires_at, price_paid, tier").eq("purchase_ref", requestId).maybeSingle();
      if (dup) return reply({ success: true, duplicate: true, plan_name: dup.plan_name, expires_at: dup.expires_at, tier: dup.tier, price_paid: dup.price_paid });
    }

    // Harga dari database. Voucher membership (potongan Rupiah) dan diskon event tidak digabung: yang terbesar dipakai.
    let discount = 0;
    let usedVoucher: { id: string; code: string } | null = null;
    const voucherCode = typeof body.voucherCode === "string" ? body.voucherCode.trim().toUpperCase() : "";
    if (voucherCode) {
      const { data: v } = await admin.from("discount_vouchers")
        .select("id, code, discount_amount, max_uses, used_count, is_active, expires_at, visitor_id, user_balance_id")
        .eq("code", voucherCode).eq("source", "membership_discount").maybeSingle();
      if (!v) return reply({ error: "Kode voucher membership tidak ditemukan" }, 400);
      if (!v.is_active) return reply({ error: "Voucher sudah tidak aktif" }, 400);
      if ((v.used_count ?? 0) >= (v.max_uses ?? 1)) return reply({ error: "Voucher sudah pernah dipakai" }, 400);
      if (v.expires_at && new Date(v.expires_at) < new Date()) return reply({ error: "Voucher sudah hangus" }, 400);
      if (v.visitor_id !== buyer.visitor_id && v.visitor_id !== visitorId && v.user_balance_id !== buyer.id) return reply({ error: "Voucher ini bukan milik akun kamu" }, 400);
      discount = Math.min(plan.price, v.discount_amount ?? 0);
      usedVoucher = { id: v.id, code: v.code };
    }
    const eventPct = await getEventDiscountPct(admin);
    const eventCut = applyEventDiscount(plan.price, eventPct).cut;
    if (eventCut > discount) { discount = eventCut; usedVoucher = null; }
    const finalPrice = Math.max(0, plan.price - discount);

    if (body.quoteOnly) return reply({ quote: true, tier, plan_name: plan.name, price: plan.price, discount, final_price: finalPrice, recipient: isGift ? recipient.username : null });

    const pay = await paySaldoWithPin(admin, { visitorId: buyer.visitor_id, pin: body.pin, amount: finalPrice, balanceId: buyer.id });
    if (!pay.ok) return reply(pay.body, pay.status);
    const fail = async (msg: string, status = 500) => {
      await refundSaldo(admin, pay, buyer.visitor_id, `${tierLabel(tier)} gagal diaktifkan`);
      if (usedVoucher) await admin.from("discount_vouchers").update({ used_count: 0, is_active: true }).eq("id", usedVoucher.id);
      return reply({ error: msg }, status);
    };

    if (usedVoucher) {
      const { data: vUpd } = await admin.from("discount_vouchers").update({ used_count: 1, is_active: false }).eq("id", usedVoucher.id).eq("is_active", true).select("id");
      if (!vUpd?.length) { usedVoucher = null; return await fail("Voucher sudah dipakai. Saldo dikembalikan.", 400); }
    }

    // Perpanjang dari masa aktif terjauh milik penerima pada tingkat yang sama.
    const { data: latest } = await admin.from("store_premium_subscriptions").select("expires_at")
      .eq("is_active", true).eq("tier", tier).gt("expires_at", new Date().toISOString())
      .or(`visitor_id.eq.${recipient.visitor_id},user_balance_id.eq.${recipient.id}`)
      .order("expires_at", { ascending: false }).limit(1).maybeSingle();
    const win = extendWindow(latest?.expires_at ?? null, plan.duration_days);

    const { error: subErr } = await admin.from("store_premium_subscriptions").insert({
      visitor_id: recipient.visitor_id, user_balance_id: recipient.id, plan_id: plan.id, plan_name: plan.name, duration_days: plan.duration_days,
      price_paid: finalPrice, starts_at: win.startsAt, expires_at: win.expiresAt, is_active: true, tier,
      gifted_by_balance_id: isGift ? buyer.id : null, gifted_by_name: isGift ? buyer.username : null, purchase_ref: requestId,
    });
    if (subErr) {
      console.error("store premium insert", subErr.message);
      const dupRef = String(subErr.code) === "23505";
      await refundSaldo(admin, pay, buyer.visitor_id, dupRef ? "permintaan ganda" : `${tierLabel(tier)} gagal diaktifkan`);
      if (usedVoucher && !dupRef) await admin.from("discount_vouchers").update({ used_count: 0, is_active: true }).eq("id", usedVoucher.id);
      if (dupRef) return reply({ success: true, duplicate: true, plan_name: plan.name, tier });
      return reply({ error: "Gagal mengaktifkan membership, saldo dikembalikan" }, 500);
    }

    const expText = wib(new Date(win.expiresAt));
    const note = usedVoucher ? ` (voucher ${usedVoucher.code} -${rupiah(discount)})` : discount > 0 ? ` (diskon event ${eventPct}% -${rupiah(discount)})` : "";
    const what = isGift ? `Gift ${tierLabel(tier)} untuk @${recipient.username}` : `${win.renewal ? "Perpanjangan" : "Pembelian"} ${tierLabel(tier)}`;
    const { data: tx } = await admin.from("balance_transactions").insert({
      visitor_id: buyer.visitor_id, type: "purchase", amount: -finalPrice,
      description: `${what}: ${plan.name}, ${plan.duration_days} hari, aktif sampai ${expText}${note}`,
    }).select("trx_id").maybeSingle();

    const icon = tier === "plus" ? "💎" : "👑";
    await admin.rpc("create_notification", {
      p_visitor_id: buyer.visitor_id, p_title: isGift ? "🎁 Gift Membership+ terkirim" : `${icon} ${tierLabel(tier)} Aktif!`,
      p_message: isGift ? `${plan.name} berhasil kamu hadiahkan ke @${recipient.username}.` : `${plan.name} aktif sampai ${expText}. Buka tab Premium untuk klaim manfaat kamu!`,
      p_type: "success", p_related_id: null,
    });
    if (isGift) {
      await admin.rpc("create_notification", {
        p_visitor_id: recipient.visitor_id, p_title: "🎁 Kamu menerima Membership+",
        p_message: `@${buyer.username} menghadiahkan ${plan.name}. Aktif sampai ${expText}.`, p_type: "success", p_related_id: null,
      });
      const key = `gift:${requestId || tx?.trx_id || crypto.randomUUID()}`;
      const { error: mailErr } = await admin.rpc("txmail_enqueue", {
        p_key: key, p_event: "membership_gift_received", p_audience: "customer", p_visitor: recipient.visitor_id,
        p_payload: { ref: tx?.trx_id ?? null, product: plan.name, description: `${plan.duration_days} hari`, duration: expText, username: buyer.username, status: "Aktif", at: new Date().toISOString() },
      });
      if (mailErr) console.error("gift mail enqueue", mailErr.message);
      else await admin.rpc("txmail_kick");
    }

    return reply({
      success: true, tier, gift: isGift, recipient: isGift ? recipient.username : null, plan_name: plan.name, expires_at: win.expiresAt, renewal: win.renewal,
      balance_remaining: pay.after, price_paid: finalPrice, discount_applied: discount, voucher_used: usedVoucher?.code ?? null, trx_id: tx?.trx_id ?? null,
    });
  } catch (e) {
    console.error("purchase-store-premium", e);
    return reply({ error: "Pembelian gagal diproses. Coba lagi." }, 500);
  }
});
