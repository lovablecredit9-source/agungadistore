-- Akun pemilik membership: riwayat login, dompet sendiri, lalu perangkat yang login ke akun (resolver yang sama dengan PIN).
CREATE OR REPLACE FUNCTION public._store_account_id(p_visitor_id text)
 RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT coalesce(public.get_active_user_balance_id(p_visitor_id),
    (SELECT id FROM user_balances WHERE visitor_id = public.pin_account_visitor_id(p_visitor_id) LIMIT 1));
$function$;
REVOKE ALL ON FUNCTION public._store_account_id(text) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public._store_active_subs(p_visitor_id text)
 RETURNS SETOF public.store_premium_subscriptions LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  WITH acc AS (SELECT public._store_account_id(p_visitor_id) AS id)
  SELECT s.* FROM store_premium_subscriptions s, acc
  WHERE s.is_active AND s.expires_at > now()
    AND (s.visitor_id = p_visitor_id
      OR (acc.id IS NOT NULL AND (s.user_balance_id = acc.id OR s.visitor_id IN (
            SELECT h.visitor_id FROM balance_login_history h WHERE h.user_balance_id = acc.id
            UNION SELECT h.device_visitor_id FROM balance_login_history h WHERE h.user_balance_id = acc.id AND h.device_visitor_id IS NOT NULL
            UNION SELECT u.visitor_id FROM user_balances u WHERE u.id = acc.id))));
$function$;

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

  v_ub := public._store_account_id(p_visitor_id);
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
  IF v_gems > 0 THEN
    PERFORM public.add_account_gems(v_vid, v_gems);
    INSERT INTO public.gem_transactions (visitor_id, amount, type, description, reference_id) VALUES (v_vid, v_gems, 'earn', v_title, v_ref);
  END IF;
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
  v_ub := public._store_account_id(p_visitor_id);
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

-- Status Premium Toko juga mengikuti akun, termasuk dari HP lain yang login ke akun itu.
CREATE OR REPLACE FUNCTION public.get_store_premium_info(p_visitor_id text)
 RETURNS TABLE(is_premium boolean, plan_name text, expires_at timestamp with time zone, days_left integer, is_locked boolean, lock_reason text, locked_until timestamp with time zone)
 LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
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
  ORDER BY s.expires_at DESC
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
$function$;
