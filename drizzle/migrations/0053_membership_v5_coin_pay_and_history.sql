
CREATE OR REPLACE FUNCTION public.streak_coin_pay(p_balance_id uuid, p_amount bigint, p_ref text, p_description text)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE u user_balances; old balance_transactions; tx text;
BEGIN
  IF p_amount IS NULL OR p_amount < 0 THEN RAISE EXCEPTION 'INVALID_AMOUNT'; END IF;
  IF p_ref IS NOT NULL AND (length(p_ref) < 8 OR length(p_ref) > 80) THEN RAISE EXCEPTION 'INVALID_REF'; END IF;
  IF p_ref IS NOT NULL THEN PERFORM pg_advisory_xact_lock(hashtextextended('coinpay:' || p_ref, 0)); END IF;
  SELECT * INTO u FROM user_balances WHERE id = p_balance_id FOR UPDATE;
  IF u.id IS NULL THEN RAISE EXCEPTION 'ACCOUNT_NOT_FOUND'; END IF;
  IF p_ref IS NOT NULL THEN
    SELECT * INTO old FROM balance_transactions WHERE purchase_ref = p_ref;
    IF old.id IS NOT NULL THEN
      IF old.visitor_id IS DISTINCT FROM u.visitor_id THEN RAISE EXCEPTION 'REQUEST_CONFLICT'; END IF;
      RETURN jsonb_build_object('ok', true, 'duplicate', true, 'balance', u.balance, 'paid', abs(old.amount), 'trx_id', old.trx_id);
    END IF;
  END IF;
  IF u.balance < p_amount THEN RETURN jsonb_build_object('ok', false, 'code', 'INSUFFICIENT_BALANCE', 'balance', u.balance); END IF;
  UPDATE user_balances SET balance = balance - p_amount, updated_at = now() WHERE id = u.id;
  IF p_amount > 0 THEN
    INSERT INTO balance_transactions(visitor_id, type, amount, description, purchase_ref)
      VALUES (u.visitor_id, 'purchase', p_amount, p_description, p_ref) RETURNING trx_id INTO tx;
  END IF;
  RETURN jsonb_build_object('ok', true, 'duplicate', false, 'balance', u.balance - p_amount, 'paid', p_amount, 'trx_id', tx);
END $function$;
REVOKE ALL ON FUNCTION public.streak_coin_pay(uuid, bigint, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.streak_coin_pay(uuid, bigint, text, text) TO service_role;

CREATE OR REPLACE FUNCTION public.store_membership_state(p_visitor_id text)
 RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE ub uuid:=_store_account_id(p_visitor_id); vid text; today date:=(now() AT TIME ZONE 'Asia/Jakarta')::date;
BEGIN
 SELECT visitor_id INTO vid FROM user_balances WHERE id=ub;
 RETURN jsonb_build_object('info',get_store_plus_info(vid),'storage_bonus_mb',coalesce(store_membership_storage_mb(vid),0),
 'claims',(SELECT coalesce(jsonb_agg(to_jsonb(c)),'[]'::jsonb) FROM(SELECT claim_type,claim_date,reward_summary,created_at FROM store_premium_voucher_claims WHERE user_balance_id=ub OR visitor_id=vid ORDER BY created_at DESC LIMIT 40)c),
 'vouchers',(SELECT coalesce(jsonb_agg(to_jsonb(v)),'[]'::jsonb) FROM(SELECT code,discount_amount,min_purchase,max_uses,used_count,expires_at,source FROM discount_vouchers WHERE user_balance_id=ub OR visitor_id=vid ORDER BY created_at DESC LIMIT 40)v),
 'history',(SELECT coalesce(jsonb_agg(to_jsonb(s)),'[]'::jsonb) FROM(SELECT plan_name,tier,duration_days,price_paid,starts_at,expires_at,is_active,gifted_by_name,recipient_username,trx_id,created_at,quantity,list_price,discount_applied,ended_at,ended_reason FROM store_premium_subscriptions WHERE user_balance_id=ub OR visitor_id=vid ORDER BY created_at DESC LIMIT 40)s),
 'gifts',(SELECT coalesce(jsonb_agg(to_jsonb(s)),'[]'::jsonb) FROM(SELECT plan_name,tier,duration_days,price_paid,expires_at,recipient_username,trx_id,created_at FROM store_premium_subscriptions WHERE buyer_balance_id=ub AND user_balance_id<>ub ORDER BY created_at DESC LIMIT 40)s));
END $function$;
