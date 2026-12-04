CREATE TABLE public.crypto_game_states (
  user_id uuid PRIMARY KEY,
  balance numeric NOT NULL DEFAULT 20,
  game_state jsonb NOT NULL,
  revision bigint NOT NULL DEFAULT 0,
  legacy_status text NOT NULL DEFAULT 'none',
  legacy_state jsonb,
  imported_at timestamptz,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT crypto_game_legacy_status_valid CHECK (legacy_status IN ('none', 'pending', 'approved', 'rejected')),
  CONSTRAINT crypto_game_balance_nonnegative CHECK (balance >= 0),
  CONSTRAINT crypto_game_revision_nonnegative CHECK (revision >= 0)
);
GRANT SELECT ON public.crypto_game_states TO authenticated;
GRANT ALL ON public.crypto_game_states TO service_role;
ALTER TABLE public.crypto_game_states ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Players read their own Crypto save"
ON public.crypto_game_states FOR SELECT TO authenticated
USING (auth.uid() = user_id);

CREATE TABLE public.crypto_game_requests (
  user_id uuid NOT NULL,
  request_id uuid NOT NULL,
  action text NOT NULL,
  response jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, request_id)
);
GRANT SELECT ON public.crypto_game_requests TO authenticated;
GRANT ALL ON public.crypto_game_requests TO service_role;
ALTER TABLE public.crypto_game_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Players read their own Crypto request receipts"
ON public.crypto_game_requests FOR SELECT TO authenticated
USING (auth.uid() = user_id);

CREATE TABLE public.crypto_game_ledger (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id uuid NOT NULL,
  request_id uuid NOT NULL,
  action text NOT NULL,
  balance_delta numeric NOT NULL,
  balance_after numeric NOT NULL,
  revision bigint NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, request_id)
);
GRANT SELECT ON public.crypto_game_ledger TO authenticated;
GRANT ALL ON public.crypto_game_ledger TO service_role;
ALTER TABLE public.crypto_game_ledger ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Players read their own Crypto ledger"
ON public.crypto_game_ledger FOR SELECT TO authenticated
USING (auth.uid() = user_id);
