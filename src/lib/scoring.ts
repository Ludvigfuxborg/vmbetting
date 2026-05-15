/** Knockout stages for scoring (teams reaching stage, not bracket slot). */
export const KNOCKOUT_STAGES = [
  { key: "round_32", label: "16-delsfinal", pointsPerTeam: 1 },
  { key: "round_16", label: "Åttondelsfinal", pointsPerTeam: 2 },
  { key: "quarter", label: "Kvartsfinal", pointsPerTeam: 4 },
  { key: "semi", label: "Semifinal", pointsPerTeam: 6 },
  { key: "final_two", label: "Final", pointsPerTeam: 8 },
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
  round_32_points: number;
  round_16_points: number;
  quarter_points: number;
  semi_points: number;
  final_points: number;
  medal_points: number;
  bonus_points: number;
  total_points: number;
  tie_breaker_difference: number | null;
  logs: ScoringLogInput[];
};

export type TeamRow = { id: string; name: string; group_letter: string; flag: string; sort_order: number };

export type ParticipantPredictionBundle = {
  groupStandings: { group_letter: string; team_id: string; predicted_position: number }[];
  knockout: { stage: string; team_id: string }[];
  medals: { medal: MedalKey; team_id: string }[];
  bonus: { sweden_first_scorer: string; top_scorer: string; top_scorer_goals: number | null };
};

export type ActualBundle = {
  groupStandings: { group_letter: string; team_id: string; actual_position: number }[];
  knockout: { stage: string; team_id: string }[];
  medals: { medal: MedalKey; team_id: string }[];
  bonus: { sweden_first_scorer: string | null; top_scorer: string | null; top_scorer_goals: number | null };
};

const STAGE_TO_COLUMN: Record<KnockoutStageKey, keyof Pick<ScoreBreakdown, "round_32_points" | "round_16_points" | "quarter_points" | "semi_points" | "final_points">> = {
  round_32: "round_32_points",
  round_16: "round_16_points",
  quarter: "quarter_points",
  semi: "semi_points",
  final_two: "final_points",
};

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

  const stagePoints = {
    round_32_points: 0,
    round_16_points: 0,
    quarter_points: 0,
    semi_points: 0,
    final_points: 0,
  };

  const actualKnockByStage = new Map<string, Set<string>>();
  for (const k of actual.knockout) {
    if (!actualKnockByStage.has(k.stage)) actualKnockByStage.set(k.stage, new Set());
    actualKnockByStage.get(k.stage)!.add(k.team_id);
  }
  const predKnockByStage = new Map<string, Set<string>>();
  for (const k of pred.knockout) {
    if (!predKnockByStage.has(k.stage)) predKnockByStage.set(k.stage, new Set());
    predKnockByStage.get(k.stage)!.add(k.team_id);
  }

  for (const st of KNOCKOUT_STAGES) {
    const predSet = predKnockByStage.get(st.key) ?? new Set();
    const actualSet = actualKnockByStage.get(st.key) ?? new Set();
    const col = STAGE_TO_COLUMN[st.key];
    for (const teamId of predSet) {
      if (actualSet.has(teamId)) {
        stagePoints[col] += st.pointsPerTeam;
        const t = teamById.get(teamId);
        logs.push({
          category: st.label,
          description: `Rätt lag i ${st.label}: ${t?.name ?? teamId}`,
          points: st.pointsPerTeam,
        });
      }
    }
  }

  let medal_points = 0;
  const actualMedalTeam = new Map(actual.medals.map((m) => [m.medal, m.team_id]));
  for (const pm of pred.medals) {
    const at = actualMedalTeam.get(pm.medal);
    if (at && at === pm.team_id) {
      medal_points += 10;
      const t = teamById.get(pm.team_id);
      const label = pm.medal === "gold" ? "Guld" : pm.medal === "silver" ? "Silver" : "Brons";
      logs.push({
        category: "Medalj",
        description: `Rätt ${label}: ${t?.name ?? pm.team_id}`,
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
    group_position_points +
    stagePoints.round_32_points +
    stagePoints.round_16_points +
    stagePoints.quarter_points +
    stagePoints.semi_points +
    stagePoints.final_points +
    medal_points +
    bonus_points;

  let tie_breaker_difference: number | null = null;
  const ag = actual.bonus.top_scorer_goals;
  const pg = pred.bonus.top_scorer_goals;
  if (ag != null && pg != null && Number.isFinite(ag) && Number.isFinite(pg)) {
    tie_breaker_difference = Math.abs(Number(pg) - Number(ag));
  }

  return {
    group_position_points,
    ...stagePoints,
    medal_points,
    bonus_points,
    total_points,
    tie_breaker_difference,
    logs,
  };
}

export const GROUP_LETTERS = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L"] as const;
export type GroupLetter = (typeof GROUP_LETTERS)[number];
