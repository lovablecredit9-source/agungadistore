ALTER TABLE public.user_balances ADD COLUMN IF NOT EXISTS totp_pending_secret text;

CREATE TABLE public.account_security_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_balance_id uuid NOT NULL,
  event_type text NOT NULL,
  status text NOT NULL DEFAULT 'success',
  device text,
  ip_address text,
  emailed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX account_security_events_user_idx ON public.account_security_events (user_balance_id, created_at DESC);
GRANT ALL ON public.account_security_events TO service_role;
ALTER TABLE public.account_security_events ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.wallet_mfa_sessions (
  session_id text PRIMARY KEY,
  auth_user_id uuid NOT NULL,
  verified_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX wallet_mfa_sessions_user_idx ON public.wallet_mfa_sessions (auth_user_id);
GRANT ALL ON public.wallet_mfa_sessions TO service_role;
ALTER TABLE public.wallet_mfa_sessions ENABLE ROW LEVEL SECURITY;