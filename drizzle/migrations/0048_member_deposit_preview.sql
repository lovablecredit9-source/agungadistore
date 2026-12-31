CREATE OR REPLACE FUNCTION public.get_member_deposit_preview(p_amount bigint, p_visitor_id text, p_deposit_id uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE amt bigint := greatest(coalesce(p_amount, 0), 0); vid text := p_visitor_id; st text; v_bonus bigint; pct int := 10; t text := 'none'; cfg jsonb;
  m bigint; used_d bigint; used_m bigint; v_wallet uuid; g record; member boolean := false;
  today date := (now() AT TIME ZONE 'Asia/Jakarta')::date;
BEGIN
  IF p_deposit_id IS NOT NULL THEN
    SELECT amount, visitor_id, status INTO amt, vid, st FROM deposits WHERE id = p_deposit_id;
    amt := greatest(coalesce(amt, 0), 0);
  END IF;
  v_bonus := public.deposit_bonus_amount(amt);
  IF st = 'approved' THEN
    -- Sudah diproses: tampilkan bonus yang benar-benar dikreditkan.
    SELECT (items->>'bonus')::bigint AS bonus, (items->>'pct')::int AS pct, tier INTO g FROM store_member_benefit_grants
      WHERE kind = 'deposit_bonus' AND period_key = 'dep:' || p_deposit_id LIMIT 1;
    IF g.bonus IS NOT NULL THEN v_bonus := g.bonus; pct := coalesce(g.pct, pct); t := g.tier; member := true; END IF;
  ELSIF vid IS NOT NULL AND amt >= 10000 THEN
    t := coalesce(get_store_plus_info(vid)->>'tier', 'none');
    IF t IN ('plus','plusplus') THEN
      cfg := get_store_membership_config(t);
      SELECT id INTO v_wallet FROM user_balances WHERE visitor_id = vid;
      IF v_wallet IS NOT NULL AND coalesce((cfg->>'deposit_bonus_enabled')::boolean, false) AND coalesce((cfg->>'deposit_bonus_pct')::int, 0) > 0 THEN
        SELECT coalesce(sum((items->>'bonus')::bigint) FILTER (WHERE (created_at AT TIME ZONE 'Asia/Jakarta')::date = today), 0), coalesce(sum((items->>'bonus')::bigint), 0)
          INTO used_d, used_m FROM store_member_benefit_grants
          WHERE user_balance_id = v_wallet AND kind = 'deposit_bonus' AND created_at >= (date_trunc('month', now() AT TIME ZONE 'Asia/Jakarta') AT TIME ZONE 'Asia/Jakarta');
        m := floor(amt * (cfg->>'deposit_bonus_pct')::int / 100.0)::bigint;
        m := least(m, coalesce(nullif((cfg->>'deposit_bonus_max_tx')::bigint, 0), m));
        m := least(m, coalesce(nullif((cfg->>'deposit_bonus_max_day')::bigint, 0) - used_d, m));
        m := least(m, coalesce(nullif((cfg->>'deposit_bonus_max_month')::bigint, 0) - used_m, m));
        IF m > v_bonus THEN v_bonus := m; pct := (cfg->>'deposit_bonus_pct')::int; member := true; END IF;
      END IF;
    END IF;
  END IF;
  RETURN jsonb_build_object('amount', amt, 'bonus', v_bonus, 'total_saldo_in', amt + v_bonus, 'min_bonus_amount', 10000,
    'bonus_percent', pct, 'member', member, 'tier', CASE WHEN member THEN t ELSE 'none' END,
    'capped', member AND v_bonus < floor(amt * pct / 100.0)::bigint, 'min_amount', 1000, 'max_amount', 10000000);
END $$;
REVOKE ALL ON FUNCTION public.get_member_deposit_preview(bigint, text, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_member_deposit_preview(bigint, text, uuid) TO anon, authenticated, service_role;