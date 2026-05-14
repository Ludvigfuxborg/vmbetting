import { GROUP_LETTERS, KNOCKOUT_STAGES } from "@/lib/scoring";
import type { Draft } from "@/tippa/draft";
import type { Match, Team } from "@/hooks/useTeamsMatches";

export function ReviewStep({
  draft,
  matches,
  teamById,
}: {
  draft: Draft;
  matches: Match[];
  teamById: Map<string, Team>;
}) {
  const gs = GROUP_LETTERS.map((g) => {
    const order = (draft.groupSlots[g] ?? []) as string[];
    return (
      <div key={g} style={{ marginBottom: 10 }}>
        <div style={{ fontWeight: 900, marginBottom: 6 }}>Grupp {g}</div>
        <ol style={{ margin: 0, paddingLeft: 18 }}>
          {order.map((tid, idx) => {
            const t = teamById.get(tid);
            return (
              <li key={`${g}-${idx}`}>
                {idx + 1}. {t?.flag} {t?.name}
              </li>
            );
          })}
        </ol>
      </div>
    );
  });

  const ms = matches
    .slice()
    .sort((a, b) => a.round - b.round || a.match_order - b.match_order)
    .map((m) => {
      const h = teamById.get(m.home_team_id);
      const a = teamById.get(m.away_team_id);
      return (
        <div key={m.id} className="muted" style={{ fontSize: 13, marginBottom: 6 }}>
          Omg {m.round} #{m.match_order}: {h?.flag} {h?.name} vs {a?.flag} {a?.name} — <b>{draft.matches[m.id]}</b>
        </div>
      );
    });

  const ko = KNOCKOUT_STAGES.map((s) => (
    <div key={s.key} style={{ marginBottom: 8 }}>
      <div style={{ fontWeight: 900 }}>{s.label}</div>
      <div className="muted" style={{ fontSize: 13 }}>
        {(draft.knockout[s.key] ?? [])
          .map((id) => teamById.get(id)?.name ?? id)
          .join(", ")}
      </div>
    </div>
  ));

  const medalLabel = (k: string) => (k === "gold" ? "Guld" : k === "silver" ? "Silver" : "Brons");

  return (
    <div style={{ display: "grid", gap: 12 }}>
      <div className="card" style={{ padding: 12 }}>
        <div style={{ fontWeight: 950, marginBottom: 6 }}>Namn</div>
        <div>{draft.fullName.trim() || "—"}</div>
      </div>

      <div className="card" style={{ padding: 12 }}>
        <div style={{ fontWeight: 950, marginBottom: 8 }}>Gruppositioner</div>
        {gs}
      </div>

      <div className="card" style={{ padding: 12 }}>
        <div style={{ fontWeight: 950, marginBottom: 8 }}>Gruppmatcher</div>
        <div style={{ maxHeight: 260, overflow: "auto" }}>{ms}</div>
      </div>

      <div className="card" style={{ padding: 12 }}>
        <div style={{ fontWeight: 950, marginBottom: 8 }}>Slutspel</div>
        {ko}
      </div>

      <div className="card" style={{ padding: 12 }}>
        <div style={{ fontWeight: 950, marginBottom: 8 }}>Medaljer</div>
        {(["gold", "silver", "bronze"] as const).map((k) => {
          const id = draft.medals[k];
          const t = id ? teamById.get(id) : null;
          return (
            <div key={k} className="muted" style={{ fontSize: 13, marginBottom: 6 }}>
              <b style={{ color: "var(--text)" }}>{medalLabel(k)}:</b> {t ? `${t.flag} ${t.name}` : "—"}
            </div>
          );
        })}
      </div>

      <div className="card" style={{ padding: 12 }}>
        <div style={{ fontWeight: 950, marginBottom: 8 }}>Bonus</div>
        <div className="muted" style={{ fontSize: 13 }}>
          Sveriges första målskytt: <b style={{ color: "var(--text)" }}>{draft.bonus.swedenFirstScorer || "—"}</b>
        </div>
        <div className="muted" style={{ fontSize: 13 }}>
          Skytteligavinnare: <b style={{ color: "var(--text)" }}>{draft.bonus.topScorer || "—"}</b>
        </div>
        <div className="muted" style={{ fontSize: 13 }}>
          Skytteligamål (utslags): <b style={{ color: "var(--text)" }}>{draft.bonus.topScorerGoals ?? "—"}</b>
        </div>
      </div>
    </div>
  );
}
