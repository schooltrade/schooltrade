CREATE TABLE public.chat_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  avatar_emoji text NOT NULL DEFAULT '👥',
  created_by_code text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_message_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.chat_group_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL REFERENCES public.chat_groups(id) ON DELETE CASCADE,
  user_code text NOT NULL,
  user_name text NOT NULL,
  is_admin boolean NOT NULL DEFAULT false,
  joined_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (group_id, user_code)
);
CREATE TABLE public.chat_group_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL REFERENCES public.chat_groups(id) ON DELETE CASCADE,
  sender_code text NOT NULL,
  sender_name text NOT NULL,
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX chat_group_messages_group_idx ON public.chat_group_messages(group_id, created_at);
CREATE INDEX chat_group_members_user_idx ON public.chat_group_members(user_code);
GRANT ALL ON public.chat_groups, public.chat_group_members, public.chat_group_messages TO service_role;
ALTER TABLE public.chat_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_group_messages ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public._group_member(_code text, _group uuid)
RETURNS public.chat_group_members LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE m public.chat_group_members;
BEGIN
  SELECT * INTO m FROM chat_group_members WHERE group_id = _group AND user_code = _code;
  IF m.id IS NULL THEN RAISE EXCEPTION 'אינך חבר בקבוצה'; END IF;
  RETURN m;
END $$;

CREATE OR REPLACE FUNCTION public.group_create(_code text, _name text, _emoji text, _members text[])
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE g uuid; n text; me text;
BEGIN
  SELECT name INTO me FROM users WHERE code = _code;
  IF me IS NULL THEN RAISE EXCEPTION 'משתמש לא נמצא'; END IF;
  n := left(btrim(COALESCE(_name, '')), 60);
  IF n = '' THEN RAISE EXCEPTION 'יש לתת שם לקבוצה'; END IF;
  INSERT INTO chat_groups(name, avatar_emoji, created_by_code) VALUES (n, left(COALESCE(NULLIF(_emoji, ''), '👥'), 8), _code) RETURNING id INTO g;
  INSERT INTO chat_group_members(group_id, user_code, user_name, is_admin) VALUES (g, _code, me, true);
  INSERT INTO chat_group_members(group_id, user_code, user_name)
    SELECT g, u.code, u.name FROM users u WHERE u.code = ANY(COALESCE(_members, '{}')) AND u.code <> _code
    ON CONFLICT DO NOTHING;
  RETURN g;
END $$;

