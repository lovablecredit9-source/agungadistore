CREATE OR REPLACE FUNCTION public.admin_approve_deposit(p_deposit_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE d record; v_bonus bigint := 0; v_new bigint; v_wallet uuid; t text; cfg jsonb; pct int := 10; m bigint; used_d bigint; used_m bigint; member boolean := false;
  today date := (now() AT TIME ZONE 'Asia/Jakarta')::date; gid uuid := gen_random_uuid(); note text;
BEGIN
  IF coalesce(auth.role(), '') <> 'service_role' AND NOT public.is_admin_user() THEN RAISE EXCEPTION 'FORBIDDEN' USING ERRCODE = '42501'; END IF;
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
    VALUES (auth.uid(), CASE WHEN auth.uid() IS NULL THEN 'bot:owner' ELSE 'admin:' || coalesce(auth.jwt() ->> 'email', auth.uid()::text) END, v_wallet, d.visitor_id, 'deposit_approved',
            'Deposit ' || coalesce(d.trx_id,'') || ' disetujui',
            jsonb_build_object('balance', v_new - d.amount, 'deposit_status', 'pending'),
            jsonb_build_object('balance', v_new, 'deposit_status', 'approved', 'amount', d.amount, 'bonus', v_bonus, 'bonus_pct', pct));
  RETURN jsonb_build_object('ok', true, 'amount', d.amount, 'bonus', v_bonus, 'bonus_pct', pct, 'balance', v_new, 'visitor_id', d.visitor_id);
END $function$;

CREATE OR REPLACE FUNCTION public.admin_reject_deposit(p_deposit_id uuid, p_reason text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE d record; v_reason text := nullif(btrim(coalesce(p_reason,'')), '');
BEGIN
  IF coalesce(auth.role(), '') <> 'service_role' AND NOT public.is_admin_user() THEN RAISE EXCEPTION 'FORBIDDEN' USING ERRCODE = '42501'; END IF;
  IF v_reason IS NULL THEN RAISE EXCEPTION 'Alasan penolakan wajib diisi'; END IF;
  SELECT * INTO d FROM deposits WHERE id = p_deposit_id FOR UPDATE;
  IF d.id IS NULL THEN RAISE EXCEPTION 'Deposit tidak ditemukan'; END IF;
  IF d.status <> 'pending' THEN RAISE EXCEPTION 'Deposit sudah diproses (%)', d.status; END IF;
  UPDATE deposits SET status = 'rejected', cancel_reason = left(v_reason, 300), updated_at = now() WHERE id = d.id;
  INSERT INTO notifications(visitor_id, title, message, type, related_id)
  VALUES (d.visitor_id, 'Deposit Ditolak', 'Deposit Rp ' || to_char(d.amount, 'FM999G999G999') || ' (TRX: ' || coalesce(d.trx_id,'') || ') ditolak. Alasan: ' || left(v_reason,300) || '. Saldo tidak bertambah.', 'deposit_rejected', d.trx_id);
  RETURN jsonb_build_object('ok', true, 'status', 'rejected', 'reason', left(v_reason,300));
END $function$;

-- Jalur bot (WhatsApp/Telegram): aturan saldo & bonus yang sama dengan panel admin, idempoten.
CREATE OR REPLACE FUNCTION public.process_deposit_atomic(p_deposit_id uuid, p_action text, p_reason text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE d record; res jsonb;
BEGIN
  IF coalesce(auth.role(), '') <> 'service_role' THEN RAISE EXCEPTION 'FORBIDDEN' USING ERRCODE = '42501'; END IF;
  SELECT * INTO d FROM deposits WHERE id = p_deposit_id FOR UPDATE;
  IF d.id IS NULL THEN RETURN jsonb_build_object('error', 'deposit_not_found'); END IF;
  IF d.status <> 'pending' THEN RETURN jsonb_build_object('already', true, 'status', d.status); END IF;
  IF p_action = 'reject' THEN
    PERFORM admin_reject_deposit(p_deposit_id, coalesce(nullif(btrim(coalesce(p_reason, '')), ''), 'Ditolak admin'));
    RETURN jsonb_build_object('already', false, 'status', 'rejected');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM user_balances WHERE visitor_id = d.visitor_id) THEN RETURN jsonb_build_object('error', 'balance_not_found'); END IF;
  res := admin_approve_deposit(p_deposit_id);
  RETURN jsonb_build_object('already', false, 'status', 'approved', 'balance_before', (res->>'balance')::bigint - d.amount,
    'balance_after', (res->>'balance')::bigint, 'bonus', coalesce((res->>'bonus')::bigint, 0), 'bonus_pct', coalesce((res->>'bonus_pct')::int, 0));
END $$;
REVOKE ALL ON FUNCTION public.process_deposit_atomic(uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.process_deposit_atomic(uuid, text, text) TO service_role;
