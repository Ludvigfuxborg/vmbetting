import { corsHeaders, jsonResponse } from "../_shared/cors.ts";
import { serviceClient } from "../_shared/supabase.ts";
import { GROUP_LETTERS, KNOCKOUT_STAGES, type MedalKey } from "../_shared/scoring.ts";

type BracketMatchRow = {
  stage: string;
  matchIndex: number;
  homeTeamId: string;
  awayTeamId: string;
  winnerTeamId: string;
};

type SubmitBody = {
  fullName: string;
  groupStandings: Record<string, string[]>;
  thirdPlaceTeams: string[];
  bracketMatches: BracketMatchRow[];
  knockout: Record<string, string[]>;
  medals: Record<MedalKey, string>;
  bonus: { swedenFirstScorer: string; topScorer: string; topScorerGoals: number | null };
};

function esc(s: string): string {
  return s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function buildEmailHtml(payload: {
  fullName: string;
  submittedAt: string;
  teams: { id: string; name: string; flag: string }[];
  groupStandings: { group_letter: string; team_id: string; predicted_position: number }[];
  thirdPlaceTeams: string[];
  bracketMatches: BracketMatchRow[];
  knockout: { stage: string; team_id: string }[];
  medals: { medal: string; team_id: string }[];
  bonus: { sweden_first_scorer: string; top_scorer: string; top_scorer_goals: number | null };
}): string {
  const team = (id: string) => payload.teams.find((t) => t.id === id);
  const gsRows = [...payload.groupStandings]
    .sort((a, b) => a.group_letter.localeCompare(b.group_letter) || a.predicted_position - b.predicted_position)
    .map((g) => {
      const t = team(g.team_id);
      return `<tr><td>${esc(g.group_letter)}</td><td>${g.predicted_position}</td><td>${esc(t?.flag ?? "")} ${esc(t?.name ?? g.team_id)}</td></tr>`;
    })
    .join("");
  const thirdRows = payload.thirdPlaceTeams
    .map((id) => {
      const t = team(id);
      return `<li>${esc(t?.flag ?? "")} ${esc(t?.name ?? id)}</li>`;
    })
    .join("");
  const bracketRows = payload.bracketMatches
    .map((m) => {
      const h = team(m.homeTeamId);
      const a = team(m.awayTeamId);
      const w = team(m.winnerTeamId);
      return `<tr><td>${esc(m.stage)}</td><td>${m.matchIndex + 1}</td><td>${esc(h?.flag ?? "")} ${esc(h?.name ?? "")} vs ${esc(a?.flag ?? "")} ${esc(a?.name ?? "")}</td><td><b>${esc(w?.flag ?? "")} ${esc(w?.name ?? "")}</b></td></tr>`;
    })
    .join("");
  const ko = payload.knockout
    .map((k) => {
      const t = team(k.team_id);
      return `<li>${esc(k.stage)}: ${esc(t?.flag ?? "")} ${esc(t?.name ?? k.team_id)}</li>`;
    })
    .join("");
  const medals = payload.medals
    .map((m) => {
      const t = team(m.team_id);
      return `<li>${esc(m.medal)}: ${esc(t?.flag ?? "")} ${esc(t?.name ?? m.team_id)}</li>`;
    })
    .join("");
  return `<h1>Nytt VM-tips inskickat</h1>
  <p><b>Namn:</b> ${esc(payload.fullName)}</p>
  <p><b>Tidpunkt:</b> ${esc(payload.submittedAt)}</p>
  <h2>Gruppositioner</h2>
  <table border="1" cellpadding="6"><thead><tr><th>Grupp</th><th>Plac.</th><th>Lag</th></tr></thead><tbody>${gsRows}</tbody></table>
  <h2>Bästa grupptreor (8)</h2><ul>${thirdRows}</ul>
  <h2>Slutspelsmatcher</h2>
  <table border="1" cellpadding="6"><thead><tr><th>Runda</th><th>#</th><th>Match</th><th>Vinnare</th></tr></thead><tbody>${bracketRows}</tbody></table>
  <h2>Lag per slutspelsrunda</h2><ul>${ko}</ul>
  <h2>Medaljer</h2><ul>${medals}</ul>
  <h2>Bonus</h2>
  <ul>
    <li>Sveriges första målskytt: ${esc(payload.bonus.sweden_first_scorer)}</li>
    <li>Skytteligavinnare: ${esc(payload.bonus.top_scorer)}</li>
    <li>Skytteligamål (utslags): ${payload.bonus.top_scorer_goals ?? ""}</li>
  </ul>`;
}

async function sendResend(html: string, subject: string) {
  const key = Deno.env.get("RESEND_API_KEY");
  const to = Deno.env.get("ADMIN_EMAIL");
  const from = Deno.env.get("FROM_EMAIL");
  if (!key || !to || !from) throw new Error("Missing RESEND_API_KEY, ADMIN_EMAIL, or FROM_EMAIL");
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: [to], subject, html }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
}

