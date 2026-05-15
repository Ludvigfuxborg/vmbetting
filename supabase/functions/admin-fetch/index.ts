import { corsHeaders, jsonResponse } from "../_shared/cors.ts";
import { getBearer, verifyAdminToken } from "../_shared/jwt.ts";
import { serviceClient } from "../_shared/supabase.ts";

type Req = { scope: "all" } | { scope: "participant"; participantId: string };

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse({ error: "Method not allowed" }, { status: 405 });

  const ok = await verifyAdminToken(getBearer(req));
  if (!ok) return jsonResponse({ error: "Unauthorized" }, { status: 401 });

  let body: Req;
  try {
    body = (await req.json()) as Req;
  } catch {
    return jsonResponse({ error: "Ogiltig JSON" }, { status: 400 });
  }

  const sb = serviceClient();

  const loadParticipantBundle = async (pid: string) => {
    const [
      { data: p },
      { data: gsp },
      { data: tp },
      { data: bp },
      { data: kp },
      { data: med },
      { data: bon },
      { data: logs },
      { data: lb },
    ] = await Promise.all([
      sb.from("participants").select("id,full_name,submitted_at,is_submitted,total_points,email_sent,email_error,created_at").eq("id", pid).maybeSingle(),
      sb.from("group_standing_predictions").select("*").eq("participant_id", pid),
      sb.from("third_place_predictions").select("*").eq("participant_id", pid),
      sb.from("bracket_match_predictions").select("*").eq("participant_id", pid),
      sb.from("knockout_predictions").select("*").eq("participant_id", pid),
      sb.from("medal_predictions").select("*").eq("participant_id", pid),
      sb.from("bonus_predictions").select("*").eq("participant_id", pid).maybeSingle(),
      sb.from("scoring_logs").select("*").eq("participant_id", pid).order("created_at", { ascending: true }),
      sb.from("leaderboard").select("*").eq("participant_id", pid).maybeSingle(),
    ]);
    return {
      participant: p,
      groupStandings: gsp,
      thirdPlace: tp,
      bracketMatches: bp,
      knockout: kp,
      medals: med,
      bonus: bon,
      scoringLogs: logs,
      leaderboard: lb,
    };
  };

  if (body.scope === "participant") {
    return jsonResponse(await loadParticipantBundle(body.participantId));
  }

  const { data: parts, error } = await sb
    .from("participants")
    .select("id")
    .eq("is_submitted", true)
    .order("submitted_at", { ascending: true });
  if (error) return jsonResponse({ error: error.message }, { status: 500 });

  const bundles = [];
  for (const row of parts ?? []) {
    bundles.push(await loadParticipantBundle(row.id));
  }

  const [{ data: teams }, { data: ags }, { data: atp }, { data: ako }, { data: amd }, { data: abn }] =
    await Promise.all([
      sb.from("teams").select("*").order("group_letter", { ascending: true }).order("sort_order", { ascending: true }),
      sb.from("actual_group_standings").select("*"),
      sb.from("actual_third_place").select("team_id"),
      sb.from("actual_knockout_results").select("*"),
      sb.from("actual_medals").select("*"),
      sb.from("actual_bonus_results").select("*").limit(1).maybeSingle(),
    ]);

  return jsonResponse({
    participants: bundles,
    teams,
    actuals: {
      groupStandings: ags ?? [],
      thirdPlace: atp ?? [],
      knockout: ako ?? [],
      medals: amd ?? [],
      bonus: abn ?? null,
    },
  });
});
