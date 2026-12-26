-- KampüsDevir v1.1.1 Security Hardening Migration
-- 1) Multi-Signal Sybil Anti-Gaming (hashed device & IP signals + composite behavioural risk score)
-- 2) Private Visual-Search Storage Bucket ('kampusdevir-visual-private', public=false) + strict per-user RLS
-- 3) Explicit service_role-only ACL lock on kd_get_smtp_config()

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

-- 1) Security signals table (stores only SHA-256 hashes, never raw IP or hardware IDs)
CREATE TABLE IF NOT EXISTS public.kd_security_signals (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES public.kd_users(id) ON DELETE CASCADE,
  device_hash TEXT,
  ip_hash TEXT,
  action TEXT NOT NULL CHECK (action IN ('otp_verify', 'session_open', 'confirm_delivery')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_kd_sec_signals_user_created
  ON public.kd_security_signals (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_kd_sec_signals_device_created
  ON public.kd_security_signals (device_hash, created_at DESC)
  WHERE device_hash IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_kd_sec_signals_ip_created
  ON public.kd_security_signals (ip_hash, created_at DESC)
  WHERE ip_hash IS NOT NULL;

REVOKE ALL ON TABLE public.kd_security_signals FROM PUBLIC, anon, authenticated;
ALTER TABLE public.kd_security_signals ENABLE ROW LEVEL SECURITY;

-- Add risk_score column & 'delivery_sybil_risk_cap' reason to kd_trust_events
ALTER TABLE public.kd_trust_events
  ADD COLUMN IF NOT EXISTS risk_score INTEGER NOT NULL DEFAULT 0;

DO $$
DECLARE
  v_con RECORD;
BEGIN
  FOR v_con IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'public.kd_trust_events'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) LIKE '%reason%'
  LOOP
    EXECUTE format('ALTER TABLE public.kd_trust_events DROP CONSTRAINT %I', v_con.conname);
  END LOOP;

  ALTER TABLE public.kd_trust_events
    ADD CONSTRAINT kd_trust_events_reason_check CHECK (
      reason IN (
        'delivery_completed',
        'delivery_pair_cap',
        'delivery_daily_cap',
        'delivery_sybil_risk_cap',
        'accepted_cancel_penalty'
      )
    );
END $$;

-- Helper RPC to record authenticated client device hash + server-observed hashed IP
CREATE OR REPLACE FUNCTION public.kd_record_device_signal(
  p_device_hash TEXT DEFAULT NULL,
  p_action TEXT DEFAULT 'session_open'
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid UUID := (SELECT auth.uid());
  v_user_id BIGINT;
  v_headers JSON;
  v_xff TEXT;
  v_raw_ip TEXT;
  v_ip_hash TEXT := NULL;
  v_clean_dev TEXT := NULLIF(trim(COALESCE(p_device_hash, '')), '');
  v_act TEXT := CASE
    WHEN p_action IN ('otp_verify', 'session_open', 'confirm_delivery') THEN p_action
    ELSE 'session_open'
  END;
BEGIN
  IF v_uid IS NULL THEN
    RETURN;
  END IF;

  SELECT id INTO v_user_id
  FROM public.kd_users
  WHERE auth_user_id = v_uid;

  IF v_user_id IS NULL THEN
    RETURN;
  END IF;

  BEGIN
    v_headers := NULLIF(current_setting('request.headers', true), '')::JSON;
    v_xff := COALESCE(v_headers->>'x-forwarded-for', v_headers->>'cf-connecting-ip', '');
    v_raw_ip := trim(split_part(v_xff, ',', 1));
    IF length(v_raw_ip) >= 3 THEN
      v_ip_hash := encode(extensions.digest('kd-ip-salt-v1:' || v_raw_ip, 'sha256'), 'hex');
    END IF;
  EXCEPTION WHEN OTHERS THEN
    v_ip_hash := NULL;
  END;

  IF v_clean_dev IS NULL AND v_ip_hash IS NULL THEN
    RETURN;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.kd_security_signals s
    WHERE s.user_id = v_user_id
      AND s.action = v_act
      AND COALESCE(s.device_hash, '') = COALESCE(v_clean_dev, '')
      AND COALESCE(s.ip_hash, '') = COALESCE(v_ip_hash, '')
      AND s.created_at >= now() - INTERVAL '10 minutes'
  ) THEN
    INSERT INTO public.kd_security_signals (user_id, device_hash, ip_hash, action)
    VALUES (v_user_id, v_clean_dev, v_ip_hash, v_act);
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.kd_record_device_signal(TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.kd_record_device_signal(TEXT, TEXT) TO authenticated;

-- Hardened kd_confirm_delivery with Multi-Signal Sybil Risk Assessment
CREATE OR REPLACE FUNCTION public.kd_confirm_delivery(p_request_id BIGINT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_caller_uid UUID := (SELECT auth.uid());
  v_caller_id BIGINT;
  v_item_id BIGINT;
  v_owner_id BIGINT;
  v_requester_id BIGINT;
  v_req_status TEXT;
  v_owner_conf BOOLEAN;
  v_req_conf BOOLEAN;
  v_req_created TIMESTAMPTZ;
  v_item_created TIMESTAMPTZ;
  v_owner_created TIMESTAMPTZ;
  v_requester_created TIMESTAMPTZ;
  v_pair_key TEXT;
  v_pair_recent_reward BOOLEAN := FALSE;
  v_shared_device BOOLEAN := FALSE;
  v_shared_recent_ip BOOLEAN := FALSE;
  v_risk_score INTEGER := 0;
  v_owner_daily_rewards INTEGER := 0;
  v_requester_daily_rewards INTEGER := 0;
BEGIN
  IF v_caller_uid IS NULL THEN
    RAISE EXCEPTION 'Oturum açmanız gerekiyor';
  END IF;

  SELECT id INTO v_caller_id
  FROM public.kd_users
  WHERE auth_user_id = v_caller_uid;

  -- Record server-observed IP signal for this delivery confirmation attempt
  PERFORM public.kd_record_device_signal(NULL, 'confirm_delivery');

  SELECT r.item_id, r.requester_id, r.status, r.owner_confirmed, r.requester_confirmed, r.created_at,
         i.owner_id, i.created_at
    INTO v_item_id, v_requester_id, v_req_status, v_owner_conf, v_req_conf, v_req_created,
         v_owner_id, v_item_created
  FROM public.kd_requests r
  JOIN public.kd_items i ON i.id = r.item_id
  WHERE r.id = p_request_id
  FOR UPDATE OF r;

  IF v_item_id IS NULL OR v_req_status <> 'accepted' THEN
    RAISE EXCEPTION 'Aktif kabul edilmiş talep bulunamadı';
  END IF;

  IF v_owner_id = v_requester_id THEN
    RAISE EXCEPTION 'Kendi ilanınızla teslim onayı yapılamaz';
  END IF;

  IF v_caller_id = v_owner_id THEN
    v_owner_conf := TRUE;
  ELSIF v_caller_id = v_requester_id THEN
    v_req_conf := TRUE;
  ELSE
    RAISE EXCEPTION 'Yetkisiz işlem';
  END IF;

  UPDATE public.kd_requests
  SET owner_confirmed = v_owner_conf,
      requester_confirmed = v_req_conf,
      status = CASE WHEN v_owner_conf AND v_req_conf THEN 'completed' ELSE 'accepted' END,
      updated_at = now()
  WHERE id = p_request_id;

  IF v_owner_conf AND v_req_conf THEN
    UPDATE public.kd_items
    SET status = 'completed', updated_at = now()
    WHERE id = v_item_id;

    v_pair_key := LEAST(v_owner_id, v_requester_id)::TEXT || ':' || GREATEST(v_owner_id, v_requester_id)::TEXT;

    -- Multi-Signal Sybil Risk Assessment (Device + IP + Behavioural Timing + Account Age)
    SELECT EXISTS (
      SELECT 1
      FROM public.kd_security_signals s1
      JOIN public.kd_security_signals s2 ON s1.device_hash = s2.device_hash
      WHERE s1.user_id = v_owner_id
        AND s2.user_id = v_requester_id
        AND s1.device_hash IS NOT NULL
        AND s1.created_at >= now() - INTERVAL '30 days'
        AND s2.created_at >= now() - INTERVAL '30 days'
    ) INTO v_shared_device;

    SELECT EXISTS (
      SELECT 1
      FROM public.kd_security_signals s1
      JOIN public.kd_security_signals s2 ON s1.ip_hash = s2.ip_hash
      WHERE s1.user_id = v_owner_id
        AND s2.user_id = v_requester_id
        AND s1.ip_hash IS NOT NULL
        AND s1.created_at >= now() - INTERVAL '2 hours'
        AND s2.created_at >= now() - INTERVAL '2 hours'
    ) INTO v_shared_recent_ip;

    SELECT created_at INTO v_owner_created FROM public.kd_users WHERE id = v_owner_id;
    SELECT created_at INTO v_requester_created FROM public.kd_users WHERE id = v_requester_id;

    IF v_shared_device THEN
      v_risk_score := v_risk_score + 70;
    END IF;
    -- Note: Shared campus Wi-Fi IP alone (+35) does NOT reach 60 threshold unless combined with suspicious behaviour
    IF v_shared_recent_ip THEN
      v_risk_score := v_risk_score + 35;
    END IF;
    IF (v_req_created - v_item_created < INTERVAL '5 minutes') OR (now() - v_req_created < INTERVAL '3 minutes') THEN
      v_risk_score := v_risk_score + 30;
    END IF;
    IF (now() - v_owner_created < INTERVAL '24 hours') OR (now() - v_requester_created < INTERVAL '24 hours') THEN
      v_risk_score := v_risk_score + 25;
    END IF;

    IF v_risk_score >= 60 THEN
      INSERT INTO public.kd_trust_events (request_id, user_id, counterparty_id, pair_key, delta, reason, risk_score)
      VALUES
        (p_request_id, v_owner_id, v_requester_id, v_pair_key, 0, 'delivery_sybil_risk_cap', v_risk_score),
        (p_request_id, v_requester_id, v_owner_id, v_pair_key, 0, 'delivery_sybil_risk_cap', v_risk_score);
      RETURN;
    END IF;

    -- Anti-Gaming Rule 1: 30-day pair cooldown
    SELECT EXISTS (
      SELECT 1
      FROM public.kd_trust_events
      WHERE pair_key = v_pair_key
        AND reason = 'delivery_completed'
        AND created_at >= now() - INTERVAL '30 days'
    ) INTO v_pair_recent_reward;

    IF v_pair_recent_reward THEN
      INSERT INTO public.kd_trust_events (request_id, user_id, counterparty_id, pair_key, delta, reason, risk_score)
      VALUES
        (p_request_id, v_owner_id, v_requester_id, v_pair_key, 0, 'delivery_pair_cap', v_risk_score),
        (p_request_id, v_requester_id, v_owner_id, v_pair_key, 0, 'delivery_pair_cap', v_risk_score);
    ELSE
      -- Anti-Gaming Rule 2: Max 3 rewarded deliveries per 24h
      SELECT COUNT(*) INTO v_owner_daily_rewards
      FROM public.kd_trust_events
      WHERE user_id = v_owner_id
        AND reason = 'delivery_completed'
        AND created_at >= now() - INTERVAL '24 hours';

      IF v_owner_daily_rewards < 3 THEN
        UPDATE public.kd_users
        SET trust_score = trust_score + 5, updated_at = now()
        WHERE id = v_owner_id;

        INSERT INTO public.kd_trust_events (request_id, user_id, counterparty_id, pair_key, delta, reason, risk_score)
        VALUES (p_request_id, v_owner_id, v_requester_id, v_pair_key, 5, 'delivery_completed', v_risk_score);
      ELSE
        INSERT INTO public.kd_trust_events (request_id, user_id, counterparty_id, pair_key, delta, reason, risk_score)
        VALUES (p_request_id, v_owner_id, v_requester_id, v_pair_key, 0, 'delivery_daily_cap', v_risk_score);
      END IF;

      SELECT COUNT(*) INTO v_requester_daily_rewards
      FROM public.kd_trust_events
      WHERE user_id = v_requester_id
        AND reason = 'delivery_completed'
        AND created_at >= now() - INTERVAL '24 hours';

      IF v_requester_daily_rewards < 3 THEN
        UPDATE public.kd_users
        SET trust_score = trust_score + 5, updated_at = now()
        WHERE id = v_requester_id;

        INSERT INTO public.kd_trust_events (request_id, user_id, counterparty_id, pair_key, delta, reason, risk_score)
        VALUES (p_request_id, v_requester_id, v_owner_id, v_pair_key, 5, 'delivery_completed', v_risk_score);
      ELSE
        INSERT INTO public.kd_trust_events (request_id, user_id, counterparty_id, pair_key, delta, reason, risk_score)
        VALUES (p_request_id, v_requester_id, v_owner_id, v_pair_key, 0, 'delivery_daily_cap', v_risk_score);
      END IF;
    END IF;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.kd_confirm_delivery(BIGINT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.kd_confirm_delivery(BIGINT) TO authenticated;

-- 2) Private Storage Bucket for Visual Search ('kampusdevir-visual-private', public = false)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'kampusdevir-visual-private',
  'kampusdevir-visual-private',
  false,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET public = false,
    file_size_limit = 5242880,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp'];

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'kd_visual_priv_select_own'
  ) THEN
    CREATE POLICY kd_visual_priv_select_own ON storage.objects
      FOR SELECT TO authenticated
      USING (
        bucket_id = 'kampusdevir-visual-private'
        AND (storage.foldername(name))[1] = (SELECT auth.uid())::TEXT
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'kd_visual_priv_insert_own'
  ) THEN
    CREATE POLICY kd_visual_priv_insert_own ON storage.objects
      FOR INSERT TO authenticated
      WITH CHECK (
        bucket_id = 'kampusdevir-visual-private'
        AND (storage.foldername(name))[1] = (SELECT auth.uid())::TEXT
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'kd_visual_priv_delete_own'
  ) THEN
    CREATE POLICY kd_visual_priv_delete_own ON storage.objects
      FOR DELETE TO authenticated
      USING (
        bucket_id = 'kampusdevir-visual-private'
        AND (storage.foldername(name))[1] = (SELECT auth.uid())::TEXT
      );
  END IF;
END $$;

-- 3) Explicit service_role-only lock on kd_get_smtp_config()
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_proc
    WHERE proname = 'kd_get_smtp_config' AND pronamespace = 'public'::regnamespace
  ) THEN
    REVOKE ALL ON FUNCTION public.kd_get_smtp_config() FROM PUBLIC, anon, authenticated;
    GRANT EXECUTE ON FUNCTION public.kd_get_smtp_config() TO service_role;
  END IF;
END $$;
