import type { BracketMatch, BracketStage } from "@/lib/bracket";
import { STAGE_LABELS } from "@/lib/bracket";
import type { Team } from "@/hooks/useTeams";
import { SectionHeading } from "./SectionHeading";
import { BracketMatchCard } from "./BracketMatchCard";

export function BracketRound({
  stage,
  matches,
  winners,
  onPick,
  teamById,
}: {
  stage: BracketStage;
  matches: BracketMatch[];
  winners: (string | null)[];
  onPick: (matchIndex: number, teamId: string) => void;
  teamById: Map<string, Team>;
}) {
  const subtitle =
    stage === "r32"
      ? "Välj vinnare i varje match. Slutspelsträdet byggs automatiskt utifrån dina grupptips."
      : "Välj vinnare i varje match.";

  return (
    <section>
      <SectionHeading title={STAGE_LABELS[stage]} subtitle={subtitle} />
      <div className="bracket-grid">
        {matches.map((m, i) => (
          <BracketMatchCard
            key={`${stage}-${m.index}`}
            matchNumber={i + 1}
            match={m}
            winnerId={winners[i] ?? null}
            onPick={(teamId) => onPick(m.index, teamId)}
            teamById={teamById}
          />
        ))}
      </div>
    </section>
  );
}
