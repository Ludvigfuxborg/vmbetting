import { GROUP_LETTERS, type GroupLetter } from "@/lib/scoring";
import type { GroupSlots } from "@/tippa/draft";

/** One knockout match in the simulator */
export type BracketMatch = {
  index: number;
  homeTeamId: string;
  awayTeamId: string;
};

export type BracketStage = "r32" | "r16" | "qf" | "sf" | "final";

export const STAGE_LABELS: Record<BracketStage, string> = {
  r32: "16-DELSFINAL",
  r16: "ÅTTONDELSFINAL",
  qf: "KVARTSFINAL",
  sf: "SEMIFINAL",
  final: "FINAL",
};

export const STAGE_MATCH_COUNTS: Record<BracketStage, number> = {
  r32: 16,
  r16: 8,
  qf: 4,
  sf: 2,
  final: 1,
};

/**
 * Deterministic Round of 32 template (documented pairing logic).
 * Slots: 1A = winner group A, 2B = runner-up B, 3:N = Nth third-place team
 * (thirds ordered A→L among the 8 user-selected third-place teams).
 */
const R32_TEMPLATE: { home: string; away: string }[] = [
  { home: "1A", away: "2B" },
  { home: "1C", away: "2D" },
  { home: "1E", away: "2F" },
  { home: "1G", away: "2H" },
  { home: "1I", away: "2J" },
  { home: "1K", away: "2L" },
  { home: "1B", away: "2A" },
  { home: "1D", away: "2C" },
  { home: "2E", away: "3:0" },
  { home: "2G", away: "3:1" },
  { home: "2I", away: "3:2" },
  { home: "2K", away: "3:3" },
  { home: "2F", away: "3:4" },
  { home: "2H", away: "3:5" },
  { home: "2J", away: "3:6" },
  { home: "2L", away: "3:7" },
];

function resolveSlot(
  code: string,
  standings: Map<GroupLetter, { first: string; second: string; third: string }>,
  thirdOrdered: string[]
): string {
  if (code.startsWith("3:")) {
    const idx = Number(code.slice(2));
    const id = thirdOrdered[idx];
    if (!id) throw new Error(`Saknar tredjeplats för slot ${code}`);
    return id;
  }
  const pos = code[0] === "1" ? "first" : "second";
  const group = code.slice(1) as GroupLetter;
  const row = standings.get(group);
  if (!row) throw new Error(`Okänd grupp ${group}`);
  return row[pos];
}

export function getStandingsFromSlots(slots: GroupSlots): Map<GroupLetter, { first: string; second: string; third: string }> {
  const m = new Map<GroupLetter, { first: string; second: string; third: string }>();
  for (const g of GROUP_LETTERS) {
    const arr = slots[g] ?? [];
    if (!arr[0] || !arr[1] || !arr[2] || !arr[3]) continue;
    m.set(g, { first: arr[0], second: arr[1], third: arr[2] });
  }
  return m;
}

/** All 12 predicted third-place team ids (position 3 in each group). */
export function getAllThirdPlaceTeams(slots: GroupSlots): { group: GroupLetter; teamId: string }[] {
  return GROUP_LETTERS.map((g) => ({
    group: g,
    teamId: (slots[g] ?? [])[2],
  })).filter((x): x is { group: GroupLetter; teamId: string } => Boolean(x.teamId));
}

/** Order selected third-place teams A→L for bracket slots 3:0 … 3:7 */
export function orderSelectedThirds(selectedIds: string[], slots: GroupSlots): string[] {
  const all = getAllThirdPlaceTeams(slots);
  const selected = new Set(selectedIds);
  return all.filter((t) => selected.has(t.teamId)).map((t) => t.teamId);
}

