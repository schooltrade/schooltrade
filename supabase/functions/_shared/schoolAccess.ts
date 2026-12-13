import { createClient } from "https://esm.sh/@supabase/supabase-js@2.76.1";
import { SCHOOL_PASS_PATTERN, schoolPassIsCurrent } from "./accessPolicy.ts";

export const schoolAccessHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-schooltrade-access, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

export function serviceClient() {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
}

export async function hashToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}

export async function hasValidSchoolPass(db: ReturnType<typeof serviceClient>, token: string): Promise<boolean> {
  if (!SCHOOL_PASS_PATTERN.test(token)) return false;
  const tokenHash = await hashToken(token);
  const { data, error } = await db.from("school_passes").select("expires_at").eq("token_hash", tokenHash).maybeSingle();
  return !error && !!data && schoolPassIsCurrent(data.expires_at, Date.now());
}

export async function requireSchoolPass(req: Request, body?: Record<string, unknown>) {
  const token = req.headers.get("x-schooltrade-access") || (typeof body?.schoolToken === "string" ? body.schoolToken : "");
  const db = serviceClient();
  return { db, token, valid: await hasValidSchoolPass(db, token) };
}

export function createSchoolToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}
