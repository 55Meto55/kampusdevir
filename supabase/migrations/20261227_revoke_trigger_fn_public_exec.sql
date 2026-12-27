-- KampüsDevir Security Advisor Fix: Revoke PUBLIC/anon/authenticated EXECUTE on internal trigger functions
REVOKE ALL ON FUNCTION public.kd_guard_item_spam() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.kd_sync_owner_reports_count() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.kd_sync_user_deliveries() FROM PUBLIC, anon, authenticated;
