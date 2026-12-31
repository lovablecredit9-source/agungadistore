
-- 1. Bonus deposit tanpa batas bawaan (0 = tanpa batas; admin boleh mengisi sendiri).
CREATE OR REPLACE FUNCTION public._store_membership_v4_defaults(p_tier text)
 RETURNS jsonb LANGUAGE sql IMMUTABLE SET search_path TO 'public'
AS $function$
  SELECT jsonb_build_object(
    'auto_daily_enabled', true,
    'daily_credits', CASE p_tier WHEN 'plusplus' THEN 500 WHEN 'plus' THEN 100 ELSE 10 END,
    'daily_tickets', CASE WHEN p_tier IN ('plus','plusplus') THEN 1 ELSE 0 END,
    'auto_monthly_enabled', p_tier <> 'premium',
    'm_gems', CASE p_tier WHEN 'plusplus' THEN 50 WHEN 'plus' THEN 20 ELSE 0 END,
    'm_coins', CASE p_tier WHEN 'plusplus' THEN 50000 WHEN 'plus' THEN 10000 ELSE 0 END,
    'm_firepass_tokens', CASE WHEN p_tier IN ('plus','plusplus') THEN 500 ELSE 0 END,
    'firepass_access', p_tier <> 'premium',
    'm_anon_days', CASE WHEN p_tier IN ('plus','plusplus') THEN 30 ELSE 0 END,
    'm_anon_voucher_days', CASE p_tier WHEN 'plusplus' THEN 30 WHEN 'plus' THEN 7 ELSE 0 END,
    'm_protectors', CASE p_tier WHEN 'plusplus' THEN 5 WHEN 'plus' THEN 2 ELSE 0 END,
    'm_skip_quests', CASE p_tier WHEN 'plusplus' THEN 10 WHEN 'plus' THEN 3 ELSE 0 END,
    'm_luck_x8', CASE WHEN p_tier IN ('plus','plusplus') THEN 1 ELSE 0 END,
    'general_discount_pct', CASE p_tier WHEN 'plusplus' THEN 30 WHEN 'plus' THEN 10 ELSE 0 END,
    'topup_gem_pct', CASE p_tier WHEN 'plusplus' THEN 50 WHEN 'plus' THEN 25 ELSE 0 END,
    'topup_coin_pct', CASE p_tier WHEN 'plusplus' THEN 50 WHEN 'plus' THEN 25 ELSE 0 END,
    'deposit_bonus_enabled', p_tier <> 'premium',
    'deposit_bonus_pct', CASE p_tier WHEN 'plusplus' THEN 50 WHEN 'plus' THEN 30 ELSE 0 END,
    'deposit_bonus_max_tx', 0, 'deposit_bonus_max_day', 0, 'deposit_bonus_max_month', 0);
$function$;

-- 2. Riwayat langganan: kapan/kenapa dihentikan, jumlah paket, harga awal dan potongan.
ALTER TABLE public.store_premium_subscriptions
  ADD COLUMN IF NOT EXISTS ended_at timestamptz,
  ADD COLUMN IF NOT EXISTS ended_reason text,
  ADD COLUMN IF NOT EXISTS quantity integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS list_price bigint,
  ADD COLUMN IF NOT EXISTS discount_applied bigint;

ALTER TABLE public.user_balances ADD COLUMN IF NOT EXISTS theme_pref text;

-- 3. Jenis perubahan tier untuk sebuah akun: new | renew | upgrade | downgrade.
CREATE OR REPLACE FUNCTION public._store_membership_change(p_ub uuid, p_tier text)
 RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE vid text; same_exp timestamptz; other_rank int; other_tier text; other_exp timestamptz; new_rank int; k text;
BEGIN
  SELECT visitor_id INTO vid FROM user_balances WHERE id = p_ub;
  new_rank := CASE p_tier WHEN 'plusplus' THEN 3 WHEN 'plus' THEN 2 ELSE 1 END;
  SELECT max(expires_at) INTO same_exp FROM _store_active_subs(vid) WHERE tier = p_tier;
  SELECT tier, CASE tier WHEN 'plusplus' THEN 3 WHEN 'plus' THEN 2 ELSE 1 END, max(expires_at)
    INTO other_tier, other_rank, other_exp FROM _store_active_subs(vid) WHERE tier <> p_tier
    GROUP BY tier ORDER BY 2 DESC LIMIT 1;
  k := CASE WHEN same_exp IS NOT NULL THEN 'renew' WHEN other_tier IS NULL THEN 'new'
            WHEN new_rank > other_rank THEN 'upgrade' ELSE 'downgrade' END;
  RETURN jsonb_build_object('kind', k, 'tier', p_tier, 'same_expires_at', same_exp,
    'previous_tier', CASE WHEN k IN ('upgrade','downgrade') THEN other_tier END,
    'previous_expires_at', CASE WHEN k IN ('upgrade','downgrade') THEN other_exp END,
    'previous_days_left', CASE WHEN k IN ('upgrade','downgrade') THEN greatest(0, ceil(extract(epoch FROM (other_exp - now())) / 86400)::int) END);
