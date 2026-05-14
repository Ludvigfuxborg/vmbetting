/** Knockout stages: counts must match these keys */
export const KNOCKOUT_STAGES = [
  { key: "round_32", label: "Lag till 16-delsfinal", count: 32, pointsPerTeam: 1 },
  { key: "round_16", label: "Lag till åttondelsfinal", count: 16, pointsPerTeam: 2 },
  { key: "quarter", label: "Lag till kvartsfinal", count: 8, pointsPerTeam: 4 },
  { key: "semi", label: "Lag till semifinal", count: 4, pointsPerTeam: 6 },
  { key: "final_two", label: "Lag till final", count: 2, pointsPerTeam: 8 },
] as const;

export type KnockoutStageKey = (typeof KNOCKOUT_STAGES)[number]["key"];

export type MedalKey = "gold" | "silver" | "bronze";

export function normalizeBonusText(s: string | null | undefined): string {
  return (s ?? "").trim().toLowerCase();
}

export type ScoringLogInput = {
  category: string;
  description: string;
  points: number;
};

export type ScoreBreakdown = {
  group_position_points: number;
  group_match_points: number;
  knockout_points: number;
  medal_points: number;
  bonus_points: number;
  total_points: number;
  tie_breaker_difference: number | null;
  logs: ScoringLogInput[];
};

export type TeamRow = { id: string; name: string; group_letter: string; flag: string; sort_order: number };
export type MatchRow = { id: string; round: number; match_order: number; home_team_id: string; away_team_id: string };

export type ParticipantPredictionBundle = {
  groupStandings: { group_letter: string; team_id: string; predicted_position: number }[];
  matchPredictions: { match_id: string; prediction: "1" | "X" | "2" }[];
  knockout: { stage: string; team_id: string }[];
  medals: { medal: MedalKey; team_id: string }[];
  bonus: { sweden_first_scorer: string; top_scorer: string; top_scorer_goals: number | null };
};

export type ActualBundle = {
  groupStandings: { group_letter: string; team_id: string; actual_position: number }[];
  matchResults: { match_id: string; actual_result: "1" | "X" | "2" }[];
  knockout: { stage: string; team_id: string }[];
  medals: { medal: MedalKey; team_id: string }[];
  bonus: { sweden_first_scorer: string | null; top_scorer: string | null; top_scorer_goals: number | null };
};

function buildMap<T extends Record<string, unknown>>(rows: T[], key: keyof T, val: keyof T): Map<string, T[keyof T]> {
  const m = new Map<string, T[keyof T]>();
  for (const r of rows) m.set(String(r[key]), r[val]);
  return m;
}

export function scoreParticipant(
  pred: ParticipantPredictionBundle,
  actual: ActualBundle,
  teamById: Map<string, TeamRow>
): ScoreBreakdown {
  const logs: ScoringLogInput[] = [];

  let group_position_points = 0;
  const actualPosByGroupTeam = new Map<string, string>();
  for (const a of actual.groupStandings) {
    actualPosByGroupTeam.set(`${a.group_letter}|${a.team_id}`, String(a.actual_position));
  }
  for (const p of pred.groupStandings) {
    const k = `${p.group_letter}|${p.team_id}`;
    const ap = actualPosByGroupTeam.get(k);
    if (ap && ap === String(p.predicted_position)) {
      group_position_points += 1;
      const t = teamById.get(p.team_id);
      logs.push({
        category: "Grupposition",
        description: `Rätt placering: grupp ${p.group_letter} — ${t?.name ?? p.team_id} som ${p.predicted_position}`,
        points: 1,
      });
    }
  }

  let group_match_points = 0;
  const actualByMatch = buildMap(actual.matchResults as { match_id: string; actual_result: string }[], "match_id", "actual_result");
  for (const mp of pred.matchPredictions) {
    const ar = actualByMatch.get(mp.match_id);
    if (ar && ar === mp.prediction) {
      group_match_points += 1;
      logs.push({
        category: "Gruppmatch",
        description: `Rätt tecken match ${mp.match_id.slice(0, 8)}…`,
        points: 1,
      });
    }
  }

  let knockout_points = 0;
  const actualKnockByStage = new Map<string, Set<string>>();
  for (const k of actual.knockout) {
    if (!actualKnockByStage.has(k.stage)) actualKnockByStage.set(k.stage, new Set());
    actualKnockByStage.get(k.stage)!.add(k.team_id);
  }
  const stageMeta = new Map(KNOCKOUT_STAGES.map((s) => [s.key, s]));
  for (const pk of pred.knockout) {
    const set = actualKnockByStage.get(pk.stage);
    const meta = stageMeta.get(pk.stage as KnockoutStageKey);
    if (set && meta && set.has(pk.team_id)) {
      knockout_points += meta.pointsPerTeam;
      const t = teamById.get(pk.team_id);
      logs.push({
        category: "Slutspel",
        description: `Rätt lag i ${meta.label}: ${t?.name ?? pk.team_id}`,
        points: meta.pointsPerTeam,
      });
    }
  }

  let medal_points = 0;
  const actualMedalTeam = new Map(actual.medals.map((m) => [m.medal, m.team_id]));
  for (const pm of pred.medals) {
    const at = actualMedalTeam.get(pm.medal);
    if (at && at === pm.team_id) {
      medal_points += 10;
      const t = teamById.get(pm.team_id);
      logs.push({
        category: "Medalj",
        description: `Rätt ${pm.medal}: ${t?.name ?? pm.team_id}`,
        points: 10,
      });
    }
  }

  let bonus_points = 0;
  const asw = normalizeBonusText(actual.bonus.sweden_first_scorer);
  const ats = normalizeBonusText(actual.bonus.top_scorer);
  if (asw && normalizeBonusText(pred.bonus.sweden_first_scorer) === asw) {
    bonus_points += 5;
    logs.push({ category: "Bonus", description: "Sveriges första målskytt", points: 5 });
  }
  if (ats && normalizeBonusText(pred.bonus.top_scorer) === ats) {
    bonus_points += 5;
    logs.push({ category: "Bonus", description: "Skytteligavinnare", points: 5 });
  }

  const total_points =
    group_position_points + group_match_points + knockout_points + medal_points + bonus_points;

  let tie_breaker_difference: number | null = null;
  const ag = actual.bonus.top_scorer_goals;
  const pg = pred.bonus.top_scorer_goals;
  if (ag != null && pg != null && Number.isFinite(ag) && Number.isFinite(pg)) {
    tie_breaker_difference = Math.abs(Number(pg) - Number(ag));
  }

  return {
    group_position_points,
    group_match_points,
    knockout_points,
    medal_points,
    bonus_points,
    total_points,
    tie_breaker_difference,
    logs,
  };
}

export const GROUP_LETTERS = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L"] as const;
export type GroupLetter = (typeof GROUP_LETTERS)[number];
