import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.76.1";
import { applyGameAction, createInitialGameState, sanitizeGameState, type CryptoAction, type GameState } from "./engine.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { ...corsHeaders, "Content-Type": "application/json" },
});

const responseFor = (row: { game_state: GameState; revision: number; legacy_status: string }) => ({
  state: row.game_state,
  revision: Number(row.revision),
  legacyStatus: row.legacy_status,
  // PostgREST parses numeric columns as JS numbers; the JSON save retains the exact decimal string.
  balance: String(row.game_state.balance),
});

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ACTIONS = new Set(["buy", "sell", "create", "tick", "reset"]);

serve(async (request) => {
  if (request.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const token = request.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
    if (!token) return json({ error: "Authentication required" }, 401);
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const userClient = createClient(supabaseUrl, anonKey, { auth: { persistSession: false } });
    const { data: authData, error: authError } = await userClient.auth.getUser(token);
    if (authError || !authData.user) return json({ error: "Authentication required" }, 401);
    const userId = authData.user.id;
    const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
    const body = await request.json();
    const operation = String(body.operation ?? "load");

    if (operation === "load") {
      let { data: row, error } = await admin.from("crypto_game_states").select("*").eq("user_id", userId).maybeSingle();
      if (error) throw error;

      if (!row) {
        const hasLegacy = body.legacyStatePresent === true || (body.legacyState && typeof body.legacyState === "object" && !Array.isArray(body.legacyState));
        const state = hasLegacy
          ? sanitizeGameState(body.legacyState, body.legacyEventData)
          : createInitialGameState();
        const legacyStatus = hasLegacy ? "pending" : "none";
        const { error: insertError } = await admin.from("crypto_game_states").insert({
          user_id: userId,
          balance: state.balance,
          game_state: state,
          legacy_status: legacyStatus,
          legacy_state: hasLegacy ? (body.legacyState ?? { unreadable: true }) : null,
          imported_at: hasLegacy ? new Date().toISOString() : null,
        });
        if (insertError && insertError.code !== "23505") throw insertError;
        const loaded = await admin.from("crypto_game_states").select("*").eq("user_id", userId).single();
        if (loaded.error) throw loaded.error;
        row = loaded.data;
      }
      return json(responseFor(row));
    }

    if (operation !== "action") return json({ error: "Unsupported operation" }, 400);
    const action = String(body.action ?? "");
    const requestId = String(body.requestId ?? "");
    const expectedRevision = Number(body.expectedRevision);
    if (!ACTIONS.has(action) || !UUID.test(requestId) || !Number.isSafeInteger(expectedRevision) || expectedRevision < 0) {
      return json({ error: "Invalid action request" }, 400);
    }

    const { data: row, error } = await admin.from("crypto_game_states").select("*").eq("user_id", userId).single();
    if (error) throw error;
    if (row.legacy_status === "pending" || row.legacy_status === "rejected") {
      return json({ ...responseFor(row), error: "Legacy import is awaiting administrator review" }, 409);
    }
    if (Number(row.revision) !== expectedRevision) return json({ ...responseFor(row), conflict: true });

    const transition = applyGameAction(row.game_state, action as CryptoAction, body.payload ?? {});
    const { data: committed, error: commitError } = await admin.rpc("crypto_game_commit", {
      _user_id: userId,
      _action: action,
      _request_id: requestId,
      _expected_revision: expectedRevision,
      _game_state: transition.state,
      _result: transition.result,
    });
    if (commitError) throw commitError;
    return json(committed);
  } catch (error) {
    console.error("Crypto Game request failed:", error instanceof Error ? error.message : "Unknown error");
    return json({ error: error instanceof Error ? error.message : "Crypto Game request failed" }, 400);
  }
});
