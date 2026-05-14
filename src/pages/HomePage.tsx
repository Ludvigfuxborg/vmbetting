import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/lib/supabase";

type Lb = {
  participant_id: string;
  total_points: number;
  group_position_points: number;
  group_match_points: number;
  knockout_points: number;
  medal_points: number;
  bonus_points: number;
  tie_breaker_difference: number | null;
};

type P = { id: string; full_name: string; submitted_at: string | null };

export function HomePage() {
  const [rows, setRows] = useState<
    {
      participant_id: string;
      full_name: string;
      submitted_at: string | null;
      total_points: number;
      group_position_points: number;
      group_match_points: number;
      knockout_points: number;
      medal_points: number;
      bonus_points: number;
      tie_breaker_difference: number | null;
    }[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      setErr(null);
      const { data: parts, error: e1 } = await supabase
        .from("participants")
        .select("id,full_name,submitted_at")
        .eq("is_submitted", true)
        .order("submitted_at", { ascending: true });
      if (e1) {
        setErr(e1.message);
        setLoading(false);
        return;
      }
      const ids = (parts ?? []).map((p) => p.id);
      let lb: Lb[] = [];
      if (ids.length) {
        const { data: lbx, error: e2 } = await supabase.from("leaderboard").select("*").in("participant_id", ids);
        if (e2) {
          setErr(e2.message);
          setLoading(false);
          return;
        }
        lb = (lbx ?? []) as Lb[];
      }
      if (!alive) return;
      const lbBy = new Map(lb.map((x) => [x.participant_id, x]));
      const merged = (parts ?? []).map((p: P) => {
        const l = lbBy.get(p.id);
        return {
          participant_id: p.id,
          full_name: p.full_name,
          submitted_at: p.submitted_at,
          total_points: l?.total_points ?? 0,
          group_position_points: l?.group_position_points ?? 0,
          group_match_points: l?.group_match_points ?? 0,
          knockout_points: l?.knockout_points ?? 0,
          medal_points: l?.medal_points ?? 0,
          bonus_points: l?.bonus_points ?? 0,
          tie_breaker_difference: l?.tie_breaker_difference ?? null,
        };
      });
      merged.sort((a, b) => {
        if (b.total_points !== a.total_points) return b.total_points - a.total_points;
        const ad = a.tie_breaker_difference;
        const bd = b.tie_breaker_difference;
        if (ad == null && bd == null) return 0;
        if (ad == null) return 1;
        if (bd == null) return -1;
        if (ad !== bd) return ad - bd;
        const ta = a.submitted_at ? new Date(a.submitted_at).getTime() : 0;
        const tb = b.submitted_at ? new Date(b.submitted_at).getTime() : 0;
        return ta - tb;
      });
      setRows(merged);
      setLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, []);

  const placering = useMemo(() => {
    const out: { rank: number; row: (typeof rows)[number] }[] = [];
    let lastKey = "";
    let rank = 0;
    let i = 0;
    for (const r of rows) {
      i += 1;
      const k = `${r.total_points}|${r.tie_breaker_difference ?? "x"}|${r.submitted_at ?? ""}`;
      if (k !== lastKey) {
        rank = i;
        lastKey = k;
      }
      out.push({ rank, row: r });
    }
    return out;
  }, [rows]);

  return (
    <div style={{ padding: "18px 0 28px" }}>
      <div className="container">
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "start" }}>
          <div>
            <h1 className="h1">Tips Fotbolls-VM 2026</h1>
            <p className="muted" style={{ margin: 0, maxWidth: "62ch" }}>
              Ett familje-tips för fotbolls-VM 2026. Fyll i hela flödet och skicka in ett enda tips — sedan är det låst.
            </p>
          </div>
          <Link className="btn btn-secondary" to="/admin" style={{ whiteSpace: "nowrap" }}>
            Admin
          </Link>
        </div>

        <div className="card" style={{ marginTop: 16, padding: 16 }}>
          <h2 className="h2" style={{ marginTop: 0 }}>
            Instruktioner
          </h2>
          <ol className="muted" style={{ margin: 0, paddingLeft: 18 }}>
            <li>Skriv ditt fullständiga namn</li>
            <li>Tippa grupperna</li>
            <li>Tippa gruppspelsmatcherna med 1, X eller 2</li>
            <li>Tippa vilka lag som når varje slutspelsrunda</li>
            <li>Svara på bonusfrågorna</li>
            <li>Granska ditt tips</li>
            <li>Tryck på “Skicka in”</li>
            <li>När tipset är inskickat är det låst</li>
          </ol>
        </div>

        <div className="card" style={{ marginTop: 12, padding: 16 }}>
          <h2 className="h2" style={{ marginTop: 0 }}>
            Poäng (kortfattat)
          </h2>
          <ul className="muted" style={{ margin: 0, paddingLeft: 18 }}>
            <li>Grupposition: 1 poäng per lag på exakt rätt placering</li>
            <li>Gruppmatch: 1 poäng per rätt 1/X/2</li>
            <li>Slutspel: 1/2/4/6/8 poäng per rätt lag beroende på runda</li>
            <li>Medaljer: 10 poäng per rätt medaljplats</li>
            <li>Bonus: 5 poäng vardera för Sveriges första målskytt och skytteligavinnare (textmatchning)</li>
            <li>Utslagsfrågan om skytteligamål används bara vid lika totalpoäng</li>
          </ul>
        </div>

        <div style={{ marginTop: 14, display: "grid", gap: 10 }}>
          <Link className="btn btn-primary" to="/tippa">
            Börja tippa
          </Link>
        </div>

        <div style={{ marginTop: 18 }}>
          <h2 className="h2">Leaderboard</h2>
          <p className="muted" style={{ marginTop: 0 }}>
            Listan uppdateras när resultat är inlagda och poäng räknas om.
          </p>
          {loading && <p className="muted">Laddar…</p>}
          {err && <p style={{ color: "var(--danger)" }}>{err}</p>}
          {!loading && !rows.length && <p className="muted">Inga inskickade tips ännu.</p>}

          {!!rows.length && (
          <div className="table-wrap lb-desktop-table">
            <table className="simple">
              <thead>
                <tr>
                  <th>Placering</th>
                  <th>Namn</th>
                  <th>Poäng</th>
                  <th>Gruppositioner</th>
                  <th>Gruppmatcher</th>
                  <th>Slutspel</th>
                  <th>Medaljer</th>
                  <th>Bonus</th>
                </tr>
              </thead>
              <tbody>
                {placering.map(({ rank, row }) => (
                  <tr key={row.participant_id}>
                    <td>{rank}</td>
                    <td>{row.full_name}</td>
                    <td>{row.total_points}</td>
                    <td>{row.group_position_points}</td>
                    <td>{row.group_match_points}</td>
                    <td>{row.knockout_points}</td>
                    <td>{row.medal_points}</td>
                    <td>{row.bonus_points}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          )}

          {!!rows.length && (
          <div className="lb-mobile-cards">
            {placering.map(({ rank, row }) => (
              <div className="lb-card" key={`m-${row.participant_id}`}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "baseline" }}>
                  <div style={{ fontWeight: 800 }}>{rank}. {row.full_name}</div>
                  <div style={{ fontWeight: 900 }}>{row.total_points} p</div>
                </div>
                <div className="lb-row muted">
                  <span>Gruppositioner</span>
                  <span>{row.group_position_points}</span>
                </div>
                <div className="lb-row muted">
                  <span>Gruppmatcher</span>
                  <span>{row.group_match_points}</span>
                </div>
                <div className="lb-row muted">
                  <span>Slutspel</span>
                  <span>{row.knockout_points}</span>
                </div>
                <div className="lb-row muted">
                  <span>Medaljer</span>
                  <span>{row.medal_points}</span>
                </div>
                <div className="lb-row muted">
                  <span>Bonus</span>
                  <span>{row.bonus_points}</span>
                </div>
              </div>
            ))}
          </div>
          )}
        </div>
      </div>
    </div>
  );
}
