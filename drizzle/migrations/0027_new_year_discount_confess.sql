-- Diskon event global juga berlaku untuk biaya kirim Confess (harga dasar per jumlah penerima).
CREATE OR REPLACE FUNCTION public.confess_price_for(p_n integer)
 RETURNS integer
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE p1 int; p2 int; p3 int; base int; pct int := public.event_discount_pct();
BEGIN
  SELECT COALESCE(NULLIF(regexp_replace(setting_value,'\D','','g'),'')::int, 2000) INTO p1 FROM admin_settings WHERE setting_key='confess_price_1';
  SELECT COALESCE(NULLIF(regexp_replace(setting_value,'\D','','g'),'')::int, 4000) INTO p2 FROM admin_settings WHERE setting_key='confess_price_2';
  SELECT COALESCE(NULLIF(regexp_replace(setting_value,'\D','','g'),'')::int, 5000) INTO p3 FROM admin_settings WHERE setting_key='confess_price_3';
  IF p_n <= 0 THEN RETURN 0; END IF;
  IF p_n = 1 THEN base := COALESCE(NULLIF(p1,0),2000);
  ELSIF p_n = 2 THEN base := COALESCE(NULLIF(p2,0),4000);
  ELSIF p_n = 3 THEN base := COALESCE(NULLIF(p3,0),5000);
  ELSIF p_n <= 5 THEN base := 6000;
  ELSIF p_n <= 10 THEN base := 7000;
  ELSIF p_n <= 15 THEN base := 8000;
  ELSE RETURN 0; END IF;
  RETURN base - floor(base * pct / 100.0)::int;
END $function$;
