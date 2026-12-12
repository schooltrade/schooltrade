// Chat media gateway: the only way to upload, open or delete chat photos/videos/voice.
// Storage is closed to browsers; conversation membership is checked before every operation.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.76.1";

const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const PATH = /^chat\/([0-9a-f-]{36})\/[0-9a-f-]{36}\.(jpg|png|webp|gif|mp4|webm|mov|ogg|m4a|mp3|wav)$/;
const VOICE_EXT = /\.(?:webm|ogg|m4a|mp3|wav)$/;
const ONCE = /\|\d{1,4}\|once\]\]$/;
const TYPES: Record<string, string> = {
  "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif",
  "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov",
  "audio/webm": "webm", "audio/ogg": "ogg", "audio/mp4": "m4a", "audio/mpeg": "mp3", "audio/wav": "wav",
};
const BUCKET = "chat-photos";
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

type Kind = "dm" | "group";
type MediaMessage = { id: string; sender_code: string; content: string };

async function participant(code: string, convo: string): Promise<Kind | null> {
  const { data: chat } = await db.from("private_chats").select("user1_code,user2_code").eq("id", convo).maybeSingle();
  if (chat) return chat.user1_code === code || chat.user2_code === code ? "dm" : null;
  const { data: member } = await db.from("chat_group_members").select("id").eq("group_id", convo).eq("user_code", code).maybeSingle();
  return member ? "group" : null;
}

function messageSource(kind: Kind, convo: string) {
  return {
    table: kind === "dm" ? "private_messages" : "chat_group_messages",
    column: kind === "dm" ? "chat_id" : "group_id",
    convo,
  };
}

async function messageById(kind: Kind, convo: string, id: string): Promise<MediaMessage | null> {
  const source = messageSource(kind, convo);
  const { data } = await db.from(source.table).select("id,sender_code,content").eq("id", id).eq(source.column, convo).maybeSingle();
  return data as MediaMessage | null;
}

async function voiceByPath(kind: Kind, convo: string, path: string): Promise<MediaMessage | null> {
  const source = messageSource(kind, convo);
  const { data } = await db.from(source.table).select("id,sender_code,content").eq(source.column, convo)
    .like("content", `[[aud:${path}|%`).limit(1).maybeSingle();
  return data as MediaMessage | null;
}

async function hasListened(messageId: string, code: string) {
  const { data } = await db.from("chat_voice_listens").select("id").eq("message_id", messageId).eq("listener_code", code).maybeSingle();
  return !!data;
}

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: "bad request" }, 400); }
  const code = typeof body.code === "string" ? body.code : "";
  if (!/^\d{9}$/.test(code)) return json({ error: "forbidden" }, 403);
  const { data: user } = await db.from("users").select("code").eq("code", code).maybeSingle();
  if (!user) return json({ error: "forbidden" }, 403);

  if (body.action === "upload") {
    const convo = String(body.convo || ""); const ext = TYPES[String(body.type || "")];
    if (!UUID.test(convo) || !ext) return json({ error: "bad request" }, 400);
    if (!(await participant(code, convo))) return json({ error: "forbidden" }, 403);
    const path = `chat/${convo}/${crypto.randomUUID()}.${ext}`;
    const { data, error } = await db.storage.from(BUCKET).createSignedUploadUrl(path);
    if (error || !data) return json({ error: "upload unavailable" }, 500);
    return json({ path, token: data.token });
  }

  if (body.action === "view") {
    const paths = Array.isArray(body.paths) ? [...new Set(body.paths.slice(0, 50).map(String))] : [];
    const allowed = new Map<string, Kind | null>();
    const urls: Record<string, string> = {};
    const blocked: Record<string, string> = {};
    for (const p of paths) {
      const m = p.match(PATH); if (!m) continue;
      if (!allowed.has(m[1])) allowed.set(m[1], await participant(code, m[1]));
      const kind = allowed.get(m[1]);
      if (!kind) continue;
      if (VOICE_EXT.test(p)) {
        const message = await voiceByPath(kind, m[1], p);
        if (message && ONCE.test(message.content) && message.sender_code !== code && await hasListened(message.id, code)) {
          blocked[p] = "listened";
          continue;
        }
      }
      const { data } = await db.storage.from(BUCKET).createSignedUrl(p, 3600);
      if (data?.signedUrl) urls[p] = data.signedUrl;
    }
    return json({ urls, blocked });
  }

  if (body.action === "voiceStatus") {
    const convo = String(body.convo || "");
    const ids = Array.isArray(body.messageIds) ? [...new Set(body.messageIds.slice(0, 100).map(String))].filter(id => UUID.test(id)) : [];
    if (!UUID.test(convo)) return json({ error: "bad request" }, 400);
    const kind = await participant(code, convo);
    if (!kind) return json({ error: "forbidden" }, 403);
    let recipientCount = 1;
    if (kind === "group") {
      const { count } = await db.from("chat_group_members").select("id", { count: "exact", head: true }).eq("group_id", convo);
      recipientCount = Math.max(1, (count || 1) - 1);
    }
    const states: Record<string, { consumed: boolean; listenedCount: number; recipientCount: number }> = {};
    for (const id of ids) {
      const message = await messageById(kind, convo, id);
      if (!message || !ONCE.test(message.content)) continue;
      const { count } = await db.from("chat_voice_listens").select("id", { count: "exact", head: true }).eq("message_id", id);
      states[id] = {
        consumed: message.sender_code === code ? false : await hasListened(id, code),
        listenedCount: count || 0,
        recipientCount,
      };
    }
    return json({ states });
  }

  if (body.action === "consumeVoice") {
    const convo = String(body.convo || ""); const id = String(body.messageId || "");
    if (!UUID.test(convo) || !UUID.test(id)) return json({ error: "bad request" }, 400);
    const kind = await participant(code, convo);
    if (!kind) return json({ error: "forbidden" }, 403);
    const message = await messageById(kind, convo, id);
    if (!message || !ONCE.test(message.content) || message.sender_code === code) return json({ error: "forbidden" }, 403);
    const already = await hasListened(id, code);
    if (!already) {
      const { error } = await db.from("chat_voice_listens").upsert(
        { conversation_id: convo, message_id: id, listener_code: code },
        { onConflict: "message_id,listener_code", ignoreDuplicates: true },
      );
      if (error) return json({ error: "listen receipt unavailable" }, 500);
    }
    return json({ consumed: true, already });
  }

  if (body.action === "delete") {
    const convo = String(body.convo || ""); const id = String(body.messageId || "");
    if (!UUID.test(convo) || !UUID.test(id)) return json({ error: "bad request" }, 400);
    const kind = await participant(code, convo);
    if (!kind) return json({ error: "forbidden" }, 403);
    const message = await messageById(kind, convo, id);
    if (!message || message.sender_code !== code) return json({ error: "forbidden" }, 403);
    const media = message.content.match(/^\[\[(?:img|vid|aud):(chat\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.[a-z0-9]{2,4})/);
    if (!media || media[1].split("/")[1] !== convo) return json({ error: "only media can be deleted" }, 400);
    const { error: rmErr } = await db.storage.from(BUCKET).remove([media[1]]);
    if (rmErr) return json({ error: "delete failed" }, 500);
    const source = messageSource(kind, convo);
    const { error } = await db.from(source.table).delete().eq("id", id);
    if (error) return json({ error: "delete failed" }, 500);
    await db.from("chat_voice_listens").delete().eq("message_id", id);
    return json({ deleted: true });
  }
  return json({ error: "bad request" }, 400);
});
