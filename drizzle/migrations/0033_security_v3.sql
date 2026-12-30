-- ===== 1. PIN: bcrypt untuk PIN baru, PIN lama (sha256) tetap dikenali =====
CREATE OR REPLACE FUNCTION public.pin_hash_matches(p_stored text, p_pin text)
RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path TO 'public' AS $$
  SELECT CASE
    WHEN p_stored IS NULL THEN false
    WHEN p_stored LIKE '$2%' THEN extensions.crypt(p_pin, p_stored) = p_stored
    ELSE p_stored = encode(extensions.digest(p_pin, 'sha256'), 'hex')
  END
$$;
REVOKE ALL ON FUNCTION public.pin_hash_matches(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.pin_hash_matches(text, text) TO service_role;

CREATE OR REPLACE FUNCTION public.verify_account_pin(p_visitor_id text, p_pin text)
 RETURNS text LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE acc text; own text; v_pin text := trim(coalesce(p_pin,''));
BEGIN
  IF v_pin !~ '^\d{6}$' THEN RETURN 'PIN harus 6 digit angka'; END IF;
  acc := public.pin_account_visitor_id(p_visitor_id);
  SELECT pin_hash INTO own FROM user_pins WHERE visitor_id = acc;
  IF own IS NOT NULL THEN
    RETURN CASE WHEN public.pin_hash_matches(own, v_pin) THEN NULL ELSE 'PIN salah' END;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM user_pins WHERE visitor_id = ANY(public.pin_linked_visitor_ids(p_visitor_id))) THEN
    RETURN 'PIN belum dibuat. Buat PIN dulu.';
  END IF;
  IF EXISTS (SELECT 1 FROM user_pins WHERE visitor_id = ANY(public.pin_linked_visitor_ids(p_visitor_id)) AND public.pin_hash_matches(pin_hash, v_pin)) THEN
    RETURN NULL;
  END IF;
  RETURN 'PIN salah';
END $function$;

