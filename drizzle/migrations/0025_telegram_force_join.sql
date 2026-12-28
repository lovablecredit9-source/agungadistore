ALTER TABLE public.telegram_bot_config
  ADD COLUMN IF NOT EXISTS force_join_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS force_join_channel_id text,
  ADD COLUMN IF NOT EXISTS force_join_channel_url text,
  ADD COLUMN IF NOT EXISTS force_join_group_id text,
  ADD COLUMN IF NOT EXISTS force_join_group_url text;

ALTER TABLE public.telegram_chats
  ADD COLUMN IF NOT EXISTS fj_channel_status text,
  ADD COLUMN IF NOT EXISTS fj_group_status text,
  ADD COLUMN IF NOT EXISTS fj_verified_at timestamptz,
  ADD COLUMN IF NOT EXISTS fj_checked_at timestamptz;

CREATE TABLE public.telegram_force_join_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chat_id text NOT NULL,
  user_id text NOT NULL,
  channel_status text,
  group_status text,
  result text NOT NULL,
  error text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX telegram_force_join_log_chat_idx ON public.telegram_force_join_log (chat_id, created_at DESC);
GRANT ALL ON public.telegram_force_join_log TO service_role;
ALTER TABLE public.telegram_force_join_log ENABLE ROW LEVEL SECURITY;

UPDATE public.telegram_bot_config SET
  force_join_channel_id = '-1006022385992',
  force_join_channel_url = 'https://t.me/agungadistore',
  force_join_group_id = '-5513019682',
  force_join_group_url = 'https://t.me/+H47AOixBVBY1MGY1',
  force_join_enabled = true;