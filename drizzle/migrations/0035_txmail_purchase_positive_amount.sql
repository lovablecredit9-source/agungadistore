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
  IF (NEW.amount < 0 AND NEW.type <> 'seller_purchase') OR (NEW.amount > 0 AND NEW.type = 'purchase') THEN
    PERFORM public.txmail_enqueue('bt:'||NEW.id||':purchase','purchase','customer',NEW.visitor_id,p);
    PERFORM public.txmail_enqueue('bt:'||NEW.id||':admin_purchase','admin_purchase','admin',NEW.visitor_id,p);
    PERFORM public.txmail_kick();
  ELSIF NEW.amount > 0 AND NEW.type = 'topup'
        AND NOT EXISTS (SELECT 1 FROM public.deposits d WHERE d.trx_id = NEW.trx_id AND d.visitor_id = NEW.visitor_id) THEN
    PERFORM public.txmail_enqueue('bt:'||NEW.id||':added','balance_added','customer',NEW.visitor_id,p);
    PERFORM public.txmail_kick();
  ELSIF NEW.amount > 0 AND NEW.type ILIKE '%refund%' THEN
    PERFORM public.txmail_enqueue('bt:'||NEW.id||':refund','refund','customer',NEW.visitor_id,p);
    PERFORM public.txmail_enqueue('bt:'||NEW.id||':admin_refund','admin_refund','admin',NEW.visitor_id,p);
    PERFORM public.txmail_kick();
  ELSIF NEW.amount > 0 AND NEW.type <> 'topup' THEN
    PERFORM public.txmail_enqueue_activity('bt:'||NEW.id||':reward', NEW.visitor_id,
      p || jsonb_build_object('currency','Saldo','signed', NEW.amount));
    PERFORM public.txmail_kick();
  END IF;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN RETURN NEW;
END $function$;