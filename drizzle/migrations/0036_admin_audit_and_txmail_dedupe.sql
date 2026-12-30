CREATE OR REPLACE FUNCTION public.admin_approve_deposit(p_deposit_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE d record; v_bonus bigint := 0; v_new bigint; v_wallet uuid;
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
  IF v_bonus > 0 THEN
    PERFORM public.add_topup_bonus_to_saldo_in(d.visitor_id, v_bonus::int);
    INSERT INTO balance_transactions(visitor_id, type, amount, description, trx_id)
      VALUES (d.visitor_id, 'topup_bonus', v_bonus, '🎁 Bonus 10% deposit → Saldo IN (TRX: ' || coalesce(d.trx_id,'') || ')', d.trx_id);
  END IF;
  INSERT INTO admin_action_log(admin_user_id, actor, user_balance_id, visitor_id, action, reason, status_before, status_after)
    VALUES (auth.uid(), 'admin:' || coalesce(auth.jwt() ->> 'email', auth.uid()::text), v_wallet, d.visitor_id, 'deposit_approved',
            'Deposit ' || coalesce(d.trx_id,'') || ' disetujui',
            jsonb_build_object('balance', v_new - d.amount, 'deposit_status', 'pending'),
            jsonb_build_object('balance', v_new, 'deposit_status', 'approved', 'amount', d.amount, 'bonus', v_bonus));
  RETURN jsonb_build_object('ok', true, 'amount', d.amount, 'bonus', v_bonus, 'balance', v_new, 'visitor_id', d.visitor_id);
END $function$;

CREATE OR REPLACE FUNCTION public.admin_adjust_balance(p_visitor_id text, p_mode text, p_amount bigint, p_note text DEFAULT NULL::text, p_tx_type text DEFAULT 'admin_adjustment'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v_before bigint; v_after bigint; v_delta bigint; v_wallet uuid;
BEGIN
  IF NOT public.is_admin_user() THEN RAISE EXCEPTION 'FORBIDDEN' USING ERRCODE = '42501'; END IF;
  IF p_mode IN ('subtract') AND NOT public.has_role(auth.uid(), 'super_admin') THEN
    RAISE EXCEPTION 'Hanya SUPER_ADMIN yang bisa mengurangi saldo' USING ERRCODE = '42501';
  END IF;
  IF p_tx_type NOT IN ('admin_adjustment','topup','admin_reset') THEN RAISE EXCEPTION 'Jenis transaksi tidak valid'; END IF;
  SELECT balance, id INTO v_before, v_wallet FROM user_balances WHERE visitor_id = p_visitor_id FOR UPDATE;
  IF v_before IS NULL THEN RAISE EXCEPTION 'User tidak ditemukan'; END IF;
  IF p_mode = 'reset' THEN v_after := 0;
  ELSIF p_mode IN ('add','subtract') THEN
    IF p_amount IS NULL OR p_amount <= 0 THEN RAISE EXCEPTION 'Jumlah harus lebih dari 0'; END IF;
    v_after := CASE WHEN p_mode = 'add' THEN v_before + p_amount ELSE v_before - p_amount END;
  ELSE RAISE EXCEPTION 'Mode tidak valid'; END IF;
  IF v_after < 0 THEN RAISE EXCEPTION 'Saldo tidak boleh negatif'; END IF;
  v_delta := v_after - v_before;
  UPDATE user_balances SET balance = v_after, updated_at = now() WHERE visitor_id = p_visitor_id;
  IF v_delta <> 0 THEN
    INSERT INTO balance_transactions(visitor_id, type, amount, description)
      VALUES (p_visitor_id, p_tx_type, v_delta, coalesce(nullif(trim(p_note),''), 'Koreksi saldo oleh admin'));
  END IF;
  INSERT INTO admin_action_log(admin_user_id, actor, user_balance_id, visitor_id, action, reason, status_before, status_after)
    VALUES (auth.uid(), 'admin:' || coalesce(auth.jwt() ->> 'email', auth.uid()::text), v_wallet, p_visitor_id, 'balance_' || p_mode,
            coalesce(nullif(trim(p_note),''), 'Koreksi saldo oleh admin'),
            jsonb_build_object('balance', v_before), jsonb_build_object('balance', v_after, 'delta', v_delta));
  RETURN jsonb_build_object('ok', true, 'before', v_before, 'after', v_after, 'delta', v_delta);
END $function$;

CREATE OR REPLACE FUNCTION public.trg_txmail_balance_tx()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE p jsonb;
BEGIN
  IF NEW.visitor_id IS NULL OR coalesce(NEW.amount,0) = 0 THEN RETURN NEW; END IF;
  p := jsonb_build_object('ref', NEW.trx_id, 'amount', abs(NEW.amount), 'type', NEW.type,
        'description', NEW.description, 'method', 'Saldo', 'at', NEW.created_at);
  -- Pembelian dicatat dengan dua gaya: nominal negatif, atau type 'purchase' bernominal positif.
  -- Pengurangan/reset oleh admin bukan pembelian.
  IF (NEW.amount < 0 AND NEW.type NOT IN ('seller_purchase','admin_adjustment','admin_reset'))
     OR (NEW.amount > 0 AND NEW.type = 'purchase') THEN
    PERFORM public.txmail_enqueue('bt:'||NEW.id||':purchase','purchase','customer',NEW.visitor_id,p);
    PERFORM public.txmail_enqueue('bt:'||NEW.id||':admin_purchase','admin_purchase','admin',NEW.visitor_id,p);
    PERFORM public.txmail_kick();
  ELSIF NEW.amount > 0 AND NEW.type = 'topup'
        -- Deposit yang disetujui sudah punya email sendiri (deposit_approved).
        AND NOT EXISTS (SELECT 1 FROM public.deposits d WHERE d.visitor_id = NEW.visitor_id
                        AND (d.trx_id = NEW.trx_id OR position(d.trx_id in coalesce(NEW.description,'')) > 0)) THEN
    PERFORM public.txmail_enqueue('bt:'||NEW.id||':added','balance_added','customer',NEW.visitor_id,p);
    PERFORM public.txmail_kick();
  ELSIF NEW.amount > 0 AND NEW.type ILIKE '%refund%' THEN
    PERFORM public.txmail_enqueue('bt:'||NEW.id||':refund','refund','customer',NEW.visitor_id,p);
    PERFORM public.txmail_enqueue('bt:'||NEW.id||':admin_refund','admin_refund','admin',NEW.visitor_id,p);
    PERFORM public.txmail_kick();
  ELSIF NEW.amount > 0 AND NEW.type NOT IN ('topup','admin_adjustment') THEN
    PERFORM public.txmail_enqueue_activity('bt:'||NEW.id||':reward', NEW.visitor_id,
      p || jsonb_build_object('currency','Saldo','signed', NEW.amount));
    PERFORM public.txmail_kick();
  ELSIF NEW.amount > 0 AND NEW.type = 'admin_adjustment' THEN
    PERFORM public.txmail_enqueue('bt:'||NEW.id||':added','balance_added','customer',NEW.visitor_id,p);
    PERFORM public.txmail_kick();
  END IF;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN RETURN NEW;
END $function$;