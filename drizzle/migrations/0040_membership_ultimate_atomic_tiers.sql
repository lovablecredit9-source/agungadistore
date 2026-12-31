ALTER TABLE store_premium_plans DROP CONSTRAINT store_premium_plans_tier_chk;
ALTER TABLE store_premium_plans ADD CONSTRAINT store_premium_plans_tier_chk CHECK (tier IN ('premium','plus','plusplus'));
ALTER TABLE store_premium_subscriptions DROP CONSTRAINT store_premium_subs_tier_chk;
ALTER TABLE store_premium_subscriptions ADD CONSTRAINT store_premium_subs_tier_chk CHECK (tier IN ('premium','plus','plusplus'));
ALTER TABLE store_premium_subscriptions ADD COLUMN buyer_balance_id uuid, ADD COLUMN recipient_username text, ADD COLUMN trx_id text;
CREATE INDEX store_membership_buyer_idx ON store_premium_subscriptions(buyer_balance_id,created_at DESC);
ALTER TABLE products ADD COLUMN ultimate_discount_eligible boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION get_store_membership_config(p_tier text) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE c jsonb; base jsonb := get_store_premium_benefits(); overrides jsonb;
BEGIN
 IF p_tier NOT IN ('premium','plus','plusplus') THEN RAISE EXCEPTION 'INVALID_TIER'; END IF;
 IF p_tier='premium' THEN
  c:=jsonb_build_object('daily_enabled',base->'voucher_enabled','daily_amount',base->'voucher_amount','daily_min_purchase',0,
   'discount_enabled',base->'member_discount_enabled','discount_pct',base->'member_discount_pct','discount_max',10000,'discount_min_purchase',0,'discount_stack_voucher',false,
   'flash_early_minutes',CASE WHEN (base->>'flash_early_enabled')::boolean THEN (base->>'flash_early_minutes')::int ELSE 0 END,
   'chat_priority',base->'chat_priority','weekly_enabled',true,'weekly_credits',5,
   'monthly_enabled',true,'monthly_credits',20,'monthly_gems',50,'monthly_coins',0,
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
 RETURN c || jsonb_build_object('tier_enabled',true,'gift_enabled',true,'gift_credits_enabled',true,'gift_gems_enabled',true,'gift_voucher_enabled',true,'gift_storage_enabled',true,
  'storage_bonus_mb',CASE WHEN p_tier='plusplus' THEN 1024 ELSE 0 END) || coalesce(overrides,'{}'::jsonb);
END $$;
GRANT EXECUTE ON FUNCTION get_store_membership_config(text) TO anon,authenticated,service_role;

CREATE OR REPLACE FUNCTION admin_set_store_membership_config(p_tier text,p_config jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE old jsonb:=get_store_membership_config(p_tier); v jsonb:=old; k text; val jsonb; mx int;
BEGIN
 IF NOT is_admin_user() THEN RAISE EXCEPTION 'FORBIDDEN' USING ERRCODE='42501'; END IF;
 FOR k,val IN SELECT key,value FROM jsonb_each(p_config) LOOP
  IF NOT old ? k THEN RAISE EXCEPTION 'UNKNOWN_SETTING %',k; END IF;
  IF jsonb_typeof(old->k)='boolean' THEN
   IF jsonb_typeof(val)!='boolean' THEN RAISE EXCEPTION 'INVALID_BOOLEAN %',k; END IF;
  ELSE
   mx:=CASE WHEN k LIKE '%pct' THEN 50 WHEN k='flash_early_minutes' THEN 1440 WHEN k='voucher_count' THEN 10 WHEN k='voucher_valid_days' THEN 365 WHEN k LIKE '%storage%mb' THEN 102400 WHEN k LIKE '%credits' OR k LIKE '%gems' OR k LIKE '%coins' THEN 5000 ELSE 1000000 END;
   IF jsonb_typeof(val)!='number' OR (val::text)::numeric<0 OR (val::text)::numeric>mx OR (val::text)::numeric!=trunc((val::text)::numeric) THEN RAISE EXCEPTION 'INVALID_NUMBER %',k; END IF;
  END IF;
  v:=v||jsonb_build_object(k,val);
 END LOOP;
 INSERT INTO admin_settings(setting_key,setting_value) VALUES ('store_membership_'||p_tier,v::text) ON CONFLICT DO NOTHING;
 UPDATE admin_settings SET setting_value=v::text,updated_at=now() WHERE setting_key='store_membership_'||p_tier;
 PERFORM _admin_log('store_membership_config','Pengaturan '||p_tier,old,v);
 RETURN v;
END $$;
REVOKE ALL ON FUNCTION admin_set_store_membership_config(text,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION admin_set_store_membership_config(text,jsonb) TO authenticated,service_role;

CREATE OR REPLACE FUNCTION get_store_plus_info(p_visitor_id text) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT jsonb_build_object('tier',CASE WHEN count(*) FILTER(WHERE ok AND tier='plusplus')>0 THEN 'plusplus' WHEN count(*) FILTER(WHERE ok AND tier='plus')>0 THEN 'plus' WHEN count(*) FILTER(WHERE ok)>0 THEN 'premium' ELSE 'none' END,
 'plus_expires_at',max(expires_at) FILTER(WHERE ok AND tier IN ('plus','plusplus')),
 'premium_expires_at',max(expires_at) FILTER(WHERE ok AND tier='premium'),
 'plus_plan_name',(array_agg(plan_name ORDER BY CASE tier WHEN 'plusplus' THEN 3 WHEN 'plus' THEN 2 ELSE 1 END DESC,expires_at DESC) FILTER(WHERE ok AND tier IN ('plus','plusplus')))[1],
 'plus_days_left',greatest(0,ceil(extract(epoch FROM(max(expires_at) FILTER(WHERE ok AND tier IN ('plus','plusplus'))-now()))/86400)::int))
 FROM(SELECT s.*,(locked_until IS NULL OR locked_until<=now()) AS ok FROM _store_active_subs(p_visitor_id) s)x;
$$;
CREATE OR REPLACE FUNCTION is_store_plus(p_visitor_id text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT get_store_plus_info(p_visitor_id)->>'tier' IN ('plus','plusplus') $$;
CREATE OR REPLACE FUNCTION store_membership_storage_mb(p_visitor_id text) RETURNS int LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT coalesce((get_store_membership_config(get_store_plus_info(p_visitor_id)->>'tier')->>'storage_bonus_mb')::int,0) WHERE get_store_plus_info(p_visitor_id)->>'tier'!='none';
$$;
CREATE OR REPLACE FUNCTION _music_storage_active_mb(p_visitor_id text) RETURNS bigint LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT coalesce((SELECT sum(storage_mb) FROM user_music_storage WHERE visitor_id=pin_account_visitor_id(p_visitor_id) AND(expires_at IS NULL OR expires_at>now())),0)::bigint+coalesce(store_membership_storage_mb(p_visitor_id),0);
$$;

CREATE OR REPLACE FUNCTION store_membership_purchase(p_buyer uuid,p_recipient uuid,p_plan uuid,p_ref text,p_voucher text DEFAULT NULL,p_expected bigint DEFAULT NULL) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE buyer user_balances; recipient user_balances; plan store_premium_plans; dup store_premium_subscriptions; cfg jsonb; v discount_vouchers;
 amount bigint; cut bigint:=0; ev bigint; expiry timestamptz; start_at timestamptz; sid uuid; tx text; gift boolean:=p_buyer<>p_recipient; label text; result jsonb;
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
 IF p_voucher IS NOT NULL AND p_voucher!='' THEN
  SELECT * INTO v FROM discount_vouchers WHERE code=upper(trim(p_voucher)) FOR UPDATE;
  IF v.id IS NULL OR v.source!='membership_discount' OR NOT v.is_active OR v.used_count>=v.max_uses OR v.expires_at<now() OR(v.visitor_id IS DISTINCT FROM buyer.visitor_id AND v.user_balance_id IS DISTINCT FROM buyer.id) OR plan.price<coalesce(v.min_purchase,0) THEN RAISE EXCEPTION 'VOUCHER_INVALID'; END IF;
  cut:=least(plan.price,v.discount_amount);
 END IF;
 ev:=floor(plan.price*event_discount_pct()/100.0);
 IF ev>cut THEN cut:=ev; v.id:=NULL; END IF;
 amount:=greatest(0,plan.price-cut);
 IF p_expected IS NOT NULL AND p_expected<>amount THEN RAISE EXCEPTION 'PRICE_CHANGED'; END IF;
 IF buyer.balance<amount THEN RAISE EXCEPTION 'INSUFFICIENT_BALANCE'; END IF;
 SELECT max(expires_at) INTO expiry FROM store_premium_subscriptions WHERE user_balance_id=recipient.id AND tier=plan.tier AND is_active AND expires_at>now();
 start_at:=greatest(now(),coalesce(expiry,now())); expiry:=start_at+make_interval(days=>plan.duration_days);
 label:=CASE plan.tier WHEN 'plusplus' THEN 'Membership++' WHEN 'plus' THEN 'Membership+' ELSE 'Membership' END;
 UPDATE user_balances SET balance=balance-amount WHERE id=buyer.id;
 IF v.id IS NOT NULL THEN UPDATE discount_vouchers SET used_count=used_count+1,is_active=false WHERE id=v.id; END IF;
 INSERT INTO balance_transactions(visitor_id,type,amount,description,purchase_ref) VALUES(buyer.visitor_id,'purchase',-amount,
  CASE WHEN gift THEN 'Gift '||label||' untuk @'||recipient.username ELSE CASE WHEN start_at>now() THEN 'Perpanjangan ' ELSE 'Pembelian ' END||label END||': '||plan.name||', '||plan.duration_days||' hari, aktif sampai '||to_char(expiry AT TIME ZONE 'Asia/Jakarta','DD Mon YYYY HH24:MI')||' WIB',p_ref) RETURNING trx_id INTO tx;
 INSERT INTO store_premium_subscriptions(visitor_id,user_balance_id,plan_id,plan_name,duration_days,price_paid,starts_at,expires_at,is_active,tier,gifted_by_balance_id,gifted_by_name,purchase_ref,buyer_balance_id,recipient_username,trx_id)
 VALUES(recipient.visitor_id,recipient.id,plan.id,plan.name,plan.duration_days,amount,start_at,expiry,true,plan.tier,CASE WHEN gift THEN buyer.id END,CASE WHEN gift THEN buyer.username END,p_ref,buyer.id,recipient.username,tx) RETURNING id INTO sid;
 PERFORM create_notification(buyer.visitor_id,CASE WHEN gift THEN '🎁 Gift '||label||' terkirim' ELSE label||' aktif' END,plan.name||' aktif sampai '||to_char(expiry AT TIME ZONE 'Asia/Jakarta','DD Mon YYYY')||CASE WHEN gift THEN ' untuk @'||recipient.username ELSE '' END,'success',NULL);
 IF gift THEN PERFORM create_notification(recipient.visitor_id,'🎁 Kamu menerima '||label,'@'||buyer.username||' menghadiahkan '||plan.name||'. Masa aktif tier lain tetap utuh.','success',NULL); END IF;
 RETURN jsonb_build_object('success',true,'tier',plan.tier,'gift',gift,'recipient',recipient.username,'plan_name',plan.name,'expires_at',expiry,'starts_at',start_at,'renewal',start_at>now(),'balance_remaining',buyer.balance-amount,'price_paid',amount,'discount_applied',cut,'trx_id',tx);
END $$;
REVOKE ALL ON FUNCTION store_membership_purchase(uuid,uuid,uuid,text,text,bigint) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION store_membership_purchase(uuid,uuid,uuid,text,text,bigint) TO service_role;

CREATE OR REPLACE FUNCTION store_membership_claim(p_visitor_id text,p_kind text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE ub uuid:=_store_account_id(p_visitor_id); vid text; t text; cfg jsonb; today date:=(now() AT TIME ZONE 'Asia/Jakarta')::date; period date;
 c int:=0; g int:=0; coins int:=0; mb int:=0; amt int:=0; cnt int:=0; minimum bigint:=0; days int:=30; id_claim uuid; code text; codes text[]:='{}'; summary text; legacy text[]; key text; i int;
BEGIN
 IF ub IS NULL THEN RAISE EXCEPTION 'ACCOUNT_NOT_FOUND'; END IF;
 SELECT visitor_id INTO vid FROM user_balances WHERE id=ub FOR UPDATE;
 t:=get_store_plus_info(vid)->>'tier';
 IF t='none' THEN RETURN jsonb_build_object('ok',false,'error','Membership aktif diperlukan'); END IF;
 cfg:=get_store_membership_config(t);
 IF p_kind='daily' THEN
  key:='daily_voucher'; period:=today; days:=1; cnt:=1; amt:=(cfg->>'daily_amount')::int; minimum:=(cfg->>'daily_min_purchase')::bigint; legacy:=ARRAY[key];
  IF NOT(cfg->>'daily_enabled')::boolean THEN RAISE EXCEPTION 'BENEFIT_DISABLED'; END IF;
 ELSIF p_kind='weekly' THEN
  key:='member_weekly'; period:=date_trunc('week',today)::date; c:=(cfg->>'weekly_credits')::int; legacy:=ARRAY[key,'plus_weekly','weekly_game'];
  IF NOT(cfg->>'weekly_enabled')::boolean THEN RAISE EXCEPTION 'BENEFIT_DISABLED'; END IF;
 ELSIF p_kind='monthly' THEN
  key:='member_monthly'; period:=date_trunc('month',today)::date; c:=(cfg->>'monthly_credits')::int; g:=(cfg->>'monthly_gems')::int; coins:=(cfg->>'monthly_coins')::int; legacy:=ARRAY[key,'plus_monthly','monthly_reward'];
  IF NOT(cfg->>'monthly_enabled')::boolean THEN RAISE EXCEPTION 'BENEFIT_DISABLED'; END IF;
 ELSIF p_kind='vouchers' THEN
  key:='member_vouchers'; period:=date_trunc('month',today)::date; cnt:=(cfg->>'voucher_count')::int; amt:=(cfg->>'voucher_amount')::int; legacy:=ARRAY[key,'plus_vouchers'];
  IF NOT(cfg->>'vouchers_enabled')::boolean THEN RAISE EXCEPTION 'BENEFIT_DISABLED'; END IF;
 ELSIF p_kind='giftbox' THEN
  key:='member_giftbox'; period:=date_trunc('month',today)::date; c:=(cfg->>'giftbox_credits')::int; g:=(cfg->>'giftbox_gems')::int; coins:=(cfg->>'giftbox_coins')::int; mb:=(cfg->>'giftbox_storage_mb')::int; amt:=(cfg->>'giftbox_voucher_amount')::int; cnt:=CASE WHEN amt>0 THEN 1 ELSE 0 END; legacy:=ARRAY[key,'plus_giftbox'];
  IF NOT(cfg->>'giftbox_enabled')::boolean THEN RAISE EXCEPTION 'BENEFIT_DISABLED'; END IF;
 ELSE RAISE EXCEPTION 'INVALID_KIND'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(ub::text||key||period,0));
 IF EXISTS(SELECT 1 FROM store_premium_voucher_claims WHERE claim_type=ANY(legacy) AND claim_date=period AND(user_balance_id=ub OR visitor_id=vid)) THEN RETURN jsonb_build_object('ok',false,'error','Manfaat periode ini sudah diklaim, termasuk sebelum upgrade'); END IF;
 IF p_kind!='daily' THEN minimum:=(cfg->>'voucher_min_purchase')::bigint; days:=greatest(1,(cfg->>'voucher_valid_days')::int); END IF;
 IF c+g+coins+mb+cnt<=0 OR (cnt>0 AND amt<=0) THEN RAISE EXCEPTION 'REWARD_NOT_CONFIGURED'; END IF;
 summary:=concat_ws(' + ',CASE WHEN c>0 THEN c||' Kredit Game' END,CASE WHEN g>0 THEN g||' Gems' END,CASE WHEN coins>0 THEN coins||' Koin Streak' END,CASE WHEN mb>0 THEN mb||' MB Storage (30 hari)' END,CASE WHEN cnt>0 THEN cnt||' voucher Rp'||amt END);
 INSERT INTO store_premium_voucher_claims(visitor_id,user_balance_id,voucher_code,claim_date,claim_type,reward_summary) VALUES(vid,ub,'MEMBER-'||upper(p_kind)||'-'||period,period,key,summary) RETURNING id INTO id_claim;
 IF c>0 THEN PERFORM add_account_credits(vid,c); END IF;
 IF g>0 THEN PERFORM add_account_gems(vid,g); INSERT INTO gem_transactions(visitor_id,amount,type,description,reference_id) VALUES(vid,g,'earn','Bonus '||t,id_claim::text); END IF;
 IF coins>0 THEN INSERT INTO daily_streaks(visitor_id,streak_coins) VALUES(vid,coins) ON CONFLICT(visitor_id) DO UPDATE SET streak_coins=daily_streaks.streak_coins+excluded.streak_coins; END IF;
 IF mb>0 THEN INSERT INTO user_music_storage(visitor_id,storage_mb,voucher_code,expires_at) VALUES(vid,mb,'BOX-'||id_claim,now()+interval '30 days'); END IF;
 FOR i IN 1..cnt LOOP
  code:='MEMBER-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,12));
  INSERT INTO discount_vouchers(code,discount_amount,max_uses,used_count,is_active,expires_at,visitor_id,user_balance_id,source,min_purchase)
  VALUES(code,amt,1,0,true,now()+make_interval(days=>days),vid,ub,CASE WHEN p_kind='daily' THEN 'premium_daily' WHEN t='premium' THEN 'member_reward' ELSE 'plus_'||p_kind END,minimum);
  codes:=codes||code;
 END LOOP;
 PERFORM create_notification(vid,'🎁 Manfaat Membership diklaim',summary,'success',NULL);
 RETURN jsonb_build_object('ok',true,'summary',summary,'credits',c,'gems',g,'coins',coins,'storage_mb',mb,'vouchers',to_jsonb(codes));
END $$;
REVOKE ALL ON FUNCTION store_membership_claim(text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION store_membership_claim(text,text) TO service_role;
CREATE OR REPLACE FUNCTION claim_store_plus_reward(p_visitor_id text,p_kind text) RETURNS jsonb LANGUAGE sql SECURITY DEFINER SET search_path=public AS $$ SELECT store_membership_claim(p_visitor_id,p_kind) $$;
CREATE OR REPLACE FUNCTION claim_store_premium_reward(p_visitor_id text,p_kind text) RETURNS jsonb LANGUAGE sql SECURITY DEFINER SET search_path=public AS $$ SELECT store_membership_claim(p_visitor_id,CASE p_kind WHEN 'weekly_game' THEN 'weekly' WHEN 'monthly_reward' THEN 'monthly' ELSE p_kind END) $$;
CREATE OR REPLACE FUNCTION claim_daily_premium_voucher(p_visitor_id text) RETURNS TABLE(success boolean,message text,voucher_code text,expires_at timestamptz) LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r jsonb;
BEGIN r:=store_membership_claim(p_visitor_id,'daily'); RETURN QUERY SELECT (r->>'ok')::boolean,coalesce(r->>'error',r->>'summary'),r->'vouchers'->>0,(SELECT d.expires_at FROM discount_vouchers d WHERE d.code=r->'vouchers'->>0); END $$;
REVOKE ALL ON FUNCTION claim_store_plus_reward(text,text),claim_store_premium_reward(text,text),claim_daily_premium_voucher(text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION claim_store_plus_reward(text,text),claim_store_premium_reward(text,text),claim_daily_premium_voucher(text) TO service_role;

CREATE OR REPLACE FUNCTION store_membership_state(p_visitor_id text) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE ub uuid:=_store_account_id(p_visitor_id); vid text; today date:=(now() AT TIME ZONE 'Asia/Jakarta')::date;
BEGIN
 SELECT visitor_id INTO vid FROM user_balances WHERE id=ub;
 RETURN jsonb_build_object('info',get_store_plus_info(vid),'storage_bonus_mb',coalesce(store_membership_storage_mb(vid),0),
 'claims',(SELECT coalesce(jsonb_agg(to_jsonb(c)),'[]'::jsonb) FROM(SELECT claim_type,claim_date,reward_summary,created_at FROM store_premium_voucher_claims WHERE user_balance_id=ub OR visitor_id=vid ORDER BY created_at DESC LIMIT 40)c),
 'vouchers',(SELECT coalesce(jsonb_agg(to_jsonb(v)),'[]'::jsonb) FROM(SELECT code,discount_amount,min_purchase,max_uses,used_count,expires_at,source FROM discount_vouchers WHERE user_balance_id=ub OR visitor_id=vid ORDER BY created_at DESC LIMIT 40)v),
 'history',(SELECT coalesce(jsonb_agg(to_jsonb(s)),'[]'::jsonb) FROM(SELECT plan_name,tier,duration_days,price_paid,starts_at,expires_at,is_active,gifted_by_name,recipient_username,trx_id FROM store_premium_subscriptions WHERE user_balance_id=ub OR visitor_id=vid ORDER BY created_at DESC LIMIT 40)s),
 'gifts',(SELECT coalesce(jsonb_agg(to_jsonb(s)),'[]'::jsonb) FROM(SELECT plan_name,tier,duration_days,price_paid,expires_at,recipient_username,trx_id,created_at FROM store_premium_subscriptions WHERE buyer_balance_id=ub AND user_balance_id<>ub ORDER BY created_at DESC LIMIT 40)s));
END $$;
REVOKE ALL ON FUNCTION store_membership_state(text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION store_membership_state(text) TO service_role;

CREATE OR REPLACE FUNCTION store_membership_mail_trigger() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE vid text; payload jsonb;
BEGIN
 IF TG_TABLE_NAME='store_premium_subscriptions' THEN
  IF NEW.gifted_by_balance_id IS NOT NULL THEN
   PERFORM txmail_enqueue('membergift:'||NEW.id,'membership_gift_received','customer',NEW.visitor_id,jsonb_build_object('ref',NEW.trx_id,'product',NEW.plan_name,'amount',NEW.price_paid,'description',NEW.duration_days||' hari','duration',to_char(NEW.expires_at AT TIME ZONE 'Asia/Jakarta','DD Mon YYYY HH24:MI')||' WIB','username',NEW.gifted_by_name,'status','Aktif','at',now()));
  END IF;
 ELSIF TG_TABLE_NAME='store_premium_voucher_claims' THEN
  PERFORM txmail_enqueue('memberclaim:'||NEW.id,'membership_benefit','customer',NEW.visitor_id,jsonb_build_object('ref',NEW.voucher_code,'product',CASE get_store_plus_info(NEW.visitor_id)->>'tier' WHEN 'plusplus' THEN 'Membership++' WHEN 'plus' THEN 'Membership+' ELSE 'Membership' END,'description',NEW.reward_summary,'status','Diklaim','at',now()));
 ELSIF TG_TABLE_NAME='discount_vouchers' THEN
  IF NEW.source IN('premium_daily','member_reward') OR NEW.source LIKE 'plus_%' THEN
   IF TG_OP='INSERT' OR NEW.used_count>OLD.used_count THEN
    PERFORM txmail_enqueue('membervoucher:'||NEW.id||':'||NEW.used_count,'membership_benefit','customer',NEW.visitor_id,jsonb_build_object('ref',NEW.code,'product',CASE WHEN TG_OP='INSERT' THEN 'Voucher Membership diterbitkan' ELSE 'Voucher Membership digunakan' END,'amount',NEW.discount_amount,'description',NEW.code,'status',CASE WHEN TG_OP='INSERT' THEN 'Diterbitkan' ELSE 'Digunakan' END,'at',now()));
   END IF;
  END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER store_membership_gift_email AFTER INSERT ON store_premium_subscriptions FOR EACH ROW EXECUTE FUNCTION store_membership_mail_trigger();
CREATE TRIGGER store_membership_claim_email AFTER INSERT ON store_premium_voucher_claims FOR EACH ROW EXECUTE FUNCTION store_membership_mail_trigger();
CREATE TRIGGER store_membership_voucher_email AFTER INSERT OR UPDATE ON discount_vouchers FOR EACH ROW EXECUTE FUNCTION store_membership_mail_trigger();
REVOKE ALL ON FUNCTION store_membership_mail_trigger() FROM PUBLIC,anon,authenticated;

CREATE OR REPLACE FUNCTION admin_membership_report() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NOT is_admin_user() THEN RAISE EXCEPTION 'FORBIDDEN'; END IF;
 RETURN jsonb_build_object('tiers',(SELECT jsonb_agg(to_jsonb(t)) FROM(SELECT tier,sum(price_paid) AS revenue,count(*) AS purchases,count(DISTINCT user_balance_id) FILTER(WHERE is_active AND expires_at>now()) AS active,count(DISTINCT user_balance_id) FILTER(WHERE is_active AND expires_at BETWEEN now() AND now()+interval '3 days') AS ending,count(*) FILTER(WHERE gifted_by_balance_id IS NOT NULL) AS gifts FROM store_premium_subscriptions GROUP BY tier)t),
 'voucher_used',(SELECT count(*) FROM discount_vouchers WHERE(source='premium_daily' OR source='member_reward' OR source LIKE 'plus_%') AND used_count>0),
 'voucher_discount',(SELECT coalesce(sum(discount_amount*used_count),0) FROM discount_vouchers WHERE source='premium_daily' OR source='member_reward' OR source LIKE 'plus_%'),
 'bonus_claims',(SELECT count(*) FROM store_premium_voucher_claims WHERE claim_type!='daily_voucher'));
END $$;
REVOKE ALL ON FUNCTION admin_membership_report() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION admin_membership_report() TO authenticated,service_role;

CREATE OR REPLACE FUNCTION admin_set_product_ultimate_eligible(p_product_id uuid,p_on boolean) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN IF NOT is_admin_user() THEN RAISE EXCEPTION 'FORBIDDEN'; END IF;
 UPDATE products SET ultimate_discount_eligible=p_on WHERE id=p_product_id;
 PERFORM _admin_log('store_ultimate_product','Produk Membership++',jsonb_build_object('id',p_product_id),jsonb_build_object('eligible',p_on));
END $$;
REVOKE ALL ON FUNCTION admin_set_product_ultimate_eligible(uuid,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION admin_set_product_ultimate_eligible(uuid,boolean) TO authenticated,service_role;
