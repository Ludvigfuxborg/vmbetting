import type { BracketMatch } from "@/lib/bracket";
import type { Team } from "@/hooks/useTeams";

export function BracketMatchCard({
  matchNumber,
  match,
  winnerId,
  onPick,
  teamById,
}: {
  matchNumber: number;
  match: BracketMatch;
  winnerId: string | null;
  onPick: (teamId: string) => void;
  teamById: Map<string, Team>;
}) {
  const home = teamById.get(match.homeTeamId);
  const away = teamById.get(match.awayTeamId);
  if (!home || !away) return null;

  const pick = (id: string) => () => onPick(id);

  return (
    <article className="bracket-match">
      <div className="bracket-match-no">Match {matchNumber}</div>
      <div className="bracket-match-teams">
        <button
          type="button"
          className="bracket-team"
          data-winner={winnerId === home.id ? "true" : "false"}
          onClick={pick(home.id)}
        >
          <span className="bracket-team-flag">{home.flag}</span>
          <span className="bracket-team-name">{home.name}</span>
        </button>
        <span className="bracket-vs">vs</span>
        <button
          type="button"
          className="bracket-team"
          data-winner={winnerId === away.id ? "true" : "false"}
          onClick={pick(away.id)}
        >
          <span className="bracket-team-flag">{away.flag}</span>
          <span className="bracket-team-name">{away.name}</span>
        </button>
      </div>
    </article>
  );
}