CREATE OR REPLACE FUNCTION public.group_list(_code text)
RETURNS TABLE(group_id uuid, name text, avatar_emoji text, last_message_at timestamptz, created_at timestamptz, is_admin boolean, member_count bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT g.id, g.name, g.avatar_emoji, g.last_message_at, g.created_at, m.is_admin,
    (SELECT count(*) FROM chat_group_members x WHERE x.group_id = g.id)
  FROM chat_group_members m JOIN chat_groups g ON g.id = m.group_id
  WHERE m.user_code = _code ORDER BY g.last_message_at DESC;
$$;

CREATE OR REPLACE FUNCTION public.group_messages(_code text, _group uuid)
RETURNS TABLE(id uuid, sender_name text, is_mine boolean, content text, created_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM _group_member(_code, _group);
  RETURN QUERY SELECT msg.id, msg.sender_name, msg.sender_code = _code, msg.content, msg.created_at
    FROM chat_group_messages msg WHERE msg.group_id = _group ORDER BY msg.created_at LIMIT 2000;
END $$;

CREATE OR REPLACE FUNCTION public.group_send(_code text, _group uuid, _content text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE m public.chat_group_members; c text;
BEGIN
  m := _group_member(_code, _group);
  c := left(btrim(COALESCE(_content, '')), 2000);
  IF c = '' THEN RAISE EXCEPTION 'הודעה ריקה'; END IF;
  INSERT INTO chat_group_messages(group_id, sender_code, sender_name, content) VALUES (_group, _code, m.user_name, c);
  UPDATE chat_groups SET last_message_at = now() WHERE id = _group;
END $$;

CREATE OR REPLACE FUNCTION public.group_members(_code text, _group uuid)
RETURNS TABLE(member_id uuid, user_name text, is_admin boolean, is_me boolean)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM _group_member(_code, _group);
  RETURN QUERY SELECT x.id, x.user_name, x.is_admin, x.user_code = _code FROM chat_group_members x
    WHERE x.group_id = _group ORDER BY x.is_admin DESC, x.user_name;
END $$;

CREATE OR REPLACE FUNCTION public.group_add_members(_code text, _group uuid, _members text[])
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE m public.chat_group_members;
BEGIN
  m := _group_member(_code, _group);
  IF NOT m.is_admin THEN RAISE EXCEPTION 'רק מנהל הקבוצה יכול להוסיף משתתפים'; END IF;
  INSERT INTO chat_group_members(group_id, user_code, user_name)
    SELECT _group, u.code, u.name FROM users u WHERE u.code = ANY(COALESCE(_members, '{}'))
    ON CONFLICT DO NOTHING;
END $$;

CREATE OR REPLACE FUNCTION public.group_remove_member(_code text, _group uuid, _member uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE m public.chat_group_members;
BEGIN
  m := _group_member(_code, _group);
  IF NOT m.is_admin THEN RAISE EXCEPTION 'רק מנהל הקבוצה יכול להסיר משתתפים'; END IF;
  IF _member = m.id THEN RAISE EXCEPTION 'כדי לצאת מהקבוצה השתמשו ביציאה'; END IF;
  DELETE FROM chat_group_members WHERE id = _member AND group_id = _group;
END $$;

CREATE OR REPLACE FUNCTION public.group_set_admin(_code text, _group uuid, _member uuid, _admin boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE m public.chat_group_members;
BEGIN
  m := _group_member(_code, _group);
  IF NOT m.is_admin THEN RAISE EXCEPTION 'רק מנהל הקבוצה יכול לשנות הרשאות'; END IF;
  UPDATE chat_group_members SET is_admin = COALESCE(_admin, false) WHERE id = _member AND group_id = _group;
END $$;

CREATE OR REPLACE FUNCTION public.group_update(_code text, _group uuid, _name text, _emoji text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE m public.chat_group_members; n text;
BEGIN
  m := _group_member(_code, _group);
  IF NOT m.is_admin THEN RAISE EXCEPTION 'רק מנהל הקבוצה יכול לערוך אותה'; END IF;
  n := left(btrim(COALESCE(_name, '')), 60);
  IF n = '' THEN RAISE EXCEPTION 'יש לתת שם לקבוצה'; END IF;
  UPDATE chat_groups SET name = n, avatar_emoji = left(COALESCE(NULLIF(_emoji, ''), avatar_emoji), 8) WHERE id = _group;
END $$;

CREATE OR REPLACE FUNCTION public.group_leave(_code text, _group uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE m public.chat_group_members;
BEGIN
  m := _group_member(_code, _group);
  DELETE FROM chat_group_members WHERE id = m.id;
  IF m.is_admin AND NOT EXISTS (SELECT 1 FROM chat_group_members WHERE group_id = _group AND is_admin) THEN
    UPDATE chat_group_members SET is_admin = true
      WHERE id = (SELECT id FROM chat_group_members WHERE group_id = _group ORDER BY joined_at LIMIT 1);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM chat_group_members WHERE group_id = _group) THEN
    DELETE FROM chat_groups WHERE id = _group;
  END IF;
END $$;

REVOKE EXECUTE ON FUNCTION public._group_member(text, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.group_create(text, text, text, text[]), public.group_list(text), public.group_messages(text, uuid),
  public.group_send(text, uuid, text), public.group_members(text, uuid), public.group_add_members(text, uuid, text[]),
  public.group_remove_member(text, uuid, uuid), public.group_set_admin(text, uuid, uuid, boolean),
  public.group_update(text, uuid, text, text), public.group_leave(text, uuid) TO anon, authenticated;