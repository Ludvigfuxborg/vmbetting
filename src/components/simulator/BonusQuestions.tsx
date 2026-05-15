import type { Draft } from "@/tippa/draft";
import { SectionHeading } from "./SectionHeading";

export function BonusQuestions({ draft, setDraft }: { draft: Draft; setDraft: (d: Draft) => void }) {
  return (
    <section>
      <SectionHeading title="BONUSFRÅGOR" subtitle="Svara på bonusfrågorna innan du granskar ditt tips." />
      <div className="bonus-card">
        <label className="bonus-field">
          <span className="bonus-label">Vem gör Sveriges första mål i VM 2026?</span>
          <input
            className="input"
            value={draft.bonus.swedenFirstScorer}
            onChange={(e) => setDraft({ ...draft, bonus: { ...draft.bonus, swedenFirstScorer: e.target.value } })}
          />
          <span className="bonus-hint">5 poäng vid rätt svar.</span>
        </label>
        <label className="bonus-field">
          <span className="bonus-label">Vem vinner skytteligan i VM 2026?</span>
          <input
            className="input"
            value={draft.bonus.topScorer}
            onChange={(e) => setDraft({ ...draft, bonus: { ...draft.bonus, topScorer: e.target.value } })}
          />
          <span className="bonus-hint">5 poäng vid rätt svar.</span>
        </label>
        <label className="bonus-field">
          <span className="bonus-label">Hur många mål gör skytteligavinnaren? (utslagsfråga)</span>
          <input
            className="input"
            inputMode="numeric"
            value={draft.bonus.topScorerGoals ?? ""}
            onChange={(e) => {
              const v = e.target.value.trim();
              if (!v) setDraft({ ...draft, bonus: { ...draft.bonus, topScorerGoals: null } });
              else {
                const n = Number(v);
                if (Number.isFinite(n)) setDraft({ ...draft, bonus: { ...draft.bonus, topScorerGoals: Math.max(0, Math.floor(n)) } });
              }
            }}
          />
          <span className="bonus-hint">Används endast vid lika totalpoäng.</span>
        </label>
      </div>
    </section>
  );
}
