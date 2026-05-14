import { corsHeaders, jsonResponse } from "../_shared/cors.ts";
import { getBearer, verifyAdminToken } from "../_shared/jwt.ts";
import { serviceClient } from "../_shared/supabase.ts";

type Body = {
  actualGroupStandings: { group_letter: string; team_id: string; actual_position: number }[];
  actualMatchResults: { match_id: string; actual_result: "1" | "X" | "2" }[];
  actualKnockout: { stage: string; team_id: string }[];
  actualMedals: { medal: "gold" | "silver" | "bronze"; team_id: string }[];
  actualBonus: { sweden_first_scorer: string | null; top_scorer: string | null; top_scorer_goals: number | null };
};

async function clearActuals(sb: ReturnType<typeof serviceClient>) {
  const tables = [
    "actual_group_standings",
    "actual_match_results",
    "actual_knockout_results",
    "actual_medals",
    "actual_bonus_results",
  ] as const;
  for (const t of tables) {
    const { error } = await sb.from(t).delete().not("id", "is", null);
    if (error) throw new Error(`${t}: ${error.message}`);
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse({ error: "Method not allowed" }, { status: 405 });

  const ok = await verifyAdminToken(getBearer(req));
  if (!ok) return jsonResponse({ error: "Unauthorized" }, { status: 401 });

  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return jsonResponse({ error: "Ogiltig JSON" }, { status: 400 });
  }

  const sb = serviceClient();

  try {
    await clearActuals(sb);
  } catch (e) {
    return jsonResponse({ error: String(e) }, { status: 500 });
  }

  const { error: e1 } = await sb.from("actual_group_standings").insert(body.actualGroupStandings ?? []);
  if (e1) return jsonResponse({ error: `Grupptabell: ${e1.message}` }, { status: 400 });

  const { error: e2 } = await sb.from("actual_match_results").insert(body.actualMatchResults ?? []);
  if (e2) return jsonResponse({ error: `Matcher: ${e2.message}` }, { status: 400 });

  const { error: e3 } = await sb.from("actual_knockout_results").insert(body.actualKnockout ?? []);
  if (e3) return jsonResponse({ error: `Slutspel: ${e3.message}` }, { status: 400 });

  const { error: e4 } = await sb.from("actual_medals").insert(body.actualMedals ?? []);
  if (e4) return jsonResponse({ error: `Medaljer: ${e4.message}` }, { status: 400 });

  const bonus = body.actualBonus ?? { sweden_first_scorer: null, top_scorer: null, top_scorer_goals: null };
  const { error: e5 } = await sb.from("actual_bonus_results").insert([bonus]);
  if (e5) return jsonResponse({ error: `Bonus: ${e5.message}` }, { status: 400 });

  return jsonResponse({ ok: true });
});
