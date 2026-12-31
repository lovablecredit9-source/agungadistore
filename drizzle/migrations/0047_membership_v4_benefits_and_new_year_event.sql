-- Membership V4: bonus otomatis harian/bulanan, kuota perk, bonus deposit, diskon top-up, dan Event Tahun Baru 2027.
CREATE TABLE public.store_member_benefit_grants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_balance_id uuid NOT NULL,
  visitor_id text NOT NULL,
  tier text NOT NULL DEFAULT 'none',
  kind text NOT NULL CHECK (kind IN ('daily','monthly','firepass','deposit_bonus','perk_use','event')),
  period_key text NOT NULL,
  summary text NOT NULL,
  items jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_balance_id, kind, period_key)
);
CREATE INDEX store_member_grants_account_idx ON public.store_member_benefit_grants (user_balance_id, created_at DESC);
CREATE INDEX store_member_grants_kind_idx ON public.store_member_benefit_grants (kind, period_key);
GRANT SELECT ON public.store_member_benefit_grants TO authenticated;
GRANT ALL ON public.store_member_benefit_grants TO service_role;
ALTER TABLE public.store_member_benefit_grants ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin membaca catatan bonus member" ON public.store_member_benefit_grants FOR SELECT TO authenticated USING (public.is_admin_user());

CREATE TABLE public.store_member_perks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_balance_id uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('skip_quest','luck_x8')),
  period_key text NOT NULL,
  granted integer NOT NULL CHECK (granted > 0),
  used integer NOT NULL DEFAULT 0,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_balance_id, kind, period_key),
  CHECK (used >= 0 AND used <= granted)
);
CREATE INDEX store_member_perks_account_idx ON public.store_member_perks (user_balance_id, kind, expires_at);
GRANT SELECT ON public.store_member_perks TO authenticated;
GRANT ALL ON public.store_member_perks TO service_role;
ALTER TABLE public.store_member_perks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin membaca kuota perk member" ON public.store_member_perks FOR SELECT TO authenticated USING (public.is_admin_user());

ALTER TABLE public.user_balances ADD COLUMN member_effect_off boolean NOT NULL DEFAULT false;
ALTER TABLE public.discount_events DROP CONSTRAINT discount_events_percent_check;
ALTER TABLE public.discount_events ADD CONSTRAINT discount_events_percent_check CHECK (percent >= 1 AND percent <= 99);
ALTER TABLE public.discount_events ADD COLUMN max_cut bigint CHECK (max_cut IS NULL OR max_cut > 0), ADD COLUMN max_tx_per_account integer CHECK (max_tx_per_account IS NULL OR max_tx_per_account > 0);

-- ===== pengaturan tier =====
CREATE OR REPLACE FUNCTION public._store_membership_v4_defaults(p_tier text) RETURNS jsonb LANGUAGE sql IMMUTABLE SET search_path = public AS $$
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
    'deposit_bonus_max_tx', 100000, 'deposit_bonus_max_day', 200000, 'deposit_bonus_max_month', 500000);
$$;

CREATE FUNCTION pg_temp._patch(fn regprocedure, a text, b text) RETURNS void LANGUAGE plpgsql AS $$
DECLARE d text := pg_get_functiondef(fn);
BEGIN
  IF position(a IN d) = 0 THEN RAISE EXCEPTION 'PATCH_MISS % : %', fn, a; END IF;
  EXECUTE replace(d, a, b);
END $$;

SELECT pg_temp._patch('public.get_store_membership_config(text)'::regprocedure,
  $a$'storage_bonus_mb',CASE WHEN p_tier='plusplus' THEN 1024 ELSE 0 END)$a$,
  $b$'storage_bonus_mb',CASE p_tier WHEN 'plusplus' THEN 20480 WHEN 'plus' THEN 5120 ELSE 0 END) || public._store_membership_v4_defaults(p_tier)$b$);
SELECT pg_temp._patch('public.admin_set_store_membership_config(text,jsonb)'::regprocedure,
  $a$k LIKE '%credits' OR k LIKE '%gems' OR k LIKE '%coins' THEN 5000$a$,
  $b$k LIKE '%coins' THEN 200000 WHEN k LIKE '%credits' OR k LIKE '%gems' THEN 5000$b$);
SELECT pg_temp._patch('public.get_store_plus_info(text)'::regprocedure,
  $a$'plus_days_left',$a$,
  $b$'effect_off',coalesce((SELECT u.member_effect_off FROM public.user_balances u WHERE u.id=public._store_account_id(p_visitor_id)),false),'plus_days_left',$b$);

-- ===== diskon event + diskon member =====
CREATE OR REPLACE FUNCTION public.event_discount_cut(p_price numeric) RETURNS bigint LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce((SELECT least(floor(greatest(p_price,0) * e.percent / 100.0)::bigint, coalesce(e.max_cut, 9223372036854775807))
    FROM public.discount_events e WHERE e.enabled AND e.starts_at <= now() AND now() < e.ends_at ORDER BY e.percent DESC LIMIT 1), 0);
$$;
GRANT EXECUTE ON FUNCTION public.event_discount_cut(numeric) TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.event_discount_info(p_visitor_id text, p_kind text DEFAULT 'general') RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE ev record; evp int := 0; mc bigint; t text := 'none'; cfg jsonb; mp int := 0; ub uuid; n int;
BEGIN
  SELECT id, percent, max_cut, max_tx_per_account, starts_at INTO ev FROM discount_events
   WHERE enabled AND starts_at <= now() AND now() < ends_at ORDER BY percent DESC LIMIT 1;
  IF ev.id IS NOT NULL THEN evp := ev.percent; mc := ev.max_cut; END IF;
  IF coalesce(p_visitor_id,'') <> '' THEN
    IF evp > 0 AND ev.max_tx_per_account IS NOT NULL THEN
      ub := _store_account_id(p_visitor_id);
      SELECT count(*) INTO n FROM balance_transactions b
       WHERE b.created_at >= ev.starts_at AND (b.amount < 0 OR b.type = 'purchase')
         AND b.visitor_id IN (SELECT p_visitor_id UNION SELECT u.visitor_id FROM user_balances u WHERE u.id = ub);
      IF n >= ev.max_tx_per_account THEN evp := 0; mc := NULL; END IF;
    END IF;
    t := coalesce(get_store_plus_info(p_visitor_id)->>'tier','none');
    IF t IN ('plus','plusplus') THEN
      cfg := get_store_membership_config(t);
      mp := coalesce((cfg->>CASE p_kind WHEN 'gems' THEN 'topup_gem_pct' WHEN 'coins' THEN 'topup_coin_pct' ELSE 'general_discount_pct' END)::int, 0);
    END IF;
  END IF;
  RETURN jsonb_build_object('pct', least(99, greatest(evp, mp)), 'event_pct', evp, 'member_pct', mp,
    'max_cut', CASE WHEN evp >= mp THEN mc END, 'tier', t);
