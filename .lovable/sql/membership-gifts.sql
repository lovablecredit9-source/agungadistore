CREATE TABLE public.store_member_gifts(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), trx_id text NOT NULL DEFAULT ('G'||lpad((floor(random()*100000000))::text,8,'0')),
 buyer_id uuid NOT NULL REFERENCES user_balances(id), recipient_id uuid NOT NULL REFERENCES user_balances(id), recipient_username text NOT NULL,
 kind text NOT NULL CHECK(kind IN('credits','gems','voucher','storage','ticket')), quantity int NOT NULL CHECK(quantity>0), item_code text,
 request_ref text NOT NULL, status text NOT NULL DEFAULT 'sent', created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(buyer_id,request_ref));
GRANT ALL ON store_member_gifts TO service_role;
GRANT SELECT ON store_member_gifts TO authenticated;
ALTER TABLE store_member_gifts ENABLE ROW LEVEL SECURITY;
CREATE POLICY store_member_gifts_admin ON store_member_gifts FOR SELECT TO authenticated USING(is_admin_user());
CREATE INDEX store_member_gifts_recipient_idx ON store_member_gifts(recipient_id,created_at DESC);

CREATE OR REPLACE FUNCTION store_member_send_gift(p_buyer uuid,p_recipient uuid,p_kind text,p_quantity int,p_code text,p_ref text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE b user_balances; r user_balances; cfg jsonb; prior store_member_gifts; v discount_vouchers; s user_music_storage; row record; left_qty int:=p_quantity; have int; tx text; t text;
BEGIN
 IF p_buyer=p_recipient OR p_quantity NOT BETWEEN 1 AND 10000 OR length(p_ref) NOT BETWEEN 8 AND 80 OR p_kind NOT IN('credits','gems','voucher','storage','ticket') THEN RAISE EXCEPTION 'INVALID_GIFT'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(p_buyer::text||p_ref,0));
 PERFORM id FROM user_balances WHERE id IN(p_buyer,p_recipient) ORDER BY id FOR UPDATE;
 SELECT * INTO b FROM user_balances WHERE id=p_buyer; SELECT * INTO r FROM user_balances WHERE id=p_recipient;
 IF b.id IS NULL OR r.id IS NULL THEN RAISE EXCEPTION 'ACCOUNT_NOT_FOUND'; END IF;
 SELECT * INTO prior FROM store_member_gifts WHERE buyer_id=p_buyer AND request_ref=p_ref;
 IF prior.id IS NOT NULL THEN
  IF prior.recipient_id<>p_recipient OR prior.kind<>p_kind OR prior.quantity<>p_quantity OR prior.item_code IS DISTINCT FROM p_code THEN RAISE EXCEPTION 'REQUEST_CONFLICT'; END IF;
  RETURN jsonb_build_object('success',true,'duplicate',true,'trx_id',prior.trx_id);
 END IF;
 t:=get_store_plus_info(b.visitor_id)->>'tier'; cfg:=get_store_membership_config(CASE WHEN t='none' THEN 'premium' ELSE t END);
 IF NOT coalesce((cfg->>('gift_'||CASE p_kind WHEN 'ticket' THEN 'ticket' ELSE p_kind END||'_enabled'))::boolean,false) THEN RAISE EXCEPTION 'GIFT_DISABLED'; END IF;
 IF p_kind='credits' THEN
  PERFORM id FROM user_game_credits WHERE visitor_id=ANY(pin_linked_visitor_ids(b.visitor_id)) ORDER BY id FOR UPDATE;
  SELECT coalesce(sum(credits),0)::int INTO have FROM user_game_credits WHERE visitor_id=ANY(pin_linked_visitor_ids(b.visitor_id));
  IF have<p_quantity THEN RAISE EXCEPTION 'INSUFFICIENT_GIFT'; END IF;
  FOR row IN SELECT id,credits FROM user_game_credits WHERE visitor_id=ANY(pin_linked_visitor_ids(b.visitor_id)) AND credits>0 ORDER BY id LOOP
   UPDATE user_game_credits SET credits=credits-least(row.credits,left_qty) WHERE id=row.id; left_qty:=left_qty-least(row.credits,left_qty); EXIT WHEN left_qty=0;
  END LOOP;
  PERFORM add_account_credits(r.visitor_id,p_quantity);
 ELSIF p_kind='gems' THEN
  PERFORM add_account_gems(b.visitor_id,-p_quantity); PERFORM add_account_gems(r.visitor_id,p_quantity);
  INSERT INTO gem_transactions(visitor_id,amount,type,description,reference_id) VALUES(b.visitor_id,-p_quantity,'spend','Gift Gems ke @'||r.username,p_ref),(r.visitor_id,p_quantity,'earn','Gift Gems dari @'||b.username,p_ref);
 ELSIF p_kind='voucher' THEN
  IF p_quantity!=1 THEN RAISE EXCEPTION 'INVALID_GIFT'; END IF;
  SELECT * INTO v FROM discount_vouchers WHERE code=p_code AND (user_balance_id=b.id OR visitor_id=b.visitor_id) FOR UPDATE;
  IF v.id IS NULL OR NOT v.is_active OR v.used_count>=v.max_uses OR v.expires_at<now() THEN RAISE EXCEPTION 'GIFT_ITEM_INVALID'; END IF;
  IF v.source LIKE 'plus_%' AND NOT is_store_plus(r.visitor_id) THEN RAISE EXCEPTION 'RECIPIENT_MEMBERSHIP_REQUIRED'; END IF;
  UPDATE discount_vouchers SET user_balance_id=r.id,visitor_id=r.visitor_id WHERE id=v.id;
 ELSIF p_kind='storage' THEN
  IF p_quantity!=1 THEN RAISE EXCEPTION 'INVALID_GIFT'; END IF;
  SELECT * INTO s FROM user_music_storage WHERE voucher_code=p_code AND visitor_id=b.visitor_id AND (expires_at IS NULL OR expires_at>now()) FOR UPDATE;
  IF s.id IS NULL THEN RAISE EXCEPTION 'GIFT_ITEM_INVALID'; END IF;
  UPDATE user_music_storage SET visitor_id=r.visitor_id WHERE id=s.id;
 ELSE
  UPDATE lucky_draw_tickets SET ticket_count=ticket_count-p_quantity WHERE visitor_id=b.visitor_id AND ticket_count>=p_quantity;
  IF NOT FOUND THEN RAISE EXCEPTION 'INSUFFICIENT_GIFT'; END IF;
  INSERT INTO lucky_draw_tickets(visitor_id,ticket_count) VALUES(r.visitor_id,p_quantity) ON CONFLICT(visitor_id) DO UPDATE SET ticket_count=lucky_draw_tickets.ticket_count+excluded.ticket_count;
 END IF;
 INSERT INTO store_member_gifts(buyer_id,recipient_id,recipient_username,kind,quantity,item_code,request_ref) VALUES(b.id,r.id,r.username,p_kind,p_quantity,p_code,p_ref) RETURNING trx_id INTO tx;
 PERFORM create_notification(b.visitor_id,'🎁 Gift terkirim',p_quantity||' '||p_kind||' ke @'||r.username||' · #'||tx,'success',NULL);
 PERFORM create_notification(r.visitor_id,'🎁 Gift diterima',p_quantity||' '||p_kind||' dari @'||b.username||' · #'||tx,'success',NULL);
 RETURN jsonb_build_object('success',true,'trx_id',tx,'recipient',r.username,'kind',p_kind,'quantity',p_quantity);
