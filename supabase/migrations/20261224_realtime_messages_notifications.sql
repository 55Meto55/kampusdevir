-- KampüsDevir v1.1.0 Migration: Enable Supabase Realtime on kd_messages & kd_requests
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'kd_messages'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.kd_messages;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'kd_requests'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.kd_requests;
  END IF;
END $$;
