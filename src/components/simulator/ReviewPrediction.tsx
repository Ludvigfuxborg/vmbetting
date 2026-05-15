import { deriveMedals, getMatchesForStage, STAGE_LABELS, type BracketStage } from "@/lib/bracket";
import { GROUP_LETTERS } from "@/lib/scoring";
import type { Team } from "@/hooks/useTeams";
import type { Draft } from "@/tippa/draft";
import { SectionHeading } from "./SectionHeading";

const REVIEW_STAGES: BracketStage[] = ["r32", "r16", "qf", "sf", "final"];

export function ReviewPrediction({ draft, teamById }: { draft: Draft; teamById: Map<string, Team> }) {
  const medals = deriveMedals(draft.bracketWinners, draft.bronzeTeamId);

  return (
    <section className="review-block">
      <SectionHeading title="GRANSKA TIPS" subtitle="Kontrollera allt innan du skickar in." />

      <div className="review-card">
        <h3 className="review-h3">Namn</h3>
        <p>{draft.fullName.trim()}</p>
      </div>

      <div className="review-card">
        <h3 className="review-h3">Gruppositioner</h3>
        {GROUP_LETTERS.map((g) => (
          <div className="review-group" key={g}>
            <strong>Grupp {g}</strong>
            <ol>
              {(draft.groupSlots[g] ?? []).map((tid, i) => {
                const t = tid ? teamById.get(tid) : null;
                return (
                  <li key={i}>
                    {i + 1}. {t ? `${t.flag} ${t.name}` : "—"}
                  </li>
                );
              })}
            </ol>
          </div>
        ))}
      </div>

      <div className="review-card">
        <h3 className="review-h3">Bästa grupptreor (8)</h3>
        <ul className="review-list">
          {draft.thirdPlaceSelected.map((id) => {
            const t = teamById.get(id);
            return <li key={id}>{t ? `${t.flag} ${t.name}` : id}</li>;
          })}
        </ul>
      </div>

      {REVIEW_STAGES.map((stage) => {
        const matches = getMatchesForStage(stage, draft.groupSlots, draft.thirdPlaceSelected, draft.bracketWinners);
        const winners = stage === "final" ? [draft.bracketWinners.final] : draft.bracketWinners[stage];
        return (
          <div key={stage} className="review-card">
            <h3 className="review-h3">{STAGE_LABELS[stage]}</h3>
            <ul className="review-list">
              {matches.map((m, i) => {
                const h = teamById.get(m.homeTeamId);
                const a = teamById.get(m.awayTeamId);
                const w = winners[i];
                const wt = w ? teamById.get(w) : null;
                return (
                  <li key={m.index}>
                    {h?.flag} {h?.name} vs {a?.flag} {a?.name} → <b>{wt ? `${wt.flag} ${wt.name}` : "—"}</b>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}

      <div className="review-card">
        <h3 className="review-h3">Medaljer</h3>
        <p>Guld: {medals ? `${teamById.get(medals.gold)?.flag} ${teamById.get(medals.gold)?.name}` : "—"}</p>
        <p>Silver: {medals ? `${teamById.get(medals.silver)?.flag} ${teamById.get(medals.silver)?.name}` : "—"}</p>
        <p>Brons: {medals ? `${teamById.get(medals.bronze)?.flag} ${teamById.get(medals.bronze)?.name}` : "—"}</p>
      </div>

      <div className="review-card">
        <h3 className="review-h3">Bonus</h3>
        <p>Sveriges första målskytt: {draft.bonus.swedenFirstScorer || "—"}</p>
        <p>Skytteligavinnare: {draft.bonus.topScorer || "—"}</p>
        <p>Skytteligamål (utslag): {draft.bonus.topScorerGoals ?? "—"}</p>
      </div>
    </section>
  );
}