END $$;
REVOKE ALL ON FUNCTION public.event_discount_info(text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.event_discount_info(text,text) TO service_role;

CREATE OR REPLACE FUNCTION public.member_purchase_pct(p_visitor_id text, p_kind text DEFAULT 'general') RETURNS integer LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT (public.event_discount_info(p_visitor_id, p_kind)->>'pct')::int;
$$;
GRANT EXECUTE ON FUNCTION public.member_purchase_pct(text,text) TO anon, authenticated, service_role;

SELECT pg_temp._patch('public.store_membership_purchase(uuid,uuid,uuid,text,text,bigint)'::regprocedure,
  'ev:=floor(plan.price*event_discount_pct()/100.0);', 'ev:=event_discount_cut(plan.price);');
SELECT pg_temp._patch('public.bot_rental_purchase(uuid,text,text,integer,text,text)'::regprocedure,
  'floor(v_base * public.event_discount_pct() / 100.0)::bigint', 'public.event_discount_cut(v_base)');
SELECT pg_temp._patch('public.bot_rental_quote(uuid,text,text,integer,text)'::regprocedure,
  'floor(v_base * public.event_discount_pct() / 100.0)::bigint', 'public.event_discount_cut(v_base)');
SELECT pg_temp._patch('public.purchase_bundle_atomic(text,uuid,text,text)'::regprocedure,
  'floor(b.price * public.event_discount_pct() / 100.0)::bigint', 'public.event_discount_cut(b.price)');
SELECT pg_temp._patch('public.game_credit_quote(text,uuid,text)'::regprocedure,
  'public.event_discount_pct()', $b$public.member_purchase_pct(p_visitor_id,'general')$b$);
SELECT pg_temp._patch('public.admin_save_discount_event(text,text,integer,timestamptz,timestamptz,boolean)'::regprocedure,
  $a$p_percent > 90 THEN RAISE EXCEPTION 'Diskon harus 1-90 persen'$a$, $b$p_percent > 99 THEN RAISE EXCEPTION 'Diskon harus 1-99 persen'$b$);

CREATE OR REPLACE FUNCTION public.admin_set_event_limits(p_id text, p_max_cut bigint, p_max_tx integer) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE o jsonb;
BEGIN
  IF NOT is_admin_user() THEN RAISE EXCEPTION 'FORBIDDEN' USING ERRCODE = '42501'; END IF;
  IF (p_max_cut IS NOT NULL AND p_max_cut <= 0) OR (p_max_tx IS NOT NULL AND p_max_tx <= 0) THEN RAISE EXCEPTION 'Batas harus lebih dari 0, atau kosong untuk tanpa batas'; END IF;
  SELECT to_jsonb(e) INTO o FROM discount_events e WHERE id = p_id;
  UPDATE discount_events SET max_cut = p_max_cut, max_tx_per_account = p_max_tx, updated_at = now() WHERE id = p_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Event tidak ditemukan'; END IF;
  PERFORM _admin_log('event_limits', 'Batas event ' || p_id, o, jsonb_build_object('max_cut', p_max_cut, 'max_tx_per_account', p_max_tx));
  RETURN jsonb_build_object('ok', true);
END $$;
REVOKE ALL ON FUNCTION public.admin_set_event_limits(text,bigint,integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_event_limits(text,bigint,integer) TO authenticated, service_role;

-- ===== periode manfaat =====
CREATE OR REPLACE FUNCTION public._member_period(p_visitor_id text, p_tier text, OUT pstart timestamptz, OUT pend timestamptz, OUT anchor timestamptz, OUT tier_end timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE n int;
BEGIN
  SELECT min(s.starts_at), max(s.expires_at) INTO anchor, tier_end FROM _store_active_subs(p_visitor_id) s WHERE s.tier = p_tier;
  IF anchor IS NULL OR anchor > now() THEN pstart := NULL; pend := NULL; RETURN; END IF;
  n := floor(extract(epoch FROM now() - anchor) / 2592000)::int;
  pstart := anchor + make_interval(days => 30 * n);
  pend := least(pstart + interval '30 days', tier_end);
END $$;
REVOKE ALL ON FUNCTION public._member_period(text,text) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public._tier_label(p_tier text) RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE p_tier WHEN 'plusplus' THEN 'Membership++' WHEN 'plus' THEN 'Membership+' ELSE 'Membership' END $$;

-- ===== Fire Pass: akses penuh + token per periode =====
CREATE OR REPLACE FUNCTION public.store_membership_firepass_sync(p_progress uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE pr fire_pass_progress; ub uuid; vid text; t text; cfg jsonb; tokens int; access boolean; p record; gid uuid := gen_random_uuid(); rc int; did boolean := false;
BEGIN
  SELECT * INTO pr FROM fire_pass_progress WHERE id = p_progress FOR UPDATE;
  IF pr.id IS NULL OR NOT EXISTS (SELECT 1 FROM fire_pass_seasons s WHERE s.id = pr.season_id AND s.ends_at > now()) THEN RETURN jsonb_build_object('ok', false); END IF;
  ub := coalesce(pr.user_balance_id, _store_account_id(pr.visitor_id));
  SELECT visitor_id INTO vid FROM user_balances WHERE id = ub;
  IF vid IS NULL THEN RETURN jsonb_build_object('ok', false); END IF;
  t := get_store_plus_info(vid)->>'tier';
  IF t NOT IN ('plus','plusplus') THEN RETURN jsonb_build_object('ok', true, 'tier', t); END IF;
  cfg := get_store_membership_config(t);
  tokens := coalesce((cfg->>'m_firepass_tokens')::int, 0); access := coalesce((cfg->>'firepass_access')::boolean, false);
  SELECT * INTO p FROM _member_period(vid, t);
  IF p.pstart IS NULL THEN RETURN jsonb_build_object('ok', true); END IF;
  IF access AND NOT coalesce(pr.is_premium, false) THEN
    UPDATE fire_pass_progress SET is_premium = true, premium_activated_at = coalesce(premium_activated_at, now()), updated_at = now() WHERE id = pr.id; did := true;
  END IF;
  IF tokens > 0 OR did THEN
    INSERT INTO store_member_benefit_grants(id, user_balance_id, visitor_id, tier, kind, period_key, summary, items)
    VALUES (gid, ub, vid, t, 'firepass', 'fp:' || t || ':' || to_char(p.pstart AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD'),
      'Fire Pass ' || _tier_label(t) || ': ' || concat_ws(' + ', CASE WHEN access THEN 'akses penuh' END, CASE WHEN tokens > 0 THEN tokens || ' token' END),
      jsonb_build_object('firepass_tokens', tokens, 'firepass_access', access, 'season_id', pr.season_id, 'until', p.pend))
    ON CONFLICT DO NOTHING;
    GET DIAGNOSTICS rc = ROW_COUNT;
    IF rc > 0 AND tokens > 0 THEN
      UPDATE fire_pass_progress SET badges = coalesce(badges, 0) + tokens, updated_at = now() WHERE id = pr.id;
      INSERT INTO fire_pass_badge_log(season_id, visitor_id, source, amount, note) VALUES (pr.season_id, pr.visitor_id, 'membership', tokens, 'Bonus ' || _tier_label(t));
    END IF;
    IF rc > 0 THEN
      PERFORM txmail_enqueue('mbgrant:' || gid, 'membership_benefit', 'customer', vid, jsonb_build_object('ref', 'FIREPASS', 'product', 'Fire Pass ' || _tier_label(t),
        'description', concat_ws(' + ', CASE WHEN access THEN 'Akses Fire Pass penuh' END, CASE WHEN tokens > 0 THEN tokens || ' token Fire Pass' END), 'status', 'Aktif', 'at', now()));
    END IF;
  END IF;
  RETURN jsonb_build_object('ok', true, 'tokens', CASE WHEN rc > 0 THEN tokens ELSE 0 END, 'premium', access);
END $$;
REVOKE ALL ON FUNCTION public.store_membership_firepass_sync(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.store_membership_firepass_sync(uuid) TO service_role;

-- ===== bonus harian + bulanan (idempoten) =====
CREATE OR REPLACE FUNCTION public.store_membership_grant(p_ub uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE vid text; uname text; t text; cfg jsonb; today date := (now() AT TIME ZONE 'Asia/Jakarta')::date; label text; p record;
  gid uuid; rc int; key text; c int; tk int; g int; coins int; ad int; avd int; pr int; sk int; lx int; mb int; code text; summary text; res jsonb := jsonb_build_object('ok', true); fp uuid;
BEGIN
  SELECT visitor_id, username INTO vid, uname FROM user_balances WHERE id = p_ub FOR UPDATE;
  IF vid IS NULL THEN RETURN jsonb_build_object('ok', false); END IF;
  t := coalesce(get_store_plus_info(vid)->>'tier', 'none');
  IF t = 'none' OR is_account_banned(vid) THEN RETURN jsonb_build_object('ok', true, 'tier', t); END IF;
  cfg := get_store_membership_config(t); label := _tier_label(t);
  c := coalesce((cfg->>'daily_credits')::int, 0); tk := coalesce((cfg->>'daily_tickets')::int, 0);
  IF coalesce((cfg->>'auto_daily_enabled')::boolean, false) AND c + tk > 0 THEN
    gid := gen_random_uuid();
    summary := concat_ws(' + ', CASE WHEN c > 0 THEN c || ' Kredit Game' END, CASE WHEN tk > 0 THEN tk || ' tiket Lucky Draw' END);
    INSERT INTO store_member_benefit_grants(id, user_balance_id, visitor_id, tier, kind, period_key, summary, items)
    VALUES (gid, p_ub, vid, t, 'daily', 'd:' || today, 'Bonus harian ' || label || ': ' || summary, jsonb_build_object('credits', c, 'lucky_tickets', tk)) ON CONFLICT DO NOTHING;
    GET DIAGNOSTICS rc = ROW_COUNT;
    IF rc > 0 THEN
      IF c > 0 THEN PERFORM add_account_credits(vid, c); END IF;
      IF tk > 0 THEN
        INSERT INTO lucky_draw_tickets(visitor_id, ticket_count) VALUES (vid, tk)
        ON CONFLICT (visitor_id) DO UPDATE SET ticket_count = coalesce(lucky_draw_tickets.ticket_count, 0) + excluded.ticket_count, updated_at = now();
      END IF;
      PERFORM txmail_enqueue('mbgrant:' || gid, 'membership_benefit', 'customer', vid, jsonb_build_object('ref', 'HARIAN-' || today, 'product', 'Bonus harian ' || label, 'description', summary, 'status', 'Dikreditkan', 'at', now()));
      res := res || jsonb_build_object('daily', summary);
    END IF;
  END IF;
  IF coalesce((cfg->>'auto_monthly_enabled')::boolean, false) THEN
    SELECT * INTO p FROM _member_period(vid, t);
    g := coalesce((cfg->>'m_gems')::int, 0); coins := coalesce((cfg->>'m_coins')::int, 0); ad := coalesce((cfg->>'m_anon_days')::int, 0); avd := coalesce((cfg->>'m_anon_voucher_days')::int, 0);
    pr := coalesce((cfg->>'m_protectors')::int, 0); sk := coalesce((cfg->>'m_skip_quests')::int, 0); lx := coalesce((cfg->>'m_luck_x8')::int, 0); mb := coalesce((cfg->>'storage_bonus_mb')::int, 0);
    IF p.pstart IS NOT NULL AND g + coins + ad + avd + pr + sk + lx > 0 THEN
      gid := gen_random_uuid(); key := 'm:' || t || ':' || to_char(p.pstart AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD');
      code := CASE WHEN avd > 0 THEN 'MBR' || upper(substr(md5(gid::text), 1, 9)) END;
      summary := concat_ws(' + ', CASE WHEN g > 0 THEN g || ' Gems' END, CASE WHEN coins > 0 THEN coins || ' Koin Streak' END,
        CASE WHEN ad > 0 THEN 'Anon Chat Premium ' || ad || ' hari' END, CASE WHEN avd > 0 THEN 'voucher Anon Chat ' || avd || ' hari' END,
        CASE WHEN pr > 0 THEN pr || ' Streak Protector' END, CASE WHEN sk > 0 THEN sk || ' Skip Quest' END, CASE WHEN lx > 0 THEN lx || ' kupon Server Luck X8' END,
        CASE WHEN mb > 0 THEN round(mb / 1024.0, 1) || ' GB Storage Musik' END);
      INSERT INTO store_member_benefit_grants(id, user_balance_id, visitor_id, tier, kind, period_key, summary, items)
      VALUES (gid, p_ub, vid, t, 'monthly', key, 'Bonus bulanan ' || label || ': ' || summary,
        jsonb_build_object('gems', g, 'coins', coins, 'anon_days', ad, 'anon_voucher', code, 'anon_voucher_days', avd, 'protectors', pr, 'skip_quests', sk, 'luck_x8', lx, 'storage_mb', mb, 'period_start', p.pstart, 'period_end', p.pend))
      ON CONFLICT DO NOTHING;
      GET DIAGNOSTICS rc = ROW_COUNT;
      IF rc > 0 THEN
        IF g > 0 THEN PERFORM add_account_gems(vid, g); INSERT INTO gem_transactions(visitor_id, amount, type, description, reference_id) VALUES (vid, g, 'earn', 'Bonus bulanan ' || label, gid::text); END IF;
        IF coins > 0 OR pr > 0 THEN
          INSERT INTO daily_streaks(visitor_id, streak_coins, freeze_count) VALUES (vid, coins, pr)
          ON CONFLICT (visitor_id) DO UPDATE SET streak_coins = coalesce(daily_streaks.streak_coins, 0) + excluded.streak_coins, freeze_count = coalesce(daily_streaks.freeze_count, 0) + excluded.freeze_count, updated_at = now();
        END IF;
        IF ad > 0 THEN
          INSERT INTO anon_premium_subscriptions(visitor_id, user_balance_id, plan_code, plan_name, method, price, gems, trx_id, started_at, expires_at, is_active)
          VALUES (vid, p_ub, 'membership', label || ' ' || ad || ' Hari', 'membership', 0, 0, 'MBR-' || upper(substr(gid::text, 1, 8)), now(), greatest(least(p.pstart + make_interval(days => ad), p.tier_end), now() + interval '1 hour'), true);
        END IF;
        IF avd > 0 THEN
          INSERT INTO anon_premium_vouchers(code, days, max_uses, used_count, is_active, expires_at, note) VALUES (code, avd, 1, 0, true, greatest(p.pend, now() + interval '1 day'), 'Membership @' || uname);
        END IF;
        IF sk > 0 THEN INSERT INTO store_member_perks(user_balance_id, kind, period_key, granted, expires_at) VALUES (p_ub, 'skip_quest', key, sk, p.pend) ON CONFLICT DO NOTHING; END IF;
        IF lx > 0 THEN INSERT INTO store_member_perks(user_balance_id, kind, period_key, granted, expires_at) VALUES (p_ub, 'luck_x8', key, lx, p.pend) ON CONFLICT DO NOTHING; END IF;
        PERFORM create_notification(vid, '🎁 Bonus bulanan ' || label, summary, 'success', NULL);
        PERFORM txmail_enqueue('mbgrant:' || gid, 'membership_benefit', 'customer', vid, jsonb_build_object('ref', 'BULANAN-' || to_char(p.pstart AT TIME ZONE 'Asia/Jakarta', 'YYYYMMDD'), 'product', 'Bonus bulanan ' || label, 'description', summary,
          'duration', to_char(p.pend AT TIME ZONE 'Asia/Jakarta', 'DD Mon YYYY HH24:MI') || ' WIB', 'status', 'Diberikan', 'at', now()));
        res := res || jsonb_build_object('monthly', summary);
      END IF;
    END IF;
    SELECT fpp.id INTO fp FROM fire_pass_progress fpp JOIN fire_pass_seasons s ON s.id = fpp.season_id AND s.is_active AND s.ends_at > now()
      WHERE fpp.user_balance_id = p_ub OR fpp.visitor_id = vid ORDER BY fpp.updated_at DESC LIMIT 1;
    IF fp IS NOT NULL THEN PERFORM store_membership_firepass_sync(fp); END IF;
  END IF;
  RETURN res || jsonb_build_object('tier', t);
END $$;
REVOKE ALL ON FUNCTION public.store_membership_grant(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.store_membership_grant(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.store_membership_benefits_tick() RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r record; n int := 0;
BEGIN
  FOR r IN SELECT DISTINCT user_balance_id AS ub FROM store_premium_subscriptions WHERE is_active AND expires_at > now() AND starts_at <= now() AND user_balance_id IS NOT NULL LOOP
    BEGIN PERFORM store_membership_grant(r.ub); n := n + 1; EXCEPTION WHEN OTHERS THEN NULL; END;
  END LOOP;
  BEGIN PERFORM txmail_kick(); EXCEPTION WHEN OTHERS THEN NULL; END;
  RETURN n;
END $$;
REVOKE ALL ON FUNCTION public.store_membership_benefits_tick() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.store_membership_benefits_tick() TO service_role;

-- ===== kuota perk: Skip Quest & kupon Server Luck X8 =====
CREATE OR REPLACE FUNCTION public.store_member_use_perk(p_ub uuid, p_kind text, p_ref text, p_note text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE vid text; pk store_member_perks; t text;
BEGIN
  IF coalesce(p_ref, '') = '' OR length(p_ref) > 120 THEN RETURN jsonb_build_object('ok', false, 'error', 'Permintaan tidak valid'); END IF;
  SELECT visitor_id INTO vid FROM user_balances WHERE id = p_ub FOR UPDATE;
  IF vid IS NULL THEN RETURN jsonb_build_object('ok', false, 'error', 'Akun saldo tidak ditemukan'); END IF;
  IF EXISTS (SELECT 1 FROM store_member_benefit_grants WHERE user_balance_id = p_ub AND kind = 'perk_use' AND period_key = p_kind || ':' || p_ref) THEN
    RETURN jsonb_build_object('ok', true, 'duplicate', true);
  END IF;
  t := coalesce(get_store_plus_info(vid)->>'tier', 'none');
  IF t NOT IN ('plus','plusplus') THEN RETURN jsonb_build_object('ok', false, 'error', 'Membership+ atau Membership++ aktif diperlukan'); END IF;
  SELECT * INTO pk FROM store_member_perks WHERE user_balance_id = p_ub AND kind = p_kind AND used < granted AND expires_at > now() ORDER BY expires_at LIMIT 1 FOR UPDATE;
  IF pk.id IS NULL THEN RETURN jsonb_build_object('ok', false, 'error', 'Kuota periode ini sudah habis'); END IF;
  UPDATE store_member_perks SET used = used + 1 WHERE id = pk.id;
  INSERT INTO store_member_benefit_grants(user_balance_id, visitor_id, tier, kind, period_key, summary, items)
  VALUES (p_ub, vid, t, 'perk_use', p_kind || ':' || p_ref, p_note, jsonb_build_object('perk', p_kind, 'remaining', pk.granted - pk.used - 1));
  RETURN jsonb_build_object('ok', true, 'remaining', pk.granted - pk.used - 1);
END $$;
REVOKE ALL ON FUNCTION public.store_member_use_perk(uuid,text,text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.store_member_use_perk(uuid,text,text,text) TO service_role;

CREATE OR REPLACE FUNCTION public.store_member_skip_weekly(p_ub uuid, p_visitor_id text, p_quest uuid, p_week date) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE q weekly_quests; r jsonb;
BEGIN
  SELECT * INTO q FROM weekly_quests WHERE id = p_quest AND is_active;
  IF q.id IS NULL THEN RETURN jsonb_build_object('ok', false, 'error', 'Quest tidak ditemukan'); END IF;
  IF EXISTS (SELECT 1 FROM weekly_quest_progress WHERE visitor_id = p_visitor_id AND quest_id = p_quest AND week_start = p_week AND is_completed) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Quest ini sudah selesai');
  END IF;
  r := store_member_use_perk(p_ub, 'skip_quest', p_quest::text || ':' || p_week, 'Skip Quest: ' || q.title);
  IF NOT (r->>'ok')::boolean THEN RETURN r; END IF;
  INSERT INTO weekly_quest_progress(visitor_id, quest_id, week_start, current_value, is_completed) VALUES (p_visitor_id, p_quest, p_week, q.target_value, true)
  ON CONFLICT (visitor_id, quest_id, week_start) DO UPDATE SET current_value = excluded.current_value, is_completed = true, updated_at = now();
  RETURN r || jsonb_build_object('quest', q.title);
END $$;
REVOKE ALL ON FUNCTION public.store_member_skip_weekly(uuid,text,uuid,date) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.store_member_skip_weekly(uuid,text,uuid,date) TO service_role;

-- ===== bonus deposit Saldo IN per tier =====
CREATE OR REPLACE FUNCTION public.admin_approve_deposit(p_deposit_id uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE d record; v_bonus bigint := 0; v_new bigint; v_wallet uuid; t text; cfg jsonb; pct int := 10; m bigint; used_d bigint; used_m bigint; member boolean := false;
  today date := (now() AT TIME ZONE 'Asia/Jakarta')::date; gid uuid := gen_random_uuid(); note text;
BEGIN
  IF NOT public.is_admin_user() THEN RAISE EXCEPTION 'FORBIDDEN' USING ERRCODE = '42501'; END IF;
  SELECT * INTO d FROM deposits WHERE id = p_deposit_id FOR UPDATE;
  IF d.id IS NULL THEN RAISE EXCEPTION 'Deposit tidak ditemukan'; END IF;
  IF d.status <> 'pending' THEN RAISE EXCEPTION 'Deposit sudah diproses (%)', d.status; END IF;
  IF d.amount IS NULL OR d.amount <= 0 THEN RAISE EXCEPTION 'Nominal deposit tidak valid'; END IF;
  UPDATE user_balances SET balance = balance + d.amount, updated_at = now()
    WHERE visitor_id = d.visitor_id RETURNING balance, id INTO v_new, v_wallet;
  IF v_new IS NULL THEN RAISE EXCEPTION 'Akun saldo user tidak ditemukan'; END IF;
  UPDATE deposits SET status = 'approved', updated_at = now() WHERE id = d.id;
  INSERT INTO balance_transactions(visitor_id, type, amount, description, trx_id)
    VALUES (d.visitor_id, 'topup', d.amount, 'Deposit ' || upper(coalesce(d.payment_method,'')) || ' - TRX: ' || coalesce(d.trx_id,''), d.trx_id);
  v_bonus := public.deposit_bonus_amount(d.amount);
  t := coalesce(get_store_plus_info(d.visitor_id)->>'tier', 'none');
  IF t IN ('plus','plusplus') AND d.amount >= 10000 THEN
    cfg := get_store_membership_config(t);
    IF coalesce((cfg->>'deposit_bonus_enabled')::boolean, false) AND coalesce((cfg->>'deposit_bonus_pct')::int, 0) > 0 THEN
      SELECT coalesce(sum((items->>'bonus')::bigint) FILTER (WHERE (created_at AT TIME ZONE 'Asia/Jakarta')::date = today), 0), coalesce(sum((items->>'bonus')::bigint), 0)
        INTO used_d, used_m FROM store_member_benefit_grants
        WHERE user_balance_id = v_wallet AND kind = 'deposit_bonus' AND created_at >= (date_trunc('month', now() AT TIME ZONE 'Asia/Jakarta') AT TIME ZONE 'Asia/Jakarta');
      m := floor(d.amount * (cfg->>'deposit_bonus_pct')::int / 100.0)::bigint;
      m := least(m, coalesce(nullif((cfg->>'deposit_bonus_max_tx')::bigint, 0), m));
      m := least(m, coalesce(nullif((cfg->>'deposit_bonus_max_day')::bigint, 0) - used_d, m));
      m := least(m, coalesce(nullif((cfg->>'deposit_bonus_max_month')::bigint, 0) - used_m, m));
      IF m > v_bonus THEN v_bonus := m; pct := (cfg->>'deposit_bonus_pct')::int; member := true; END IF;
    END IF;
  END IF;
  IF v_bonus > 0 THEN
    note := CASE WHEN member THEN '🎁 Bonus deposit ' || _tier_label(t) || ' ' || pct || '%' ELSE '🎁 Bonus 10% deposit' END;
    INSERT INTO game_balance(visitor_id, amount, total_earned) VALUES (d.visitor_id, v_bonus::int, v_bonus::int)
      ON CONFLICT (visitor_id) DO UPDATE SET amount = game_balance.amount + excluded.amount, total_earned = game_balance.total_earned + excluded.total_earned, updated_at = now();
    INSERT INTO game_balance_transactions(visitor_id, type, amount, description, reference_id) VALUES (d.visitor_id, 'bonus', v_bonus::int, note, d.trx_id);
    INSERT INTO balance_transactions(visitor_id, type, amount, description, trx_id)
      VALUES (d.visitor_id, 'topup_bonus', v_bonus, note || ' → Saldo IN (TRX: ' || coalesce(d.trx_id,'') || ')', d.trx_id);
    IF member THEN
      INSERT INTO store_member_benefit_grants(id, user_balance_id, visitor_id, tier, kind, period_key, summary, items)
      VALUES (gid, v_wallet, d.visitor_id, t, 'deposit_bonus', 'dep:' || d.id, note || ': Rp' || v_bonus || ' Saldo IN dari deposit Rp' || d.amount,
        jsonb_build_object('deposit', d.amount, 'bonus', v_bonus, 'pct', pct, 'trx', d.trx_id));
      PERFORM txmail_enqueue('mbgrant:' || gid, 'membership_benefit', 'customer', d.visitor_id, jsonb_build_object('ref', d.trx_id, 'product', 'Bonus deposit ' || _tier_label(t), 'amount', v_bonus,
        'description', 'Bonus Saldo IN dari deposit Rp' || d.amount, 'status', 'Dikreditkan', 'at', now()));
    END IF;
  END IF;
  INSERT INTO admin_action_log(admin_user_id, actor, user_balance_id, visitor_id, action, reason, status_before, status_after)
    VALUES (auth.uid(), 'admin:' || coalesce(auth.jwt() ->> 'email', auth.uid()::text), v_wallet, d.visitor_id, 'deposit_approved',
            'Deposit ' || coalesce(d.trx_id,'') || ' disetujui',
            jsonb_build_object('balance', v_new - d.amount, 'deposit_status', 'pending'),
            jsonb_build_object('balance', v_new, 'deposit_status', 'approved', 'amount', d.amount, 'bonus', v_bonus, 'bonus_pct', pct));
  RETURN jsonb_build_object('ok', true, 'amount', d.amount, 'bonus', v_bonus, 'bonus_pct', pct, 'balance', v_new, 'visitor_id', d.visitor_id);
END $$;

-- ===== data tambahan untuk halaman Membership =====
CREATE OR REPLACE FUNCTION public.store_membership_extras(p_ub uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE vid text; uname text; eff boolean; t text; p record; cfg jsonb; today date := (now() AT TIME ZONE 'Asia/Jakarta')::date;
BEGIN
  SELECT visitor_id, username, member_effect_off INTO vid, uname, eff FROM user_balances WHERE id = p_ub;
  t := coalesce(get_store_plus_info(vid)->>'tier', 'none');
  SELECT * INTO p FROM _member_period(vid, CASE WHEN t = 'none' THEN 'premium' ELSE t END);
  IF t <> 'none' THEN cfg := get_store_membership_config(t); END IF;
  RETURN jsonb_build_object(
    'effect_off', coalesce(eff, false),
    'grants', (SELECT coalesce(jsonb_agg(to_jsonb(g)), '[]'::jsonb) FROM (SELECT kind, tier, period_key, summary, items, created_at FROM store_member_benefit_grants WHERE user_balance_id = p_ub ORDER BY created_at DESC LIMIT 120) g),
    'perks', (SELECT coalesce(jsonb_agg(to_jsonb(k)), '[]'::jsonb) FROM (SELECT kind, sum(granted)::int AS granted, sum(used)::int AS used, max(expires_at) AS expires_at FROM store_member_perks WHERE user_balance_id = p_ub AND expires_at > now() GROUP BY kind) k),
    'period', CASE WHEN t <> 'none' AND p.pstart IS NOT NULL THEN jsonb_build_object('start', p.pstart, 'end', p.pend, 'since', p.anchor, 'until', p.tier_end) END,
    'today_done', EXISTS (SELECT 1 FROM store_member_benefit_grants WHERE user_balance_id = p_ub AND kind = 'daily' AND period_key = 'd:' || today),
    'anon_until', (SELECT max(expires_at) FROM anon_premium_subscriptions WHERE user_balance_id = p_ub AND is_active AND expires_at > now()),
    'anon_vouchers', (SELECT coalesce(jsonb_agg(to_jsonb(v)), '[]'::jsonb) FROM (SELECT code, days, used_count, max_uses, expires_at FROM anon_premium_vouchers WHERE note = 'Membership @' || uname ORDER BY created_at DESC LIMIT 6) v),
    'streak', (SELECT jsonb_build_object('protectors', coalesce(freeze_count, 0), 'coins', coalesce(streak_coins, 0)) FROM daily_streaks WHERE visitor_id = vid),
    'deposit_bonus', CASE WHEN t IN ('plus','plusplus') THEN jsonb_build_object('pct', (cfg->>'deposit_bonus_pct')::int, 'max_tx', (cfg->>'deposit_bonus_max_tx')::bigint, 'max_day', (cfg->>'deposit_bonus_max_day')::bigint, 'max_month', (cfg->>'deposit_bonus_max_month')::bigint,
      'used_month', (SELECT coalesce(sum((items->>'bonus')::bigint), 0) FROM store_member_benefit_grants WHERE user_balance_id = p_ub AND kind = 'deposit_bonus' AND created_at >= (date_trunc('month', now() AT TIME ZONE 'Asia/Jakarta') AT TIME ZONE 'Asia/Jakarta'))) END);
END $$;
REVOKE ALL ON FUNCTION public.store_membership_extras(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.store_membership_extras(uuid) TO service_role;

-- ===== Event Tahun Baru 2027 =====
CREATE OR REPLACE FUNCTION public.new_year_config() RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object('enabled', true, 'date', '2027-01-01', 'voucher_amount', 2000, 'voucher_min_purchase', 0, 'voucher_valid_days', 7,
    'storage_mb', 20480, 'storage_days', 30, 'free_plus_slots', 10, 'free_plus_days', 30)
   || coalesce((SELECT setting_value::jsonb FROM admin_settings WHERE setting_key = 'new_year_2027' LIMIT 1), '{}'::jsonb);
$$;
GRANT EXECUTE ON FUNCTION public.new_year_config() TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.admin_set_new_year_config(p_config jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE old jsonb := new_year_config(); v jsonb := old; k text; val jsonb;
BEGIN
  IF NOT is_admin_user() THEN RAISE EXCEPTION 'FORBIDDEN' USING ERRCODE = '42501'; END IF;
  FOR k, val IN SELECT key, value FROM jsonb_each(p_config) LOOP
    IF NOT old ? k OR k = 'date' THEN CONTINUE; END IF;
    IF jsonb_typeof(old->k) = 'boolean' THEN
      IF jsonb_typeof(val) <> 'boolean' THEN RAISE EXCEPTION 'INVALID_BOOLEAN %', k; END IF;
    ELSIF jsonb_typeof(val) <> 'number' OR (val::text)::numeric < 0 OR (val::text)::numeric > 10000000 OR (val::text)::numeric <> trunc((val::text)::numeric) THEN RAISE EXCEPTION 'INVALID_NUMBER %', k;
    END IF;
    v := v || jsonb_build_object(k, val);
  END LOOP;
  INSERT INTO admin_settings(setting_key, setting_value) VALUES ('new_year_2027', v::text) ON CONFLICT (setting_key) DO UPDATE SET setting_value = excluded.setting_value, updated_at = now();
  PERFORM _admin_log('new_year_config', 'Pengaturan Event Tahun Baru', old, v);
  RETURN v;
END $$;
REVOKE ALL ON FUNCTION public.admin_set_new_year_config(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_new_year_config(jsonb) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.new_year_claim(p_ub uuid, p_kind text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE cfg jsonb := new_year_config(); vid text; uname text; today date := (now() AT TIME ZONE 'Asia/Jakarta')::date; key text := 'ny2027:' || p_kind;
  gid uuid := gen_random_uuid(); code text; n int; plan store_premium_plans; start_at timestamptz; exp timestamptz; summary text;
BEGIN
  IF p_kind NOT IN ('voucher','storage','free_plus') THEN RETURN jsonb_build_object('ok', false, 'error', 'Hadiah tidak dikenal'); END IF;
  IF NOT (cfg->>'enabled')::boolean OR today <> (cfg->>'date')::date THEN
    RETURN jsonb_build_object('ok', false, 'error', CASE WHEN today < (cfg->>'date')::date THEN 'Klaim dibuka 1 Januari 2027 pukul 00.00 WIB.' ELSE 'Masa klaim Event Tahun Baru sudah berakhir.' END);
  END IF;
  IF p_kind = 'free_plus' THEN PERFORM pg_advisory_xact_lock(hashtext('ny2027:free_plus')); END IF;
  SELECT visitor_id, username INTO vid, uname FROM user_balances WHERE id = p_ub FOR UPDATE;
  IF vid IS NULL THEN RETURN jsonb_build_object('ok', false, 'error', 'Login akun saldo dulu.'); END IF;
  IF is_account_banned(vid) THEN RETURN jsonb_build_object('ok', false, 'error', 'Akun diblokir.'); END IF;
  IF EXISTS (SELECT 1 FROM store_member_benefit_grants WHERE user_balance_id = p_ub AND kind = 'event' AND period_key = key) THEN
    RETURN jsonb_build_object('ok', false, 'claimed', true, 'error', 'Hadiah ini sudah kamu klaim.');
  END IF;
  IF p_kind = 'voucher' THEN
    code := 'NY27-' || upper(substr(md5(gid::text), 1, 10));
    summary := 'Voucher Tahun Baru Rp' || (cfg->>'voucher_amount');
    INSERT INTO discount_vouchers(code, discount_amount, max_uses, used_count, is_active, expires_at, visitor_id, user_balance_id, source, min_purchase)
    VALUES (code, (cfg->>'voucher_amount')::bigint, 1, 0, true, now() + make_interval(days => greatest(1, (cfg->>'voucher_valid_days')::int)), vid, p_ub, 'new_year_2027', (cfg->>'voucher_min_purchase')::bigint);
    INSERT INTO store_member_benefit_grants(id, user_balance_id, visitor_id, kind, period_key, summary, items) VALUES (gid, p_ub, vid, 'event', key, summary, jsonb_build_object('voucher', code, 'amount', (cfg->>'voucher_amount')::bigint));
    PERFORM create_notification(vid, '🎆 Voucher Tahun Baru', summary || ' sudah masuk ke Voucher Saya. Kode: ' || code, 'success', NULL);
    RETURN jsonb_build_object('ok', true, 'summary', summary, 'voucher', code);
  ELSIF p_kind = 'storage' THEN
    exp := now() + make_interval(days => greatest(1, (cfg->>'storage_days')::int));
    summary := 'Bonus Storage Musik ' || round((cfg->>'storage_mb')::numeric / 1024, 1) || ' GB selama ' || (cfg->>'storage_days') || ' hari';
    INSERT INTO store_member_benefit_grants(id, user_balance_id, visitor_id, kind, period_key, summary, items) VALUES (gid, p_ub, vid, 'event', key, summary, jsonb_build_object('storage_mb', (cfg->>'storage_mb')::bigint, 'expires_at', exp));
    INSERT INTO user_music_storage(visitor_id, storage_mb, voucher_code, expires_at) VALUES (vid, (cfg->>'storage_mb')::bigint, 'NY2027-' || upper(substr(gid::text, 1, 8)), exp);
    PERFORM create_notification(vid, '🎁 Bonus Storage Tahun Baru aktif', summary, 'success', NULL);
    PERFORM txmail_enqueue('ny2027:storage:' || p_ub, 'event_reward', 'customer', vid, jsonb_build_object('ref', 'NY2027-STORAGE', 'product', 'Bonus Storage Tahun Baru', 'description', summary, 'duration', to_char(exp AT TIME ZONE 'Asia/Jakarta', 'DD Mon YYYY HH24:MI') || ' WIB', 'status', 'Aktif', 'at', now()));
    RETURN jsonb_build_object('ok', true, 'summary', summary, 'expires_at', exp);
  ELSE
    SELECT count(*) INTO n FROM store_member_benefit_grants WHERE kind = 'event' AND period_key = key;
    IF n >= (cfg->>'free_plus_slots')::int THEN RETURN jsonb_build_object('ok', false, 'full', true, 'error', 'Kuota ' || (cfg->>'free_plus_slots') || ' penerima sudah habis.'); END IF;
    SELECT * INTO plan FROM store_premium_plans WHERE tier = 'plus' ORDER BY duration_days LIMIT 1;
    SELECT greatest(now(), coalesce(max(expires_at), now())) INTO start_at FROM store_premium_subscriptions WHERE user_balance_id = p_ub AND tier = 'plus' AND is_active AND expires_at > now();
    exp := start_at + make_interval(days => greatest(1, (cfg->>'free_plus_days')::int));
    summary := 'Membership+ gratis ' || (cfg->>'free_plus_days') || ' hari (penerima ke-' || (n + 1) || ')';
    INSERT INTO store_member_benefit_grants(id, user_balance_id, visitor_id, tier, kind, period_key, summary, items) VALUES (gid, p_ub, vid, 'plus', 'event', key, summary, jsonb_build_object('slot', n + 1, 'expires_at', exp));
    INSERT INTO store_premium_subscriptions(visitor_id, user_balance_id, plan_id, plan_name, duration_days, price_paid, starts_at, expires_at, is_active, tier, purchase_ref, buyer_balance_id, recipient_username)
    VALUES (vid, p_ub, plan.id, 'Membership+ Gratis Tahun Baru 2027', (cfg->>'free_plus_days')::int, 0, start_at, exp, true, 'plus', 'ny2027:' || p_ub, p_ub, uname);
    PERFORM create_notification(vid, '🎉 Membership+ gratis aktif', summary || '. Aktif sampai ' || to_char(exp AT TIME ZONE 'Asia/Jakarta', 'DD Mon YYYY HH24:MI') || ' WIB.', 'success', NULL);
    PERFORM txmail_enqueue('ny2027:free:' || p_ub, 'event_reward', 'customer', vid, jsonb_build_object('ref', 'NY2027-FREE-' || (n + 1), 'product', 'Free Membership+ New Year', 'description', summary, 'duration', to_char(exp AT TIME ZONE 'Asia/Jakarta', 'DD Mon YYYY HH24:MI') || ' WIB', 'status', 'Aktif', 'at', now()));
    PERFORM store_membership_grant(p_ub);
    RETURN jsonb_build_object('ok', true, 'summary', summary, 'slot', n + 1, 'expires_at', exp);
  END IF;
END $$;
REVOKE ALL ON FUNCTION public.new_year_claim(uuid,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.new_year_claim(uuid,text) TO service_role;

CREATE OR REPLACE FUNCTION public.new_year_state(p_ub uuid) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object('config', c.cfg, 'today', (now() AT TIME ZONE 'Asia/Jakarta')::date, 'claim_open', (c.cfg->>'enabled')::boolean AND (now() AT TIME ZONE 'Asia/Jakarta')::date = (c.cfg->>'date')::date,
    'free_taken', (SELECT count(*) FROM store_member_benefit_grants WHERE kind = 'event' AND period_key = 'ny2027:free_plus'),
    'winners', (SELECT coalesce(jsonb_agg(jsonb_build_object('name', left(u.username, 2) || '***', 'slot', g.items->'slot', 'at', g.created_at) ORDER BY g.created_at), '[]'::jsonb)
      FROM store_member_benefit_grants g JOIN user_balances u ON u.id = g.user_balance_id WHERE g.kind = 'event' AND g.period_key = 'ny2027:free_plus'),
    'claims', (SELECT coalesce(jsonb_agg(jsonb_build_object('kind', replace(period_key, 'ny2027:', ''), 'summary', summary, 'items', items, 'at', created_at) ORDER BY created_at), '[]'::jsonb)
      FROM store_member_benefit_grants WHERE p_ub IS NOT NULL AND user_balance_id = p_ub AND kind = 'event' AND period_key LIKE 'ny2027:%'),
    'schedule', (SELECT coalesce(jsonb_agg(jsonb_build_object('id', id, 'percent', percent, 'starts_at', starts_at, 'ends_at', ends_at, 'enabled', enabled, 'max_cut', max_cut) ORDER BY starts_at), '[]'::jsonb) FROM discount_events WHERE id LIKE 'new-year-2027%'))
  FROM (SELECT new_year_config() AS cfg) c;
$$;
REVOKE ALL ON FUNCTION public.new_year_state(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.new_year_state(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.new_year_voucher_sweep() RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r record; n int := 0; x jsonb;
BEGIN
  FOR r IN SELECT id FROM user_balances LOOP
    BEGIN x := new_year_claim(r.id, 'voucher'); IF (x->>'ok')::boolean THEN n := n + 1; END IF; EXCEPTION WHEN OTHERS THEN NULL; END;
  END LOOP;
  RETURN n;
END $$;
REVOKE ALL ON FUNCTION public.new_year_voucher_sweep() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.new_year_voucher_sweep() TO service_role;

CREATE OR REPLACE FUNCTION public.admin_new_year_report() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT is_admin_user() THEN RAISE EXCEPTION 'FORBIDDEN' USING ERRCODE = '42501'; END IF;
  RETURN jsonb_build_object(
    'vouchers', (SELECT count(*) FROM store_member_benefit_grants WHERE kind = 'event' AND period_key = 'ny2027:voucher'),
    'vouchers_used', (SELECT count(*) FROM discount_vouchers WHERE source = 'new_year_2027' AND used_count > 0),
    'storage', (SELECT count(*) FROM store_member_benefit_grants WHERE kind = 'event' AND period_key = 'ny2027:storage'),
    'free_plus', (SELECT coalesce(jsonb_agg(jsonb_build_object('username', u.username, 'slot', g.items->'slot', 'at', g.created_at) ORDER BY g.created_at), '[]'::jsonb)
      FROM store_member_benefit_grants g JOIN user_balances u ON u.id = g.user_balance_id WHERE g.kind = 'event' AND g.period_key = 'ny2027:free_plus'),
    'days', (SELECT coalesce(jsonb_agg(jsonb_build_object('id', e.id, 'percent', e.percent, 'starts_at', e.starts_at, 'ends_at', e.ends_at, 'max_cut', e.max_cut, 'max_tx_per_account', e.max_tx_per_account, 'enabled', e.enabled,
        'tx', (SELECT count(*) FROM balance_transactions b WHERE b.created_at >= e.starts_at AND b.created_at < e.ends_at AND (b.amount < 0 OR b.type = 'purchase')),
        'revenue', (SELECT coalesce(sum(abs(b.amount)), 0) FROM balance_transactions b WHERE b.created_at >= e.starts_at AND b.created_at < e.ends_at AND (b.amount < 0 OR b.type = 'purchase'))) ORDER BY e.starts_at), '[]'::jsonb)
      FROM discount_events e WHERE e.id LIKE 'new-year-2027%'));
END $$;
REVOKE ALL ON FUNCTION public.admin_new_year_report() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_new_year_report() TO authenticated, service_role;

SELECT cron.schedule('store-membership-benefits', '3 * * * *', 'SELECT public.store_membership_benefits_tick();');
SELECT cron.schedule('new-year-2027-voucher', '1 17 31 12 *', 'SELECT public.new_year_voucher_sweep();');
