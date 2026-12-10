-- KampüsDevir Production Upgrade Migration (v1.0.5)
-- 1) Categories on kd_items & Expo Push Token on kd_users
-- 2) Request-scoped Chat (kd_messages) with participant-only RLS
-- 3) Item Moderation / Reports (kd_reports) with RLS
-- 4) Anti-Spam Trigger (max 15 active available listings per student)
-- 5) KVKK Self-Service Account Deletion RPC (kd_delete_my_account)

ALTER TABLE public.kd_items
  ADD COLUMN IF NOT EXISTS category TEXT NOT NULL DEFAULT 'Diğer';

ALTER TABLE public.kd_users
  ADD COLUMN IF NOT EXISTS expo_push_token TEXT;

CREATE INDEX IF NOT EXISTS idx_kd_items_category ON public.kd_items(category);

-- Request-scoped chat messages
CREATE TABLE IF NOT EXISTS public.kd_messages (
  id BIGSERIAL PRIMARY KEY,
  request_id BIGINT NOT NULL REFERENCES public.kd_requests(id) ON DELETE CASCADE,
  sender_id BIGINT NOT NULL REFERENCES public.kd_users(id) ON DELETE CASCADE,
  body TEXT NOT NULL CHECK (char_length(trim(body)) BETWEEN 1 AND 500),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_kd_messages_request_created
  ON public.kd_messages(request_id, created_at ASC);

REVOKE ALL ON TABLE public.kd_messages FROM PUBLIC, anon;
GRANT SELECT, INSERT ON TABLE public.kd_messages TO authenticated;
GRANT USAGE, SELECT ON SEQUENCE public.kd_messages_id_seq TO authenticated;

ALTER TABLE public.kd_messages ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'kd_messages' AND policyname = 'kd_messages_select_participants'
  ) THEN
    CREATE POLICY kd_messages_select_participants ON public.kd_messages
      FOR SELECT TO authenticated
      USING (
        EXISTS (
          SELECT 1
          FROM public.kd_requests r
          JOIN public.kd_items i ON i.id = r.item_id
          JOIN public.kd_users me ON me.auth_user_id = (SELECT auth.uid())
          WHERE r.id = kd_messages.request_id
            AND (r.requester_id = me.id OR i.owner_id = me.id)
        )
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'kd_messages' AND policyname = 'kd_messages_insert_participants'
  ) THEN
    CREATE POLICY kd_messages_insert_participants ON public.kd_messages
      FOR INSERT TO authenticated
      WITH CHECK (
        EXISTS (
          SELECT 1
          FROM public.kd_requests r
          JOIN public.kd_items i ON i.id = r.item_id
          JOIN public.kd_users me ON me.auth_user_id = (SELECT auth.uid())
          WHERE r.id = kd_messages.request_id
            AND kd_messages.sender_id = me.id
            AND r.status IN ('pending', 'accepted')
            AND (r.requester_id = me.id OR i.owner_id = me.id)
        )
      );
  END IF;
END $$;

-- Moderation / Reports
CREATE TABLE IF NOT EXISTS public.kd_reports (
  id BIGSERIAL PRIMARY KEY,
  item_id BIGINT NOT NULL REFERENCES public.kd_items(id) ON DELETE CASCADE,
  reporter_id BIGINT NOT NULL REFERENCES public.kd_users(id) ON DELETE CASCADE,
  reason TEXT NOT NULL CHECK (char_length(trim(reason)) BETWEEN 3 AND 120),
  details TEXT,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'reviewed', 'resolved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (item_id, reporter_id)
);

CREATE INDEX IF NOT EXISTS idx_kd_reports_status_created
  ON public.kd_reports(status, created_at DESC);

REVOKE ALL ON TABLE public.kd_reports FROM PUBLIC, anon;
GRANT SELECT, INSERT ON TABLE public.kd_reports TO authenticated;
GRANT USAGE, SELECT ON SEQUENCE public.kd_reports_id_seq TO authenticated;

ALTER TABLE public.kd_reports ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'kd_reports' AND policyname = 'kd_reports_select_own'
  ) THEN
    CREATE POLICY kd_reports_select_own ON public.kd_reports
      FOR SELECT TO authenticated
      USING (
        reporter_id = (SELECT id FROM public.kd_users WHERE auth_user_id = (SELECT auth.uid()))
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'kd_reports' AND policyname = 'kd_reports_insert_own'
  ) THEN
    CREATE POLICY kd_reports_insert_own ON public.kd_reports
      FOR INSERT TO authenticated
      WITH CHECK (
        reporter_id = (SELECT id FROM public.kd_users WHERE auth_user_id = (SELECT auth.uid()))
      );
  END IF;
END $$;

-- Anti-Spam Trigger: Max 15 active ('available') listings per student
CREATE OR REPLACE FUNCTION public.kd_guard_item_spam()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_active_count INTEGER;
BEGIN
  IF NEW.status = 'available' THEN
    SELECT COUNT(*) INTO v_active_count
    FROM public.kd_items
    WHERE owner_id = NEW.owner_id
      AND status = 'available'
      AND (TG_OP = 'INSERT' OR id <> NEW.id);

    IF v_active_count >= 15 THEN
      RAISE EXCEPTION 'Aynı anda en fazla 15 aktif ilan yayınlayabilirsiniz. Yeni ilan eklemek için eski ilanlarınızdan birini tamamlayın veya kaldırın.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'trg_kd_guard_item_spam'
  ) THEN
    CREATE TRIGGER trg_kd_guard_item_spam
      BEFORE INSERT OR UPDATE OF status ON public.kd_items
      FOR EACH ROW
      EXECUTE FUNCTION public.kd_guard_item_spam();
  END IF;
END $$;

-- KVKK Self-Service Account Deletion RPC
CREATE OR REPLACE FUNCTION public.kd_delete_my_account()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_user_id BIGINT;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Oturum bulunamadı.';
  END IF;

  SELECT id INTO v_user_id
  FROM public.kd_users
  WHERE auth_user_id = v_uid;

  IF v_user_id IS NOT NULL THEN
    DELETE FROM public.kd_messages WHERE sender_id = v_user_id;
    DELETE FROM public.kd_reports WHERE reporter_id = v_user_id;
    DELETE FROM public.kd_requests WHERE requester_id = v_user_id;
    DELETE FROM public.kd_items WHERE owner_id = v_user_id;
    DELETE FROM public.kd_users WHERE id = v_user_id;
  END IF;

  DELETE FROM auth.users WHERE id = v_uid;
END;
$$;

REVOKE ALL ON FUNCTION public.kd_delete_my_account() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.kd_delete_my_account() TO authenticated;
