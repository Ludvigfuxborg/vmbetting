import type { Draft } from "@/tippa/draft";

export function BonusStep({ draft, setDraft }: { draft: Draft; setDraft: (d: Draft) => void }) {
  return (
    <div className="card" style={{ padding: 12, display: "grid", gap: 12 }}>
      <div className="field">
        <label style={{ fontWeight: 900 }}>Vem gör Sveriges första mål i VM 2026?</label>
        <input
          className="input"
          value={draft.bonus.swedenFirstScorer}
          onChange={(e) => setDraft({ ...draft, bonus: { ...draft.bonus, swedenFirstScorer: e.target.value } })}
        />
        <div className="muted" style={{ fontSize: 13 }}>
          5 poäng vid exakt rätt svar (text, case-insensitive).
        </div>
      </div>

      <div className="field">
        <label style={{ fontWeight: 900 }}>Vem vinner skytteligan i VM 2026?</label>
        <input
          className="input"
          value={draft.bonus.topScorer}
          onChange={(e) => setDraft({ ...draft, bonus: { ...draft.bonus, topScorer: e.target.value } })}
        />
        <div className="muted" style={{ fontSize: 13 }}>
          5 poäng vid exakt rätt svar (text, case-insensitive).
        </div>
      </div>

      <div className="field">
        <label style={{ fontWeight: 900 }}>Hur många mål gör skytteligavinnaren? (utslagsfråga)</label>
          <input
            className="input"
            inputMode="numeric"
            value={draft.bonus.topScorerGoals ?? ""}
            onChange={(e) => {
              const v = e.target.value.trim();
              if (!v) setDraft({ ...draft, bonus: { ...draft.bonus, topScorerGoals: null } });
              else {
                const n = Number(v);
                if (!Number.isFinite(n)) return;
                setDraft({ ...draft, bonus: { ...draft.bonus, topScorerGoals: Math.max(0, Math.floor(n)) } });
              }
            }}
          />
        <div className="muted" style={{ fontSize: 13 }}>
          Används bara vid lika totalpoäng (närmast vinner).
        </div>
      </div>
    </div>
  );
}
