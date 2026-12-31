CREATE OR REPLACE FUNCTION trg_flash_premium_notify() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE title text; cfg jsonb; r record; label text;
BEGIN
 IF NEW.access_mode='all' OR NOT NEW.is_active THEN RETURN NEW; END IF;
 IF TG_OP='UPDATE' AND OLD.access_mode=NEW.access_mode AND OLD.is_active=NEW.is_active THEN RETURN NEW; END IF;
 IF NOT coalesce((get_store_premium_benefits()->>'priority_notif_enabled')::boolean,true) THEN RETURN NEW; END IF;
 SELECT p.title INTO title FROM products p WHERE p.id=NEW.product_id;
 FOR r IN SELECT DISTINCT ON(coalesce(user_balance_id::text,visitor_id)) visitor_id,tier FROM store_premium_subscriptions
  WHERE is_active AND expires_at>now() AND(locked_until IS NULL OR locked_until<=now())
  ORDER BY coalesce(user_balance_id::text,visitor_id), CASE tier WHEN 'plusplus' THEN 3 WHEN 'plus' THEN 2 ELSE 1 END DESC LOOP
  cfg:=get_store_membership_config(r.tier); label:=CASE r.tier WHEN 'plusplus' THEN 'Membership++' WHEN 'plus' THEN 'Membership+' ELSE 'Membership' END;
  PERFORM create_notification(r.visitor_id,'⚡ Flash Sale '||label,coalesce(title,'Produk')||CASE WHEN NEW.access_mode='premium_only' THEN ' — penawaran khusus member.' ELSE ' — akses '||(cfg->>'flash_early_minutes')||' menit lebih awal.' END,'promo',NEW.id::text);
 END LOOP;
 RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION get_store_premium_benefits() RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT jsonb_build_object('voucher_enabled',true,'voucher_amount',2000,'chat_priority',true,'member_discount_enabled',true,'member_discount_pct',5,
 'flash_early_enabled',true,'flash_early_minutes',30,'game_credit_discount_enabled',true,'game_credit_discount_pct',10,'weekly_game_enabled',true,'weekly_game_credits',5,
 'monthly_reward_enabled',true,'monthly_reward_credits',20,'monthly_reward_gems',50,'priority_notif_enabled',true,'member_discount_max',10000,'member_discount_min_purchase',0)
 ||coalesce((SELECT setting_value::jsonb FROM admin_settings WHERE setting_key='store_premium_benefits' LIMIT 1),'{}'::jsonb)
 ||coalesce((SELECT jsonb_strip_nulls(jsonb_build_object('voucher_enabled',c->'daily_enabled','voucher_amount',c->'daily_amount','chat_priority',c->'chat_priority',
 'member_discount_enabled',c->'discount_enabled','member_discount_pct',c->'discount_pct','member_discount_max',c->'discount_max','member_discount_min_purchase',c->'discount_min_purchase','flash_early_minutes',c->'flash_early_minutes',
 'weekly_game_enabled',c->'weekly_enabled','weekly_game_credits',c->'weekly_credits','monthly_reward_enabled',c->'monthly_enabled','monthly_reward_credits',c->'monthly_credits','monthly_reward_gems',c->'monthly_gems'))
 FROM(SELECT setting_value::jsonb c FROM admin_settings WHERE setting_key='store_membership_premium' LIMIT 1)s),'{}'::jsonb);
$$;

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
  PERFORM id FROM game_profiles WHERE user_balance_id IN(b.id,r.id) OR visitor_id=ANY(pin_linked_visitor_ids(b.visitor_id)||pin_linked_visitor_ids(r.visitor_id)) ORDER BY id FOR UPDATE;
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
