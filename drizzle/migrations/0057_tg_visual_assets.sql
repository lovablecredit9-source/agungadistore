CREATE TABLE public.tg_asset_categories (
  key text PRIMARY KEY,
  name text NOT NULL,
  emoji text NOT NULL DEFAULT '',
  sort integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true
);
GRANT ALL ON public.tg_asset_categories TO service_role;
ALTER TABLE public.tg_asset_categories ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.tg_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  category text NOT NULL REFERENCES public.tg_asset_categories(key) ON UPDATE CASCADE,
  kind text NOT NULL CHECK (kind IN ('png','image','sticker_static','sticker_animated','sticker_video','gif','unicode')),
  storage_path text,
  preview_path text,
  mime text NOT NULL DEFAULT '',
  bytes integer NOT NULL DEFAULT 0,
  width integer,
  height integer,
  emoji text NOT NULL DEFAULT '',
  color text NOT NULL DEFAULT '',
  design text NOT NULL DEFAULT '',
  transparent boolean NOT NULL DEFAULT false,
  usage_note text NOT NULL DEFAULT '',
  content_hash text,
  is_active boolean NOT NULL DEFAULT true,
  is_builtin boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX tg_assets_kind_idx ON public.tg_assets (kind, category);
CREATE INDEX tg_assets_category_idx ON public.tg_assets (category);
CREATE INDEX tg_assets_hash_idx ON public.tg_assets (content_hash);
GRANT ALL ON public.tg_assets TO service_role;
ALTER TABLE public.tg_assets ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER tg_assets_updated_at BEFORE UPDATE ON public.tg_assets FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.tg_asset_files (
  asset_id uuid NOT NULL REFERENCES public.tg_assets(id) ON DELETE CASCADE,
  bot_key text NOT NULL,
  file_id text NOT NULL,
  file_unique_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (asset_id, bot_key)
);
CREATE INDEX tg_asset_files_bot_idx ON public.tg_asset_files (bot_key);
GRANT ALL ON public.tg_asset_files TO service_role;
ALTER TABLE public.tg_asset_files ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.tg_visual_profiles (
  key text PRIMARY KEY CHECK (key IN ('shared','main','admin','notify','broadcast','rental')),
  name text NOT NULL,
  sort integer NOT NULL DEFAULT 0,
  enabled boolean NOT NULL DEFAULT true,
  headers_enabled boolean NOT NULL DEFAULT true,
  animations_enabled boolean NOT NULL DEFAULT true,
  button_colors boolean NOT NULL DEFAULT true,
  button_icons boolean NOT NULL DEFAULT true,
  use_shared boolean NOT NULL DEFAULT true,
  theme text NOT NULL DEFAULT 'royal' CHECK (theme IN ('royal','emerald','sunset')),
  cooldown_seconds integer NOT NULL DEFAULT 45 CHECK (cooldown_seconds BETWEEN 0 AND 86400),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.tg_visual_profiles TO service_role;
ALTER TABLE public.tg_visual_profiles ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER tg_visual_profiles_updated_at BEFORE UPDATE ON public.tg_visual_profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.tg_visual_slots (
  profile text NOT NULL REFERENCES public.tg_visual_profiles(key) ON DELETE CASCADE,
  slot text NOT NULL,
  asset_id uuid REFERENCES public.tg_assets(id) ON DELETE SET NULL,
  enabled boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (profile, slot)
);
CREATE INDEX tg_visual_slots_asset_idx ON public.tg_visual_slots (asset_id);
GRANT ALL ON public.tg_visual_slots TO service_role;
ALTER TABLE public.tg_visual_slots ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.tg_button_icons (
  profile text NOT NULL REFERENCES public.tg_visual_profiles(key) ON DELETE CASCADE,
  label text NOT NULL,
  emoji text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (profile, label)
);
GRANT ALL ON public.tg_button_icons TO service_role;
ALTER TABLE public.tg_button_icons ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.tg_visual_log (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  profile text NOT NULL DEFAULT 'main',
  bot_key text NOT NULL DEFAULT 'store',
  chat_id text NOT NULL DEFAULT '',
  slot text NOT NULL DEFAULT '',
  asset_code text NOT NULL DEFAULT '',
  method text NOT NULL DEFAULT '',
  status text NOT NULL CHECK (status IN ('sent','fallback','failed','skipped')),
  detail text NOT NULL DEFAULT ''
);
CREATE INDEX tg_visual_log_cooldown_idx ON public.tg_visual_log (chat_id, slot, created_at DESC);
CREATE INDEX tg_visual_log_recent_idx ON public.tg_visual_log (created_at DESC);
CREATE INDEX tg_visual_log_status_idx ON public.tg_visual_log (status, created_at DESC);
GRANT ALL ON public.tg_visual_log TO service_role;
ALTER TABLE public.tg_visual_log ENABLE ROW LEVEL SECURITY;

INSERT INTO public.tg_asset_categories (key, name, emoji, sort) VALUES
  ('finance', 'Finance', '💰', 1),
  ('store', 'Store', '🛒', 2),
  ('transaction', 'Transaction', '🧾', 3),
  ('account', 'Account', '👤', 4),
  ('service', 'Telegram Services', '🤖', 5),
  ('status', 'Status', '✅', 6),
  ('decor', 'Decorative', '⭐', 7),
  ('reward', 'Hadiah & Game', '🎁', 8),
  ('header', 'Header Menu', '🖼️', 9),
  ('animation', 'Animasi', '🎬', 10),
  ('custom', 'Unggahan Sendiri', '📁', 11);

INSERT INTO public.tg_visual_profiles (key, name, sort, cooldown_seconds) VALUES
  ('shared', 'Koleksi Bersama', 0, 45),
  ('main', 'Bot Utama, Toko & Pembayaran', 1, 45),
  ('admin', 'Bot Admin (Panel Owner)', 2, 45),
  ('notify', 'Bot Notifikasi', 3, 600),
  ('broadcast', 'Bot Broadcast', 4, 0),
  ('rental', 'Bot Sewaan', 5, 60);