// Participant-checked gateway for chat media, voice receipts and persistent message deletion.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.76.1";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const PATH = /^chat\/([0-9a-f-]{36})\/[0-9a-f-]{36}\.(jpg|png|webp|gif|mp4|webm|mov|ogg|m4a|mp3|wav)$/;
const VOICE_EXT = /\.(?:webm|ogg|m4a|mp3|wav)$/;
const ONCE = /\|\d{1,4}\|once\]\]$/;
const MEDIA = /^\[\[(?:img|vid|aud):(chat\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.[a-z0-9]{2,4})/;
const TYPES: Record<string, string> = {
  "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif",
  "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov",
  "audio/webm": "webm", "audio/ogg": "ogg", "audio/mp4": "m4a", "audio/mpeg": "mp3", "audio/wav": "wav",
};
const BUCKET = "chat-photos";
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

type Kind = "dm" | "group";
type ChatMessage = { id: string; sender_code: string; content: string };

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

async function messageById(kind: Kind, convo: string, id: string): Promise<ChatMessage | null> {
  const source = messageSource(kind, convo);
  const { data } = await db.from(source.table).select("id,sender_code,content").eq("id", id).eq(source.column, convo).maybeSingle();
  return data as ChatMessage | null;
}

async function voiceByPath(kind: Kind, convo: string, path: string): Promise<ChatMessage | null> {
  const source = messageSource(kind, convo);
  const { data } = await db.from(source.table).select("id,sender_code,content").eq(source.column, convo)
    .like("content", `[[aud:${path}|%`).limit(1).maybeSingle();
  return data as ChatMessage | null;
}

async function hasListened(messageId: string, code: string) {
  const { data } = await db.from("chat_voice_listens").select("id").eq("message_id", messageId).eq("listener_code", code).maybeSingle();
  return !!data;
}

async function canModerate(code: string, convo: string, kind: Kind) {
  const { data: globalAdmin } = await db.from("user_roles").select("id").eq("user_code", code).eq("role", "admin").limit(1).maybeSingle();
  if (globalAdmin) return true;
  if (kind !== "group") return false;
  const { data: groupAdmin } = await db.from("chat_group_members").select("id").eq("group_id", convo).eq("user_code", code).eq("is_admin", true).maybeSingle();
  return !!groupAdmin;
}

async function mediaStillReferenced(path: string) {
  const pattern = `%${path}%`;
  const [dm, group] = await Promise.all([
    db.from("private_messages").select("id").like("content", pattern).limit(1),
    db.from("chat_group_messages").select("id").like("content", pattern).limit(1),
  ]);
  return !!(dm.data?.length || group.data?.length);
}

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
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
        if (message && ONCE.test(message.content) && message.sender_code !== code) {
          blocked[p] = await hasListened(message.id, code) ? "listened" : "reservation required";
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

  if (body.action === "messages") {
    const convo = String(body.convo || "");
    if (!UUID.test(convo)) return json({ error: "bad request" }, 400);
    const kind = await participant(code, convo);
    if (!kind) return json({ error: "forbidden" }, 403);
    const source = messageSource(kind, convo);
    let query = db.from(source.table).select("id,sender_code,sender_name,content,created_at").eq(source.column, convo);
    if (body.messageId) {
      if (!UUID.test(String(body.messageId))) return json({ error: "bad request" }, 400);
      query = query.eq("id", String(body.messageId));
    } else if (body.since) {
      if (!Number.isFinite(Date.parse(String(body.since)))) return json({ error: "bad request" }, 400);
      query = query.gte("created_at", String(body.since));
    }
    const [{ data, error }, hidden] = await Promise.all([
      query.order("created_at", { ascending: true }),
      db.from("chat_message_hides").select("message_id").eq("conversation_id", convo).eq("user_code", code),
    ]);
    if (error || hidden.error) return json({ error: "messages unavailable" }, 500);
    return json({ messages: (data || []).map(m => ({ id: m.id, sender_name: m.sender_name, mine: m.sender_code === code, content: m.content, created_at: m.created_at })), hiddenIds: (hidden.data || []).map(h => h.message_id) });
  }

  if (body.action === "beginVoice" || body.action === "consumeVoice") {
    const convo = String(body.convo || ""); const id = String(body.messageId || "");
    if (!UUID.test(convo) || !UUID.test(id)) return json({ error: "bad request" }, 400);
    const kind = await participant(code, convo);
    if (!kind) return json({ error: "forbidden" }, 403);
    const message = await messageById(kind, convo, id);
    if (!message || !message.content.startsWith("[[aud:") || !ONCE.test(message.content) || message.sender_code === code) return json({ error: "forbidden" }, 403);
    if (body.action === "beginVoice") {
      const { data: token, error } = await db.rpc("chat_voice_reserve", { _message: id, _code: code, _convo: convo });
      if (error) return json({ error: "playback unavailable" }, 500);
      if (!token) return json({ error: "already listened or playing on another device" }, 409);
      const path = message.content.match(MEDIA)?.[1];
      if (!path || path.split("/")[1] !== convo) return json({ error: "bad media" }, 400);
      const { data } = await db.storage.from(BUCKET).createSignedUrl(path, 150);
      if (!data?.signedUrl) return json({ error: "playback unavailable" }, 500);
      return json({ token, url: data.signedUrl });
    }
    const token = String(body.token || "");
    if (!UUID.test(token)) return json({ error: "playback token required" }, 400);
    const { data, error } = await db.rpc("chat_voice_complete", { _message: id, _code: code, _token: token });
    if (error || !data) return json({ error: "playback reservation expired" }, 409);
    return json({ consumed: true });
  }

  if (body.action === "hidden" || body.action === "permissions") {
    const convo = String(body.convo || "");
    if (!UUID.test(convo)) return json({ error: "bad request" }, 400);
    const kind = await participant(code, convo);
    if (!kind) return json({ error: "forbidden" }, 403);
    if (body.action === "permissions") return json({ deleteAny: await canModerate(code, convo, kind) });
    const { data, error } = await db.from("chat_message_hides").select("message_id").eq("conversation_id", convo).eq("user_code", code);
    if (error) return json({ error: "hidden messages unavailable" }, 500);
    return json({ messageIds: (data || []).map(row => row.message_id) });
  }

  if (body.action === "delete") {
    const convo = String(body.convo || ""); const id = String(body.messageId || "");
    const scope = body.scope === "me" ? "me" : "everyone";
    if (!UUID.test(convo) || !UUID.test(id)) return json({ error: "bad request" }, 400);
    const kind = await participant(code, convo);
    if (!kind) return json({ error: "forbidden" }, 403);
    const message = await messageById(kind, convo, id);
    if (!message) return json({ error: "message not found" }, 404);

    if (scope === "me") {
      const { error } = await db.from("chat_message_hides").upsert(
        { conversation_id: convo, message_id: id, user_code: code },
        { onConflict: "message_id,user_code", ignoreDuplicates: true },
      );
      if (error) return json({ error: "delete failed" }, 500);
      return json({ deleted: true, scope });
    }

    const { data: deletion, error: deleteError } = await db.rpc("chat_delete_for_everyone", { _code: code, _convo: convo, _message: id });
    if (deleteError) {
      const forbidden = deleteError.code === "42501";
      return json({ error: forbidden ? "forbidden" : deleteError.message }, forbidden ? 403 : 400);
    }
    if (deletion?.already) return json({ deleted: true, scope, already: true });

    const previousContent = String(deletion?.previousContent || "");
    const mediaPath = previousContent.match(MEDIA)?.[1];
    if (mediaPath && mediaPath.split("/")[1] === convo && !(await mediaStillReferenced(mediaPath))) {
      const { error: removeError } = await db.storage.from(BUCKET).remove([mediaPath]);
      if (removeError) {
        const source = messageSource(kind, convo);
        await db.from(source.table).update({ content: previousContent, deleted_at: null })
          .eq("id", id).eq("deleted_at", deletion.deletedAt);
        return json({ error: "media cleanup failed; message restored" }, 500);
      }
    }
    await Promise.all([
      db.from("chat_voice_listens").delete().eq("message_id", id),
      db.from("chat_voice_playbacks").delete().eq("message_id", id),
      db.from("chat_message_hides").delete().eq("message_id", id),
    ]);
    return json({ deleted: true, scope });
  }
  return json({ error: "bad request" }, 400);
});