CREATE OR REPLACE FUNCTION public.set_account_pin(p_visitor_id text, p_pin text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE acc text; h text; v_pin text := trim(coalesce(p_pin,''));
BEGIN
  IF v_pin !~ '^\d{6}$' THEN RETURN false; END IF;
  acc := coalesce(public.pin_account_visitor_id(p_visitor_id), p_visitor_id);
  IF acc IS NULL OR acc = '' THEN RETURN false; END IF;
  h := extensions.crypt(v_pin, extensions.gen_salt('bf', 10));
  INSERT INTO user_pins (visitor_id, pin_hash) VALUES (acc, h)
  ON CONFLICT (visitor_id) DO UPDATE SET pin_hash = EXCLUDED.pin_hash, updated_at = now();
  RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.set_account_pin(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.set_account_pin(text, text) TO service_role;

-- ===== 2. Perangkat terpercaya =====
CREATE TABLE public.trusted_devices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_balance_id uuid NOT NULL,
  token_hash text NOT NULL UNIQUE,
  label text,
  first_seen_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz
);
CREATE INDEX trusted_devices_wallet_idx ON public.trusted_devices (user_balance_id);
GRANT ALL ON public.trusted_devices TO service_role;
ALTER TABLE public.trusted_devices ENABLE ROW LEVEL SECURITY;

-- ===== 3. Permintaan ganti email =====
CREATE TABLE public.email_change_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_balance_id uuid NOT NULL,
  auth_user_id uuid,
  old_email text,
  new_email text NOT NULL,
  status text NOT NULL DEFAULT 'awaiting_new' CHECK (status IN ('awaiting_new','pending_hold','completed','cancelled','expired')),
  device_trusted boolean NOT NULL DEFAULT false,
  device text,
  ip_address text,
  effective_at timestamptz,
  completed_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX email_change_requests_wallet_idx ON public.email_change_requests (user_balance_id, status);
CREATE UNIQUE INDEX email_change_requests_one_open ON public.email_change_requests (user_balance_id) WHERE status IN ('awaiting_new','pending_hold');
GRANT ALL ON public.email_change_requests TO service_role;
ALTER TABLE public.email_change_requests ENABLE ROW LEVEL SECURITY;

-- ===== 4. Persetujuan S&K =====
CREATE TABLE public.terms_acceptances (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_balance_id uuid,
  auth_user_id uuid,
  email text,
  version text NOT NULL,
  source text NOT NULL DEFAULT 'register',
  ip_address text,
  user_agent text,
  accepted_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX terms_acceptances_wallet_idx ON public.terms_acceptances (user_balance_id);
CREATE INDEX terms_acceptances_email_idx ON public.terms_acceptances (email);
GRANT ALL ON public.terms_acceptances TO service_role;
ALTER TABLE public.terms_acceptances ENABLE ROW LEVEL SECURITY;

-- ===== 5. Preferensi notifikasi email =====
CREATE TABLE public.email_notification_prefs (
  user_balance_id uuid PRIMARY KEY,
  prefs jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.email_notification_prefs TO service_role;
ALTER TABLE public.email_notification_prefs ENABLE ROW LEVEL SECURITY;

-- ===== 6. Catatan tindakan admin =====
CREATE TABLE public.admin_action_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_user_id uuid,
  actor text,
  user_balance_id uuid,
  visitor_id text,
  action text NOT NULL,
  reason text,
  status_before jsonb,
  status_after jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX admin_action_log_wallet_idx ON public.admin_action_log (user_balance_id, created_at DESC);
CREATE INDEX admin_action_log_visitor_idx ON public.admin_action_log (visitor_id, created_at DESC);
GRANT SELECT ON public.admin_action_log TO authenticated;
GRANT ALL ON public.admin_action_log TO service_role;
ALTER TABLE public.admin_action_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read admin action log" ON public.admin_action_log FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));

-- ===== 7. Riwayat login =====
ALTER TABLE public.balance_login_history
  ADD COLUMN IF NOT EXISTS location text,
  ADD COLUMN IF NOT EXISTS is_new_device boolean,
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'success';

-- ===== 8. Antrian email: kelas "activity" (ringkasan) =====
ALTER TABLE public.transaction_email_outbox ADD COLUMN IF NOT EXISTS class text NOT NULL DEFAULT 'direct';
CREATE INDEX IF NOT EXISTS transaction_email_outbox_activity_idx ON public.transaction_email_outbox (class, status, visitor_id, created_at);

CREATE OR REPLACE FUNCTION public.txmail_enqueue_activity(p_key text, p_visitor text, p_payload jsonb)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  INSERT INTO public.transaction_email_outbox(event_key, event, audience, visitor_id, payload, class)
  VALUES (p_key, 'activity', 'customer', p_visitor, coalesce(p_payload,'{}'::jsonb), 'activity')
  ON CONFLICT (event_key) DO NOTHING;
END $$;
REVOKE ALL ON FUNCTION public.txmail_enqueue_activity(text, text, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.txmail_enqueue_activity(text, text, jsonb) TO service_role;

CREATE OR REPLACE FUNCTION public.txmail_claim(p_limit integer DEFAULT 10)
 RETURNS SETOF transaction_email_outbox LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  RETURN QUERY
  UPDATE public.transaction_email_outbox o
     SET status = 'sending', attempts = o.attempts + 1, updated_at = now()
   WHERE o.id IN (
     SELECT x.id FROM public.transaction_email_outbox x
      WHERE x.created_at > now() - interval '2 days' AND x.class = 'direct'
        AND (x.status = 'pending'
          OR (x.status = 'failed' AND x.attempts < 5 AND x.updated_at < now() - interval '2 minutes')
          OR (x.status = 'sending' AND x.attempts < 5 AND x.updated_at < now() - interval '5 minutes'))
      ORDER BY x.created_at
      LIMIT greatest(1, least(coalesce(p_limit,10), 25))
      FOR UPDATE SKIP LOCKED)
  RETURNING o.*;
END $function$;

-- Ambil SEMUA aktivitas tertunda milik satu akun (untuk satu email ringkasan), paling sering 1 email per p_gap_minutes.
CREATE OR REPLACE FUNCTION public.txmail_claim_activity(p_min_age_seconds integer DEFAULT 20, p_gap_minutes integer DEFAULT 10)
 RETURNS SETOF transaction_email_outbox LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE v_vis text;
BEGIN
  UPDATE public.transaction_email_outbox SET status = 'skipped', last_error = 'expired', updated_at = now()
   WHERE class = 'activity' AND status = 'pending' AND created_at < now() - interval '2 days';
  UPDATE public.transaction_email_outbox SET status = 'pending', updated_at = now()
   WHERE class = 'activity' AND status = 'sending' AND attempts < 5 AND updated_at < now() - interval '5 minutes';
  SELECT x.visitor_id INTO v_vis FROM public.transaction_email_outbox x
   WHERE x.class = 'activity' AND x.status = 'pending' AND x.visitor_id IS NOT NULL
     AND x.created_at < now() - make_interval(secs => greatest(0, p_min_age_seconds))
     AND NOT EXISTS (SELECT 1 FROM public.transaction_email_outbox s
        WHERE s.visitor_id = x.visitor_id AND s.class = 'activity' AND s.status IN ('sent','sending')
          AND s.updated_at > now() - make_interval(mins => greatest(0, p_gap_minutes)))
   ORDER BY x.created_at LIMIT 1;
  IF v_vis IS NULL THEN RETURN; END IF;
  PERFORM pg_advisory_xact_lock(hashtext('txact:' || v_vis));
  RETURN QUERY
  UPDATE public.transaction_email_outbox o
     SET status = 'sending', attempts = o.attempts + 1, updated_at = now()
   WHERE o.id IN (
     SELECT y.id FROM public.transaction_email_outbox y
      WHERE y.visitor_id = v_vis AND y.class = 'activity' AND y.status = 'pending'
      ORDER BY y.created_at LIMIT 40 FOR UPDATE SKIP LOCKED)
  RETURNING o.*;
END $function$;
REVOKE ALL ON FUNCTION public.txmail_claim_activity(integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.txmail_claim_activity(integer, integer) TO service_role;

-- Saldo: hadiah yang masuk ke saldo ikut dikirim.
CREATE OR REPLACE FUNCTION public.trg_txmail_balance_tx()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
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
  ELSIF NEW.amount > 0 AND NEW.type NOT IN ('topup','purchase') THEN
    PERFORM public.txmail_enqueue_activity('bt:'||NEW.id||':reward', NEW.visitor_id,
      p || jsonb_build_object('currency','Saldo','signed', NEW.amount));
    PERFORM public.txmail_kick();
  END IF;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN RETURN NEW;
END $function$;

-- Gem & Kredit game: setiap mutasi masuk ringkasan aktivitas.
CREATE OR REPLACE FUNCTION public.trg_txmail_ledger()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE v_cur text := TG_ARGV[0]; v_pre text := TG_ARGV[1];
BEGIN
  IF NEW.visitor_id IS NULL OR coalesce(NEW.amount,0) = 0 THEN RETURN NEW; END IF;
  -- Pembelian Gem dengan Saldo sudah punya email sendiri dari catatan saldo.
  IF v_cur = 'Gem' AND NEW.amount > 0 AND NEW.type = 'purchase' THEN RETURN NEW; END IF;
  PERFORM public.txmail_enqueue_activity(v_pre||':'||NEW.id, NEW.visitor_id,
    jsonb_build_object('currency', v_cur, 'signed', NEW.amount, 'amount', abs(NEW.amount), 'type', NEW.type,
      'description', NEW.description, 'ref', NEW.reference_id, 'at', NEW.created_at));
  PERFORM public.txmail_kick();
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN RETURN NEW;
END $function$;
DROP TRIGGER IF EXISTS trg_txmail_gem ON public.gem_transactions;
CREATE TRIGGER trg_txmail_gem AFTER INSERT ON public.gem_transactions FOR EACH ROW EXECUTE FUNCTION public.trg_txmail_ledger('Gem','gem');
DROP TRIGGER IF EXISTS trg_txmail_credit ON public.game_balance_transactions;
CREATE TRIGGER trg_txmail_credit AFTER INSERT ON public.game_balance_transactions FOR EACH ROW EXECUTE FUNCTION public.trg_txmail_ledger('Kredit','gbt');

-- Status akun oleh admin: catat + antrikan email ke pemilik akun.
CREATE OR REPLACE FUNCTION public.trg_account_status_notice()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE v_vis text; v_wallet uuid; v_action text; v_reason text; v_status text; v_duration text; v_note text; v_actor text; v_key text;
        v_before jsonb := CASE WHEN TG_OP = 'UPDATE' THEN to_jsonb(OLD) ELSE NULL END; v_after jsonb := to_jsonb(NEW);
BEGIN
  IF TG_TABLE_NAME = 'account_bans' THEN
    v_wallet := NEW.user_balance_id;
    SELECT visitor_id INTO v_vis FROM user_balances WHERE id = NEW.user_balance_id;
    v_vis := coalesce(v_vis, NEW.visitor_id);
    v_actor := coalesce(NEW.banned_by, 'admin');
    IF TG_OP = 'INSERT' AND NEW.is_active THEN
      v_action := CASE WHEN NEW.banned_by = 'system' THEN 'suspicious_block' WHEN NEW.is_permanent THEN 'banned' ELSE 'suspended' END;
      v_status := CASE WHEN NEW.banned_by = 'system' THEN 'Akun dibatasi sementara (aktivitas mencurigakan terdeteksi)'
                       WHEN NEW.is_permanent THEN 'Akun dibanned' ELSE 'Akun ditangguhkan' END;
      v_reason := NEW.reason;
      v_duration := CASE WHEN NEW.is_permanent THEN 'Permanen'
        ELSE 'Sampai ' || to_char(NEW.banned_until AT TIME ZONE 'Asia/Jakarta', 'DD Mon YYYY HH24:MI') || ' WIB' END;
      v_note := 'Selama status ini berlaku, akses akun dibatasi.';
    ELSIF TG_OP = 'UPDATE' AND OLD.is_active AND NOT NEW.is_active
          AND coalesce(NEW.unban_reason,'') <> 'Replaced by new ban' THEN
      v_action := 'unbanned'; v_status := 'Akun dibuka kembali';
      v_reason := coalesce(NEW.unban_reason, 'Pembatasan dicabut');
      v_note := 'Akun kamu sudah bisa dipakai seperti biasa.';
    ELSE RETURN NEW; END IF;
    v_key := 'ban:' || NEW.id || ':' || v_action;
  ELSIF TG_TABLE_NAME = 'comment_restrictions' THEN
    IF NEW.restricted_until IS NULL OR NEW.restricted_until <= now() THEN RETURN NEW; END IF;
    IF TG_OP = 'UPDATE' AND OLD.restricted_until IS NOT DISTINCT FROM NEW.restricted_until THEN RETURN NEW; END IF;
    v_vis := NEW.visitor_id; v_actor := 'system';
    SELECT id INTO v_wallet FROM user_balances WHERE visitor_id = NEW.visitor_id;
    v_action := 'feature_restricted'; v_status := 'Fitur komentar dinonaktifkan sementara';
    v_reason := coalesce(NEW.last_reason, 'Pelanggaran aturan komentar');
    v_duration := 'Sampai ' || to_char(NEW.restricted_until AT TIME ZONE 'Asia/Jakarta', 'DD Mon YYYY HH24:MI') || ' WIB';
    v_note := 'Fitur lain tetap bisa digunakan.';
    v_key := 'cmt:' || NEW.id || ':' || extract(epoch from NEW.restricted_until)::bigint;
  ELSIF TG_TABLE_NAME = 'seller_stores' THEN
    IF TG_OP <> 'UPDATE' OR OLD.is_active IS NOT DISTINCT FROM NEW.is_active THEN RETURN NEW; END IF;
    v_vis := NEW.visitor_id; v_actor := 'admin';
    SELECT id INTO v_wallet FROM user_balances WHERE visitor_id = NEW.visitor_id;
    IF NEW.is_active THEN v_action := 'seller_restored'; v_status := 'Status seller diaktifkan kembali'; v_note := 'Toko kamu kembali aktif.';
    ELSE v_action := 'seller_revoked'; v_status := 'Status seller dicabut / toko dinonaktifkan'; v_note := 'Toko dan produk kamu tidak tampil selama status ini berlaku.'; END IF;
    v_reason := 'Keputusan admin setelah pemeriksaan toko "' || coalesce(NEW.store_name,'') || '"';
    v_key := 'store:' || NEW.id || ':' || v_action || ':' || extract(epoch from now())::bigint;
  ELSE RETURN NEW; END IF;

  INSERT INTO public.admin_action_log(admin_user_id, actor, user_balance_id, visitor_id, action, reason, status_before, status_after)
  VALUES (auth.uid(), v_actor, v_wallet, v_vis, v_action, v_reason, v_before, v_after);
  IF v_vis IS NOT NULL THEN
    PERFORM public.txmail_enqueue(v_key, 'account_status', 'customer', v_vis,
      jsonb_build_object('status', v_status, 'reason', v_reason, 'duration', v_duration, 'note', v_note, 'action', v_action, 'at', now()));
    PERFORM public.txmail_kick();
  END IF;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN RETURN NEW;
END $function$;
DROP TRIGGER IF EXISTS trg_status_notice_bans ON public.account_bans;
CREATE TRIGGER trg_status_notice_bans AFTER INSERT OR UPDATE ON public.account_bans FOR EACH ROW EXECUTE FUNCTION public.trg_account_status_notice();
DROP TRIGGER IF EXISTS trg_status_notice_comments ON public.comment_restrictions;
CREATE TRIGGER trg_status_notice_comments AFTER INSERT OR UPDATE ON public.comment_restrictions FOR EACH ROW EXECUTE FUNCTION public.trg_account_status_notice();
DROP TRIGGER IF EXISTS trg_status_notice_stores ON public.seller_stores;
CREATE TRIGGER trg_status_notice_stores AFTER UPDATE ON public.seller_stores FOR EACH ROW EXECUTE FUNCTION public.trg_account_status_notice();

-- Email tertunda (ringkasan aktivitas / kirim ulang) dibangunkan 1x per jam.
SELECT cron.schedule('txmail-hourly-flush', '7 * * * *', $$SELECT public.txmail_kick()$$);