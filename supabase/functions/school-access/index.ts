import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@4";
import { createSchoolToken, hashToken, requireSchoolPass, schoolAccessHeaders, serviceClient } from "../_shared/schoolAccess.ts";

const headers = { ...corsHeaders, ...schoolAccessHeaders };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...headers, "Content-Type": "application/json" } });
const INCLUDED_PREMIUM = new Set(["161221063", "752025692", "426671703", "670194978"]);
const requestSchema = z.object({
  action: z.enum(["verify", "register", "premiumStatus", "redeemPremium"]),
  code: z.string().regex(/^\d{9}$/).optional(),
  schoolToken: z.string().max(43).optional(),
  name: z.string().trim().min(2).max(50).optional(),
  userCode: z.string().regex(/^\d{9}$/).optional(),
  premiumCode: z.string().max(50).optional(),
});

function newAccountCode(): string {
  const value = crypto.getRandomValues(new Uint32Array(1))[0];
  return String(100000000 + (value % 900000000));
}

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  let input: unknown;
  try { input = await req.json(); } catch { return json({ error: "bad request" }, 400); }
  const parsed = requestSchema.safeParse(input);
  if (!parsed.success) return json({ error: "בקשה לא תקינה", fields: parsed.error.flatten().fieldErrors }, 400);
  const body = parsed.data;
  const action = String(body.action || "");

  if (action === "verify") {
    const code = String(body.code || "");
    if (!/^\d{9}$/.test(code)) return json({ error: "קוד בית הספר חייב להכיל 9 ספרות" }, 400);
    const db = serviceClient();
    const { data: valid, error } = await db.rpc("verify_school_code", { _code: code });
    if (error) return json({ error: "שגיאת חיבור. נסה שוב." }, 500);
    if (!valid) return json({ error: "קוד בית הספר שגוי. נסה שוב." }, 403);
    const token = createSchoolToken();
    const { error: insertError } = await db.from("school_passes").insert({ token_hash: await hashToken(token) });
    if (insertError) return json({ error: "לא ניתן לאמת כרגע. נסה שוב." }, 500);
    return json({ token });
  }

  const { db, valid } = await requireSchoolPass(req, body);
  if (!valid) return json({ error: "יש לאמת מחדש את קוד בית הספר" }, 401);

  if (action === "register") {
    const name = String(body.name || "").trim();
    if (name.length < 2 || name.length > 50) return json({ error: "השם חייב להכיל 2 עד 50 תווים" }, 400);
    for (let attempt = 0; attempt < 8; attempt++) {
      const code = newAccountCode();
      const { data, error } = await db.from("users").insert({ code, name, role: "user" }).select("code,name,role").single();
      if (!error && data) return json({ user: data });
      if (error?.code !== "23505") return json({ error: "שגיאה ביצירת חשבון. נסה שוב." }, 500);
    }
    return json({ error: "לא ניתן ליצור קוד ייחודי. נסה שוב." }, 503);
  }

  const userCode = String(body.userCode || "");
  if (!/^\d{9}$/.test(userCode)) return json({ error: "bad request" }, 400);

  // A school pass proves community access, never ownership of an account.
  // Do not use the service client to activate membership for a caller-selected code.
  if (action === "redeemPremium") {
    return json({ error: "הפעלת מנוי דורשת אימות בעלות על החשבון; המנויים הקיימים לא שונו" }, 403);
  }
  if (action === "premiumStatus") {
    const { data: account, error } = await db.from("users").select("is_premium").eq("code", userCode).maybeSingle();
    if (error || !account) return json({ error: "החשבון לא נמצא" }, 404);
    return json({ isPremium: !!account.is_premium || INCLUDED_PREMIUM.has(userCode) });
  }

  return json({ error: "unknown action" }, 400);
});
