CREATE OR REPLACE FUNCTION get_store_premium_benefits() RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT jsonb_build_object('voucher_enabled',true,'voucher_amount',2000,'chat_priority',true,'member_discount_enabled',true,'member_discount_pct',5,
 'flash_early_enabled',true,'flash_early_minutes',30,'game_credit_discount_enabled',true,'game_credit_discount_pct',10,'weekly_game_enabled',true,'weekly_game_credits',5,
 'monthly_reward_enabled',true,'monthly_reward_credits',20,'monthly_reward_gems',50,'priority_notif_enabled',true)
 ||coalesce((SELECT setting_value::jsonb FROM admin_settings WHERE setting_key='store_premium_benefits' LIMIT 1),'{}'::jsonb)
 ||coalesce((SELECT jsonb_strip_nulls(jsonb_build_object('voucher_enabled',c->'daily_enabled','voucher_amount',c->'daily_amount','chat_priority',c->'chat_priority',
 'member_discount_enabled',c->'discount_enabled','member_discount_pct',c->'discount_pct','flash_early_minutes',c->'flash_early_minutes',
 'weekly_game_enabled',c->'weekly_enabled','weekly_game_credits',c->'weekly_credits','monthly_reward_enabled',c->'monthly_enabled','monthly_reward_credits',c->'monthly_credits','monthly_reward_gems',c->'monthly_gems'))
 FROM(SELECT setting_value::jsonb c FROM admin_settings WHERE setting_key='store_membership_premium' LIMIT 1)s),'{}'::jsonb);
$$;
CREATE OR REPLACE FUNCTION trg_ticket_premium_priority() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE t text; cfg jsonb;
BEGIN
 t:=coalesce(get_store_plus_info(NEW.visitor_id)->>'tier','none');
 IF t!='none' THEN cfg:=get_store_membership_config(t); END IF;
 IF t IN('plus','plusplus') AND coalesce((cfg->>'chat_priority')::boolean,false) THEN
  NEW.member_tier:=t; NEW.is_premium_member:=true;
  IF coalesce(NEW.priority,'normal') IN('low','normal','high') THEN NEW.priority:='urgent'; END IF;
 ELSIF t='premium' AND coalesce((cfg->>'chat_priority')::boolean,false) THEN
  NEW.member_tier:=t; NEW.is_premium_member:=true;
  IF coalesce(NEW.priority,'normal') IN('low','normal') THEN NEW.priority:='high'; END IF;
 ELSE NEW.member_tier:=NULL; NEW.is_premium_member:=false; END IF;
 RETURN NEW;
END $$;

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
 RETURN c || jsonb_build_object('tier_enabled',true,'gift_enabled',coalesce(c->'gift_enabled','true'::jsonb),'gift_credits_enabled',true,'gift_gems_enabled',true,'gift_voucher_enabled',true,'gift_storage_enabled',true,
  'storage_bonus_mb',CASE WHEN p_tier='plusplus' THEN 1024 ELSE 0 END) || coalesce(overrides,'{}'::jsonb);
END $$;
