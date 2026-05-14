import { useMemo, useState } from "react";
import { KNOCKOUT_STAGES, type KnockoutStageKey } from "@/lib/scoring";
import type { Team } from "@/hooks/useTeamsMatches";

export function knockoutValid(knockout: Record<KnockoutStageKey, string[]>, medals: { gold?: string; silver?: string; bronze?: string }) {
  for (const s of KNOCKOUT_STAGES) {
    const arr = knockout[s.key] ?? [];
    if (arr.length !== s.count) return false;
    if (new Set(arr).size !== s.count) return false;
  }
  const { gold, silver, bronze } = medals;
  if (!gold || !silver || !bronze) return false;
  if (gold === silver || gold === bronze || silver === bronze) return false;
  return true;
}

export function KnockoutStep({
  teams,
  knockout,
  setKnockout,
  medals,
  setMedals,
}: {
  teams: Team[];
  knockout: Record<KnockoutStageKey, string[]>;
  setKnockout: (next: Record<KnockoutStageKey, string[]>) => void;
  medals: { gold?: string; silver?: string; bronze?: string };
  setMedals: (next: { gold?: string; silver?: string; bronze?: string }) => void;
}) {
  const [q, setQ] = useState("");
  const [activeStage, setActiveStage] = useState<KnockoutStageKey>("round_32");

  const filtered = useMemo(() => {
    const qq = q.trim().toLowerCase();
    const base = [...teams].sort((a, b) => a.name.localeCompare(b.name, "sv"));
    if (!qq) return base;
    return base.filter((t) => t.name.toLowerCase().includes(qq));
  }, [teams, q]);

  const toggle = (stage: KnockoutStageKey, id: string) => {
    const meta = KNOCKOUT_STAGES.find((s) => s.key === stage)!;
    const cur = [...(knockout[stage] ?? [])];
    const idx = cur.indexOf(id);
    if (idx >= 0) {
      cur.splice(idx, 1);
    } else {
      if (cur.length >= meta.count) return;
      cur.push(id);
    }
    setKnockout({ ...knockout, [stage]: cur });
  };

  const setMedal = (k: "gold" | "silver" | "bronze", id: string) => {
    const next = { ...medals };
    for (const key of ["gold", "silver", "bronze"] as const) {
      if (key !== k && next[key] === id) next[key] = undefined;
    }
    next[k] = id;
    setMedals(next);
  };

  const stage = KNOCKOUT_STAGES.find((s) => s.key === activeStage)!;

  return (
    <div style={{ display: "grid", gap: 12 }}>
      <div className="field">
        <label className="muted" style={{ fontWeight: 800 }}>
          Sök lag
        </label>
        <input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Skriv för att filtrera…" />
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {KNOCKOUT_STAGES.map((s) => (
          <button
            key={s.key}
            type="button"
            className="btn btn-secondary"
            style={{ padding: "10px 12px", borderColor: activeStage === s.key ? "var(--brand)" : undefined }}
            onClick={() => setActiveStage(s.key)}
          >
            {s.label}{" "}
            <span className="muted" style={{ fontWeight: 900 }}>
              ({(knockout[s.key] ?? []).length}/{s.count})
            </span>
          </button>
        ))}
      </div>

      <div className="card" style={{ padding: 12 }}>
        <div style={{ fontWeight: 950, marginBottom: 8 }}>{stage.label}</div>
        <div className="muted" style={{ fontSize: 13, marginBottom: 10 }}>
          Välj exakt {stage.count} lag. Tryck för att lägga till/ta bort.
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 8 }}>
          {filtered.map((t) => {
            const on = (knockout[activeStage] ?? []).includes(t.id);
            return (
              <button
                key={t.id}
                type="button"
                className="pool-item"
                data-selected={on ? "true" : "false"}
                onClick={() => toggle(activeStage, t.id)}
                style={{ textAlign: "left", cursor: "pointer" }}
              >
                <span style={{ fontSize: 18 }}>{t.flag}</span>
                <span style={{ fontWeight: 800 }}>{t.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="card" style={{ padding: 12 }}>
        <div style={{ fontWeight: 950, marginBottom: 8 }}>Medaljer</div>
        <div className="muted" style={{ fontSize: 13, marginBottom: 10 }}>
          Välj unika lag för guld, silver och brons.
        </div>
        {(["gold", "silver", "bronze"] as const).map((mk) => {
          const label = mk === "gold" ? "Guld" : mk === "silver" ? "Silver" : "Brons";
          const cur = medals[mk];
          const curTeam = cur ? teams.find((x) => x.id === cur) : null;
          return (
            <div key={mk} style={{ marginBottom: 12 }}>
              <div style={{ fontWeight: 850, marginBottom: 8 }}>{label}</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {teams
                  .slice()
                  .sort((a, b) => a.name.localeCompare(b.name, "sv"))
                  .map((t) => {
                    const on = cur === t.id;
                    return (
                      <button
                        key={`${mk}-${t.id}`}
                        type="button"
                        className="pool-item"
                        data-selected={on ? "true" : "false"}
                        onClick={() => setMedal(mk, t.id)}
                        style={{ padding: "8px 10px", cursor: "pointer" }}
                      >
                        <span style={{ fontSize: 16 }}>{t.flag}</span>
                        <span style={{ fontWeight: 800 }}>{t.name}</span>
                      </button>
                    );
                  })}
              </div>
              <div className="muted" style={{ marginTop: 6, fontSize: 13 }}>
                Valt: {curTeam ? `${curTeam.flag} ${curTeam.name}` : "—"}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