END $function$;
REVOKE ALL ON FUNCTION public._store_membership_change(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public._store_membership_change(uuid, text) TO service_role;

-- 4. Harga: jumlah paket (1–12) dikalikan sebelum voucher/event.
DROP FUNCTION IF EXISTS public.store_membership_price(uuid, uuid, text);
CREATE OR REPLACE FUNCTION public.store_membership_price(p_buyer uuid, p_plan uuid, p_voucher text DEFAULT NULL::text, p_qty integer DEFAULT 1)
 RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE buyer user_balances; plan store_premium_plans; v discount_vouchers;
 v_code text := upper(trim(coalesce(p_voucher,'')));
 q int := coalesce(p_qty, 1); base bigint;
 ev bigint; vc bigint := 0; cut bigint; used boolean := false; why text;
BEGIN
 SELECT * INTO buyer FROM user_balances WHERE id=p_buyer;
 SELECT * INTO plan FROM store_premium_plans WHERE id=p_plan AND is_active;
 IF buyer.id IS NULL THEN RETURN jsonb_build_object('ok',false,'code','ACCOUNT_NOT_FOUND'); END IF;
 IF plan.id IS NULL THEN RETURN jsonb_build_object('ok',false,'code','PLAN_UNAVAILABLE'); END IF;
 IF q < 1 OR q > 12 THEN RETURN jsonb_build_object('ok',false,'code','QTY_INVALID'); END IF;
 base := plan.price::bigint * q;
 IF v_code <> '' THEN
  SELECT dv.* INTO v FROM discount_vouchers dv WHERE dv.code = v_code;
  why := CASE
   WHEN v.id IS NULL THEN 'Kode voucher tidak ditemukan. Periksa lagi kodenya atau hapus voucher.'
   WHEN v.source = 'lucky_spin' THEN 'Voucher Lucky Royale hanya bisa dipakai di Lucky Royale, bukan untuk Membership.'
   WHEN v.source LIKE 'plus\_%' THEN 'Voucher ini khusus produk pilihan toko, bukan untuk pembelian Membership.'
   WHEN v.visitor_id IS NULL AND v.user_balance_id IS NULL THEN 'Kode ini hanya berlaku untuk pembelian produk, bukan untuk Membership.'
   WHEN NOT (v.user_balance_id IS NOT DISTINCT FROM buyer.id OR v.visitor_id IS NOT DISTINCT FROM buyer.visitor_id
     OR (v.visitor_id IS NOT NULL AND pin_account_visitor_id(v.visitor_id) IS NOT DISTINCT FROM buyer.visitor_id)) THEN 'Voucher ini bukan milik akun kamu.'
   WHEN NOT v.is_active OR v.used_count >= v.max_uses THEN 'Voucher ini sudah dipakai.'
   WHEN v.expires_at IS NOT NULL AND v.expires_at < now() THEN 'Voucher ini sudah kedaluwarsa.'
   WHEN base < coalesce(v.min_purchase,0) THEN 'Voucher ini berlaku untuk pembelian minimal Rp'||replace(to_char(v.min_purchase,'FM999G999G999G999'),',','.')||'.'
   ELSE NULL END;
  IF why IS NOT NULL THEN RETURN jsonb_build_object('ok',false,'code','VOUCHER_INVALID','reason',why); END IF;
  vc := least(base, greatest(0, v.discount_amount));
 END IF;
 ev := least(base, greatest(0, event_discount_cut(base)));
 IF vc > ev THEN cut := vc; used := true; ELSE cut := ev; END IF;
 RETURN jsonb_build_object('ok',true,'price',base,'unit_price',plan.price,'qty',q,'duration_days',plan.duration_days*q,
  'event_cut',ev,'voucher_cut',vc,'cut',cut,'final',greatest(0,base-cut),
  'voucher_used',used,'voucher_id',CASE WHEN used THEN v.id END,'voucher_code',CASE WHEN v_code<>'' THEN v_code END,
  'voucher_note',CASE WHEN v_code='' THEN NULL WHEN used THEN 'Voucher dipakai: potongan Rp'||replace(to_char(vc,'FM999G999G999G999'),',','.')||'.'
    ELSE 'Diskon event lebih besar dari voucher, jadi voucher tidak dipakai dan tidak hangus.' END);
END $function$;
REVOKE ALL ON FUNCTION public.store_membership_price(uuid, uuid, text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.store_membership_price(uuid, uuid, text, integer) TO service_role;

-- 5. Pembelian atomik: jumlah paket + ganti tier dengan persetujuan.
DROP FUNCTION IF EXISTS public.store_membership_purchase(uuid, uuid, uuid, text, text, bigint);
CREATE OR REPLACE FUNCTION public.store_membership_purchase(p_buyer uuid, p_recipient uuid, p_plan uuid, p_ref text, p_voucher text DEFAULT NULL::text, p_expected bigint DEFAULT NULL::bigint, p_qty integer DEFAULT 1, p_ack boolean DEFAULT false)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE buyer user_balances; recipient user_balances; plan store_premium_plans; dup store_premium_subscriptions; cfg jsonb; q jsonb; ch jsonb; vid uuid;
 amount bigint; cut bigint:=0; base bigint; expiry timestamptz; start_at timestamptz; sid uuid; tx text; gift boolean:=p_buyer<>p_recipient; label text;
 qty int := coalesce(p_qty,1); days int; kind text := 'new'; ended int := 0; verb text;
BEGIN
 IF p_ref IS NULL OR length(p_ref)<8 OR length(p_ref)>80 THEN RAISE EXCEPTION 'INVALID_REF'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(p_buyer::text||p_ref,0));
 PERFORM id FROM user_balances WHERE id IN(p_buyer,p_recipient) ORDER BY id FOR UPDATE;
 SELECT * INTO buyer FROM user_balances WHERE id=p_buyer;
 SELECT * INTO recipient FROM user_balances WHERE id=p_recipient;
 IF buyer.id IS NULL OR recipient.id IS NULL THEN RAISE EXCEPTION 'ACCOUNT_NOT_FOUND'; END IF;
 SELECT * INTO dup FROM store_premium_subscriptions WHERE purchase_ref=p_ref;
 IF dup.id IS NOT NULL THEN
  IF dup.buyer_balance_id IS DISTINCT FROM p_buyer OR dup.user_balance_id IS DISTINCT FROM p_recipient OR dup.plan_id IS DISTINCT FROM p_plan OR dup.quantity IS DISTINCT FROM qty THEN RAISE EXCEPTION 'REQUEST_CONFLICT'; END IF;
  RETURN jsonb_build_object('success',true,'duplicate',true,'tier',dup.tier,'plan_name',dup.plan_name,'expires_at',dup.expires_at,'price_paid',dup.price_paid,'trx_id',dup.trx_id,'gift',gift,'recipient',recipient.username);
 END IF;
 SELECT * INTO plan FROM store_premium_plans WHERE id=p_plan AND is_active;
 IF plan.id IS NULL THEN RAISE EXCEPTION 'PLAN_UNAVAILABLE'; END IF;
 cfg:=get_store_membership_config(plan.tier);
 IF NOT (cfg->>'tier_enabled')::boolean THEN RAISE EXCEPTION 'TIER_DISABLED'; END IF;
 IF gift AND NOT(cfg->>'gift_enabled')::boolean THEN RAISE EXCEPTION 'GIFT_DISABLED'; END IF;
 -- Kunci baris voucher dulu supaya satu voucher tidak terpakai di dua pembayaran bersamaan.
 IF coalesce(trim(p_voucher),'')<>'' THEN PERFORM 1 FROM discount_vouchers WHERE code=upper(trim(p_voucher)) FOR UPDATE; END IF;
 q:=store_membership_price(p_buyer,p_plan,p_voucher,qty);
 IF NOT (q->>'ok')::boolean THEN RAISE EXCEPTION '%', (q->>'code')||CASE WHEN q->>'reason' IS NOT NULL THEN '|'||(q->>'reason') ELSE '' END; END IF;
 cut:=(q->>'cut')::bigint; amount:=(q->>'final')::bigint; base:=(q->>'price')::bigint; vid:=(q->>'voucher_id')::uuid; days:=plan.duration_days*qty;
 IF p_expected IS NOT NULL AND p_expected<>amount THEN RAISE EXCEPTION 'PRICE_CHANGED'; END IF;
 -- Ganti tier hanya untuk akun sendiri dan hanya dengan persetujuan; gift tidak menghentikan tier penerima.
 IF NOT gift THEN
  ch:=_store_membership_change(recipient.id,plan.tier); kind:=ch->>'kind';
  IF kind IN('upgrade','downgrade') AND NOT coalesce(p_ack,false) THEN RAISE EXCEPTION 'TIER_CHANGE_ACK'; END IF;
 END IF;
 IF buyer.balance<amount THEN RAISE EXCEPTION 'INSUFFICIENT_BALANCE'; END IF;
 label:=CASE plan.tier WHEN 'plusplus' THEN 'Membership++' WHEN 'plus' THEN 'Membership+' ELSE 'Membership' END;
 UPDATE user_balances SET balance=balance-amount WHERE id=buyer.id;
 IF vid IS NOT NULL THEN UPDATE discount_vouchers SET used_count=used_count+1,is_active=(used_count+1<max_uses) WHERE id=vid; END IF;
 -- Tier lama dihentikan di transaksi yang sama dengan pembayaran (tidak pernah sebelum pembayaran sukses).
 IF kind IN('upgrade','downgrade') THEN
  UPDATE store_premium_subscriptions s SET is_active=false, ended_at=now(), ended_reason='tier_change:'||plan.tier||':'||p_ref
   WHERE s.id IN (SELECT a.id FROM _store_active_subs(recipient.visitor_id) a WHERE a.tier<>plan.tier);
  GET DIAGNOSTICS ended = ROW_COUNT;
 END IF;
 SELECT max(expires_at) INTO expiry FROM store_premium_subscriptions WHERE user_balance_id=recipient.id AND tier=plan.tier AND is_active AND expires_at>now();
 start_at:=greatest(now(),coalesce(expiry,now())); expiry:=start_at+make_interval(days=>days);
 verb:=CASE WHEN gift THEN 'Gift '||label||' untuk @'||recipient.username WHEN kind='upgrade' THEN 'Upgrade ke '||label WHEN kind='downgrade' THEN 'Downgrade ke '||label WHEN kind='renew' THEN 'Perpanjangan '||label ELSE 'Pembelian '||label END;
 INSERT INTO balance_transactions(visitor_id,type,amount,description,purchase_ref) VALUES(buyer.visitor_id,'purchase',-amount,
  verb||': '||plan.name||CASE WHEN qty>1 THEN ' ×'||qty ELSE '' END||', '||days||' hari, aktif sampai '||to_char(expiry AT TIME ZONE 'Asia/Jakarta','DD Mon YYYY HH24:MI')||' WIB'
   ||CASE WHEN cut>0 THEN ' · harga awal Rp'||replace(to_char(base,'FM999G999G999G999'),',','.')||', potongan Rp'||replace(to_char(cut,'FM999G999G999G999'),',','.') ELSE '' END,p_ref) RETURNING trx_id INTO tx;
 INSERT INTO store_premium_subscriptions(visitor_id,user_balance_id,plan_id,plan_name,duration_days,price_paid,starts_at,expires_at,is_active,tier,gifted_by_balance_id,gifted_by_name,purchase_ref,buyer_balance_id,recipient_username,trx_id,quantity,list_price,discount_applied)
 VALUES(recipient.visitor_id,recipient.id,plan.id,plan.name||CASE WHEN qty>1 THEN ' ×'||qty ELSE '' END,days,amount,start_at,expiry,true,plan.tier,CASE WHEN gift THEN buyer.id END,CASE WHEN gift THEN buyer.username END,p_ref,buyer.id,recipient.username,tx,qty,base,cut) RETURNING id INTO sid;
 PERFORM create_notification(buyer.visitor_id,CASE WHEN gift THEN '🎁 Gift '||label||' terkirim' ELSE label||' aktif' END,plan.name||' aktif sampai '||to_char(expiry AT TIME ZONE 'Asia/Jakarta','DD Mon YYYY')||CASE WHEN gift THEN ' untuk @'||recipient.username ELSE '' END
  ||CASE WHEN kind IN('upgrade','downgrade') THEN '. Tier sebelumnya dihentikan sesuai persetujuanmu.' ELSE '' END,'success',NULL);
 IF gift THEN PERFORM create_notification(recipient.visitor_id,'🎁 Kamu menerima '||label,'@'||buyer.username||' menghadiahkan '||plan.name||'. Masa aktif tier lain tetap utuh.','success',NULL); END IF;
 RETURN jsonb_build_object('success',true,'tier',plan.tier,'gift',gift,'recipient',recipient.username,'plan_name',plan.name,'qty',qty,'duration_days',days,'expires_at',expiry,'starts_at',start_at,'renewal',kind='renew',
  'change',kind,'previous_tier',ch->>'previous_tier','ended_subscriptions',ended,
  'balance_remaining',buyer.balance-amount,'list_price',base,'price_paid',amount,'discount_applied',cut,'voucher_used',vid IS NOT NULL,'trx_id',tx);
END $function$;
REVOKE ALL ON FUNCTION public.store_membership_purchase(uuid, uuid, uuid, text, text, bigint, integer, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.store_membership_purchase(uuid, uuid, uuid, text, text, bigint, integer, boolean) TO service_role;

-- 6. Pratinjau diskon untuk tampilan (angka yang sama dengan yang dipotong server).
CREATE OR REPLACE FUNCTION public.purchase_discount_preview(p_visitor_id text, p_kind text DEFAULT 'general')
 RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$ SELECT public.event_discount_info(coalesce(p_visitor_id,''), CASE WHEN p_kind IN ('gems','coins') THEN p_kind ELSE 'general' END); $function$;
GRANT EXECUTE ON FUNCTION public.purchase_discount_preview(text, text) TO anon, authenticated, service_role;

-- 7. Catatan diskon top-up (hanya server).
CREATE TABLE IF NOT EXISTS public.purchase_discount_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_balance_id uuid,
  visitor_id text NOT NULL,
  kind text NOT NULL,
  item text,
  list_price bigint NOT NULL,
  tier text,
  source text NOT NULL,
  pct integer NOT NULL,
  cut bigint NOT NULL,
  paid bigint NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.purchase_discount_log TO service_role;
ALTER TABLE public.purchase_discount_log ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS purchase_discount_log_account_idx ON public.purchase_discount_log (user_balance_id, created_at DESC);
CREATE INDEX IF NOT EXISTS purchase_discount_log_visitor_idx ON public.purchase_discount_log (visitor_id, created_at DESC);

-- 8. Tema akun ikut terbaca bersama tier.
CREATE OR REPLACE FUNCTION public.get_store_plus_info(p_visitor_id text)
 RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
 SELECT jsonb_build_object('tier',CASE WHEN count(*) FILTER(WHERE ok AND tier='plusplus')>0 THEN 'plusplus' WHEN count(*) FILTER(WHERE ok AND tier='plus')>0 THEN 'plus' WHEN count(*) FILTER(WHERE ok)>0 THEN 'premium' ELSE 'none' END,
 'plus_expires_at',max(expires_at) FILTER(WHERE ok AND tier IN ('plus','plusplus')),
 'premium_expires_at',max(expires_at) FILTER(WHERE ok AND tier='premium'),
 'expires_at',(array_agg(expires_at ORDER BY CASE tier WHEN 'plusplus' THEN 3 WHEN 'plus' THEN 2 ELSE 1 END DESC,expires_at DESC) FILTER(WHERE ok))[1],
 'plus_plan_name',(array_agg(plan_name ORDER BY CASE tier WHEN 'plusplus' THEN 3 WHEN 'plus' THEN 2 ELSE 1 END DESC,expires_at DESC) FILTER(WHERE ok AND tier IN ('plus','plusplus')))[1],
 'effect_off',coalesce((SELECT u.member_effect_off FROM public.user_balances u WHERE u.id=public._store_account_id(p_visitor_id)),false),
 'theme',(SELECT u.theme_pref FROM public.user_balances u WHERE u.id=public._store_account_id(p_visitor_id)),
 'plus_days_left',greatest(0,ceil(extract(epoch FROM(max(expires_at) FILTER(WHERE ok AND tier IN ('plus','plusplus'))-now()))/86400)::int))
 FROM(SELECT s.*,(locked_until IS NULL OR locked_until<=now()) AS ok FROM _store_active_subs(p_visitor_id) s)x;
$function$;
