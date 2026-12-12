ALTER TABLE public.private_messages ADD COLUMN deleted_at timestamp with time zone;
ALTER TABLE public.chat_group_messages ADD COLUMN deleted_at timestamp with time zone;
COMMENT ON COLUMN public.private_messages.deleted_at IS 'Set when the message was replaced by a deleted-for-everyone placeholder.';
COMMENT ON COLUMN public.chat_group_messages.deleted_at IS 'Set when the message was replaced by a deleted-for-everyone placeholder.';

CREATE TABLE public.chat_message_hides (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL,
  message_id uuid NOT NULL,
  user_code text NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE (message_id, user_code)
);
GRANT ALL ON public.chat_message_hides TO service_role;
REVOKE ALL ON public.chat_message_hides FROM anon, authenticated;
ALTER TABLE public.chat_message_hides ENABLE ROW LEVEL SECURITY;
CREATE INDEX chat_message_hides_conversation_user_idx ON public.chat_message_hides (conversation_id, user_code);

CREATE OR REPLACE FUNCTION public.chat_delete_for_everyone(_code text, _convo uuid, _message uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_kind text;
  v_sender text;
  v_content text;
  v_deleted timestamp with time zone;
  v_now timestamp with time zone := now();
  v_admin boolean := false;
BEGIN
  IF _code IS NULL OR _code !~ '^\d{9}$' OR NOT EXISTS (SELECT 1 FROM public.users WHERE code = _code) THEN
    RAISE EXCEPTION 'forbidden' USING errcode = '42501';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.private_chats
    WHERE id = _convo AND (_code = user1_code OR _code = user2_code)
  ) THEN
    v_kind := 'dm';
  ELSIF EXISTS (
    SELECT 1 FROM public.chat_group_members WHERE group_id = _convo AND user_code = _code
  ) THEN
    v_kind := 'group';
  ELSE
    RAISE EXCEPTION 'forbidden' USING errcode = '42501';
  END IF;

  v_admin := EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_code = _code AND role = 'admin'
  ) OR (
    v_kind = 'group' AND EXISTS (
      SELECT 1 FROM public.chat_group_members
      WHERE group_id = _convo AND user_code = _code AND is_admin = true
    )
  );

  IF v_kind = 'dm' THEN
    SELECT sender_code, content, deleted_at INTO v_sender, v_content, v_deleted
    FROM public.private_messages WHERE id = _message AND chat_id = _convo FOR UPDATE;
  ELSE
    SELECT sender_code, content, deleted_at INTO v_sender, v_content, v_deleted
    FROM public.chat_group_messages WHERE id = _message AND group_id = _convo FOR UPDATE;
  END IF;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'message not found' USING errcode = '22023';
  END IF;
  IF v_deleted IS NOT NULL OR v_content = '[[deleted]]' THEN
    RETURN jsonb_build_object('already', true, 'kind', v_kind);
  END IF;
  IF v_sender <> _code AND NOT v_admin THEN
    RAISE EXCEPTION 'only the sender or an administrator can delete for everyone' USING errcode = '42501';
  END IF;

  IF v_kind = 'dm' THEN
    UPDATE public.private_messages SET content = '[[deleted]]', deleted_at = v_now
    WHERE id = _message AND chat_id = _convo;
  ELSE
    UPDATE public.chat_group_messages SET content = '[[deleted]]', deleted_at = v_now
    WHERE id = _message AND group_id = _convo;
  END IF;

  RETURN jsonb_build_object(
    'already', false,
    'kind', v_kind,
    'deletedAt', v_now,
    'previousContent', v_content
  );
END;
$$;
REVOKE EXECUTE ON FUNCTION public.chat_delete_for_everyone(text, uuid, uuid) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.chat_delete_for_everyone(text, uuid, uuid) TO service_role;