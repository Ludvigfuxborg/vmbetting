import { useEffect, useMemo, useState } from "react";
import { GROUP_LETTERS, KNOCKOUT_STAGES, type GroupLetter, type KnockoutStageKey } from "@/lib/scoring";
import { getAdminToken } from "@/lib/adminSession";
import { invokeFunction } from "@/lib/edge";
import type { Match, Team } from "@/hooks/useTeamsMatches";
import { emptyGroupSlots, groupsComplete, type GroupSlots } from "@/tippa/draft";
import { GroupStep } from "@/components/tippa/GroupStep";
import { MatchRoundStep, matchesRoundComplete } from "@/components/tippa/MatchRoundStep";
import { KnockoutStep, knockoutValid } from "@/components/tippa/KnockoutStep";

type ActualRowGS = { group_letter: string; team_id: string; actual_position: number };
type ActualRowMR = { match_id: string; actual_result: "1" | "X" | "2" };
type ActualRowKO = { stage: string; team_id: string };
type ActualRowMD = { medal: "gold" | "silver" | "bronze"; team_id: string };

function rowsToSlots(rows: ActualRowGS[]): GroupSlots {
  const s = emptyGroupSlots();
  for (const r of rows) {
    const g = r.group_letter as GroupLetter;
    const idx = r.actual_position - 1;
    if (idx >= 0 && idx < 4) s[g][idx] = r.team_id;
  }
  return s;
}

function emptyKnockout(): Record<KnockoutStageKey, string[]> {
  const o = {} as Record<KnockoutStageKey, string[]>;
  for (const st of KNOCKOUT_STAGES) o[st.key] = [];
  return o;
}

function rowsToKnockout(rows: ActualRowKO[]): Record<KnockoutStageKey, string[]> {
  const o = emptyKnockout();
  for (const r of rows) {
    if (!KNOCKOUT_STAGES.some((s) => s.key === r.stage)) continue;
    const k = r.stage as KnockoutStageKey;
    o[k].push(r.team_id);
  }
  return o;
}

