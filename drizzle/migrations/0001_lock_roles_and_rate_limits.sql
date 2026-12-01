DROP POLICY IF EXISTS "Users can view their own roles" ON public.user_roles;
REVOKE SELECT ON public.user_roles FROM anon, authenticated;
DROP POLICY IF EXISTS "Users can view own rate limits" ON public.rate_limits;
REVOKE SELECT ON public.rate_limits FROM anon, authenticated;
GRANT ALL ON public.user_roles TO service_role;
GRANT ALL ON public.rate_limits TO service_role;