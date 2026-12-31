-- ===== 1. PIN: perangkat yang login ke akun dikenali lewat device_visitor_id =====
CREATE OR REPLACE FUNCTION public.pin_account_visitor_id(p_visitor_id text)
 RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT coalesce(
    (SELECT visitor_id FROM user_balances WHERE visitor_id = p_visitor_id LIMIT 1),
    (SELECT ub.visitor_id FROM user_balances ub WHERE ub.id = get_active_user_balance_id(p_visitor_id)),
    (SELECT ub.visitor_id FROM balance_login_history h JOIN user_balances ub ON ub.id = h.user_balance_id
       WHERE h.device_visitor_id = p_visitor_id ORDER BY h.logged_in_at DESC LIMIT 1),
    (SELECT ub.visitor_id FROM user_balances ub JOIN game_profiles g ON g.user_balance_id = ub.id WHERE g.visitor_id = p_visitor_id LIMIT 1),
    p_visitor_id
  );
$function$;

CREATE OR REPLACE FUNCTION public.pin_linked_visitor_ids(p_visitor_id text)
 RETURNS text[] LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  WITH acc AS (SELECT id FROM user_balances WHERE visitor_id = public.pin_account_visitor_id(p_visitor_id))
  SELECT array_agg(DISTINCT v) FROM (
    SELECT p_visitor_id AS v
    UNION SELECT public.pin_account_visitor_id(p_visitor_id)
    UNION SELECT h.visitor_id FROM balance_login_history h JOIN acc ON acc.id = h.user_balance_id
    UNION SELECT h.device_visitor_id FROM balance_login_history h JOIN acc ON acc.id = h.user_balance_id
    UNION SELECT g.visitor_id FROM game_profiles g JOIN acc ON acc.id = g.user_balance_id
  ) s WHERE v IS NOT NULL;
$function$;

CREATE INDEX IF NOT EXISTS idx_blh_device_visitor ON public.balance_login_history (device_visitor_id, logged_in_at DESC);

-- ===== 2. Kolom baru =====
ALTER TABLE public.store_premium_plans ADD COLUMN IF NOT EXISTS tier text NOT NULL DEFAULT 'premium';
ALTER TABLE public.store_premium_plans DROP CONSTRAINT IF EXISTS store_premium_plans_tier_chk;
ALTER TABLE public.store_premium_plans ADD CONSTRAINT store_premium_plans_tier_chk CHECK (tier IN ('premium','plus'));

ALTER TABLE public.store_premium_subscriptions
  ADD COLUMN IF NOT EXISTS tier text NOT NULL DEFAULT 'premium',
  ADD COLUMN IF NOT EXISTS gifted_by_balance_id uuid,
  ADD COLUMN IF NOT EXISTS gifted_by_name text,
  ADD COLUMN IF NOT EXISTS purchase_ref text;
ALTER TABLE public.store_premium_subscriptions DROP CONSTRAINT IF EXISTS store_premium_subs_tier_chk;
ALTER TABLE public.store_premium_subscriptions ADD CONSTRAINT store_premium_subs_tier_chk CHECK (tier IN ('premium','plus'));
CREATE UNIQUE INDEX IF NOT EXISTS store_premium_subs_purchase_ref ON public.store_premium_subscriptions (purchase_ref) WHERE purchase_ref IS NOT NULL;

ALTER TABLE public.products ADD COLUMN IF NOT EXISTS plus_discount_eligible boolean NOT NULL DEFAULT false;
ALTER TABLE public.support_tickets ADD COLUMN IF NOT EXISTS member_tier text;

-- ===== 3. Entitlement =====
CREATE OR REPLACE FUNCTION public._store_active_subs(p_visitor_id text)
 RETURNS SETOF public.store_premium_subscriptions LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  WITH acc AS (SELECT coalesce(public.get_active_user_balance_id(p_visitor_id),
                               (SELECT id FROM user_balances WHERE visitor_id = p_visitor_id LIMIT 1)) AS id)
  SELECT s.* FROM store_premium_subscriptions s, acc
  WHERE s.is_active AND s.expires_at > now()
    AND (s.visitor_id = p_visitor_id
      OR (acc.id IS NOT NULL AND (s.user_balance_id = acc.id OR s.visitor_id IN (
            SELECT h.visitor_id FROM balance_login_history h WHERE h.user_balance_id = acc.id
            UNION SELECT u.visitor_id FROM user_balances u WHERE u.id = acc.id))));
