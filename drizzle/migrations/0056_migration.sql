CREATE TABLE public.telegram_emoji_map (
  emoji text PRIMARY KEY,
  custom_emoji_id text NOT NULL,
  set_name text,
  source text NOT NULL DEFAULT 'pack',
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.telegram_emoji_map TO service_role;
ALTER TABLE public.telegram_emoji_map ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.telegram_emoji_map IS 'Emoji biasa -> custom emoji Telegram. Hanya dibaca/ditulis edge function (service role).';

ALTER TABLE public.telegram_bot_config
  ADD COLUMN IF NOT EXISTS emoji_enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS emoji_button_colors boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS emoji_button_icons text NOT NULL DEFAULT 'auto',
  ADD COLUMN IF NOT EXISTS emoji_premium_ok boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS emoji_checked_at timestamptz;
ALTER TABLE public.telegram_bot_config
  ADD CONSTRAINT telegram_bot_config_emoji_icons_chk CHECK (emoji_button_icons IN ('auto','on','off'));

ALTER TABLE public.bot_instances
  ADD COLUMN IF NOT EXISTS premium_emoji_ok boolean NOT NULL DEFAULT false;