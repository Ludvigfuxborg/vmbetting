import { corsHeaders, jsonResponse } from "../_shared/cors.ts";
import { signAdminToken } from "../_shared/jwt.ts";

function safeEq(a: string, b: string): boolean {
  const max = Math.max(a.length, b.length);
  let r = 0;
  for (let i = 0; i < max; i++) {
    const ca = i < a.length ? a.charCodeAt(i) : 0;
    const cb = i < b.length ? b.charCodeAt(i) : 0;
    r |= ca ^ cb;
  }
  return r === 0 && a.length === b.length;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse({ error: "Method not allowed" }, { status: 405 });

  const expected = Deno.env.get("ADMIN_PASSWORD") ?? "";
  if (!expected) return jsonResponse({ error: "Servern är inte konfigurerad" }, { status: 500 });

  let password = "";
  try {
    const j = (await req.json()) as { password?: string };
    password = String(j.password ?? "");
  } catch {
    return jsonResponse({ error: "Ogiltig JSON" }, { status: 400 });
  }

  if (!safeEq(password, expected)) {
    return jsonResponse({ error: "Fel lösenord" }, { status: 401 });
  }

  const token = await signAdminToken();
  return jsonResponse({ token, expiresIn: "12h" });
});