$function$;
REVOKE ALL ON FUNCTION public._store_active_subs(text) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.get_store_plus_info(p_visitor_id text)
 RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT jsonb_build_object(
    'tier', CASE WHEN count(*) FILTER (WHERE ok) = 0 THEN 'none'
                 WHEN count(*) FILTER (WHERE ok AND tier = 'plus') > 0 THEN 'plus' ELSE 'premium' END,
    'plus_expires_at', max(expires_at) FILTER (WHERE ok AND tier = 'plus'),
    'premium_expires_at', max(expires_at) FILTER (WHERE ok AND tier = 'premium'),
    'plus_plan_name', (array_agg(plan_name ORDER BY expires_at DESC) FILTER (WHERE ok AND tier = 'plus'))[1],
    'plus_days_left', greatest(0, ceil(extract(epoch FROM (max(expires_at) FILTER (WHERE ok AND tier = 'plus') - now())) / 86400)::int))
  FROM (SELECT s.*, (s.locked_until IS NULL OR s.locked_until <= now()) AS ok FROM public._store_active_subs(p_visitor_id) s) x;
$function$;

CREATE OR REPLACE FUNCTION public.is_store_plus(p_visitor_id text)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$ SELECT coalesce(public.get_store_plus_info(p_visitor_id)->>'tier', 'none') = 'plus'; $function$;

-- ===== 4. Konfigurasi Membership+ =====
CREATE OR REPLACE FUNCTION public.get_store_plus_config()
 RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT jsonb_build_object(
    'discount_enabled', true, 'discount_pct', 8, 'discount_max', 10000, 'discount_min_purchase', 50000, 'discount_stack_voucher', false,
    'vouchers_enabled', true, 'voucher_count', 4, 'voucher_amount', 5000, 'voucher_min_purchase', 50000, 'voucher_valid_days', 30,
    'flash_early_minutes', 60, 'chat_priority', true,
    'weekly_enabled', true, 'weekly_credits', 15,
    'monthly_enabled', true, 'monthly_gems', 150, 'monthly_credits', 0,
    'giftbox_enabled', true, 'giftbox_credits', 30, 'giftbox_gems', 100, 'giftbox_storage_mb', 512, 'giftbox_voucher_amount', 5000,
    'gift_enabled', true
  ) || COALESCE((SELECT setting_value::jsonb FROM public.admin_settings WHERE setting_key = 'store_plus_benefits' LIMIT 1), '{}'::jsonb);
$function$;

CREATE OR REPLACE FUNCTION public._admin_log(p_action text, p_reason text, p_before jsonb, p_after jsonb)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.admin_action_log (admin_user_id, actor, action, reason, status_before, status_after)
  VALUES (auth.uid(), CASE WHEN auth.uid() IS NULL THEN 'system' ELSE 'admin' END, p_action, p_reason, p_before, p_after);
EXCEPTION WHEN OTHERS THEN NULL;
END $function$;
REVOKE ALL ON FUNCTION public._admin_log(text, text, jsonb, jsonb) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.admin_set_store_plus_config(p_config jsonb)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE v jsonb; old jsonb := public.get_store_plus_config();
  b CONSTANT text[] := ARRAY['discount_enabled','discount_stack_voucher','vouchers_enabled','chat_priority','weekly_enabled','monthly_enabled','giftbox_enabled','gift_enabled'];
  n CONSTANT text[] := ARRAY['discount_pct','discount_max','discount_min_purchase','voucher_count','voucher_amount','voucher_min_purchase','voucher_valid_days','flash_early_minutes','weekly_credits','monthly_gems','monthly_credits','giftbox_credits','giftbox_gems','giftbox_storage_mb','giftbox_voucher_amount'];
  mx CONSTANT int[] := ARRAY[50, 1000000, 100000000, 10, 1000000, 100000000, 365, 1440, 1000, 5000, 5000, 5000, 5000, 102400, 1000000];
  k text; i int;
