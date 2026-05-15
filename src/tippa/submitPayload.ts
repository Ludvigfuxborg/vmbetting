import { deriveKnockoutByStage, deriveMedals, getMatchesForStage } from "@/lib/bracket";
import { GROUP_LETTERS } from "@/lib/scoring";
import type { Draft } from "@/tippa/draft";

export function buildSubmitPayload(draft: Draft) {
  const groupStandings: Record<string, string[]> = Object.fromEntries(
    GROUP_LETTERS.map((g) => [g, (draft.groupSlots[g] ?? []).filter(Boolean) as string[]])
  );

  const knockout = deriveKnockoutByStage(draft.groupSlots, draft.thirdPlaceSelected, draft.bracketWinners);
  const medals = deriveMedals(draft.bracketWinners, draft.bronzeTeamId);
  if (!medals) throw new Error("Medaljer saknas");

  const bracketMatches: {
    stage: string;
    matchIndex: number;
    homeTeamId: string;
    awayTeamId: string;
    winnerTeamId: string;
  }[] = [];

  const stages = ["r32", "r16", "qf", "sf", "final"] as const;
  for (const stage of stages) {
    const matches = getMatchesForStage(stage, draft.groupSlots, draft.thirdPlaceSelected, draft.bracketWinners);
    const winners =
      stage === "final"
        ? [draft.bracketWinners.final]
        : draft.bracketWinners[stage];
    matches.forEach((m, i) => {
      const w = winners[i];
      if (!w) return;
      bracketMatches.push({
        stage,
        matchIndex: m.index,
        homeTeamId: m.homeTeamId,
        awayTeamId: m.awayTeamId,
        winnerTeamId: w,
      });
    });
  }

  return {
    fullName: draft.fullName.trim(),
    groupStandings,
    thirdPlaceTeams: draft.thirdPlaceSelected,
    bracketMatches,
    knockout,
    medals,
    bonus: {
      swedenFirstScorer: draft.bonus.swedenFirstScorer,
      topScorer: draft.bonus.topScorer,
      topScorerGoals: draft.bonus.topScorerGoals,
    },
  };
}
