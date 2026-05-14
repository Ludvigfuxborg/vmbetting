import type { Match, Team } from "@/hooks/useTeamsMatches";

export function MatchRoundStep({
  title,
  round,
  matches,
  teamById,
  picks,
  setPick,
}: {
  title: string;
  round: 1 | 2 | 3;
  matches: Match[];
  teamById: Map<string, Team>;
  picks: Record<string, "1" | "X" | "2" | "">;
  setPick: (matchId: string, v: "1" | "X" | "2") => void;
}) {
  const rows = matches.filter((m) => m.round === round).sort((a, b) => a.match_order - b.match_order);
  return (
    <div style={{ display: "grid", gap: 10 }}>
      <div className="pill">{title}</div>
      {rows.map((m) => {
        const h = teamById.get(m.home_team_id);
        const a = teamById.get(m.away_team_id);
        const cur = picks[m.id] ?? "";
        return (
          <div key={m.id} className="match-row">
            <div className="match-row-top">
              <div className="team-line" style={{ justifyContent: "flex-start" }}>
                <span style={{ fontSize: 18 }}>{h?.flag}</span>
                <span style={{ fontWeight: 800 }}>{h?.name}</span>
              </div>
              <div className="muted" style={{ fontWeight: 900 }}>
                vs
              </div>
              <div className="team-line" style={{ justifyContent: "flex-end" }}>
                <span style={{ fontWeight: 800, textAlign: "right" }}>{a?.name}</span>
                <span style={{ fontSize: 18 }}>{a?.flag}</span>
              </div>
            </div>
            <div className="pick-3">
              {(["1", "X", "2"] as const).map((v) => (
                <button key={v} type="button" data-on={cur === v ? "true" : "false"} onClick={() => setPick(m.id, v)}>
                  {v}
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function matchesRoundComplete(round: 1 | 2 | 3, matches: Match[], picks: Record<string, string>): boolean {
  const ids = matches.filter((m) => m.round === round).map((m) => m.id);
  return ids.every((id) => picks[id] === "1" || picks[id] === "X" || picks[id] === "2");
}
