import type { GroupLetter, KnockoutStageKey } from "@/lib/scoring";
import { GROUP_LETTERS, KNOCKOUT_STAGES } from "@/lib/scoring";

export type GroupSlots = Record<GroupLetter, (string | null)[]>;

export type Draft = {
  fullName: string;
  groupSlots: GroupSlots;
  matches: Record<string, "1" | "X" | "2" | "">;
  knockout: Record<KnockoutStageKey, string[]>;
  medals: { gold?: string; silver?: string; bronze?: string };
  bonus: { swedenFirstScorer: string; topScorer: string; topScorerGoals: number | null };
};

export function emptyGroupSlots(): GroupSlots {
  const o = {} as GroupSlots;
  for (const g of GROUP_LETTERS) o[g] = [null, null, null, null];
  return o;
}

export function groupsComplete(slots: GroupSlots): boolean {
  return GROUP_LETTERS.every((g) => (slots[g] ?? []).every(Boolean));
}

export function emptyDraft(): Draft {
  const knockout = {} as Draft["knockout"];
  for (const s of KNOCKOUT_STAGES) knockout[s.key] = [];
  return {
    fullName: "",
    groupSlots: emptyGroupSlots(),
    matches: {},
    knockout,
    medals: {},
    bonus: { swedenFirstScorer: "", topScorer: "", topScorerGoals: null },
  };
}

const LS_KEY = "vm2026_tip_draft_v1";

export function loadDraft(): { draft: Draft; step: number } | null {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return null;
    const j = JSON.parse(raw) as { draft: Draft; step: number };
    if (!j?.draft) return null;
    return { draft: j.draft, step: Math.min(8, Math.max(1, Number(j.step) || 1)) };
  } catch {
    return null;
  }
}

export function saveDraft(draft: Draft, step: number) {
  localStorage.setItem(LS_KEY, JSON.stringify({ draft, step }));
}

export function clearDraft() {
  localStorage.removeItem(LS_KEY);
}
