// Chat media gateway: the only way to upload, open or delete chat photos/videos/voice.
// Storage is closed to browsers; this function checks that the caller's account code
// belongs to a participant of the conversation before issuing short-lived signed URLs.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.76.1";

const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const PATH = /^chat\/([0-9a-f-]{36})\/[0-9a-f-]{36}\.(jpg|png|webp|gif|mp4|webm|mov|ogg|m4a|mp3)$/;
const TYPES: Record<string, string> = {
  "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif",
  "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov",
  "audio/webm": "webm", "audio/ogg": "ogg", "audio/mp4": "m4a", "audio/mpeg": "mp3",
};
const BUCKET = "chat-photos";
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

async function participant(code: string, convo: string): Promise<"dm" | "group" | null> {
  const { data: chat } = await db.from("private_chats").select("user1_code,user2_code").eq("id", convo).maybeSingle();
  if (chat) return chat.user1_code === code || chat.user2_code === code ? "dm" : null;
  const { data: member } = await db.from("chat_group_members").select("id").eq("group_id", convo).eq("user_code", code).maybeSingle();
  return member ? "group" : null;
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
    const paths = Array.isArray(body.paths) ? body.paths.slice(0, 50).map(String) : [];
    const allowed = new Map<string, boolean>();
    const urls: Record<string, string> = {};
    for (const p of paths) {
      const m = p.match(PATH); if (!m) continue;
      if (!allowed.has(m[1])) allowed.set(m[1], !!(await participant(code, m[1])));
      if (!allowed.get(m[1])) continue;
      const { data } = await db.storage.from(BUCKET).createSignedUrl(p, 3600);
      if (data?.signedUrl) urls[p] = data.signedUrl;
    }
    return json({ urls });
  }

  if (body.action === "delete") {
    const convo = String(body.convo || ""); const id = String(body.messageId || "");
    if (!UUID.test(convo) || !UUID.test(id)) return json({ error: "bad request" }, 400);
    const kind = await participant(code, convo);
    if (!kind) return json({ error: "forbidden" }, 403);
    const table = kind === "dm" ? "private_messages" : "chat_group_messages";
    const col = kind === "dm" ? "chat_id" : "group_id";
    const { data: msg } = await db.from(table).select("id,sender_code,content").eq("id", id).eq(col, convo).maybeSingle();
    if (!msg || msg.sender_code !== code) return json({ error: "forbidden" }, 403);
    const media = String(msg.content).match(/^\[\[(?:img|vid|aud):(chat\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.[a-z0-9]{2,4})/);
    if (!media || media[1].split("/")[1] !== convo) return json({ error: "only media can be deleted" }, 400);
    const { error: rmErr } = await db.storage.from(BUCKET).remove([media[1]]);
    if (rmErr) return json({ error: "delete failed" }, 500);
    const { error } = await db.from(table).delete().eq("id", id);
    if (error) return json({ error: "delete failed" }, 500);
    return json({ deleted: true });
  }
  return json({ error: "bad request" }, 400);
});