export function buildRoundOf32(slots: GroupSlots, selectedThirdIds: string[]): BracketMatch[] {
  const standings = getStandingsFromSlots(slots);
  if (standings.size !== 12) throw new Error("Alla grupper måste vara rankade");
  if (selectedThirdIds.length !== 8) throw new Error("Välj exakt 8 grupptreor");
  const thirdOrdered = orderSelectedThirds(selectedThirdIds, slots);
  if (thirdOrdered.length !== 8) throw new Error("Ogiltiga grupptreor");

  return R32_TEMPLATE.map((pair, index) => ({
    index,
    homeTeamId: resolveSlot(pair.home, standings, thirdOrdered),
    awayTeamId: resolveSlot(pair.away, standings, thirdOrdered),
  }));
}

export function buildNextRound(prevWinners: string[]): BracketMatch[] {
  if (prevWinners.length % 2 !== 0) throw new Error("Udda antal vinnare");
  const matches: BracketMatch[] = [];
  for (let i = 0; i < prevWinners.length / 2; i++) {
    matches.push({
      index: i,
      homeTeamId: prevWinners[i * 2]!,
      awayTeamId: prevWinners[i * 2 + 1]!,
    });
  }
  return matches;
}

export function getMatchesForStage(
  stage: BracketStage,
  slots: GroupSlots,
  selectedThirdIds: string[],
  winners: { r32: (string | null)[]; r16: (string | null)[]; qf: (string | null)[]; sf: (string | null)[] }
): BracketMatch[] {
  switch (stage) {
    case "r32":
      return buildRoundOf32(slots, selectedThirdIds);
    case "r16": {
      const w = winners.r32.filter(Boolean) as string[];
      if (w.length !== 16) return [];
      return buildNextRound(w);
    }
    case "qf": {
      const w = winners.r16.filter(Boolean) as string[];
      if (w.length !== 8) return [];
      return buildNextRound(w);
    }
    case "sf": {
      const w = winners.qf.filter(Boolean) as string[];
      if (w.length !== 4) return [];
      return buildNextRound(w);
    }
    case "final": {
      const w = winners.sf.filter(Boolean) as string[];
      if (w.length !== 2) return [];
      return [{ index: 0, homeTeamId: w[0]!, awayTeamId: w[1]! }];
    }
  }
}

/** Teams that reach each knockout stage (for scoring + submit). */
export function deriveKnockoutByStage(
  slots: GroupSlots,
  selectedThirdIds: string[],
  winners: { r32: (string | null)[]; r16: (string | null)[]; qf: (string | null)[]; sf: (string | null)[]; final: string | null }
): Record<string, string[]> {
  const r32Matches = buildRoundOf32(slots, selectedThirdIds);
  const r32Teams = new Set<string>();
  for (const m of r32Matches) {
    r32Teams.add(m.homeTeamId);
    r32Teams.add(m.awayTeamId);
  }
  const r16 = winners.r32.filter(Boolean) as string[];
  const qf = winners.r16.filter(Boolean) as string[];
  const semi = winners.qf.filter(Boolean) as string[];
  const finalTwo = winners.sf.filter(Boolean) as string[];
  return {
    round_32: [...r32Teams],
    round_16: r16,
    quarter: qf,
    semi,
    final_two: finalTwo,
  };
}

export function deriveMedals(
  winners: { sf: (string | null)[]; final: string | null },
  bronzeTeamId: string | null
): { gold: string; silver: string; bronze: string } | null {
  const sf = winners.sf.filter(Boolean) as string[];
  const finalWinner = winners.final;
  if (!finalWinner || sf.length !== 2) return null;
  const finalMatch = buildNextRound(sf);
  const fm = finalMatch[0];
  if (!fm) return null;
  const silver = fm.homeTeamId === finalWinner ? fm.awayTeamId : fm.homeTeamId;
  if (!bronzeTeamId || !sf.includes(bronzeTeamId)) return null;
  return { gold: finalWinner, silver, bronze: bronzeTeamId };
}

export function allWinnersPicked(stage: BracketStage, winners: (string | null)[]): boolean {
  return winners.length === STAGE_MATCH_COUNTS[stage] && winners.every(Boolean);
}
