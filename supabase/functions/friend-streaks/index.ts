import { createClient } from "npm:@supabase/supabase-js@2.86.0";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const origins = new Set(["https://app.dijimedu.com", "https://www.dijimedu.com", "https://dijimedu.com"]);

Deno.serve(async (request) => {
  const origin = request.headers.get("origin");
  const headers = new Headers({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Vary": "Origin",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "content-type",
  });
  if (origin && origins.has(origin)) headers.set("Access-Control-Allow-Origin", origin);
  const reply = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers });
  if (origin && !origins.has(origin)) return reply({ ok: false }, 403);
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (request.method !== "POST") return reply({ ok: false }, 405);
  try {
    const body = await request.json();
    const token = typeof body?.t === "string" && body.t.length <= 512 ? body.t : "";
    const action = body?.action;
    const username = typeof body?.username === "string" ? body.username.trim().slice(0, 64) : null;
    const streak = typeof body?.streak === "string" && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(body.streak)
      ? body.streak : null;
    if (!token) return reply({ ok: false, message: "Önce giriş yap." }, 401);
    if (!["status", "invite", "accept", "decline", "claim", "directory"].includes(action)) return reply({ ok: false }, 400);
    const offset = Number.isSafeInteger(body.offset) ? Math.max(0, Math.min(body.offset, 2147483622)) : 0;
    const { data, error } = action === "directory"
      ? await db.rpc("dm_friend_streak_directory", {
        p_token: token, p_search: typeof body.search === "string" ? body.search.slice(0, 64) : "", p_offset: offset,
      })
      : await db.rpc("dm_friend_streak_request", {
        p_token: token, p_action: action, p_username: username, p_streak: streak,
      });
    if (error) {
      console.error("Friend streak RPC failed", error.code);
      return reply({ ok: false, message: "Arkadaş Serisi şu anda yüklenemedi." }, 503);
    }
    return reply(data);
  } catch {
    return reply({ ok: false, message: "İstek okunamadı." }, 400);
  }
});