END $$;
REVOKE ALL ON FUNCTION store_member_send_gift(uuid,uuid,text,int,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION store_member_send_gift(uuid,uuid,text,int,text,text) TO service_role;
CREATE OR REPLACE FUNCTION store_member_gift_mail() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE b text; r text;
BEGIN
 SELECT visitor_id INTO b FROM user_balances WHERE id=NEW.buyer_id; SELECT visitor_id INTO r FROM user_balances WHERE id=NEW.recipient_id;
 PERFORM txmail_enqueue('extragift:'||NEW.id||':buyer','membership_benefit','customer',b,jsonb_build_object('ref',NEW.trx_id,'product','Gift terkirim','description',NEW.quantity||' '||NEW.kind||' untuk @'||NEW.recipient_username,'status','Terkirim','at',now()));
 PERFORM txmail_enqueue('extragift:'||NEW.id||':recipient','membership_benefit','customer',r,jsonb_build_object('ref',NEW.trx_id,'product','Gift diterima','description',NEW.quantity||' '||NEW.kind,'status','Diterima','at',now()));
 RETURN NEW;
END $$;
CREATE TRIGGER store_member_gift_email AFTER INSERT ON store_member_gifts FOR EACH ROW EXECUTE FUNCTION store_member_gift_mail();
REVOKE ALL ON FUNCTION store_member_gift_mail() FROM PUBLIC,anon,authenticated;

CREATE OR REPLACE FUNCTION get_store_membership_config(p_tier text) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE c jsonb; base jsonb := get_store_premium_benefits(); overrides jsonb;
BEGIN
 IF p_tier NOT IN ('premium','plus','plusplus') THEN RAISE EXCEPTION 'INVALID_TIER'; END IF;
 IF p_tier='premium' THEN
  c:=jsonb_build_object('daily_enabled',base->'voucher_enabled','daily_amount',base->'voucher_amount','daily_min_purchase',0,
   'discount_enabled',base->'member_discount_enabled','discount_pct',base->'member_discount_pct','discount_max',10000,'discount_min_purchase',0,'discount_stack_voucher',false,
   'flash_early_minutes',CASE WHEN (base->>'flash_early_enabled')::boolean THEN (base->>'flash_early_minutes')::int ELSE 0 END,
   'chat_priority',base->'chat_priority','weekly_enabled',base->'weekly_game_enabled','weekly_credits',base->'weekly_game_credits',
   'monthly_enabled',base->'monthly_reward_enabled','monthly_credits',base->'monthly_reward_credits','monthly_gems',base->'monthly_reward_gems','monthly_coins',0,
   'vouchers_enabled',false,'voucher_count',0,'voucher_amount',2000,'voucher_min_purchase',0,'voucher_valid_days',30,
   'giftbox_enabled',true,'giftbox_credits',5,'giftbox_gems',10,'giftbox_coins',0,'giftbox_storage_mb',0,'giftbox_voucher_amount',0);
 ELSIF p_tier='plus' THEN
  c:=get_store_plus_config() || jsonb_build_object('daily_enabled',true,'daily_amount',5000,'daily_min_purchase',0,'monthly_coins',0,'giftbox_coins',0);
 ELSE
  c:=get_store_plus_config() || jsonb_build_object('daily_enabled',true,'daily_amount',7500,'daily_min_purchase',0,
   'discount_pct',12,'discount_max',25000,'flash_early_minutes',120,'weekly_credits',30,'monthly_gems',300,'monthly_credits',0,'monthly_coins',0,
   'voucher_count',6,'voucher_amount',7500,'giftbox_credits',60,'giftbox_gems',200,'giftbox_coins',0,'giftbox_storage_mb',0,'giftbox_voucher_amount',7500);
 END IF;
 SELECT setting_value::jsonb INTO overrides FROM admin_settings WHERE setting_key='store_membership_'||p_tier LIMIT 1;
 RETURN c || jsonb_build_object('tier_enabled',true,'gift_enabled',coalesce(c->'gift_enabled','true'::jsonb),'gift_credits_enabled',true,'gift_gems_enabled',true,'gift_voucher_enabled',true,'gift_storage_enabled',true,'gift_ticket_enabled',true,
  'storage_bonus_mb',CASE WHEN p_tier='plusplus' THEN 1024 ELSE 0 END) || coalesce(overrides,'{}'::jsonb);
END $$;

CREATE OR REPLACE FUNCTION public.get_store_premium_info(p_visitor_id text)
 RETURNS TABLE(is_premium boolean, plan_name text, expires_at timestamp with time zone, days_left integer, is_locked boolean, lock_reason text, locked_until timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_ub_id UUID := public._store_account_id(p_visitor_id);
  v_sub RECORD;
BEGIN
  SELECT s.plan_name, s.expires_at, s.locked_until, s.lock_reason INTO v_sub
  FROM public.store_premium_subscriptions s
  WHERE s.is_active = true
    AND s.expires_at > now()
    AND (
      s.visitor_id = p_visitor_id
      OR (v_ub_id IS NOT NULL AND s.user_balance_id = v_ub_id)
      OR (v_ub_id IS NOT NULL AND s.visitor_id IN (
            SELECT blh2.visitor_id FROM public.balance_login_history blh2 WHERE blh2.user_balance_id = v_ub_id
            UNION
            SELECT ub2.visitor_id FROM public.user_balances ub2 WHERE ub2.id = v_ub_id
      ))
    )
  ORDER BY (s.locked_until IS NULL OR s.locked_until <= now()) DESC, CASE s.tier WHEN 'plusplus' THEN 3 WHEN 'plus' THEN 2 ELSE 1 END DESC, s.expires_at DESC
  LIMIT 1;

  IF v_sub.expires_at IS NULL THEN
    RETURN QUERY SELECT false, NULL::TEXT, NULL::TIMESTAMPTZ, 0, false, NULL::TEXT, NULL::TIMESTAMPTZ;
  ELSIF v_sub.locked_until IS NOT NULL AND v_sub.locked_until > now() THEN
    RETURN QUERY SELECT false, v_sub.plan_name::TEXT, v_sub.expires_at::TIMESTAMPTZ,
      GREATEST(0, CEIL(EXTRACT(EPOCH FROM (v_sub.expires_at - now())) / 86400)::INTEGER),
      true, v_sub.lock_reason::TEXT, v_sub.locked_until::TIMESTAMPTZ;
  ELSE
    RETURN QUERY SELECT true, v_sub.plan_name::TEXT, v_sub.expires_at::TIMESTAMPTZ,
      GREATEST(0, CEIL(EXTRACT(EPOCH FROM (v_sub.expires_at - now())) / 86400)::INTEGER),
      false, NULL::TEXT, NULL::TIMESTAMPTZ;
  END IF;
END;
$function$
;
