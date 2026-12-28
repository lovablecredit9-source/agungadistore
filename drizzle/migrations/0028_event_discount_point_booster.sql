CREATE OR REPLACE FUNCTION public.buy_point_booster(p_wallet_id uuid, p_visitor_id text, p_multiplier integer, p_duration text, p_purchase_ref text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  t game_point_booster_tiers; d game_point_booster_durations;
  v_existing game_point_boosters; v_row game_point_boosters;
  v_price int; v_list int; v_level int; v_member boolean; v_left int;
BEGIN
  IF p_purchase_ref IS NULL OR length(p_purchase_ref) < 8 OR length(p_purchase_ref) > 80 THEN RAISE EXCEPTION 'INVALID_REF'; END IF;
  PERFORM pg_advisory_xact_lock(hashtext('pb:'||p_wallet_id::text));
  SELECT * INTO v_existing FROM game_point_boosters WHERE purchase_ref=p_purchase_ref;
  IF FOUND THEN
    IF v_existing.wallet_id <> p_wallet_id THEN RAISE EXCEPTION 'INVALID_REF'; END IF;
    RETURN jsonb_build_object('ok',true,'replayed',true,'booster',to_jsonb(v_existing),'gems',get_account_gems(p_visitor_id));
  END IF;
  SELECT * INTO t FROM game_point_booster_tiers WHERE multiplier=p_multiplier AND is_active;
  SELECT * INTO d FROM game_point_booster_durations WHERE key=p_duration AND is_active;
  IF t.multiplier IS NULL OR d.key IS NULL THEN RAISE EXCEPTION 'PACKAGE_NOT_FOUND'; END IF;
  SELECT COALESCE(MAX(level),1) INTO v_level FROM game_levels WHERE visitor_id=p_visitor_id;
  IF v_level < t.min_level THEN RAISE EXCEPTION 'LEVEL_REQUIRED:%', t.min_level; END IF;
  IF t.requires_membership THEN
    SELECT EXISTS(SELECT 1 FROM streak_user_memberships WHERE visitor_id=p_visitor_id AND is_active AND expires_at>now()) INTO v_member;
    IF NOT v_member THEN RAISE EXCEPTION 'MEMBERSHIP_REQUIRED'; END IF;
  END IF;
  IF EXISTS(SELECT 1 FROM game_point_boosters WHERE wallet_id=p_wallet_id AND multiplier=p_multiplier AND expires_at>now()) THEN
    RAISE EXCEPTION 'ALREADY_ACTIVE';
  END IF;
  v_list := CEIL(t.base_gems * d.price_factor)::int;
  -- Diskon event global (satu sumber: event_discount_pct()), potongan dibulatkan ke bawah seperti di edge function
  v_price := v_list - FLOOR(v_list * COALESCE(public.event_discount_pct(), 0) / 100.0)::int;
  IF v_price < 1 THEN v_price := 1; END IF;
  v_left := add_account_gems(p_visitor_id, -v_price); -- RAISE INSUFFICIENT_GEMS bila kurang
  INSERT INTO game_point_boosters (wallet_id,visitor_id,multiplier,duration_key,duration_minutes,gem_cost,expires_at,purchase_ref)
  VALUES (p_wallet_id,p_visitor_id,p_multiplier,d.key,d.minutes,v_price,now()+make_interval(mins=>d.minutes),p_purchase_ref)
  RETURNING * INTO v_row;
  INSERT INTO gem_transactions (visitor_id,amount,type,description,reference_id)
  VALUES (p_visitor_id,-v_price,'point_booster','Booster Poin x'||p_multiplier||' · '||d.label,v_row.id::text);
  RETURN jsonb_build_object('ok',true,'replayed',false,'booster',to_jsonb(v_row),'gems',v_left);
END $function$;