BEGIN
  IF NOT public.is_admin_user() THEN RAISE EXCEPTION 'FORBIDDEN' USING ERRCODE = '42501'; END IF;
  v := '{}'::jsonb;
  FOREACH k IN ARRAY b LOOP
    v := v || jsonb_build_object(k, COALESCE((p_config->>k)::boolean, (old->>k)::boolean));
  END LOOP;
  FOR i IN 1..array_length(n, 1) LOOP
    v := v || jsonb_build_object(n[i], LEAST(GREATEST(COALESCE((p_config->>n[i])::numeric::int, (old->>n[i])::int), 0), mx[i]));
  END LOOP;
  INSERT INTO public.admin_settings (setting_key, setting_value) VALUES ('store_plus_benefits', v::text) ON CONFLICT DO NOTHING;
  UPDATE public.admin_settings SET setting_value = v::text, updated_at = now() WHERE setting_key = 'store_plus_benefits';
  PERFORM public._admin_log('store_plus_config', 'Ubah pengaturan Membership+', old, v);
  RETURN v;
END $function$;

CREATE OR REPLACE FUNCTION public.admin_set_product_plus_eligible(p_product_id uuid, p_on boolean)
 RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE old boolean; t text;
BEGIN
  IF NOT public.is_admin_user() THEN RAISE EXCEPTION 'FORBIDDEN' USING ERRCODE = '42501'; END IF;
  SELECT plus_discount_eligible, title INTO old, t FROM public.products WHERE id = p_product_id;
  IF NOT FOUND THEN RETURN false; END IF;
  UPDATE public.products SET plus_discount_eligible = COALESCE(p_on, false) WHERE id = p_product_id;
  PERFORM public._admin_log('store_plus_product', 'Diskon Membership+ untuk produk: ' || COALESCE(t, ''),
    jsonb_build_object('product_id', p_product_id, 'eligible', old), jsonb_build_object('product_id', p_product_id, 'eligible', COALESCE(p_on, false)));
  RETURN true;
END $function$;

CREATE OR REPLACE FUNCTION public.trg_store_plan_audit()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  PERFORM public._admin_log('store_plan_' || lower(TG_OP), 'Paket membership: ' || COALESCE(NEW.name, OLD.name),
    CASE WHEN TG_OP = 'INSERT' THEN NULL ELSE to_jsonb(OLD) END, CASE WHEN TG_OP = 'DELETE' THEN NULL ELSE to_jsonb(NEW) END);
  RETURN COALESCE(NEW, OLD);
END $function$;
DROP TRIGGER IF EXISTS trg_store_plan_audit ON public.store_premium_plans;
CREATE TRIGGER trg_store_plan_audit AFTER INSERT OR UPDATE OR DELETE ON public.store_premium_plans
  FOR EACH ROW EXECUTE FUNCTION public.trg_store_plan_audit();

-- ===== 5. Klaim manfaat Membership+ (sekali per periode, selalu tercatat) =====
CREATE OR REPLACE FUNCTION public.claim_store_plus_reward(p_visitor_id text, p_kind text)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE cfg jsonb; v_ub uuid; v_vid text; v_today date := (now() AT TIME ZONE 'Asia/Jakarta')::date; v_period date;
  v_credits int := 0; v_gems int := 0; v_mb int := 0; v_vamt int := 0; v_vcount int := 0; v_vmin int := 0; v_vdays int := 30;
  v_summary text; v_claim uuid; v_code text; v_codes text[] := '{}'; i int; v_title text; v_ref text;
