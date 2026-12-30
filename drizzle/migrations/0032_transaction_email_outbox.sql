CREATE TABLE public.transaction_email_outbox (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_key text NOT NULL UNIQUE,
  event text NOT NULL,
  audience text NOT NULL CHECK (audience IN ('customer','admin')),
  visitor_id text,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','sending','sent','failed','skipped')),
  attempts integer NOT NULL DEFAULT 0,
  last_error text,
  recipient text,
  gmail_message_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  sent_at timestamptz
);
CREATE INDEX transaction_email_outbox_status_idx ON public.transaction_email_outbox (status, created_at);
GRANT ALL ON public.transaction_email_outbox TO service_role;
ALTER TABLE public.transaction_email_outbox ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.txmail_kick() RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_tok text;
BEGIN
  SELECT token INTO v_tok FROM public.telegram_internal_secret LIMIT 1;
  PERFORM net.http_post(
    url := 'https://qhkcohwrforhqjylaapo.supabase.co/functions/v1/transaction-mail',
    headers := jsonb_build_object('Content-Type','application/json',
      'apikey','sb_publishable_gokcvCzf6wJZgaGcmEirYQ_1TB8VTiJ',
      'x-tx-internal', coalesce(v_tok,'')),
    body := '{}'::jsonb
  );
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

CREATE OR REPLACE FUNCTION public.txmail_enqueue(p_key text, p_event text, p_audience text, p_visitor text, p_payload jsonb) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  INSERT INTO public.transaction_email_outbox(event_key, event, audience, visitor_id, payload)
  VALUES (p_key, p_event, p_audience, p_visitor, coalesce(p_payload,'{}'::jsonb))
  ON CONFLICT (event_key) DO NOTHING;
END $$;

CREATE OR REPLACE FUNCTION public.txmail_claim(p_limit integer DEFAULT 10) RETURNS SETOF public.transaction_email_outbox
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  RETURN QUERY
  UPDATE public.transaction_email_outbox o
     SET status = 'sending', attempts = o.attempts + 1, updated_at = now()
   WHERE o.id IN (
     SELECT x.id FROM public.transaction_email_outbox x
      WHERE x.created_at > now() - interval '2 days'
        AND (x.status = 'pending'
          OR (x.status = 'failed' AND x.attempts < 5 AND x.updated_at < now() - interval '2 minutes')
          OR (x.status = 'sending' AND x.attempts < 5 AND x.updated_at < now() - interval '5 minutes'))
      ORDER BY x.created_at
      LIMIT greatest(1, least(coalesce(p_limit,10), 25))
      FOR UPDATE SKIP LOCKED)
  RETURNING o.*;
END $$;

