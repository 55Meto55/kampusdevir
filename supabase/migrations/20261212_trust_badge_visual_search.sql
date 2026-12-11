-- KampüsDevir v1.0.6 Migration
-- 1) Composite Trust Badge fields on kd_users (completed_deliveries, open_reports_count) + auto-sync triggers
-- 2) Visual Search perceptual image signature cache on kd_items (image_signature JSONB)

ALTER TABLE public.kd_users
  ADD COLUMN IF NOT EXISTS completed_deliveries INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS open_reports_count INTEGER NOT NULL DEFAULT 0;

ALTER TABLE public.kd_items
  ADD COLUMN IF NOT EXISTS image_signature JSONB;

CREATE OR REPLACE FUNCTION public.kd_sync_user_deliveries()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_owner_id BIGINT;
BEGIN
  IF NEW.status = 'completed' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'completed') THEN
    SELECT owner_id INTO v_owner_id FROM public.kd_items WHERE id = NEW.item_id;
    UPDATE public.kd_users
    SET completed_deliveries = completed_deliveries + 1
    WHERE id IN (NEW.requester_id, v_owner_id);
  END IF;
  RETURN NEW;
END;
$$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trg_kd_sync_user_deliveries') THEN
    CREATE TRIGGER trg_kd_sync_user_deliveries
      AFTER INSERT OR UPDATE OF status ON public.kd_requests
      FOR EACH ROW
      EXECUTE FUNCTION public.kd_sync_user_deliveries();
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.kd_sync_owner_reports_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_item_id BIGINT := COALESCE(NEW.item_id, OLD.item_id);
  v_owner_id BIGINT;
BEGIN
  SELECT owner_id INTO v_owner_id FROM public.kd_items WHERE id = v_item_id;
  IF v_owner_id IS NOT NULL THEN
    UPDATE public.kd_users u
    SET open_reports_count = (
      SELECT COUNT(*)::INTEGER
      FROM public.kd_reports r
      JOIN public.kd_items i ON i.id = r.item_id
      WHERE i.owner_id = v_owner_id
        AND r.status = 'open'
    )
    WHERE u.id = v_owner_id;
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trg_kd_sync_owner_reports_count') THEN
    CREATE TRIGGER trg_kd_sync_owner_reports_count
      AFTER INSERT OR UPDATE OF status OR DELETE ON public.kd_reports
      FOR EACH ROW
      EXECUTE FUNCTION public.kd_sync_owner_reports_count();
  END IF;
END $$;
