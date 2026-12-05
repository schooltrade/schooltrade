DO $repair$
DECLARE
  v_definition text;
  v_encoded text;
  v_repaired text;
BEGIN
  v_definition := pg_get_functiondef('public.crypto_game_new_state()'::regprocedure);
  v_encoded := (regexp_match(v_definition, E'decode\\(''([^'']+)'''))[1];
  IF v_encoded IS NULL THEN
    RAISE EXCEPTION 'Could not locate encoded Crypto catalog';
  END IF;
  v_repaired := overlay(v_encoded placing 'XNSZWFsIjpmYWxzZX0seyJuYW1lIjoi16' from 7810 for 34);
  v_definition := replace(v_definition, v_encoded, v_repaired);
  EXECUTE v_definition;
END;
$repair$;

CREATE OR REPLACE FUNCTION public.crypto_game_commit(
  _user_id uuid,
  _action text,
  _request_id uuid,
  _expected_revision bigint,
  _game_state jsonb,
  _result jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row public.crypto_game_states%ROWTYPE;
  v_existing jsonb;
  v_balance numeric;
  v_revision bigint;
  v_response jsonb;
BEGIN
  IF _user_id IS NULL THEN RAISE EXCEPTION 'Account required'; END IF;
  SELECT response INTO v_existing FROM public.crypto_game_requests
  WHERE user_id=_user_id AND request_id=_request_id;
  IF v_existing IS NOT NULL THEN RETURN v_existing; END IF;

  SELECT * INTO v_row FROM public.crypto_game_states WHERE user_id=_user_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Crypto save not initialized'; END IF;
  IF v_row.revision<>_expected_revision THEN
    RETURN jsonb_build_object('conflict',true,'state',v_row.game_state,'revision',v_row.revision,'legacyStatus',v_row.legacy_status,'balance',v_row.balance::text);
  END IF;
  IF v_row.legacy_status IN ('pending','rejected') THEN
    RAISE EXCEPTION 'Legacy import is awaiting administrator review';
  END IF;
  IF _action NOT IN ('buy','sell','create','tick','reset') THEN
    RAISE EXCEPTION 'Unsupported Crypto action';
  END IF;
  v_balance := (_game_state->>'balance')::numeric;
  IF v_balance<0 THEN RAISE EXCEPTION 'Invalid resulting balance'; END IF;
  v_revision := v_row.revision+1;
  UPDATE public.crypto_game_states
  SET balance=v_balance,game_state=_game_state,revision=v_revision,updated_at=now()
  WHERE user_id=_user_id;
  v_response := jsonb_build_object(
    'state',_game_state,'revision',v_revision,'legacyStatus',v_row.legacy_status,
    'balance',v_balance::text,'result',coalesce(_result,'{}'::jsonb)
  );
  INSERT INTO public.crypto_game_requests(user_id,request_id,action,response)
  VALUES(_user_id,_request_id,_action,v_response);
  IF v_balance<>v_row.balance THEN
    INSERT INTO public.crypto_game_ledger(user_id,request_id,action,balance_delta,balance_after,revision)
    VALUES(_user_id,_request_id,_action,v_balance-v_row.balance,v_balance,v_revision);
  END IF;
  RETURN v_response;
END;
$$;

CREATE OR REPLACE FUNCTION public.crypto_game_review_legacy(_user_id uuid, _approve boolean)
RETURNS void
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.crypto_game_states
  SET legacy_status=CASE WHEN _approve THEN 'approved' ELSE 'rejected' END,
      reviewed_at=now(),updated_at=now()
  WHERE user_id=_user_id AND legacy_status='pending';
END;
$$;

REVOKE ALL ON FUNCTION public.crypto_game_commit(uuid,text,uuid,bigint,jsonb,jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.crypto_game_review_legacy(uuid,boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.crypto_game_commit(uuid,text,uuid,bigint,jsonb,jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION public.crypto_game_review_legacy(uuid,boolean) TO service_role;
