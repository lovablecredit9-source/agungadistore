
-- Event diskon global (Tahun Baru 2027): satu sumber kebenaran untuk server.
CREATE TABLE public.discount_events (
  id text PRIMARY KEY,
  title text NOT NULL,
  percent integer NOT NULL CHECK (percent BETWEEN 1 AND 90),
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  enabled boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_at > starts_at)
);
GRANT SELECT ON public.discount_events TO anon, authenticated;
GRANT ALL ON public.discount_events TO service_role;
ALTER TABLE public.discount_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Event diskon dapat dilihat semua orang" ON public.discount_events FOR SELECT TO anon, authenticated USING (true);

-- 1 Januari 2027 00:00 WIB = 31 Desember 2026 17:00 UTC; berlaku tepat 24 jam.
INSERT INTO public.discount_events (id, title, percent, starts_at, ends_at, enabled)
VALUES ('new-year-2027', 'Diskon Tahun Baru 2027', 50, '2026-12-31T17:00:00Z', '2027-01-01T17:00:00Z', true);

CREATE OR REPLACE FUNCTION public.event_discount_pct_at(p_at timestamptz)
RETURNS integer LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT coalesce(max(percent), 0)::integer FROM public.discount_events
  WHERE enabled AND starts_at <= p_at AND p_at < ends_at
$$;
CREATE OR REPLACE FUNCTION public.event_discount_pct()
RETURNS integer LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT public.event_discount_pct_at(now())
$$;
GRANT EXECUTE ON FUNCTION public.event_discount_pct_at(timestamptz), public.event_discount_pct() TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.admin_save_discount_event(p_id text, p_title text, p_percent integer, p_starts timestamptz, p_ends timestamptz, p_enabled boolean)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NOT public.is_admin_user() THEN RAISE EXCEPTION 'FORBIDDEN' USING ERRCODE = '42501'; END IF;
  IF coalesce(trim(p_title),'') = '' THEN RAISE EXCEPTION 'Judul event wajib diisi'; END IF;
  IF p_percent IS NULL OR p_percent < 1 OR p_percent > 90 THEN RAISE EXCEPTION 'Diskon harus 1-90 persen'; END IF;
  IF p_ends <= p_starts THEN RAISE EXCEPTION 'Waktu selesai harus setelah waktu mulai'; END IF;
  UPDATE public.discount_events SET title = trim(p_title), percent = p_percent, starts_at = p_starts, ends_at = p_ends, enabled = coalesce(p_enabled,true), updated_at = now() WHERE id = p_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Event tidak ditemukan'; END IF;
  RETURN jsonb_build_object('ok', true);
