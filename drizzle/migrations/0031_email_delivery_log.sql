CREATE TABLE public.email_delivery_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL,
  recipient text NOT NULL,
  status text NOT NULL CHECK (status IN ('failed','accepted','sent','bounced')),
  reason text,
  gmail_message_id text,
  gmail_thread_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  checked_at timestamptz
);
GRANT ALL ON public.email_delivery_log TO service_role;
ALTER TABLE public.email_delivery_log ENABLE ROW LEVEL SECURITY;
CREATE INDEX email_delivery_log_recipient_idx ON public.email_delivery_log (recipient, created_at DESC);
CREATE INDEX email_delivery_log_created_idx ON public.email_delivery_log (created_at DESC);