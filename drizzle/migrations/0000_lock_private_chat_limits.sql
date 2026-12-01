DROP POLICY IF EXISTS "Anyone can update limits" ON public.private_chat_limits;
DROP POLICY IF EXISTS "Anyone can insert limits" ON public.private_chat_limits;
DROP POLICY IF EXISTS "Anyone can view limits" ON public.private_chat_limits;
REVOKE ALL ON public.private_chat_limits FROM anon, authenticated;
GRANT ALL ON public.private_chat_limits TO service_role;
COMMENT ON TABLE public.private_chat_limits IS 'DEPRECATED: chat quotas were removed; retained for historical data only.';