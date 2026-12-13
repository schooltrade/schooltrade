CREATE TABLE public.school_passes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token_hash text NOT NULL UNIQUE,
  expires_at timestamp with time zone NOT NULL DEFAULT (now() + interval '12 hours'),
  created_at timestamp with time zone NOT NULL DEFAULT now()
);
GRANT ALL ON public.school_passes TO service_role;
ALTER TABLE public.school_passes ENABLE ROW LEVEL SECURITY;
CREATE INDEX school_passes_expires_at_idx ON public.school_passes (expires_at);

DROP POLICY "Anyone can register" ON public.users;
DROP POLICY "Users can update their own account" ON public.users;
DROP POLICY "Anyone can create subscriptions" ON public.subscriptions;

REVOKE EXECUTE ON FUNCTION public.expire_old_subscriptions() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.expire_old_subscriptions() TO service_role;
REVOKE EXECUTE ON FUNCTION public.reset_monthly_photo_counts() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reset_monthly_photo_counts() TO service_role;
REVOKE EXECUTE ON FUNCTION public.check_rate_limit(text,text,integer,integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_rate_limit(text,text,integer,integer) TO service_role;