BEGIN
  IF p_kind NOT IN ('weekly', 'monthly', 'vouchers', 'giftbox') THEN RETURN jsonb_build_object('ok', false, 'error', 'Jenis manfaat tidak valid'); END IF;
  IF NOT public.is_store_plus(p_visitor_id) THEN RETURN jsonb_build_object('ok', false, 'error', 'Khusus Membership+ aktif'); END IF;
  cfg := public.get_store_plus_config();
  v_vmin := COALESCE((cfg->>'voucher_min_purchase')::int, 0); v_vdays := GREATEST(1, COALESCE((cfg->>'voucher_valid_days')::int, 30));
  IF p_kind = 'weekly' THEN
    IF NOT COALESCE((cfg->>'weekly_enabled')::boolean, false) THEN RETURN jsonb_build_object('ok', false, 'error', 'Bonus mingguan sedang dinonaktifkan admin'); END IF;
    v_period := date_trunc('week', v_today)::date; v_credits := COALESCE((cfg->>'weekly_credits')::int, 0); v_title := '🎮 Bonus Mingguan Membership+';
  ELSIF p_kind = 'monthly' THEN
    IF NOT COALESCE((cfg->>'monthly_enabled')::boolean, false) THEN RETURN jsonb_build_object('ok', false, 'error', 'Bonus bulanan sedang dinonaktifkan admin'); END IF;
    v_period := date_trunc('month', v_today)::date; v_gems := COALESCE((cfg->>'monthly_gems')::int, 0); v_credits := COALESCE((cfg->>'monthly_credits')::int, 0); v_title := '💎 Bonus Bulanan Membership+';
  ELSIF p_kind = 'vouchers' THEN
    IF NOT COALESCE((cfg->>'vouchers_enabled')::boolean, false) THEN RETURN jsonb_build_object('ok', false, 'error', 'Voucher eksklusif sedang dinonaktifkan admin'); END IF;
    v_period := date_trunc('month', v_today)::date; v_vcount := COALESCE((cfg->>'voucher_count')::int, 0); v_vamt := COALESCE((cfg->>'voucher_amount')::int, 0); v_title := '🎟️ Voucher Membership+';
    IF v_vcount <= 0 OR v_vamt <= 0 THEN RETURN jsonb_build_object('ok', false, 'error', 'Voucher belum diatur admin'); END IF;
  ELSE
    IF NOT COALESCE((cfg->>'giftbox_enabled')::boolean, false) THEN RETURN jsonb_build_object('ok', false, 'error', 'Gift Box sedang dinonaktifkan admin'); END IF;
    v_period := date_trunc('month', v_today)::date; v_credits := COALESCE((cfg->>'giftbox_credits')::int, 0); v_gems := COALESCE((cfg->>'giftbox_gems')::int, 0);
    v_mb := COALESCE((cfg->>'giftbox_storage_mb')::int, 0); v_vamt := COALESCE((cfg->>'giftbox_voucher_amount')::int, 0); v_vcount := CASE WHEN v_vamt > 0 THEN 1 ELSE 0 END;
    v_title := '🎁 Gift Box Membership+';
  END IF;
  IF v_credits <= 0 AND v_gems <= 0 AND v_mb <= 0 AND v_vcount <= 0 THEN RETURN jsonb_build_object('ok', false, 'error', 'Hadiah belum diatur admin'); END IF;

  v_ub := coalesce(public.get_active_user_balance_id(p_visitor_id), (SELECT id FROM user_balances WHERE visitor_id = p_visitor_id LIMIT 1));
  v_vid := coalesce((SELECT visitor_id FROM user_balances WHERE id = v_ub), p_visitor_id);
  v_summary := concat_ws(' + ',
    CASE WHEN v_credits > 0 THEN v_credits || ' Kredit Game' END,
    CASE WHEN v_gems > 0 THEN v_gems || ' Gems' END,
    CASE WHEN v_mb > 0 THEN v_mb || ' MB Storage Musik (30 hari)' END,
    CASE WHEN v_vcount > 0 THEN v_vcount || ' voucher Rp' || replace(to_char(v_vamt, 'FM999,999,999'), ',', '.') END);
  v_ref := 'PLUS-' || upper(p_kind) || '-' || to_char(v_period, 'YYYYMMDD');

  BEGIN
    INSERT INTO public.store_premium_voucher_claims (visitor_id, user_balance_id, voucher_code, claim_date, claim_type, reward_summary)
    VALUES (v_vid, v_ub, v_ref, v_period, 'plus_' || p_kind, v_summary) RETURNING id INTO v_claim;
  EXCEPTION WHEN unique_violation THEN
    RETURN jsonb_build_object('ok', false, 'error', CASE WHEN p_kind = 'weekly' THEN 'Bonus minggu ini sudah diklaim' ELSE 'Sudah diklaim bulan ini' END);
  END;

  IF v_credits > 0 THEN PERFORM public.add_account_credits(v_vid, v_credits); END IF;
  IF v_gems > 0 THEN PERFORM public.add_account_gems(v_vid, v_gems); END IF;
  IF v_mb > 0 THEN
    INSERT INTO public.user_music_storage (visitor_id, storage_mb, voucher_code, expires_at)
    VALUES (v_vid, v_mb, 'GIFTBOX-' || to_char(v_period, 'YYYYMM') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6)), now() + interval '30 days');
  END IF;
  FOR i IN 1..v_vcount LOOP
    LOOP
      v_code := 'PLUS-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
      EXIT WHEN NOT EXISTS (SELECT 1 FROM public.discount_vouchers WHERE code = v_code);
    END LOOP;
    INSERT INTO public.discount_vouchers (code, discount_amount, max_uses, used_count, is_active, expires_at, visitor_id, user_balance_id, source, min_purchase)
    VALUES (v_code, v_vamt, 1, 0, true, now() + make_interval(days => v_vdays), v_vid, v_ub, CASE WHEN p_kind = 'vouchers' THEN 'plus_monthly' ELSE 'plus_giftbox' END, v_vmin);
    v_codes := v_codes || v_code;
  END LOOP;

  PERFORM public.create_notification(v_vid, v_title, v_summary || ' berhasil masuk ke akun kamu.', 'success', NULL);
  BEGIN
    PERFORM public.txmail_enqueue('plusclaim:' || v_claim, 'membership_benefit', 'customer', v_vid,
      jsonb_build_object('ref', v_ref, 'product', v_title, 'description', v_summary, 'status', 'Diklaim', 'at', now()));
    PERFORM public.txmail_kick();
  EXCEPTION WHEN OTHERS THEN NULL; END;
  RETURN jsonb_build_object('ok', true, 'summary', v_summary, 'credits', v_credits, 'gems', v_gems, 'storage_mb', v_mb, 'vouchers', to_jsonb(v_codes));
