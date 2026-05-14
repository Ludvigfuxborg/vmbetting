import { GROUP_LETTERS, type KnockoutStageKey } from "@/lib/scoring";
import type { Draft } from "@/tippa/draft";

export function buildSubmitPayload(draft: Draft, matchIds: string[]) {
  const groupStandings: Record<string, string[]> = Object.fromEntries(
    GROUP_LETTERS.map((g) => [g, (draft.groupSlots[g] ?? []).filter(Boolean) as string[]])
  );
  const matchPredictions: Record<string, "1" | "X" | "2"> = {};
  for (const id of matchIds) {
    const p = draft.matches[id];
    if (p === "1" || p === "X" || p === "2") matchPredictions[id] = p;
  }
  const knockout: Record<KnockoutStageKey, string[]> = {} as Record<KnockoutStageKey, string[]>;
  for (const k of Object.keys(draft.knockout) as KnockoutStageKey[]) knockout[k] = draft.knockout[k] ?? [];
  return {
    fullName: draft.fullName.trim(),
    groupStandings,
    matchPredictions,
    knockout,
    medals: {
      gold: draft.medals.gold!,
      silver: draft.medals.silver!,
      bronze: draft.medals.bronze!,
    },
    bonus: {
      swedenFirstScorer: draft.bonus.swedenFirstScorer,
      topScorer: draft.bonus.topScorer,
      topScorerGoals: draft.bonus.topScorerGoals,
    },
  };
}
