import { useEffect, useMemo, useState } from "react";
import { getAllThirdPlaceTeams } from "@/lib/bracket";
import { KNOCKOUT_STAGES, type KnockoutStageKey } from "@/lib/scoring";
import type { GroupLetter } from "@/lib/scoring";
import { getAdminToken } from "@/lib/adminSession";
import { invokeFunction } from "@/lib/edge";
import type { Team } from "@/hooks/useTeams";
import { GroupStageSimulator } from "@/components/simulator/GroupStageSimulator";
import { SectionHeading } from "@/components/simulator/SectionHeading";
import { TeamPill } from "@/components/simulator/TeamPill";
import { emptyGroupSlots, groupsComplete, type GroupSlots } from "@/tippa/draft";

function rowsToSlots(rows: { group_letter: string; team_id: string; actual_position: number }[]): GroupSlots {
  const s = emptyGroupSlots();
  for (const r of rows) {
    const g = r.group_letter as GroupLetter;
    const idx = r.actual_position - 1;
    if (idx >= 0 && idx < 4) s[g][idx] = r.team_id;
  }
  return s;
}

function slotsToRows(slots: GroupSlots) {
  return (Object.entries(slots) as [GroupLetter, (string | null)[]][]).flatMap(([group_letter, arr]) =>
    (arr.filter(Boolean) as string[]).map((team_id, i) => ({
      group_letter,
      team_id,
      actual_position: i + 1,
    }))
  );
}

function emptyKnockout(): Record<KnockoutStageKey, string[]> {
  const o = {} as Record<KnockoutStageKey, string[]>;
  for (const st of KNOCKOUT_STAGES) o[st.key] = [];
  return o;
}

function stageCount(key: KnockoutStageKey): number {
  return key === "round_32" ? 32 : key === "round_16" ? 16 : key === "quarter" ? 8 : key === "semi" ? 4 : 2;
}