END $function$;

CREATE OR REPLACE FUNCTION public.get_store_plus_state(p_visitor_id text)
 RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE v_ub uuid; v_vid text; v_today date := (now() AT TIME ZONE 'Asia/Jakarta')::date; w date; m date;
BEGIN
  IF coalesce(length(p_visitor_id), 0) < 8 THEN
    RETURN jsonb_build_object('info', jsonb_build_object('tier', 'none'), 'config', public.get_store_plus_config(), 'claims', '{}'::jsonb, 'vouchers', '[]'::jsonb, 'history', '[]'::jsonb);
  END IF;
  v_ub := coalesce(public.get_active_user_balance_id(p_visitor_id), (SELECT id FROM user_balances WHERE visitor_id = p_visitor_id LIMIT 1));
  v_vid := coalesce((SELECT visitor_id FROM user_balances WHERE id = v_ub), p_visitor_id);
  w := date_trunc('week', v_today)::date; m := date_trunc('month', v_today)::date;
  RETURN jsonb_build_object(
    'info', public.get_store_plus_info(p_visitor_id),
    'config', public.get_store_plus_config(),
    'claims', (SELECT jsonb_build_object(
        'weekly', coalesce(bool_or(claim_type = 'plus_weekly' AND claim_date = w), false),
        'monthly', coalesce(bool_or(claim_type = 'plus_monthly' AND claim_date = m), false),
        'vouchers', coalesce(bool_or(claim_type = 'plus_vouchers' AND claim_date = m), false),
        'giftbox', coalesce(bool_or(claim_type = 'plus_giftbox' AND claim_date = m), false))
      FROM store_premium_voucher_claims c WHERE claim_type LIKE 'plus\_%' AND claim_date >= least(w, m)
        AND (c.visitor_id = v_vid OR (v_ub IS NOT NULL AND c.user_balance_id = v_ub))),
    'vouchers', coalesce((SELECT jsonb_agg(jsonb_build_object('code', d.code, 'amount', d.discount_amount, 'min_purchase', d.min_purchase,
        'expires_at', d.expires_at, 'used', d.used_count >= d.max_uses, 'expired', d.expires_at IS NOT NULL AND d.expires_at < now(), 'source', d.source) ORDER BY d.created_at DESC)
      FROM (SELECT * FROM discount_vouchers dv WHERE dv.source IN ('plus_monthly', 'plus_giftbox')
            AND (dv.visitor_id = v_vid OR (v_ub IS NOT NULL AND dv.user_balance_id = v_ub)) ORDER BY dv.created_at DESC LIMIT 40) d), '[]'::jsonb),
    'history', coalesce((SELECT jsonb_agg(jsonb_build_object('type', h.claim_type, 'summary', h.reward_summary, 'at', h.created_at) ORDER BY h.created_at DESC)
      FROM (SELECT * FROM store_premium_voucher_claims c WHERE c.claim_type LIKE 'plus\_%'
            AND (c.visitor_id = v_vid OR (v_ub IS NOT NULL AND c.user_balance_id = v_ub)) ORDER BY c.created_at DESC LIMIT 30) h), '[]'::jsonb));
