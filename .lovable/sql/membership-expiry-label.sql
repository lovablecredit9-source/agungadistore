CREATE OR REPLACE FUNCTION public.store_membership_expiry_tick()
 RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE r record; ev text; k text; n int := 0; label text;
BEGIN
  FOR r IN
    SELECT s.id, s.tier, s.plan_name, s.expires_at, coalesce(u.visitor_id, s.visitor_id) AS vid
    FROM store_premium_subscriptions s LEFT JOIN user_balances u ON u.id = s.user_balance_id
    WHERE s.is_active AND s.expires_at BETWEEN now() - interval '2 days' AND now() + interval '3 days'
      -- hanya langganan terakhir pada tingkat itu (yang lebih panjang, atau kembar dengan id lebih besar, menggantikannya)
      AND NOT EXISTS (SELECT 1 FROM store_premium_subscriptions s2 WHERE s2.is_active AND s2.tier = s.tier AND s2.id <> s.id
                      AND (s2.expires_at > s.expires_at OR (s2.expires_at = s.expires_at AND s2.id > s.id))
                      AND (s2.user_balance_id = s.user_balance_id OR s2.visitor_id = s.visitor_id))
  LOOP
    ev := CASE WHEN r.expires_at > now() THEN 'membership_expiring' ELSE 'membership_expired' END;
    k := 'sub:' || r.id || ':' || ev;
    CONTINUE WHEN EXISTS (SELECT 1 FROM transaction_email_outbox WHERE event_key = k);
    label := CASE WHEN r.tier = 'plusplus' THEN 'Membership++' WHEN r.tier = 'plus' THEN 'Membership+' ELSE 'Membership' END;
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