export function AdminResultsPage() {
  const token = getAdminToken()!;
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [teams, setTeams] = useState<Team[]>([]);
  const [groupSlots, setGroupSlots] = useState<GroupSlots>(() => emptyGroupSlots());
  const [thirdSelected, setThirdSelected] = useState<string[]>([]);
  const [knockout, setKnockout] = useState<Record<KnockoutStageKey, string[]>>(() => emptyKnockout());
  const [medals, setMedals] = useState<{ gold?: string; silver?: string; bronze?: string }>({});
  const [bonus, setBonus] = useState({ sweden: "", top: "", goals: "" });

  const teamById = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      try {
        const res = await invokeFunction<{
          teams: Team[];
          actuals: {
            groupStandings: { group_letter: string; team_id: string; actual_position: number }[];
            thirdPlace: { team_id: string }[];
            knockout: { stage: string; team_id: string }[];
            medals: { medal: "gold" | "silver" | "bronze"; team_id: string }[];
            bonus: { sweden_first_scorer: string | null; top_scorer: string | null; top_scorer_goals: number | null } | null;
          };
        }>("admin-fetch", { scope: "all" }, token);
        if (!alive) return;
        setTeams(res.teams ?? []);
        setGroupSlots(rowsToSlots(res.actuals?.groupStandings ?? []));
        setThirdSelected((res.actuals?.thirdPlace ?? []).map((x) => x.team_id));
        const ko = emptyKnockout();
        for (const r of res.actuals?.knockout ?? []) {
          const k = r.stage as KnockoutStageKey;
          if (ko[k]) ko[k].push(r.team_id);
        }
        setKnockout(ko);
        const md: typeof medals = {};
        for (const r of res.actuals?.medals ?? []) md[r.medal] = r.team_id;
        setMedals(md);
        const b = res.actuals?.bonus;
        setBonus({
          sweden: b?.sweden_first_scorer ?? "",
          top: b?.top_scorer ?? "",
          goals: b?.top_scorer_goals == null ? "" : String(b.top_scorer_goals),
        });
      } catch (e) {
        setErr(e instanceof Error ? e.message : "Fel");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [token]);

  const thirds = useMemo(() => getAllThirdPlaceTeams(groupSlots), [groupSlots]);

  const canSave =
    groupsComplete(groupSlots) &&
    thirdSelected.length === 8 &&
    KNOCKOUT_STAGES.every((st) => knockout[st.key].length === stageCount(st.key)) &&
    medals.gold &&
    medals.silver &&
    medals.bronze;

  const save = async () => {
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      await invokeFunction(
        "admin-save-results",
        {
          actualGroupStandings: slotsToRows(groupSlots),
          actualThirdPlace: thirdSelected.map((team_id) => ({ team_id })),
          actualKnockout: KNOCKOUT_STAGES.flatMap((st) =>
            knockout[st.key].map((team_id) => ({ stage: st.key, team_id }))
          ),
          actualMedals: (["gold", "silver", "bronze"] as const).map((m) => ({
            medal: m,
            team_id: medals[m]!,
          })),
          actualBonus: {
            sweden_first_scorer: bonus.sweden.trim() || null,
            top_scorer: bonus.top.trim() || null,
            top_scorer_goals: bonus.goals.trim() ? Number(bonus.goals) : null,
          },
        },
        token
      );
      setMsg("Sparat.");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Fel");
    } finally {
      setBusy(false);
    }
  };

  const toggleKnockout = (stage: KnockoutStageKey, id: string) => {
    const max = stageCount(stage);
    const cur = [...knockout[stage]];
    const idx = cur.indexOf(id);
    if (idx >= 0) cur.splice(idx, 1);
    else if (cur.length < max) cur.push(id);
    setKnockout({ ...knockout, [stage]: cur });
  };

  return (
    <div className="admin-results">
      {loading && <p className="muted">Laddar…</p>}
      {err && <p className="sim-error">{err}</p>}
      {msg && <p className="muted">{msg}</p>}

      {!loading && teams.length > 0 && (
        <>
          <GroupStageSimulator teams={teams} slots={groupSlots} setSlots={setGroupSlots} />

          {groupsComplete(groupSlots) && (
            <section className="admin-block">
              <SectionHeading title="BÄSTA GRUPPTREOR (FAKTISKT)" subtitle="Välj de 8 grupptreor som gick vidare." />
              <p className="sim-counter">{thirdSelected.length}/8 valda</p>
              <div className="third-grid">
                {thirds.map(({ group, teamId }) => {
                  const t = teamById.get(teamId);
                  if (!t) return null;
                  const on = thirdSelected.includes(teamId);
                  return (
                    <button
                      key={teamId}
                      type="button"
                      className="third-card"
                      data-selected={on ? "true" : "false"}
                      onClick={() =>
                        setThirdSelected((cur) =>
                          cur.includes(teamId) ? cur.filter((x) => x !== teamId) : cur.length < 8 ? [...cur, teamId] : cur
                        )
                      }
                    >
                      <span className="third-card-group">Grupp {group}</span>
                      <TeamPill team={t} selected={on} />
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {KNOCKOUT_STAGES.map((st) => (
            <section key={st.key} className="admin-block">
              <SectionHeading title={st.label.toUpperCase()} subtitle={`Välj ${stageCount(st.key)} lag som nådde denna runda.`} />
              <p className="sim-counter">
                {knockout[st.key].length}/{stageCount(st.key)} valda
              </p>
              <div className="admin-team-grid">
                {teams
                  .slice()
                  .sort((a, b) => a.name.localeCompare(b.name, "sv"))
                  .map((t) => (
                    <TeamPill
                      key={`${st.key}-${t.id}`}
                      team={t}
                      selected={knockout[st.key].includes(t.id)}
                      onClick={() => toggleKnockout(st.key, t.id)}
                    />
                  ))}
              </div>
            </section>
          ))}

          <section className="admin-block">
            <SectionHeading title="MEDALJER" subtitle="Faktiska medaljörer." />
            {(["gold", "silver", "bronze"] as const).map((mk) => (
              <div key={mk} className="medal-pick-row">
                <span className="medal-label">{mk === "gold" ? "Guld" : mk === "silver" ? "Silver" : "Brons"}</span>
                <select
                  className="input"
                  value={medals[mk] ?? ""}
                  onChange={(e) => setMedals({ ...medals, [mk]: e.target.value || undefined })}
                >
                  <option value="">—</option>
                  {teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.flag} {t.name}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </section>

          <section className="admin-block bonus-card">
            <SectionHeading title="BONUS" />
            <label className="bonus-field">
              <span className="bonus-label">Sveriges första målskytt</span>
              <input className="input" value={bonus.sweden} onChange={(e) => setBonus({ ...bonus, sweden: e.target.value })} />
            </label>
            <label className="bonus-field">
              <span className="bonus-label">Skytteligavinnare</span>
              <input className="input" value={bonus.top} onChange={(e) => setBonus({ ...bonus, top: e.target.value })} />
            </label>
            <label className="bonus-field">
              <span className="bonus-label">Skytteligamål (utslag)</span>
              <input className="input" inputMode="numeric" value={bonus.goals} onChange={(e) => setBonus({ ...bonus, goals: e.target.value })} />
            </label>
          </section>

          <div className="sticky-bottom">
            <div className="container">
              <button type="button" className="btn btn-primary" disabled={!canSave || busy} onClick={() => void save()}>
                {busy ? "Sparar…" : "Spara faktiska resultat"}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
