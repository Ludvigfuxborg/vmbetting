import { buildNextRound } from "@/lib/bracket";
import type { Team } from "@/hooks/useTeams";
import type { BracketWinners } from "@/tippa/draft";
import { SectionHeading } from "./SectionHeading";
import { TeamPill } from "./TeamPill";

export function MedalSelector({
  bracketWinners,
  bronzeTeamId,
  setBronzeTeamId,
  teamById,
}: {
  bracketWinners: BracketWinners;
  bronzeTeamId: string | null;
  setBronzeTeamId: (id: string) => void;
  teamById: Map<string, Team>;
}) {
  const sf = bracketWinners.sf.filter(Boolean) as string[];
  const finalWinner = bracketWinners.final;
  const finalMatch = sf.length === 2 ? buildNextRound(sf)[0] : null;
  const gold = finalWinner;
  const silver =
    finalMatch && gold
      ? finalMatch.homeTeamId === gold
        ? finalMatch.awayTeamId
        : finalMatch.homeTeamId
      : null;

  const semiLosers = sf;

  return (
    <section>
      <SectionHeading
        title="MEDALJER"
        subtitle="Guld och silver följer finalen. Välj vilket semifinalförlorarlag som tar brons."
      />
      <div className="medal-summary">
        <div className="medal-row">
          <span className="medal-label">Guld</span>
          <span>{gold ? `${teamById.get(gold)?.flag ?? ""} ${teamById.get(gold)?.name ?? "—"}` : "—"}</span>
        </div>
        <div className="medal-row">
          <span className="medal-label">Silver</span>
          <span>{silver ? `${teamById.get(silver)?.flag ?? ""} ${teamById.get(silver)?.name ?? "—"}` : "—"}</span>
        </div>
        <div className="medal-row">
          <span className="medal-label">Brons</span>
          <span>{bronzeTeamId ? `${teamById.get(bronzeTeamId)?.flag ?? ""} ${teamById.get(bronzeTeamId)?.name ?? "—"}` : "—"}</span>
        </div>
      </div>
      {semiLosers.length === 2 && (
        <div className="bronze-pick">
          <p className="sim-section-sub">Välj bronsmedaljör (semifinalförlorare):</p>
          <div className="bronze-options">
            {semiLosers.map((id) => {
              const t = teamById.get(id);
              if (!t) return null;
              return (
                <TeamPill key={id} team={t} selected={bronzeTeamId === id} onClick={() => setBronzeTeamId(id)} />
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