export function AdminResultsPage() {
  const token = getAdminToken()!;
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [teams, setTeams] = useState<Team[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [groupSlots, setGroupSlots] = useState<GroupSlots>(() => emptyGroupSlots());
  const [matchPicks, setMatchPicks] = useState<Record<string, "1" | "X" | "2" | "">>({});
  const [knockout, setKnockout] = useState<Record<KnockoutStageKey, string[]>>(() => emptyKnockout());
  const [medals, setMedals] = useState<{ gold?: string; silver?: string; bronze?: string }>({});
  const [bonus, setBonus] = useState<{ sweden: string; top: string; goals: string }>({ sweden: "", top: "", goals: "" });

  const teamById = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      setErr(null);
      try {
        const res = await invokeFunction<{
          teams: Team[];
          matches: Match[];
          actuals: {
            groupStandings: ActualRowGS[];
            matchResults: ActualRowMR[];
            knockout: ActualRowKO[];
            medals: ActualRowMD[];
            bonus: { sweden_first_scorer: string | null; top_scorer: string | null; top_scorer_goals: number | null } | null;
          };
        }>("admin-fetch", { scope: "all" }, token);
        if (!alive) return;
        setTeams(res.teams ?? []);
        setMatches(res.matches ?? []);
        setGroupSlots(rowsToSlots(res.actuals?.groupStandings ?? []));
        const mp: Record<string, "1" | "X" | "2" | ""> = {};
        for (const m of res.matches ?? []) mp[m.id] = "";
        for (const r of res.actuals?.matchResults ?? []) mp[r.match_id] = r.actual_result;
        setMatchPicks(mp);
        setKnockout(rowsToKnockout(res.actuals?.knockout ?? []));
        const md: { gold?: string; silver?: string; bronze?: string } = {};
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

  const canSave = useMemo(() => {
    if (!matches.length) return false;
    if (!groupsComplete(groupSlots)) return false;
    if (!matchesRoundComplete(1, matches, matchPicks)) return false;
    if (!matchesRoundComplete(2, matches, matchPicks)) return false;
    if (!matchesRoundComplete(3, matches, matchPicks)) return false;
    if (!knockoutValid(knockout, medals)) return false;
    return true;
  }, [groupSlots, knockout, matchPicks, matches, medals]);

  const save = async () => {
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      const actualGroupStandings = GROUP_LETTERS.flatMap((g) =>
        (groupSlots[g] as string[]).map((team_id, idx) => ({
          group_letter: g,
          team_id,
          actual_position: idx + 1,
        }))
      );
      const actualMatchResults = Object.entries(matchPicks)
        .filter(([, v]) => v === "1" || v === "X" || v === "2")
        .map(([match_id, actual_result]) => ({ match_id, actual_result: actual_result as "1" | "X" | "2" }));
      const actualKnockout = KNOCKOUT_STAGES.flatMap((st) => (knockout[st.key] ?? []).map((team_id) => ({ stage: st.key, team_id })));
      const actualMedals = (["gold", "silver", "bronze"] as const).map((m) => ({ medal: m, team_id: medals[m]! }));
      const goalsTrim = bonus.goals.trim();
      const actualBonus = {
        sweden_first_scorer: bonus.sweden.trim() ? bonus.sweden.trim() : null,
        top_scorer: bonus.top.trim() ? bonus.top.trim() : null,
        top_scorer_goals: goalsTrim ? Number(goalsTrim) : null,
      };
      await invokeFunction(
        "admin-save-results",
        { actualGroupStandings, actualMatchResults, actualKnockout, actualMedals, actualBonus },
        token
      );
      setMsg("Sparat.");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Fel");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ display: "grid", gap: 14 }}>
      {loading && <p className="muted">Laddar…</p>}
      {err && <p style={{ color: "var(--danger)" }}>{err}</p>}
      {msg && <p className="muted">{msg}</p>}

      {!loading && !!teams.length && (
        <>
          <div className="card" style={{ padding: 12 }}>
            <h2 className="h2" style={{ marginTop: 0 }}>
              Faktiska grupptabeller
            </h2>
            <GroupStep teams={teams} slots={groupSlots} setSlots={setGroupSlots} />
          </div>

          <div className="card" style={{ padding: 12 }}>
            <h2 className="h2" style={{ marginTop: 0 }}>
              Faktiska gruppspelsmatcher
            </h2>
            <MatchRoundStep
              title="Omgång 1"
              round={1}
              matches={matches}
              teamById={teamById}
              picks={matchPicks}
              setPick={(id, v) => setMatchPicks((p) => ({ ...p, [id]: v }))}
            />
            <div style={{ height: 12 }} />
            <MatchRoundStep
              title="Omgång 2"
              round={2}
              matches={matches}
              teamById={teamById}
              picks={matchPicks}
              setPick={(id, v) => setMatchPicks((p) => ({ ...p, [id]: v }))}
            />
            <div style={{ height: 12 }} />
            <MatchRoundStep
              title="Omgång 3"
              round={3}
              matches={matches}
              teamById={teamById}
              picks={matchPicks}
              setPick={(id, v) => setMatchPicks((p) => ({ ...p, [id]: v }))}
            />
          </div>

          <div className="card" style={{ padding: 12 }}>
            <h2 className="h2" style={{ marginTop: 0 }}>
              Faktiska slutspelslag & medaljer
            </h2>
            <KnockoutStep teams={teams} knockout={knockout} setKnockout={setKnockout} medals={medals} setMedals={setMedals} />
          </div>

          <div className="card" style={{ padding: 12 }}>
            <h2 className="h2" style={{ marginTop: 0 }}>
              Faktiska bonusresultat
            </h2>
            <div className="field">
              <label style={{ fontWeight: 900 }}>Sveriges första målskytt</label>
              <input className="input" value={bonus.sweden} onChange={(e) => setBonus((b) => ({ ...b, sweden: e.target.value }))} />
            </div>
            <div className="field" style={{ marginTop: 10 }}>
              <label style={{ fontWeight: 900 }}>Skytteligavinnare</label>
              <input className="input" value={bonus.top} onChange={(e) => setBonus((b) => ({ ...b, top: e.target.value }))} />
            </div>
            <div className="field" style={{ marginTop: 10 }}>
              <label style={{ fontWeight: 900 }}>Skytteligamål (för utslag)</label>
              <input className="input" inputMode="numeric" value={bonus.goals} onChange={(e) => setBonus((b) => ({ ...b, goals: e.target.value }))} />
            </div>
          </div>

          <div className="sticky-bottom">
            <div className="container">
              <button type="button" className="btn btn-primary" disabled={!canSave || busy} onClick={() => void save()}>
                {busy ? "Sparar…" : "Spara faktiska resultat"}
              </button>
              {!canSave && <div className="muted" style={{ marginTop: 8, fontSize: 13 }}>Alla delar måste vara kompletta innan du kan spara.</div>}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
