CREATE OR REPLACE FUNCTION public.store_membership_price(p_buyer uuid, p_plan uuid, p_voucher text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE buyer user_balances; plan store_premium_plans; v discount_vouchers;
 v_code text := upper(trim(coalesce(p_voucher,'')));
 ev bigint; vc bigint := 0; cut bigint; used boolean := false; why text;
BEGIN
 SELECT * INTO buyer FROM user_balances WHERE id=p_buyer;
 SELECT * INTO plan FROM store_premium_plans WHERE id=p_plan AND is_active;
 IF buyer.id IS NULL THEN RETURN jsonb_build_object('ok',false,'code','ACCOUNT_NOT_FOUND'); END IF;
 IF plan.id IS NULL THEN RETURN jsonb_build_object('ok',false,'code','PLAN_UNAVAILABLE'); END IF;
 IF v_code <> '' THEN
  SELECT dv.* INTO v FROM discount_vouchers dv WHERE dv.code = v_code;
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
  'voucher_used',used,'voucher_id',CASE WHEN used THEN v.id END,'voucher_code',CASE WHEN v_code<>'' THEN v_code END,
  'voucher_note',CASE WHEN v_code='' THEN NULL WHEN used THEN 'Voucher dipakai: potongan Rp'||replace(to_char(vc,'FM999G999G999G999'),',','.')||'.'
    ELSE 'Diskon event lebih besar dari voucher, jadi voucher tidak dipakai dan tidak hangus.' END);
END $function$;
REVOKE ALL ON FUNCTION public.store_membership_price(uuid, uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.store_membership_price(uuid, uuid, text) TO service_role;