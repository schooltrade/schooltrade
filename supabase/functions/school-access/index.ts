import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createSchoolToken, hashToken, requireSchoolPass, schoolAccessHeaders, serviceClient } from "../_shared/schoolAccess.ts";

const headers = { ...corsHeaders, ...schoolAccessHeaders };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...headers, "Content-Type": "application/json" } });
const AUTO_PREMIUM: Record<string, number | "permanent"> = { "259406986": 14, "779973275": 7, "257313100": 7, "541285226": "permanent" };
const INCLUDED_PREMIUM = new Set(["161221063", "752025692", "426671703", "670194978"]);
const REDEMPTION_CODES: Record<string, number> = { "259406986": 14, "779973275": 7, "257313100": 7 };

function newAccountCode(): string {
  const value = crypto.getRandomValues(new Uint32Array(1))[0];
  return String(100000000 + (value % 900000000));
}

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: "bad request" }, 400); }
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

  if (action === "premiumStatus" || action === "redeemPremium") {
    await db.rpc("expire_old_subscriptions");
    const { data: account, error: accountError } = await db.from("users").select("code,is_premium").eq("code", userCode).maybeSingle();
    if (accountError || !account) return json({ error: "החשבון לא נמצא" }, 404);

    const redemption = action === "redeemPremium" ? REDEMPTION_CODES[String(body.premiumCode || "")] : undefined;
    if (action === "redeemPremium" && !redemption) return json({ error: "קוד חבר המועדון אינו תקף" }, 400);
    const automatic = AUTO_PREMIUM[userCode];
    const duration = redemption || (typeof automatic === "number" ? automatic : undefined);
    const permanent = automatic === "permanent";

    if ((duration || permanent || INCLUDED_PREMIUM.has(userCode)) && !account.is_premium) {
      const { error } = await db.from("users").update({ is_premium: true }).eq("code", userCode);
      if (error) return json({ error: "לא ניתן להפעיל את חבר המועדון" }, 500);
      account.is_premium = true;
    }
    let expiresAt: string | null = null;
    if (duration && !redemption) {
      const { data: existing } = await db.from("subscriptions").select("id").eq("user_code", userCode).eq("payment_provider", "auto_code").eq("status", "active").gt("expires_at", new Date().toISOString()).limit(1).maybeSingle();
      if (!existing) {
        expiresAt = new Date(Date.now() + duration * 86400000).toISOString();
        const { error } = await db.from("subscriptions").insert({ user_code: userCode, expires_at: expiresAt, payment_provider: "auto_code", transaction_id: userCode, status: "active" });
        if (error) return json({ error: "לא ניתן להפעיל את חבר המועדון" }, 500);
      }
    } else if (redemption) {
      expiresAt = new Date(Date.now() + redemption * 86400000).toISOString();
      const { error } = await db.from("subscriptions").insert({ user_code: userCode, expires_at: expiresAt, payment_provider: "premium_code", transaction_id: String(body.premiumCode), status: "active" });
      if (error) return json({ error: "לא ניתן להפעיל את הקוד" }, 500);
    }
    return json({ isPremium: !!account.is_premium || INCLUDED_PREMIUM.has(userCode), expiresAt, duration: redemption || null });
  }

  return json({ error: "unknown action" }, 400);
});