REVOKE ALL ON FUNCTION public.txmail_kick() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.txmail_enqueue(text,text,text,text,jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.txmail_claim(integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.txmail_claim(integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.txmail_kick() TO service_role;

CREATE OR REPLACE FUNCTION public.trg_txmail_deposit() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE p jsonb; ev text;
BEGIN
  p := jsonb_build_object('ref', NEW.trx_id, 'amount', NEW.amount, 'method', NEW.payment_method,
        'username', NEW.username, 'reason', NEW.cancel_reason, 'at', now());
  IF TG_OP = 'INSERT' THEN
    IF NEW.status = 'pending' THEN
      PERFORM public.txmail_enqueue('dep:'||NEW.id||':created','deposit_created','customer',NEW.visitor_id,p);
      PERFORM public.txmail_enqueue('dep:'||NEW.id||':admin_new','admin_deposit_new','admin',NEW.visitor_id,p);
      PERFORM public.txmail_kick();
    END IF;
    RETURN NEW;
  END IF;
  IF NEW.proof_path IS NOT NULL AND OLD.proof_path IS DISTINCT FROM NEW.proof_path AND NEW.status = 'pending' THEN
    PERFORM public.txmail_enqueue('dep:'||NEW.id||':proof','deposit_proof','customer',NEW.visitor_id,p);
    PERFORM public.txmail_enqueue('dep:'||NEW.id||':admin_proof','admin_deposit_proof','admin',NEW.visitor_id,p);
    PERFORM public.txmail_kick();
  END IF;
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    ev := CASE NEW.status WHEN 'approved' THEN 'deposit_approved' WHEN 'rejected' THEN 'deposit_rejected'
            WHEN 'cancelled' THEN 'deposit_cancelled' WHEN 'expired' THEN 'deposit_expired' ELSE NULL END;
    IF ev IS NOT NULL THEN
      PERFORM public.txmail_enqueue('dep:'||NEW.id||':'||NEW.status, ev, 'customer', NEW.visitor_id, p);
      IF NEW.status IN ('cancelled','rejected','expired') THEN
        PERFORM public.txmail_enqueue('dep:'||NEW.id||':admin_'||NEW.status, 'admin_deposit_closed', 'admin', NEW.visitor_id, p || jsonb_build_object('status', NEW.status));
      END IF;
      PERFORM public.txmail_kick();
    END IF;
  END IF;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN RETURN NEW;
END $$;
CREATE TRIGGER trg_txmail_deposit AFTER INSERT OR UPDATE ON public.deposits
  FOR EACH ROW EXECUTE FUNCTION public.trg_txmail_deposit();

CREATE OR REPLACE FUNCTION public.trg_txmail_balance_tx() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE p jsonb;
BEGIN
  IF NEW.visitor_id IS NULL OR coalesce(NEW.amount,0) = 0 THEN RETURN NEW; END IF;
  p := jsonb_build_object('ref', NEW.trx_id, 'amount', abs(NEW.amount), 'type', NEW.type,
        'description', NEW.description, 'method', 'Saldo', 'at', NEW.created_at);
  IF NEW.amount < 0 AND NEW.type <> 'seller_purchase' THEN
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
  END IF;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN RETURN NEW;
END $$;
CREATE TRIGGER trg_txmail_balance_tx AFTER INSERT ON public.balance_transactions
  FOR EACH ROW EXECUTE FUNCTION public.trg_txmail_balance_tx();

CREATE OR REPLACE FUNCTION public.trg_txmail_seller_order() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE p jsonb; ev text;
BEGIN
  IF NEW.buyer_visitor_id IS NULL THEN RETURN NEW; END IF;
  p := jsonb_build_object('ref', coalesce(NEW.order_code, '#'||NEW.order_number::text), 'amount', NEW.total,
        'product', NEW.product_title, 'variant', NEW.variant_name, 'qty', NEW.qty, 'store', NEW.store_name,
        'method', coalesce(NEW.payment_method,'Saldo'), 'status', NEW.status, 'at', now());
  IF TG_OP = 'INSERT' THEN
    PERFORM public.txmail_enqueue('so:'||NEW.id||':created','order_created','customer',NEW.buyer_visitor_id,p);
    PERFORM public.txmail_enqueue('so:'||NEW.id||':admin_new','admin_order_new','admin',NEW.buyer_visitor_id,p);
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
    IF NEW.status IN ('dibatalkan','batal','cancelled','refunded','refund','dikembalikan','kendala') THEN
      PERFORM public.txmail_enqueue('so:'||NEW.id||':admin_'||NEW.status, 'admin_order_issue', 'admin', NEW.buyer_visitor_id, p);
    END IF;
    PERFORM public.txmail_kick();
  END IF;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN RETURN NEW;
END $$;
CREATE TRIGGER trg_txmail_seller_order AFTER INSERT OR UPDATE ON public.seller_orders
  FOR EACH ROW EXECUTE FUNCTION public.trg_txmail_seller_order();

REVOKE ALL ON FUNCTION public.trg_txmail_deposit() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.trg_txmail_balance_tx() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.trg_txmail_seller_order() FROM PUBLIC, anon, authenticated;