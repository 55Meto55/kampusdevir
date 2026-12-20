-- KampüsDevir v1.0.9 Migration (H6 Security & Offline Sync Hardening)
-- 1) Idempotent Offline Draft Sync: kd_items.client_draft_id partial unique index
-- 2) Trust Score Anti-Gaming: kd_trust_events audit log + pair cooldown (30 days) + daily cap (max 3/day) in kd_confirm_delivery

ALTER TABLE public.kd_items
  ADD COLUMN IF NOT EXISTS client_draft_id TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS uq_kd_items_owner_client_draft
  ON public.kd_items (owner_id, client_draft_id)
  WHERE client_draft_id IS NOT NULL;

-- Audit log for trust score awards and anti-gaming caps
CREATE TABLE IF NOT EXISTS public.kd_trust_events (
  id BIGSERIAL PRIMARY KEY,
  request_id BIGINT REFERENCES public.kd_requests(id) ON DELETE SET NULL,
  user_id BIGINT NOT NULL REFERENCES public.kd_users(id) ON DELETE CASCADE,
  counterparty_id BIGINT REFERENCES public.kd_users(id) ON DELETE SET NULL,
  pair_key TEXT NOT NULL,
  delta INTEGER NOT NULL,
  reason TEXT NOT NULL CHECK (
    reason IN (
      'delivery_completed',
      'delivery_pair_cap',
      'delivery_daily_cap',
      'accepted_cancel_penalty'
    )
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_kd_trust_events_pair_reason_created
  ON public.kd_trust_events (pair_key, reason, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_kd_trust_events_user_reason_created
  ON public.kd_trust_events (user_id, reason, created_at DESC);

REVOKE ALL ON TABLE public.kd_trust_events FROM PUBLIC, anon;
GRANT SELECT ON TABLE public.kd_trust_events TO authenticated;

ALTER TABLE public.kd_trust_events ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'kd_trust_events'
      AND policyname = 'kd_trust_events_select_own'
  ) THEN
    CREATE POLICY kd_trust_events_select_own ON public.kd_trust_events
      FOR SELECT TO authenticated
      USING (
        user_id = (SELECT id FROM public.kd_users WHERE auth_user_id = (SELECT auth.uid()))
      );
  END IF;
END $$;

-- Hardened kd_confirm_delivery RPC with row locking + anti-gaming rules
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
  v_pair_key TEXT;
  v_pair_recent_reward BOOLEAN := FALSE;
  v_owner_daily_rewards INTEGER := 0;
  v_requester_daily_rewards INTEGER := 0;
BEGIN
  IF v_caller_uid IS NULL THEN
    RAISE EXCEPTION 'Oturum açmanız gerekiyor';
  END IF;

  SELECT id INTO v_caller_id
  FROM public.kd_users
  WHERE auth_user_id = v_caller_uid;

  -- Lock the request row to avoid concurrent double-completion races
  SELECT r.item_id, r.requester_id, r.status, r.owner_confirmed, r.requester_confirmed, i.owner_id
    INTO v_item_id, v_requester_id, v_req_status, v_owner_conf, v_req_conf, v_owner_id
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

    -- Canonical pair key (A:B == B:A) to prevent reciprocal score farming
    v_pair_key := LEAST(v_owner_id, v_requester_id)::TEXT || ':' || GREATEST(v_owner_id, v_requester_id)::TEXT;

    -- Anti-Gaming Rule 1: Same user pair can earn trust reward at most once per 30 days
    SELECT EXISTS (
      SELECT 1
      FROM public.kd_trust_events
      WHERE pair_key = v_pair_key
        AND reason = 'delivery_completed'
        AND created_at >= now() - INTERVAL '30 days'
    ) INTO v_pair_recent_reward;

    IF v_pair_recent_reward THEN
      INSERT INTO public.kd_trust_events (request_id, user_id, counterparty_id, pair_key, delta, reason)
      VALUES
        (p_request_id, v_owner_id, v_requester_id, v_pair_key, 0, 'delivery_pair_cap'),
        (p_request_id, v_requester_id, v_owner_id, v_pair_key, 0, 'delivery_pair_cap');
    ELSE
      -- Anti-Gaming Rule 2: Daily velocity cap (max 3 rewarded deliveries / +15 pts per 24h)
      SELECT COUNT(*) INTO v_owner_daily_rewards
      FROM public.kd_trust_events
      WHERE user_id = v_owner_id
        AND reason = 'delivery_completed'
        AND created_at >= now() - INTERVAL '24 hours';

      IF v_owner_daily_rewards < 3 THEN
        UPDATE public.kd_users
        SET trust_score = trust_score + 5, updated_at = now()
        WHERE id = v_owner_id;

        INSERT INTO public.kd_trust_events (request_id, user_id, counterparty_id, pair_key, delta, reason)
        VALUES (p_request_id, v_owner_id, v_requester_id, v_pair_key, 5, 'delivery_completed');
      ELSE
        INSERT INTO public.kd_trust_events (request_id, user_id, counterparty_id, pair_key, delta, reason)
        VALUES (p_request_id, v_owner_id, v_requester_id, v_pair_key, 0, 'delivery_daily_cap');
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

        INSERT INTO public.kd_trust_events (request_id, user_id, counterparty_id, pair_key, delta, reason)
        VALUES (p_request_id, v_requester_id, v_owner_id, v_pair_key, 5, 'delivery_completed');
      ELSE
        INSERT INTO public.kd_trust_events (request_id, user_id, counterparty_id, pair_key, delta, reason)
        VALUES (p_request_id, v_requester_id, v_owner_id, v_pair_key, 0, 'delivery_daily_cap');
      END IF;
    END IF;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.kd_confirm_delivery(BIGINT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.kd_confirm_delivery(BIGINT) TO authenticated;