END $$;
REVOKE ALL ON FUNCTION public.admin_save_discount_event(text,text,integer,timestamptz,timestamptz,boolean) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_save_discount_event(text,text,integer,timestamptz,timestamptz,boolean) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.streak_plan_quote(p_package_id uuid, p_voucher text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE p record; fs_end text; pct int := 0; after_flash bigint; vdisc bigint := 0; verr text; vexp timestamptz;
  vid uuid; vact boolean; vamt bigint; vmax int; vused int; vcode text := upper(trim(coalesce(p_voucher,'')));
BEGIN
  SELECT * INTO p FROM streak_packages WHERE id = p_package_id;
  IF p.id IS NULL THEN RETURN jsonb_build_object('error','Paket tidak ditemukan'); END IF;
  IF NOT p.is_active THEN RETURN jsonb_build_object('error','Paket sedang tidak aktif'); END IF;
  SELECT setting_value INTO fs_end FROM admin_settings WHERE setting_key = 'flash_sale_end';
  BEGIN
    IF coalesce(fs_end,'') <> '' AND fs_end::timestamptz > now() THEN
      SELECT least(100, greatest(0, coalesce(nullif(regexp_replace(setting_value,'\D','','g'),'')::int,0))) INTO pct FROM admin_settings WHERE setting_key = 'promo_streak_discount';
    END IF;
  EXCEPTION WHEN others THEN pct := 0; END;
  pct := greatest(coalesce(pct,0), public.event_discount_pct());
  after_flash := greatest(0, round(p.price * (1 - pct / 100.0)))::bigint;
  IF vcode <> '' THEN
    SELECT d.id, d.is_active, d.discount_amount, d.max_uses, d.used_count, d.expires_at INTO vid, vact, vamt, vmax, vused, vexp
      FROM streak_discount_vouchers d WHERE d.code = vcode;
    IF vid IS NULL OR NOT vact THEN verr := 'Voucher tidak valid';
    ELSIF vexp IS NOT NULL AND vexp <= now() THEN verr := 'Voucher sudah kedaluwarsa';
    ELSIF vused >= vmax THEN verr := 'Voucher sudah habis dipakai';
    ELSE vdisc := least(vamt, after_flash); END IF;
  END IF;
  RETURN jsonb_build_object('package_id', p.id, 'name', p.name, 'days', p.days, 'price', p.price, 'flash_pct', pct,
    'flash_discount', p.price - after_flash, 'voucher_discount', vdisc, 'final_price', after_flash - vdisc,
    'voucher_expires_at', CASE WHEN vdisc > 0 THEN vexp END, 'voucher_error', verr);
END $function$;

CREATE OR REPLACE FUNCTION public.game_credit_quote(p_visitor_id text, p_package_id uuid, p_voucher text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE pkg record; fs_end text; fs_pct int := 0; after_flash bigint; member_amt bigint := 0; member_pct int := 0;
  cfg jsonb; after_member bigint; v record; v_amt bigint := 0; v_err text; v_code text := upper(trim(coalesce(p_voucher,'')));
BEGIN
  SELECT * INTO pkg FROM credit_packages WHERE id = p_package_id AND is_active;
  IF pkg IS NULL THEN RETURN jsonb_build_object('error','Paket tidak ditemukan atau tidak aktif'); END IF;
  SELECT setting_value INTO fs_end FROM admin_settings WHERE setting_key = 'flash_sale_end';
  BEGIN
    IF coalesce(fs_end,'') <> '' AND fs_end::timestamptz > now() THEN
      SELECT least(100, greatest(0, coalesce(nullif(regexp_replace(setting_value,'[^0-9-]','','g'),'')::int,0))) INTO fs_pct
        FROM admin_settings WHERE setting_key = 'promo_credit_discount';
    END IF;
  EXCEPTION WHEN others THEN fs_pct := 0; END;
  fs_pct := greatest(coalesce(fs_pct,0), public.event_discount_pct());
  after_flash := CASE WHEN fs_pct > 0 THEN greatest(0, round(pkg.price * (100 - fs_pct) / 100.0)::bigint) ELSE pkg.price END;
  IF coalesce(p_visitor_id,'') <> '' AND is_store_premium(p_visitor_id) THEN
    cfg := get_store_premium_benefits();
    IF coalesce((cfg->>'game_credit_discount_enabled')::boolean, false) THEN
      member_pct := greatest(0, least(90, coalesce((cfg->>'game_credit_discount_pct')::numeric,0)::int));
      member_amt := floor(after_flash * member_pct / 100.0)::bigint;
    END IF;
  END IF;
  after_member := after_flash - member_amt;
  IF v_code <> '' THEN
    SELECT * INTO v FROM game_discount_vouchers g WHERE g.code = v_code AND g.is_active;
    IF v IS NULL THEN v_err := 'Voucher tidak valid atau sudah tidak berlaku.';
    ELSIF v.used_count >= v.max_uses THEN v_err := 'Voucher sudah habis dipakai.';
    ELSIF v.expires_at IS NOT NULL AND v.expires_at < now() THEN v_err := 'Voucher sudah kedaluwarsa.';
    ELSE v_amt := least(v.discount_amount, after_member); END IF;
  END IF;
  RETURN jsonb_build_object('package_id', pkg.id, 'label', pkg.label, 'credits', pkg.credits, 'is_unlimited', pkg.is_unlimited,
    'unlimited_days', pkg.unlimited_days, 'price', pkg.price, 'flash_pct', fs_pct, 'flash_discount', pkg.price - after_flash,
    'member_pct', member_pct, 'member_discount', member_amt, 'voucher_discount', v_amt, 'voucher_error', v_err,
    'final_price', greatest(0, after_member - v_amt));
END $function$;

CREATE OR REPLACE FUNCTION public.music_storage_quote(p_package_id uuid, p_voucher text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE pkg record; v record; disc bigint := 0; verr text := null; evt int := public.event_discount_pct(); base bigint;
BEGIN
  SELECT id, name, price, storage_mb, is_active INTO pkg FROM storage_packages WHERE id = p_package_id;
  IF pkg IS NULL OR NOT pkg.is_active THEN RETURN jsonb_build_object('error','Paket storage tidak ditemukan atau sudah tidak aktif'); END IF;
  base := pkg.price - floor(pkg.price * evt / 100.0)::bigint;
  IF coalesce(trim(p_voucher),'') <> '' THEN
    SELECT * INTO v FROM music_discount_vouchers WHERE code = upper(trim(p_voucher));
    IF v IS NULL OR NOT v.is_active THEN verr := 'Kode diskon tidak valid';
    ELSIF v.expires_at IS NOT NULL AND v.expires_at < now() THEN verr := 'Kode diskon sudah expired';
    ELSIF v.used_count >= v.max_uses THEN verr := 'Kode diskon sudah habis';
    ELSE disc := least(base, greatest(0, v.discount_amount)); END IF;
  END IF;
  RETURN jsonb_build_object('package_id', pkg.id, 'name', pkg.name, 'price', base, 'list_price', pkg.price, 'event_pct', evt, 'event_discount', pkg.price - base, 'storage_mb', pkg.storage_mb,
    'discount', disc, 'final_price', base - disc, 'voucher_error', verr, 'duration_days', 30);
END $function$;

CREATE OR REPLACE FUNCTION public.streak_freeze_price()
 RETURNS bigint LANGUAGE sql STABLE SET search_path TO 'public'
AS $function$ SELECT (1000 - floor(1000 * public.event_discount_pct() / 100.0))::bigint $function$;

CREATE OR REPLACE FUNCTION public.purchase_bundle_atomic(p_visitor_id text, p_package_id uuid, p_source text, p_ref text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE b record; prev record; pay jsonb; trx text; c_before int; c_after int; s_before timestamptz; s_after timestamptz; starts timestamptz;
  m_before bigint; m_after bigint; st_exp timestamptz; parts text[] := '{}'; bprice bigint;
BEGIN
  IF coalesce(p_visitor_id,'') = '' OR coalesce(p_ref,'') = '' OR p_package_id IS NULL THEN RETURN jsonb_build_object('error','Data tidak lengkap'); END IF;
  PERFORM pg_advisory_xact_lock(hashtext('acct_purchase:' || p_visitor_id));
  SELECT * INTO prev FROM balance_transactions WHERE purchase_ref = p_ref;
  IF FOUND THEN
    IF prev.visitor_id <> p_visitor_id THEN RETURN jsonb_build_object('error','Referensi tidak valid'); END IF;
    RETURN jsonb_build_object('success', true, 'duplicate', true, 'trx_id', prev.trx_id);
  END IF;
  IF EXISTS (SELECT 1 FROM balance_transactions WHERE visitor_id = p_visitor_id AND purchase_ref LIKE 'bd:%' AND created_at > now() - interval '3 seconds') THEN
    RETURN jsonb_build_object('error','Pembelian sebelumnya masih diproses. Tunggu beberapa detik.');
  END IF;
  SELECT * INTO b FROM bundle_packages WHERE id = p_package_id;
  IF b.id IS NULL THEN RETURN jsonb_build_object('error','Paket tidak ditemukan'); END IF;
  IF NOT b.is_active THEN RETURN jsonb_build_object('error','Paket sedang tidak aktif'); END IF;
  bprice := b.price - floor(b.price * public.event_discount_pct() / 100.0)::bigint;
  trx := 'BD' || to_char(now(),'YYMMDD') || lpad((floor(random()*100000))::int::text, 5, '0');
  pay := _account_pay(p_visitor_id, bprice, p_source, 'Beli Paket Bundel: ' || b.name, trx);
  IF pay ? 'error' THEN RETURN pay; END IF;

  c_before := get_account_credits(p_visitor_id);
  s_before := _streak_active_until(p_visitor_id);
  m_before := _music_storage_active_mb(p_visitor_id);
  IF coalesce(b.credits,0) > 0 THEN
    INSERT INTO user_game_credits (visitor_id, credits) VALUES (p_visitor_id, b.credits)
    ON CONFLICT (visitor_id) DO UPDATE SET credits = user_game_credits.credits + excluded.credits, updated_at = now();
    parts := parts || format('%s Kredit', b.credits);
  END IF;
  IF coalesce(b.streak_days,0) > 0 THEN
    starts := greatest(coalesce(s_before, now()), now());
    INSERT INTO streak_subscriptions (visitor_id, plan_name, plan_days, price_paid, starts_at, expires_at, is_active)
      VALUES (p_visitor_id, b.name, b.streak_days, 0, starts, starts + make_interval(days => b.streak_days), true);
    PERFORM _streak_autoclaim(p_visitor_id);
    parts := parts || format('%s Hari Streak', b.streak_days);
  END IF;
  IF coalesce(b.storage_mb,0) > 0 THEN
    st_exp := now() + interval '30 days';
    INSERT INTO user_music_storage (visitor_id, storage_mb, voucher_code, expires_at, purchase_ref)
      VALUES (p_visitor_id, b.storage_mb, 'BUNDLE-' || trx, st_exp, p_ref);
    parts := parts || format('%s MB Storage (30 hari)', b.storage_mb);
  END IF;
  c_after := get_account_credits(p_visitor_id);
  s_after := _streak_active_until(p_visitor_id);
  m_after := _music_storage_active_mb(p_visitor_id);
  INSERT INTO balance_transactions (visitor_id, type, amount, description, trx_id, purchase_ref)
    VALUES (p_visitor_id, 'purchase', (pay->>'paid_from_main')::bigint,
      format('Beli Paket Bundel: %s (%s) [%s]', b.name, array_to_string(parts, ' + '), pay->>'source_label'), trx, p_ref) RETURNING trx_id INTO trx;
  RETURN pay || jsonb_build_object('success', true, 'duplicate', false, 'trx_id', trx, 'bundle_name', b.name,
    'price', b.price, 'discount_amount', b.price - bprice, 'final_price', bprice,
    'credits_added', coalesce(b.credits,0), 'credits_before', c_before, 'credits_after', c_after,
    'streak_days', coalesce(b.streak_days,0), 'streak_until_before', s_before, 'streak_until_after', s_after,
    'storage_mb', coalesce(b.storage_mb,0), 'storage_before_mb', m_before, 'storage_after_mb', m_after, 'storage_expires_at', st_exp,
    'balance_remaining', (pay->>'balance_after')::bigint, 'game_balance_remaining', (pay->>'game_balance_after')::bigint);
END $function$;

CREATE OR REPLACE FUNCTION public.bot_rental_quote(p_wallet uuid, p_kind text, p_plan_code text, p_slots integer, p_voucher text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE pl public.bot_rental_plans%ROWTYPE; v public.bot_vouchers%ROWTYPE; v_base bigint; v_disc bigint := 0; v_err text; v_bal bigint;
BEGIN
  SELECT balance INTO v_bal FROM user_balances WHERE id = p_wallet;
  IF p_kind = 'plan' THEN
    SELECT * INTO pl FROM bot_rental_plans WHERE code = p_plan_code AND active;
    IF pl.id IS NULL THEN RETURN jsonb_build_object('error','Paket tidak tersedia'); END IF;
    v_base := pl.price;
  ELSE
    IF p_slots IS NULL OR p_slots < 1 OR p_slots > 20 THEN RETURN jsonb_build_object('error','Jumlah slot tidak valid'); END IF;
    SELECT slot_price * p_slots INTO v_base FROM bot_rental_settings WHERE id = 1;
  END IF;
  v_base := v_base - floor(v_base * public.event_discount_pct() / 100.0)::bigint;
  IF coalesce(trim(p_voucher),'') <> '' THEN
    SELECT * INTO v FROM bot_vouchers WHERE code = upper(trim(p_voucher));
    v_err := CASE
      WHEN v.id IS NULL THEN 'Voucher tidak ditemukan'
      WHEN NOT v.active THEN 'Voucher tidak aktif'
      WHEN v.starts_at IS NOT NULL AND v.starts_at > now() THEN 'Voucher belum berlaku'
      WHEN v.ends_at IS NOT NULL AND v.ends_at <= now() THEN 'Voucher sudah kedaluwarsa'
      WHEN v.applies_to <> 'all' AND v.applies_to <> p_kind THEN 'Voucher tidak berlaku untuk pembelian ini'
      WHEN v.max_uses IS NOT NULL AND v.used_count >= v.max_uses THEN 'Kuota voucher habis'
      WHEN v_base < v.min_purchase THEN 'Minimal transaksi voucher Rp' || v.min_purchase
      WHEN EXISTS (SELECT 1 FROM bot_voucher_redemptions WHERE voucher_id = v.id AND user_balance_id = p_wallet) THEN 'Voucher sudah pernah Anda gunakan'
      ELSE NULL END;
    IF v_err IS NULL THEN
      v_disc := least(v_base, CASE WHEN v.discount_type = 'percent' THEN (v_base * v.discount_value) / 100 ELSE v.discount_value END);
    END IF;
  END IF;
  RETURN jsonb_build_object('base', v_base, 'discount', v_disc, 'total', v_base - v_disc, 'voucher_error', v_err, 'balance', v_bal,
    'balance_after', coalesce(v_bal,0) - (v_base - v_disc));
END $function$;

CREATE OR REPLACE FUNCTION public.bot_rental_purchase(p_wallet uuid, p_kind text, p_plan_code text, p_slots integer, p_voucher text, p_request_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE ub record; pl public.bot_rental_plans%ROWTYPE; r public.bot_rentals%ROWTYPE; v public.bot_vouchers%ROWTYPE; ex record; pay jsonb;
  v_base bigint; v_disc bigint := 0; v_total bigint; v_key text; v_tx text;
  v_prev timestamptz; v_new timestamptz; v_kind text; v_slot_price bigint; v_rental uuid;
BEGIN
  IF p_request_id IS NULL OR length(p_request_id) < 8 OR length(p_request_id) > 80 THEN RETURN jsonb_build_object('error','Permintaan tidak valid'); END IF;
  v_key := 'botrent:' || p_wallet || ':' || p_request_id;
  PERFORM pg_advisory_xact_lock(hashtext('botrent-wallet:' || p_wallet));
  SELECT * INTO ex FROM bot_transactions WHERE idempotency_key = v_key;
  IF ex.id IS NOT NULL THEN
    RETURN jsonb_build_object('success', true, 'duplicate', true, 'transaction_id', ex.transaction_id, 'amount', ex.amount, 'new_expires_at', ex.new_expires_at);
  END IF;
  SELECT id, visitor_id INTO ub FROM user_balances WHERE id = p_wallet;
  IF ub.id IS NULL THEN RETURN jsonb_build_object('error','Akun saldo tidak ditemukan'); END IF;
  SELECT * INTO r FROM bot_rentals WHERE user_balance_id = p_wallet FOR UPDATE;

  IF p_kind = 'plan' THEN
    SELECT * INTO pl FROM bot_rental_plans WHERE code = p_plan_code AND active;
    IF pl.id IS NULL THEN RETURN jsonb_build_object('error','Paket tidak tersedia'); END IF;
    v_base := pl.price;
  ELSIF p_kind = 'slot' THEN
    IF r.id IS NULL THEN RETURN jsonb_build_object('error','Anda belum memiliki paket sewa aktif. Silakan pilih paket sewa terlebih dahulu.', 'code','no_rental'); END IF;
    IF r.status <> 'ACTIVE' OR r.expires_at <= now() THEN RETURN jsonb_build_object('error','Masa sewa habis. Perpanjang sewa dulu sebelum menambah bot.', 'code','expired'); END IF;
    IF p_slots IS NULL OR p_slots < 1 OR p_slots > 20 THEN RETURN jsonb_build_object('error','Jumlah slot tidak valid (1-20)'); END IF;
    SELECT slot_price INTO v_slot_price FROM bot_rental_settings WHERE id = 1;
    v_base := v_slot_price * p_slots;
  ELSE RETURN jsonb_build_object('error','Jenis pembelian tidak valid'); END IF;

  v_base := v_base - floor(v_base * public.event_discount_pct() / 100.0)::bigint;
  IF coalesce(trim(p_voucher),'') <> '' THEN
    SELECT * INTO v FROM bot_vouchers WHERE code = upper(trim(p_voucher)) FOR UPDATE;
    IF v.id IS NULL THEN RETURN jsonb_build_object('error','Voucher tidak ditemukan','code','voucher'); END IF;
    IF NOT v.active THEN RETURN jsonb_build_object('error','Voucher tidak aktif','code','voucher'); END IF;
    IF v.starts_at IS NOT NULL AND v.starts_at > now() THEN RETURN jsonb_build_object('error','Voucher belum berlaku','code','voucher'); END IF;
    IF v.ends_at IS NOT NULL AND v.ends_at <= now() THEN RETURN jsonb_build_object('error','Voucher sudah kedaluwarsa','code','voucher'); END IF;
    IF v.applies_to <> 'all' AND v.applies_to <> p_kind THEN RETURN jsonb_build_object('error','Voucher tidak berlaku untuk pembelian ini','code','voucher'); END IF;
    IF v.max_uses IS NOT NULL AND v.used_count >= v.max_uses THEN RETURN jsonb_build_object('error','Kuota voucher habis','code','voucher'); END IF;
    IF v_base < v.min_purchase THEN RETURN jsonb_build_object('error', 'Minimal transaksi voucher Rp' || v.min_purchase,'code','voucher'); END IF;
    IF EXISTS (SELECT 1 FROM bot_voucher_redemptions WHERE voucher_id = v.id AND user_balance_id = p_wallet) THEN RETURN jsonb_build_object('error','Voucher sudah pernah Anda gunakan','code','voucher'); END IF;
    v_disc := CASE WHEN v.discount_type = 'percent' THEN (v_base * v.discount_value) / 100 ELSE v.discount_value END;
    v_disc := least(v_disc, v_base);
  END IF;
  v_total := v_base - v_disc;

  v_tx := 'BOT-' || to_char(now() AT TIME ZONE 'Asia/Jakarta','YYYYMMDD') || '-' || upper(substr(md5(v_key || clock_timestamp()::text),1,6));
  pay := public._account_pay(ub.visitor_id, v_total, 'main', 'Sewa Bot Telegram', v_tx);
  IF pay ? 'error' THEN RETURN pay || jsonb_build_object('code','insufficient'); END IF;

  IF p_kind = 'plan' THEN
    IF r.id IS NULL THEN
      v_kind := 'NEW'; v_prev := NULL; v_new := now() + make_interval(secs => pl.duration_seconds);
      INSERT INTO bot_rentals (user_balance_id, visitor_id, plan_id, status, slots, started_at, expires_at, last_transaction_id)
      VALUES (p_wallet, ub.visitor_id, pl.id, 'ACTIVE', 1, now(), v_new, v_tx) RETURNING id INTO v_rental;
    ELSE
      v_kind := 'EXTEND'; v_prev := r.expires_at; v_rental := r.id;
      IF r.status = 'ACTIVE' AND r.expires_at > now() THEN
        v_new := r.expires_at + make_interval(secs => pl.duration_seconds);
        UPDATE bot_rentals SET plan_id = pl.id, expires_at = v_new, last_transaction_id = v_tx, updated_at = now() WHERE id = r.id;
      ELSE
        v_new := now() + make_interval(secs => pl.duration_seconds);
        UPDATE bot_rentals SET plan_id = pl.id, status = 'ACTIVE', started_at = now(), expires_at = v_new, last_transaction_id = v_tx,
          expiry_period = expiry_period + 1, updated_at = now() WHERE id = r.id;
        UPDATE bot_instances SET status = CASE WHEN webhook_set THEN 'ACTIVE' ELSE 'STOPPED' END, updated_at = now() WHERE rental_id = r.id AND status IN ('EXPIRED','FROZEN') AND deleted_at IS NULL;
      END IF;
    END IF;
  ELSE
    v_kind := 'SLOT'; v_rental := r.id; v_prev := r.expires_at; v_new := r.expires_at;
    UPDATE bot_rentals SET slots = slots + p_slots, updated_at = now() WHERE id = r.id;
  END IF;

  INSERT INTO bot_transactions (transaction_id, idempotency_key, user_balance_id, visitor_id, rental_id, plan_id, kind, duration_seconds, duration_label,
    slots_added, base_amount, discount, amount, voucher_id, previous_expires_at, new_expires_at, payment_source, balance_before, balance_after, status)
  VALUES (v_tx, v_key, p_wallet, ub.visitor_id, v_rental, pl.id, v_kind, pl.duration_seconds, pl.duration_label,
    CASE WHEN p_kind='slot' THEN p_slots ELSE 0 END, v_base, v_disc, v_total, v.id, v_prev, v_new, 'Saldo Utama',
    (pay->>'balance_before')::bigint, (pay->>'balance_after')::bigint, 'SUCCESS');

  IF v.id IS NOT NULL THEN
    INSERT INTO bot_voucher_redemptions (voucher_id, user_balance_id, transaction_id, discount) VALUES (v.id, p_wallet, v_tx, v_disc);
    UPDATE bot_vouchers SET used_count = used_count + 1, updated_at = now() WHERE id = v.id;
  END IF;

  INSERT INTO balance_transactions (visitor_id, type, amount, description, purchase_ref, trx_id)
  VALUES (ub.visitor_id, 'purchase', v_total,
    CASE v_kind WHEN 'NEW' THEN 'Sewa Bot Telegram · Paket ' || pl.duration_label
                WHEN 'EXTEND' THEN 'Perpanjang Sewa Bot Telegram · ' || pl.duration_label
                ELSE 'Tambah ' || p_slots || ' Slot Bot Telegram' END
    || CASE WHEN v_disc > 0 THEN ' · Voucher -Rp' || v_disc ELSE '' END || ' · ID ' || v_tx,
    v_key, v_tx);

  INSERT INTO notifications (visitor_id, title, message, type, related_id)
  VALUES (ub.visitor_id,
    CASE v_kind WHEN 'SLOT' THEN '🤖 Slot bot bertambah' ELSE '🤖 Sewa Bot Telegram berhasil' END,
    CASE v_kind WHEN 'SLOT' THEN '+' || p_slots || ' slot bot. ID ' || v_tx
      ELSE 'Paket ' || pl.duration_label || ' aktif sampai ' || to_char(v_new AT TIME ZONE 'Asia/Jakarta','DD Mon YYYY HH24:MI') || ' WIB. ID ' || v_tx END,
    'purchase', v_tx);

  RETURN jsonb_build_object('success', true, 'transaction_id', v_tx, 'kind', v_kind, 'base', v_base, 'discount', v_disc, 'amount', v_total,
    'previous_expires_at', v_prev, 'new_expires_at', v_new, 'balance_before', pay->'balance_before', 'balance_after', pay->'balance_after');
END $function$;
