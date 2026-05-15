import { corsHeaders, jsonResponse } from "../_shared/cors.ts";
import { getBearer, verifyAdminToken } from "../_shared/jwt.ts";
import { serviceClient } from "../_shared/supabase.ts";
import {
  type ActualBundle,
  type ParticipantPredictionBundle,
  scoreParticipant,
  type TeamRow,
} from "../_shared/scoring.ts";

async function loadActual(sb: ReturnType<typeof serviceClient>): Promise<ActualBundle> {
  const [{ data: gs }, { data: ko }, { data: md }, { data: bn }] = await Promise.all([
    sb.from("actual_group_standings").select("group_letter,team_id,actual_position"),
    sb.from("actual_knockout_results").select("stage,team_id"),
    sb.from("actual_medals").select("medal,team_id"),
    sb.from("actual_bonus_results").select("sweden_first_scorer,top_scorer,top_scorer_goals").limit(1).maybeSingle(),
  ]);
  return {
    groupStandings: gs ?? [],
    knockout: ko ?? [],
    medals: (md ?? []) as ActualBundle["medals"],
    bonus: {
      sweden_first_scorer: bn?.sweden_first_scorer ?? null,
      top_scorer: bn?.top_scorer ?? null,
      top_scorer_goals: bn?.top_scorer_goals ?? null,
    },
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse({ error: "Method not allowed" }, { status: 405 });

  const ok = await verifyAdminToken(getBearer(req));
  if (!ok) return jsonResponse({ error: "Unauthorized" }, { status: 401 });

  const sb = serviceClient();
  const { data: teams, error: te } = await sb.from("teams").select("id,name,group_letter,flag,sort_order");
  if (te || !teams?.length) return jsonResponse({ error: "Kunde inte läsa lag" }, { status: 500 });
  const teamById = new Map<string, TeamRow>(teams.map((t) => [t.id, t as TeamRow]));

  const actual = await loadActual(sb);
  const { data: parts, error: pe } = await sb.from("participants").select("id").eq("is_submitted", true);
  if (pe) return jsonResponse({ error: pe.message }, { status: 500 });
  const ids = (parts ?? []).map((p) => p.id);
  if (!ids.length) return jsonResponse({ ok: true, updated: 0 });

  for (const pid of ids) {
    const [{ data: gsp }, { data: kp }, { data: med }, { data: bon }] = await Promise.all([
      sb.from("group_standing_predictions").select("group_letter,team_id,predicted_position").eq("participant_id", pid),
      sb.from("knockout_predictions").select("stage,team_id").eq("participant_id", pid),
      sb.from("medal_predictions").select("medal,team_id").eq("participant_id", pid),
      sb.from("bonus_predictions").select("sweden_first_scorer,top_scorer,top_scorer_goals").eq("participant_id", pid).maybeSingle(),
    ]);

    const pred: ParticipantPredictionBundle = {
      groupStandings: gsp ?? [],
      knockout: kp ?? [],
      medals: (med ?? []) as ParticipantPredictionBundle["medals"],
      bonus: {
        sweden_first_scorer: bon?.sweden_first_scorer ?? "",
        top_scorer: bon?.top_scorer ?? "",
        top_scorer_goals: bon?.top_scorer_goals ?? null,
      },
    };

    const breakdown = scoreParticipant(pred, actual, teamById);
    const knockoutSum =
      breakdown.round_32_points +
      breakdown.round_16_points +
      breakdown.quarter_points +
      breakdown.semi_points +
      breakdown.final_points;

    await sb.from("scoring_logs").delete().eq("participant_id", pid);
    const logs = breakdown.logs.map((l) => ({
      participant_id: pid,
      category: l.category,
      description: l.description,
      points: l.points,
    }));
    if (logs.length) {
      const { error: le } = await sb.from("scoring_logs").insert(logs);
      if (le) console.error(le);
    }

    const { error: ue } = await sb.from("leaderboard").upsert({
      participant_id: pid,
      total_points: breakdown.total_points,
      group_position_points: breakdown.group_position_points,
      group_match_points: 0,
      knockout_points: knockoutSum,
      round_32_points: breakdown.round_32_points,
      round_16_points: breakdown.round_16_points,
      quarter_points: breakdown.quarter_points,
      semi_points: breakdown.semi_points,
      final_points: breakdown.final_points,
      medal_points: breakdown.medal_points,
      bonus_points: breakdown.bonus_points,
      tie_breaker_difference: breakdown.tie_breaker_difference,
      updated_at: new Date().toISOString(),
    });
    if (ue) console.error(ue);
    await sb.from("participants").update({ total_points: breakdown.total_points }).eq("id", pid);
  }

  return jsonResponse({ ok: true, updated: ids.length });
});
