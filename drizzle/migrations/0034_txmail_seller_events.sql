CREATE OR REPLACE FUNCTION public.trg_txmail_seller_order()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE p jsonb; ev text; sv text := NEW.seller_visitor_id;
BEGIN
  IF NEW.buyer_visitor_id IS NULL THEN RETURN NEW; END IF;
  p := jsonb_build_object('ref', coalesce(NEW.order_code, '#'||NEW.order_number::text), 'amount', NEW.total,
        'product', NEW.product_title, 'variant', NEW.variant_name, 'qty', NEW.qty, 'store', NEW.store_name,
        'method', coalesce(NEW.payment_method,'Saldo'), 'status', NEW.status, 'at', now());
  IF TG_OP = 'INSERT' THEN
    PERFORM public.txmail_enqueue('so:'||NEW.id||':created','order_created','customer',NEW.buyer_visitor_id,p);
    PERFORM public.txmail_enqueue('so:'||NEW.id||':admin_new','admin_order_new','admin',NEW.buyer_visitor_id,p);
    IF sv IS NOT NULL AND sv <> NEW.buyer_visitor_id THEN
      PERFORM public.txmail_enqueue('so:'||NEW.id||':seller_new','seller_order_new','customer',sv,p);
    END IF;
    PERFORM public.txmail_kick();
    RETURN NEW;
  END IF;
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    ev := CASE
      WHEN NEW.status IN ('diproses','processing') THEN 'order_processing'
      WHEN NEW.status IN ('dikirim','shipped') THEN 'order_shipped'
      WHEN NEW.status IN ('selesai','completed') THEN 'order_completed'
      WHEN NEW.status IN ('dibatalkan','batal','cancelled') THEN 'order_cancelled'
      WHEN NEW.status IN ('refunded','refund','dikembalikan') THEN 'order_refunded'
      ELSE NULL END;
    IF ev IS NOT NULL THEN
      PERFORM public.txmail_enqueue('so:'||NEW.id||':'||NEW.status, ev, 'customer', NEW.buyer_visitor_id, p);
    END IF;
    IF sv IS NOT NULL AND sv <> NEW.buyer_visitor_id THEN
      IF ev = 'order_completed' THEN
        PERFORM public.txmail_enqueue('so:'||NEW.id||':seller_'||NEW.status, 'seller_order_completed', 'customer', sv, p);
      ELSIF ev IN ('order_cancelled','order_refunded') THEN
        PERFORM public.txmail_enqueue('so:'||NEW.id||':seller_'||NEW.status, 'seller_order_cancelled', 'customer', sv, p);
      END IF;
    END IF;
    IF NEW.status IN ('dibatalkan','batal','cancelled','refunded','refund','dikembalikan','kendala') THEN
      PERFORM public.txmail_enqueue('so:'||NEW.id||':admin_'||NEW.status, 'admin_order_issue', 'admin', NEW.buyer_visitor_id, p);
    END IF;
    PERFORM public.txmail_kick();
  END IF;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN RETURN NEW;
END $function$;