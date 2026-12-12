CREATE TABLE public.chat_voice_listens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL,
  message_id UUID NOT NULL,
  listener_code TEXT NOT NULL,
  listened_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chat_voice_listens_unique UNIQUE (message_id, listener_code)
);

GRANT ALL ON public.chat_voice_listens TO service_role;
ALTER TABLE public.chat_voice_listens ENABLE ROW LEVEL SECURITY;

CREATE INDEX chat_voice_listens_message_idx ON public.chat_voice_listens (message_id);
COMMENT ON TABLE public.chat_voice_listens IS 'Per-recipient completed listens for listen-once voice messages; service-role gateway access only.';