function validatePayload(
  body: SubmitBody,
  teamIds: Set<string>,
  teamsByGroup: Map<string, Set<string>>
): string | null {
  const name = (body.fullName ?? "").trim();
  if (!name) return "Namn saknas";
  for (const g of GROUP_LETTERS) {
    const arr = body.groupStandings?.[g];
    if (!Array.isArray(arr) || arr.length !== 4) return `Grupp ${g} är inte komplett`;
    const s = new Set(arr);
    if (s.size !== 4) return `Grupp ${g}: dubbletter`;
    const allowed = teamsByGroup.get(g);
    if (!allowed) return `Okänd grupp ${g}`;
    for (const id of arr) if (!teamIds.has(id) || !allowed.has(id)) return `Ogiltigt lag i grupp ${g}`;
  }
  const thirds = body.thirdPlaceTeams ?? [];
  if (thirds.length !== 8 || new Set(thirds).size !== 8) return "Välj exakt 8 grupptreor";
  for (const id of thirds) if (!teamIds.has(id)) return "Ogiltig grupptrea";
  const stageCounts: Record<string, number> = {
    round_32: 32,
    round_16: 16,
    quarter: 8,
    semi: 4,
    final_two: 2,
  };
  for (const st of KNOCKOUT_STAGES) {
    const arr = body.knockout?.[st.key];
    const expected = stageCounts[st.key];
    if (!Array.isArray(arr) || arr.length !== expected) return `${st.label}: fel antal lag`;
    if (new Set(arr).size !== expected) return `${st.label}: dubbletter`;
    for (const id of arr) if (!teamIds.has(id)) return `${st.label}: okänt lag`;
  }
  const g = body.medals?.gold;
  const sil = body.medals?.silver;
  const b = body.medals?.bronze;
  if (!g || !sil || !b) return "Medaljer saknas";
  if (g === sil || g === b || sil === b) return "Medaljerna måste vara unika";
  if (!body.bracketMatches?.length) return "Slutspelstips saknas";
  return null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse({ error: "Method not allowed" }, { status: 405 });

  let body: SubmitBody;
  try {
    body = (await req.json()) as SubmitBody;
  } catch {
    return jsonResponse({ error: "Ogiltig JSON" }, { status: 400 });
  }

  const sb = serviceClient();
  const { data: teams, error: e1 } = await sb.from("teams").select("id,name,flag,group_letter,sort_order");
  if (e1 || !teams?.length) return jsonResponse({ error: "Kunde inte läsa lag" }, { status: 500 });
  const teamIds = new Set(teams.map((t) => t.id));
  const teamsByGroup = new Map<string, Set<string>>();
  for (const t of teams) {
    if (!teamsByGroup.has(t.group_letter)) teamsByGroup.set(t.group_letter, new Set());
    teamsByGroup.get(t.group_letter)!.add(t.id);
  }

  const err = validatePayload(body, teamIds, teamsByGroup);
  if (err) return jsonResponse({ error: err }, { status: 400 });

  const submittedAt = new Date().toISOString();
  const pid = crypto.randomUUID();

  const groupRows = GROUP_LETTERS.flatMap((g) =>
    (body.groupStandings[g] ?? []).map((teamId, idx) => ({
      participant_id: pid,
      group_letter: g,
      team_id: teamId,
      predicted_position: idx + 1,
    }))
  );
  const thirdRows = body.thirdPlaceTeams.map((team_id) => ({ participant_id: pid, team_id }));
  const koRows = KNOCKOUT_STAGES.flatMap((st) => (body.knockout[st.key] ?? []).map((team_id) => ({
    participant_id: pid,
    stage: st.key,
    team_id,
  })));
  const bracketRows = body.bracketMatches.map((m) => ({
    participant_id: pid,
    stage: m.stage,
    match_index: m.matchIndex,
    home_team_id: m.homeTeamId,
    away_team_id: m.awayTeamId,
    winner_team_id: m.winnerTeamId,
  }));
  const medalRows = [
    { participant_id: pid, medal: "gold" as MedalKey, team_id: body.medals.gold },
    { participant_id: pid, medal: "silver" as MedalKey, team_id: body.medals.silver },
    { participant_id: pid, medal: "bronze" as MedalKey, team_id: body.medals.bronze },
  ];

  const { error: ep } = await sb.from("participants").insert({
    id: pid,
    full_name: body.fullName.trim(),
    submitted_at: submittedAt,
    is_submitted: true,
    email_sent: false,
    email_error: null,
  });
  if (ep) return jsonResponse({ error: "Kunde inte spara deltagare" }, { status: 500 });

  const ins = async (table: string, rows: unknown[]) => {
    if (!rows.length) return;
    const { error } = await sb.from(table).insert(rows as never);
    if (error) throw error;
  };

  try {
    await ins("group_standing_predictions", groupRows);
    await ins("third_place_predictions", thirdRows);
    await ins("bracket_match_predictions", bracketRows);
    await ins("knockout_predictions", koRows);
    await ins("medal_predictions", medalRows);
    await ins("bonus_predictions", [{
      participant_id: pid,
      sweden_first_scorer: body.bonus.swedenFirstScorer.trim(),
      top_scorer: body.bonus.topScorer.trim(),
      top_scorer_goals: body.bonus.topScorerGoals,
    }]);
    await ins("leaderboard", [{
      participant_id: pid,
      total_points: 0,
      group_position_points: 0,
      group_match_points: 0,
      knockout_points: 0,
      round_32_points: 0,
      round_16_points: 0,
      quarter_points: 0,
      semi_points: 0,
      final_points: 0,
      medal_points: 0,
      bonus_points: 0,
      tie_breaker_difference: null,
      updated_at: submittedAt,
    }]);
  } catch (e) {
    console.error(e);
    await sb.from("participants").delete().eq("id", pid);
    return jsonResponse({ error: "Kunde inte spara alla tips" }, { status: 500 });
  }

  const html = buildEmailHtml({
    fullName: body.fullName.trim(),
    submittedAt,
    teams,
    groupStandings: groupRows,
    thirdPlaceTeams: body.thirdPlaceTeams,
    bracketMatches: body.bracketMatches,
    knockout: koRows,
    medals: medalRows,
    bonus: {
      sweden_first_scorer: body.bonus.swedenFirstScorer.trim(),
      top_scorer: body.bonus.topScorer.trim(),
      top_scorer_goals: body.bonus.topScorerGoals,
    },
  });

  let email_sent = false;
  let email_error: string | null = null;
  try {
    await sendResend(html, `VM-tips inskickat: ${body.fullName.trim()}`);
    email_sent = true;
  } catch (e) {
    email_error = String(e);
  }

  await sb.from("participants").update({ email_sent, email_error }).eq("id", pid);
  return jsonResponse({ ok: true, participantId: pid, email_sent, email_error });
});
