CREATE OR REPLACE FUNCTION public.store_membership_price(p_buyer uuid, p_plan uuid, p_voucher text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE buyer user_balances; plan store_premium_plans; v discount_vouchers;
 code text := upper(trim(coalesce(p_voucher,'')));
 ev bigint; vc bigint := 0; cut bigint; used boolean := false; why text;
BEGIN
 SELECT * INTO buyer FROM user_balances WHERE id=p_buyer;
 SELECT * INTO plan FROM store_premium_plans WHERE id=p_plan AND is_active;
 IF buyer.id IS NULL THEN RETURN jsonb_build_object('ok',false,'code','ACCOUNT_NOT_FOUND'); END IF;
 IF plan.id IS NULL THEN RETURN jsonb_build_object('ok',false,'code','PLAN_UNAVAILABLE'); END IF;
 IF code <> '' THEN
  SELECT * INTO v FROM discount_vouchers WHERE discount_vouchers.code = code;
  why := CASE
   WHEN v.id IS NULL THEN 'Kode voucher tidak ditemukan. Periksa lagi kodenya atau kosongkan kolom voucher.'
   WHEN v.source = 'lucky_spin' THEN 'Voucher Lucky Royale hanya bisa dipakai di Lucky Royale, bukan untuk Membership.'
   WHEN v.source LIKE 'plus\_%' THEN 'Voucher ini khusus produk pilihan toko, bukan untuk pembelian Membership.'
   WHEN v.visitor_id IS NULL AND v.user_balance_id IS NULL THEN 'Kode ini hanya berlaku untuk pembelian produk, bukan untuk Membership.'
   WHEN NOT (v.user_balance_id IS NOT DISTINCT FROM buyer.id OR v.visitor_id IS NOT DISTINCT FROM buyer.visitor_id
     OR (v.visitor_id IS NOT NULL AND pin_account_visitor_id(v.visitor_id) IS NOT DISTINCT FROM buyer.visitor_id)) THEN 'Voucher ini bukan milik akun kamu.'
   WHEN NOT v.is_active OR v.used_count >= v.max_uses THEN 'Voucher ini sudah dipakai.'
   WHEN v.expires_at IS NOT NULL AND v.expires_at < now() THEN 'Voucher ini sudah kedaluwarsa.'
   WHEN plan.price < coalesce(v.min_purchase,0) THEN 'Voucher ini berlaku untuk pembelian minimal Rp'||replace(to_char(v.min_purchase,'FM999G999G999G999'),',','.')||'.'
   ELSE NULL END;
  IF why IS NOT NULL THEN RETURN jsonb_build_object('ok',false,'code','VOUCHER_INVALID','reason',why); END IF;
  vc := least(plan.price, greatest(0, v.discount_amount));
 END IF;
 ev := least(plan.price, greatest(0, event_discount_cut(plan.price)));
 IF vc > ev THEN cut := vc; used := true; ELSE cut := ev; END IF;
 RETURN jsonb_build_object('ok',true,'price',plan.price,'event_cut',ev,'voucher_cut',vc,'cut',cut,'final',greatest(0,plan.price-cut),
  'voucher_used',used,'voucher_id',CASE WHEN used THEN v.id END,'voucher_code',CASE WHEN code<>'' THEN code END,
  'voucher_note',CASE WHEN code='' THEN NULL WHEN used THEN 'Voucher dipakai: potongan Rp'||replace(to_char(vc,'FM999G999G999G999'),',','.')||'.'
    ELSE 'Diskon event lebih besar dari voucher, jadi voucher tidak dipakai dan tidak hangus.' END);
END $function$;
REVOKE ALL ON FUNCTION public.store_membership_price(uuid, uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.store_membership_price(uuid, uuid, text) TO service_role;

CREATE OR REPLACE FUNCTION public.store_membership_purchase(p_buyer uuid, p_recipient uuid, p_plan uuid, p_ref text, p_voucher text DEFAULT NULL::text, p_expected bigint DEFAULT NULL::bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE buyer user_balances; recipient user_balances; plan store_premium_plans; dup store_premium_subscriptions; cfg jsonb; q jsonb; vid uuid;
 amount bigint; cut bigint:=0; expiry timestamptz; start_at timestamptz; sid uuid; tx text; gift boolean:=p_buyer<>p_recipient; label text;
BEGIN
 IF p_ref IS NULL OR length(p_ref)<8 OR length(p_ref)>80 THEN RAISE EXCEPTION 'INVALID_REF'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(p_buyer::text||p_ref,0));
 PERFORM id FROM user_balances WHERE id IN(p_buyer,p_recipient) ORDER BY id FOR UPDATE;
 SELECT * INTO buyer FROM user_balances WHERE id=p_buyer;
 SELECT * INTO recipient FROM user_balances WHERE id=p_recipient;
 IF buyer.id IS NULL OR recipient.id IS NULL THEN RAISE EXCEPTION 'ACCOUNT_NOT_FOUND'; END IF;
 SELECT * INTO dup FROM store_premium_subscriptions WHERE purchase_ref=p_ref;
 IF dup.id IS NOT NULL THEN
  IF dup.buyer_balance_id IS DISTINCT FROM p_buyer OR dup.user_balance_id IS DISTINCT FROM p_recipient OR dup.plan_id IS DISTINCT FROM p_plan THEN RAISE EXCEPTION 'REQUEST_CONFLICT'; END IF;
  RETURN jsonb_build_object('success',true,'duplicate',true,'tier',dup.tier,'plan_name',dup.plan_name,'expires_at',dup.expires_at,'price_paid',dup.price_paid,'trx_id',dup.trx_id);
 END IF;
 SELECT * INTO plan FROM store_premium_plans WHERE id=p_plan AND is_active;
 IF plan.id IS NULL THEN RAISE EXCEPTION 'PLAN_UNAVAILABLE'; END IF;
 cfg:=get_store_membership_config(plan.tier);
 IF NOT (cfg->>'tier_enabled')::boolean THEN RAISE EXCEPTION 'TIER_DISABLED'; END IF;
 IF gift AND NOT(cfg->>'gift_enabled')::boolean THEN RAISE EXCEPTION 'GIFT_DISABLED'; END IF;
 -- Kunci baris voucher dulu supaya satu voucher tidak terpakai di dua pembayaran bersamaan.
 IF coalesce(trim(p_voucher),'')<>'' THEN PERFORM 1 FROM discount_vouchers WHERE code=upper(trim(p_voucher)) FOR UPDATE; END IF;
 q:=store_membership_price(p_buyer,p_plan,p_voucher);
 IF NOT (q->>'ok')::boolean THEN RAISE EXCEPTION '%', (q->>'code')||CASE WHEN q->>'reason' IS NOT NULL THEN '|'||(q->>'reason') ELSE '' END; END IF;
 cut:=(q->>'cut')::bigint; amount:=(q->>'final')::bigint; vid:=(q->>'voucher_id')::uuid;
 IF p_expected IS NOT NULL AND p_expected<>amount THEN RAISE EXCEPTION 'PRICE_CHANGED'; END IF;
 IF buyer.balance<amount THEN RAISE EXCEPTION 'INSUFFICIENT_BALANCE'; END IF;
 SELECT max(expires_at) INTO expiry FROM store_premium_subscriptions WHERE user_balance_id=recipient.id AND tier=plan.tier AND is_active AND expires_at>now();
 start_at:=greatest(now(),coalesce(expiry,now())); expiry:=start_at+make_interval(days=>plan.duration_days);
 label:=CASE plan.tier WHEN 'plusplus' THEN 'Membership++' WHEN 'plus' THEN 'Membership+' ELSE 'Membership' END;
 UPDATE user_balances SET balance=balance-amount WHERE id=buyer.id;
 IF vid IS NOT NULL THEN UPDATE discount_vouchers SET used_count=used_count+1,is_active=(used_count+1<max_uses) WHERE id=vid; END IF;
 INSERT INTO balance_transactions(visitor_id,type,amount,description,purchase_ref) VALUES(buyer.visitor_id,'purchase',-amount,
  CASE WHEN gift THEN 'Gift '||label||' untuk @'||recipient.username ELSE CASE WHEN start_at>now() THEN 'Perpanjangan ' ELSE 'Pembelian ' END||label END||': '||plan.name||', '||plan.duration_days||' hari, aktif sampai '||to_char(expiry AT TIME ZONE 'Asia/Jakarta','DD Mon YYYY HH24:MI')||' WIB',p_ref) RETURNING trx_id INTO tx;
 INSERT INTO store_premium_subscriptions(visitor_id,user_balance_id,plan_id,plan_name,duration_days,price_paid,starts_at,expires_at,is_active,tier,gifted_by_balance_id,gifted_by_name,purchase_ref,buyer_balance_id,recipient_username,trx_id)
 VALUES(recipient.visitor_id,recipient.id,plan.id,plan.name,plan.duration_days,amount,start_at,expiry,true,plan.tier,CASE WHEN gift THEN buyer.id END,CASE WHEN gift THEN buyer.username END,p_ref,buyer.id,recipient.username,tx) RETURNING id INTO sid;
 PERFORM create_notification(buyer.visitor_id,CASE WHEN gift THEN '🎁 Gift '||label||' terkirim' ELSE label||' aktif' END,plan.name||' aktif sampai '||to_char(expiry AT TIME ZONE 'Asia/Jakarta','DD Mon YYYY')||CASE WHEN gift THEN ' untuk @'||recipient.username ELSE '' END,'success',NULL);
 IF gift THEN PERFORM create_notification(recipient.visitor_id,'🎁 Kamu menerima '||label,'@'||buyer.username||' menghadiahkan '||plan.name||'. Masa aktif tier lain tetap utuh.','success',NULL); END IF;
 RETURN jsonb_build_object('success',true,'tier',plan.tier,'gift',gift,'recipient',recipient.username,'plan_name',plan.name,'expires_at',expiry,'starts_at',start_at,'renewal',start_at>now(),'balance_remaining',buyer.balance-amount,'price_paid',amount,'discount_applied',cut,'voucher_used',vid IS NOT NULL,'trx_id',tx);
END $function$;
REVOKE ALL ON FUNCTION public.store_membership_purchase(uuid, uuid, uuid, text, text, bigint) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.store_membership_price(uuid, uuid, text), public.store_membership_purchase(uuid, uuid, uuid, text, text, bigint) TO service_role;