END $function$;

-- ===== 6. Tiket: Membership+ di antrean teratas =====
CREATE OR REPLACE FUNCTION public.trg_ticket_premium_priority()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE v_tier text := 'none';
BEGIN
  IF NEW.visitor_id IS NOT NULL THEN v_tier := coalesce(public.get_store_plus_info(NEW.visitor_id)->>'tier', 'none'); END IF;
  IF v_tier = 'plus' AND COALESCE((public.get_store_plus_config()->>'chat_priority')::boolean, true) THEN
    NEW.is_premium_member := true; NEW.member_tier := 'plus';
    IF COALESCE(NEW.priority, 'normal') IN ('low', 'normal', 'high') THEN NEW.priority := 'urgent'; END IF;
  ELSIF v_tier IN ('plus', 'premium') AND COALESCE((public.get_store_premium_benefits()->>'chat_priority')::boolean, true) THEN
    NEW.is_premium_member := true; NEW.member_tier := 'premium';
    IF COALESCE(NEW.priority, 'normal') IN ('low', 'normal') THEN NEW.priority := 'high'; END IF;
  ELSE
    NEW.is_premium_member := false; NEW.member_tier := NULL;
  END IF;
  RETURN NEW;
END $function$;

-- ===== 7. Notifikasi Flash Sale sesuai tingkat =====
CREATE OR REPLACE FUNCTION public.trg_flash_premium_notify()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE v_title text; v_cfg jsonb; v_plus jsonb; r record;
BEGIN
  IF NEW.access_mode = 'all' OR NOT NEW.is_active THEN RETURN NEW; END IF;
  IF TG_OP = 'UPDATE' AND OLD.access_mode = NEW.access_mode AND OLD.is_active = NEW.is_active THEN RETURN NEW; END IF;
  v_cfg := public.get_store_premium_benefits(); v_plus := public.get_store_plus_config();
  IF NOT COALESCE((v_cfg->>'priority_notif_enabled')::boolean, true) THEN RETURN NEW; END IF;
  SELECT title INTO v_title FROM public.products WHERE id = NEW.product_id;
  FOR r IN SELECT DISTINCT ON (COALESCE(user_balance_id::text, visitor_id)) visitor_id, tier
           FROM public.store_premium_subscriptions
           WHERE is_active AND expires_at > now() AND (locked_until IS NULL OR locked_until <= now())
           ORDER BY COALESCE(user_balance_id::text, visitor_id), (tier = 'plus') DESC LOOP
    PERFORM public.create_notification(r.visitor_id,
      CASE WHEN NEW.access_mode = 'premium_only' THEN '👑 Flash Sale Khusus Member' WHEN r.tier = 'plus' THEN '💎 Membership+ Early Access' ELSE '⚡ Premium Early Access' END,
      COALESCE(v_title, 'Produk') || CASE WHEN NEW.access_mode = 'premium_only'
        THEN ' — promo khusus member sudah tersedia.'
        ELSE ' — kamu bisa beli ' || CASE WHEN r.tier = 'plus' THEN GREATEST(COALESCE((v_plus->>'flash_early_minutes')::int, 60), COALESCE((v_cfg->>'flash_early_minutes')::int, 30))
                                          ELSE COALESCE((v_cfg->>'flash_early_minutes')::int, 30) END || ' menit lebih awal dari user biasa.' END,
      'promo', NEW.id::text);
  END LOOP;
  RETURN NEW;
