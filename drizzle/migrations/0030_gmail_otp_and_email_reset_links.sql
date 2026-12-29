CREATE TABLE public.email_otp_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  purpose text NOT NULL DEFAULT 'signup',
  code_hash text NOT NULL,
  attempts integer NOT NULL DEFAULT 0,
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX email_otp_codes_lookup_idx ON public.email_otp_codes (email, purpose, created_at DESC);
GRANT ALL ON public.email_otp_codes TO service_role;
ALTER TABLE public.email_otp_codes ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.email_reset_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id uuid NOT NULL,
  email text NOT NULL,
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX email_reset_links_user_idx ON public.email_reset_links (auth_user_id, created_at DESC);
GRANT ALL ON public.email_reset_links TO service_role;
ALTER TABLE public.email_reset_links ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.auth_user_by_email(p_email text)
RETURNS TABLE (id uuid, confirmed boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT u.id, (u.email_confirmed_at IS NOT NULL)
  FROM auth.users u
  WHERE lower(u.email) = lower(trim(p_email))
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.email_otp_issue(
  p_email text, p_purpose text, p_hash text,
  p_ttl_seconds integer DEFAULT 300, p_cooldown_seconds integer DEFAULT 60, p_max_per_hour integer DEFAULT 5
) RETURNS jsonb
LANGUAGE plpgsql SECURITY INVOKER SET search_path = public
AS $$
DECLARE
  v_email text := lower(trim(p_email));
  v_last timestamptz;
  v_count integer;
  v_oldest timestamptz;
  v_wait integer;
  v_id uuid;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('email_otp:' || p_purpose || ':' || v_email));
  SELECT max(created_at) INTO v_last FROM email_otp_codes WHERE email = v_email AND purpose = p_purpose;
  IF v_last IS NOT NULL AND v_last > now() - make_interval(secs => p_cooldown_seconds) THEN
    v_wait := ceil(extract(epoch FROM (v_last + make_interval(secs => p_cooldown_seconds) - now())))::integer;
    RETURN jsonb_build_object('ok', false, 'reason', 'cooldown', 'retry_after', greatest(v_wait, 1));
  END IF;
  SELECT count(*), min(created_at) INTO v_count, v_oldest
  FROM email_otp_codes WHERE email = v_email AND purpose = p_purpose AND created_at > now() - interval '1 hour';
  IF v_count >= p_max_per_hour THEN
    v_wait := ceil(extract(epoch FROM (v_oldest + interval '1 hour' - now())))::integer;
    RETURN jsonb_build_object('ok', false, 'reason', 'hourly_limit', 'retry_after', greatest(v_wait, 1));
  END IF;
  UPDATE email_otp_codes SET consumed_at = now()
  WHERE email = v_email AND purpose = p_purpose AND consumed_at IS NULL;
  INSERT INTO email_otp_codes (email, purpose, code_hash, expires_at)
  VALUES (v_email, p_purpose, p_hash, now() + make_interval(secs => p_ttl_seconds))
  RETURNING id INTO v_id;
  DELETE FROM email_otp_codes WHERE created_at < now() - interval '2 days';
  RETURN jsonb_build_object('ok', true, 'id', v_id, 'cooldown', p_cooldown_seconds);
END;
$$;

CREATE OR REPLACE FUNCTION public.email_otp_verify(
  p_email text, p_purpose text, p_hash text, p_max_attempts integer DEFAULT 5
) RETURNS jsonb
LANGUAGE plpgsql SECURITY INVOKER SET search_path = public
AS $$
DECLARE
  v_row email_otp_codes%ROWTYPE;
BEGIN
  SELECT * INTO v_row FROM email_otp_codes
  WHERE email = lower(trim(p_email)) AND purpose = p_purpose AND consumed_at IS NULL
  ORDER BY created_at DESC LIMIT 1 FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('status', 'none'); END IF;
  IF v_row.expires_at <= now() THEN RETURN jsonb_build_object('status', 'expired'); END IF;
  IF v_row.attempts >= p_max_attempts THEN RETURN jsonb_build_object('status', 'locked'); END IF;
  IF v_row.code_hash = p_hash THEN
    UPDATE email_otp_codes SET consumed_at = now() WHERE id = v_row.id;
    RETURN jsonb_build_object('status', 'ok', 'id', v_row.id);
  END IF;
  UPDATE email_otp_codes SET attempts = attempts + 1 WHERE id = v_row.id;
  IF v_row.attempts + 1 >= p_max_attempts THEN RETURN jsonb_build_object('status', 'locked'); END IF;
  RETURN jsonb_build_object('status', 'wrong', 'left', p_max_attempts - v_row.attempts - 1);
END;
$$;

CREATE OR REPLACE FUNCTION public.email_reset_issue(
  p_user uuid, p_email text, p_hash text,
  p_ttl_seconds integer DEFAULT 1800, p_cooldown_seconds integer DEFAULT 60, p_max_per_hour integer DEFAULT 5
) RETURNS jsonb
LANGUAGE plpgsql SECURITY INVOKER SET search_path = public
AS $$
DECLARE
  v_last timestamptz;
  v_count integer;
  v_id uuid;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('pw_reset:' || p_user::text));
  SELECT max(created_at) INTO v_last FROM email_reset_links WHERE auth_user_id = p_user;
  IF v_last IS NOT NULL AND v_last > now() - make_interval(secs => p_cooldown_seconds) THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'cooldown');
  END IF;
  SELECT count(*) INTO v_count FROM email_reset_links
  WHERE auth_user_id = p_user AND created_at > now() - interval '1 hour';
  IF v_count >= p_max_per_hour THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'hourly_limit');
  END IF;
  UPDATE email_reset_links SET used_at = now() WHERE auth_user_id = p_user AND used_at IS NULL;
  INSERT INTO email_reset_links (auth_user_id, email, token_hash, expires_at)
  VALUES (p_user, lower(trim(p_email)), p_hash, now() + make_interval(secs => p_ttl_seconds))
  RETURNING id INTO v_id;
  DELETE FROM email_reset_links WHERE created_at < now() - interval '7 days';
  RETURN jsonb_build_object('ok', true, 'id', v_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.email_reset_claim(p_hash text)
RETURNS jsonb
LANGUAGE plpgsql SECURITY INVOKER SET search_path = public
AS $$
DECLARE
  v_id uuid; v_user uuid; v_email text;
BEGIN
  UPDATE email_reset_links SET used_at = now()
  WHERE token_hash = p_hash AND used_at IS NULL AND expires_at > now()
  RETURNING id, auth_user_id, email INTO v_id, v_user, v_email;
  IF v_id IS NULL THEN RETURN jsonb_build_object('ok', false); END IF;
  RETURN jsonb_build_object('ok', true, 'id', v_id, 'user_id', v_user, 'email', v_email);
END;
$$;

REVOKE ALL ON FUNCTION public.auth_user_by_email(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.email_otp_issue(text, text, text, integer, integer, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.email_otp_verify(text, text, text, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.email_reset_issue(uuid, text, text, integer, integer, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.email_reset_claim(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.auth_user_by_email(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.email_otp_issue(text, text, text, integer, integer, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.email_otp_verify(text, text, text, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.email_reset_issue(uuid, text, text, integer, integer, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.email_reset_claim(text) TO service_role;