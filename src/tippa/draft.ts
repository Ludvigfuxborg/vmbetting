import type { BracketStage } from "@/lib/bracket";
import { STAGE_MATCH_COUNTS } from "@/lib/bracket";
import type { GroupLetter } from "@/lib/scoring";
import { GROUP_LETTERS } from "@/lib/scoring";

export type GroupSlots = Record<GroupLetter, (string | null)[]>;

export type BracketWinners = {
  r32: (string | null)[];
  r16: (string | null)[];
  qf: (string | null)[];
  sf: (string | null)[];
  final: string | null;
};

export type Draft = {
  fullName: string;
  groupSlots: GroupSlots;
  thirdPlaceSelected: string[];
  bracketWinners: BracketWinners;
  bronzeTeamId: string | null;
  bonus: { swedenFirstScorer: string; topScorer: string; topScorerGoals: number | null };
};

export function emptyGroupSlots(): GroupSlots {
  const o = {} as GroupSlots;
  for (const g of GROUP_LETTERS) o[g] = [null, null, null, null];
  return o;
}

export function emptyBracketWinners(): BracketWinners {
  return {
    r32: Array(STAGE_MATCH_COUNTS.r32).fill(null),
    r16: Array(STAGE_MATCH_COUNTS.r16).fill(null),
    qf: Array(STAGE_MATCH_COUNTS.qf).fill(null),
    sf: Array(STAGE_MATCH_COUNTS.sf).fill(null),
    final: null,
  };
}

export function groupsComplete(slots: GroupSlots): boolean {
  return GROUP_LETTERS.every((g) => (slots[g] ?? []).every(Boolean));
}

export function thirdPlaceComplete(selected: string[]): boolean {
  return selected.length === 8 && new Set(selected).size === 8;
}

export function emptyDraft(): Draft {
  return {
    fullName: "",
    groupSlots: emptyGroupSlots(),
    thirdPlaceSelected: [],
    bracketWinners: emptyBracketWinners(),
    bronzeTeamId: null,
    bonus: { swedenFirstScorer: "", topScorer: "", topScorerGoals: null },
  };
}

const LS_KEY = "vm2026_tip_draft_v2";

export function loadDraft(): { draft: Draft; step: number } | null {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return null;
    const j = JSON.parse(raw) as { draft: Draft; step: number };
    if (!j?.draft) return null;
    return { draft: migrateDraft(j.draft), step: Math.min(10, Math.max(1, Number(j.step) || 1)) };
  } catch {
    return null;
  }
}

function migrateDraft(d: Partial<Draft>): Draft {
  const base = emptyDraft();
  return {
    fullName: d.fullName ?? "",
    groupSlots: d.groupSlots ?? base.groupSlots,
    thirdPlaceSelected: d.thirdPlaceSelected ?? [],
    bracketWinners: d.bracketWinners ?? base.bracketWinners,
    bronzeTeamId: d.bronzeTeamId ?? null,
    bonus: d.bonus ?? base.bonus,
  };
}

export function saveDraft(draft: Draft, step: number) {
  localStorage.setItem(LS_KEY, JSON.stringify({ draft, step }));
}

export function clearDraft() {
  localStorage.removeItem(LS_KEY);
}

/** Set winner for one match; clears later matches in same round and all later rounds. */
export function setBracketWinner(
  winners: BracketWinners,
  stage: BracketStage,
  matchIndex: number,
  teamId: string
): BracketWinners {
  const next: BracketWinners = {
    r32: [...winners.r32],
    r16: [...winners.r16],
    qf: [...winners.qf],
    sf: [...winners.sf],
    final: winners.final,
  };
  if (stage === "final") {
    return { ...next, final: teamId };
  }
  const arr = [...next[stage]];
  for (let i = matchIndex; i < arr.length; i++) {
    arr[i] = i === matchIndex ? teamId : null;
  }
  next[stage] = arr;
  return resetBracketFrom(stage, next);
}

export function resetBracketFrom(stage: BracketStage, winners: BracketWinners): BracketWinners {
  const next = { ...winners, r32: [...winners.r32], r16: [...winners.r16], qf: [...winners.qf], sf: [...winners.sf] };
  if (stage === "r32") {
    next.r16 = emptyBracketWinners().r16;
    next.qf = emptyBracketWinners().qf;
    next.sf = emptyBracketWinners().sf;
    next.final = null;
  } else if (stage === "r16") {
    next.qf = emptyBracketWinners().qf;
    next.sf = emptyBracketWinners().sf;
    next.final = null;
  } else if (stage === "qf") {
    next.sf = emptyBracketWinners().sf;
    next.final = null;
  } else if (stage === "sf") {
    next.final = null;
  }
  return next;
}