END $function$;

-- ===== 8. Pengingat masa aktif (email + notifikasi, sekali per langganan) =====
CREATE OR REPLACE FUNCTION public.store_membership_expiry_tick()
 RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE r record; ev text; k text; n int := 0; label text;
BEGIN
  FOR r IN
    SELECT s.id, s.tier, s.plan_name, s.expires_at, coalesce(u.visitor_id, s.visitor_id) AS vid
    FROM store_premium_subscriptions s LEFT JOIN user_balances u ON u.id = s.user_balance_id
    WHERE s.is_active AND s.expires_at BETWEEN now() - interval '2 days' AND now() + interval '3 days'
      AND NOT EXISTS (SELECT 1 FROM store_premium_subscriptions s2 WHERE s2.is_active AND s2.tier = s.tier AND s2.expires_at > s.expires_at
                      AND (s2.user_balance_id = s.user_balance_id OR s2.visitor_id = s.visitor_id))
  LOOP
    ev := CASE WHEN r.expires_at > now() THEN 'membership_expiring' ELSE 'membership_expired' END;
    k := 'sub:' || r.id || ':' || ev;
    CONTINUE WHEN EXISTS (SELECT 1 FROM transaction_email_outbox WHERE event_key = k);
    label := CASE WHEN r.tier = 'plus' THEN 'Membership+' ELSE 'Premium Toko' END;
    PERFORM public.txmail_enqueue(k, ev, 'customer', r.vid,
      jsonb_build_object('product', label, 'description', r.plan_name, 'duration', to_char(r.expires_at AT TIME ZONE 'Asia/Jakarta', 'DD Mon YYYY HH24:MI') || ' WIB', 'at', now()));
    PERFORM public.create_notification(r.vid,
      CASE WHEN ev = 'membership_expiring' THEN '⏳ ' || label || ' segera berakhir' ELSE '⌛ ' || label || ' sudah berakhir' END,
      CASE WHEN ev = 'membership_expiring' THEN r.plan_name || ' berakhir ' || to_char(r.expires_at AT TIME ZONE 'Asia/Jakarta', 'DD Mon YYYY HH24:MI') || ' WIB. Perpanjang supaya manfaatnya tidak terputus.'
           ELSE r.plan_name || ' sudah berakhir. Hadiah yang sudah kamu terima tetap aman.' END, 'info', NULL);
    n := n + 1;
  END LOOP;
  RETURN n;
EXCEPTION WHEN OTHERS THEN RETURN n;
END $function$;
REVOKE ALL ON FUNCTION public.store_membership_expiry_tick() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.store_membership_expiry_tick() TO service_role;

-- ===== 9. Izin =====
GRANT EXECUTE ON FUNCTION public.get_store_plus_info(text), public.is_store_plus(text), public.get_store_plus_config(),
  public.claim_store_plus_reward(text, text), public.get_store_plus_state(text) TO anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.admin_set_store_plus_config(jsonb), public.admin_set_product_plus_eligible(uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_store_plus_config(jsonb), public.admin_set_product_plus_eligible(uuid, boolean) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.txmail_enqueue(text, text, text, text, jsonb) TO service_role;