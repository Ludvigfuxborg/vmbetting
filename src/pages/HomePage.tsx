import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/lib/supabase";

type Lb = {
  participant_id: string;
  total_points: number;
  group_position_points: number;
  round_32_points?: number;
  round_16_points?: number;
  quarter_points?: number;
  semi_points?: number;
  final_points?: number;
  medal_points: number;
  bonus_points: number;
  tie_breaker_difference: number | null;
};

type Row = {
  participant_id: string;
  full_name: string;
  submitted_at: string | null;
  total_points: number;
  group_position_points: number;
  round_32_points: number;
  round_16_points: number;
  quarter_points: number;
  semi_points: number;
  final_points: number;
  medal_points: number;
  bonus_points: number;
  tie_breaker_difference: number | null;
};

type P = { id: string; full_name: string; submitted_at: string | null };

export function HomePage() {
  const [rows, setRows] = useState<Row[]>([]);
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
      const merged: Row[] = (parts ?? []).map((p: P) => {
        const l = lbBy.get(p.id);
        return {
          participant_id: p.id,
          full_name: p.full_name,
          submitted_at: p.submitted_at,
          total_points: l?.total_points ?? 0,
          group_position_points: l?.group_position_points ?? 0,
          round_32_points: l?.round_32_points ?? 0,
          round_16_points: l?.round_16_points ?? 0,
          quarter_points: l?.quarter_points ?? 0,
          semi_points: l?.semi_points ?? 0,
          final_points: l?.final_points ?? 0,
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
    const out: { rank: number; row: Row }[] = [];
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
    <div className="home-page">
      <div className="container">
        <div className="home-hero">
          <div>
            <h1 className="h1">Tips Fotbolls-VM 2026</h1>
            <p className="muted home-intro">
              Ett familje-tips för fotbolls-VM 2026. Tippa gruppspel och slutspel steg för steg — sedan är tipset låst.
            </p>
          </div>
          <Link className="btn btn-secondary" to="/admin">
            Admin
          </Link>
        </div>

        <div className="card home-card">
          <h2 className="h2">Instruktioner</h2>
          <ol className="muted home-list">
            <li>Skriv ditt fullständiga namn</li>
            <li>Ranka alla 12 grupper</li>
            <li>Välj de 8 bästa grupptreorna</li>
            <li>Tippa vinnare i 16-delsfinal, åttondel, kvartsfinal, semifinal och final</li>
            <li>Välj bronsmedaljör och svara på bonusfrågor</li>
            <li>Granska och skicka in — tipset låses</li>
          </ol>
        </div>

        <div className="card home-card">
          <h2 className="h2">Poäng (kortfattat)</h2>
          <ul className="muted home-list">
            <li>Grupposition: 1 poäng per lag på exakt rätt placering</li>
            <li>16-delsfinal: 1p · Åttondel: 2p · Kvartsfinal: 4p · Semifinal: 6p · Final: 8p per rätt lag</li>
            <li>Medaljer: 10 poäng per rätt medalj (guld, silver, brons)</li>
            <li>Bonus: 5 poäng vardera för Sveriges första målskytt och skytteligavinnare</li>
            <li>Skytteligamål används bara vid lika totalpoäng</li>
          </ul>
        </div>

        <Link className="btn btn-primary home-cta" to="/tippa">
          Börja tippa
        </Link>

        <section className="home-lb">
          <h2 className="h2">Leaderboard</h2>
          <p className="muted">Uppdateras när admin matar in resultat och räknar om.</p>
          {loading && <p className="muted">Laddar…</p>}
          {err && <p className="sim-error">{err}</p>}
          {!loading && !rows.length && <p className="muted">Inga inskickade tips ännu.</p>}

          {!!rows.length && (
            <div className="table-wrap lb-desktop-table">
              <table className="simple lb-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Namn</th>
                    <th>P</th>
                    <th>Grp</th>
                    <th>16</th>
                    <th>8</th>
                    <th>Kv</th>
                    <th>Semi</th>
                    <th>Fin</th>
                    <th>Med</th>
                    <th>Bon</th>
                  </tr>
                </thead>
                <tbody>
                  {placering.map(({ rank, row }) => (
                    <tr key={row.participant_id}>
                      <td>{rank}</td>
                      <td>{row.full_name}</td>
                      <td>{row.total_points}</td>
                      <td>{row.group_position_points}</td>
                      <td>{row.round_32_points}</td>
                      <td>{row.round_16_points}</td>
                      <td>{row.quarter_points}</td>
                      <td>{row.semi_points}</td>
                      <td>{row.final_points}</td>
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
                <div className="lb-card" key={row.participant_id}>
                  <div className="lb-card-top">
                    <span className="lb-card-name">
                      {rank}. {row.full_name}
                    </span>
                    <span className="lb-card-pts">{row.total_points} p</span>
                  </div>
                  <div className="lb-row muted">
                    <span>Gruppositioner</span>
                    <span>{row.group_position_points}</span>
                  </div>
                  <div className="lb-row muted">
                    <span>16-delsfinal</span>
                    <span>{row.round_32_points}</span>
                  </div>
                  <div className="lb-row muted">
                    <span>Åttondel</span>
                    <span>{row.round_16_points}</span>
                  </div>
                  <div className="lb-row muted">
                    <span>Kvartsfinal</span>
                    <span>{row.quarter_points}</span>
                  </div>
                  <div className="lb-row muted">
                    <span>Semifinal</span>
                    <span>{row.semi_points}</span>
                  </div>
                  <div className="lb-row muted">
                    <span>Final</span>
                    <span>{row.final_points}</span>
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
        </section>
      </div>
    </div>
  );
}
