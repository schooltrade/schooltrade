DROP POLICY IF EXISTS "Only admins can modify roles" ON public.user_roles;
REVOKE INSERT, UPDATE, DELETE ON public.user_roles FROM anon, authenticated;