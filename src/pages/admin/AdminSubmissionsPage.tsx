import { useEffect, useMemo, useState } from "react";
import { getAdminToken } from "@/lib/adminSession";
import { invokeFunction } from "@/lib/edge";

type Bundle = {
  participant: { id: string; full_name: string; submitted_at: string | null; email_sent?: boolean; email_error?: string | null } | null;
  scoringLogs: { category: string; description: string; points: number; created_at?: string }[] | null;
  leaderboard: Record<string, unknown> | null;
};

export function AdminSubmissionsPage() {
  const token = getAdminToken()!;
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [bundles, setBundles] = useState<Bundle[]>([]);
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      setErr(null);
      try {
        const res = await invokeFunction<{ participants: Bundle[] }>("admin-fetch", { scope: "all" }, token);
        if (!alive) return;
        setBundles(res.participants ?? []);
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

  const rows = useMemo(() => {
    return bundles
      .map((b) => b.participant)
      .filter(Boolean)
      .sort((a, b) => String(a!.submitted_at).localeCompare(String(b!.submitted_at)));
  }, [bundles]);

  return (
    <div>
      {loading && <p className="muted">Laddar…</p>}
      {err && <p style={{ color: "var(--danger)" }}>{err}</p>}

      <div style={{ display: "grid", gap: 10 }}>
        {rows.map((p) => {
          const b = bundles.find((x) => x.participant?.id === p!.id);
          return (
            <div key={p!.id} className="card" style={{ padding: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "baseline" }}>
                <div style={{ fontWeight: 950 }}>{p!.full_name}</div>
                <div className="muted" style={{ fontSize: 13 }}>
                  {p!.submitted_at ? new Date(p!.submitted_at).toLocaleString("sv-SE") : ""}
                </div>
              </div>
              <div className="muted" style={{ fontSize: 13, marginTop: 6 }}>
                E-post skickad: {String(p!.email_sent ?? false)}
                {p!.email_error ? ` — ${p!.email_error}` : ""}
              </div>
              <div style={{ marginTop: 10 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setOpen((cur) => (cur === p!.id ? null : p!.id))}>
                  {open === p!.id ? "Dölj detaljer" : "Visa poänglogg / leaderboard-rad"}
                </button>
              </div>
              {open === p!.id && b && (
                <div style={{ marginTop: 12 }}>
                  <div style={{ fontWeight: 900, marginBottom: 8 }}>Leaderboard (rådata)</div>
                  <pre style={{ margin: 0, padding: 12, background: "#0b3d2e", color: "#ecfdf5", borderRadius: 12, overflow: "auto" }}>
                    {JSON.stringify(b.leaderboard, null, 2)}
                  </pre>
                  <div style={{ fontWeight: 900, margin: "12px 0 8px" }}>Poänglogg</div>
                  <div style={{ display: "grid", gap: 8 }}>
                    {(b.scoringLogs ?? []).length ? (
                      (b.scoringLogs ?? []).map((l, idx) => (
                        <div key={idx} className="lb-card" style={{ padding: 10 }}>
                          <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                            <div style={{ fontWeight: 850 }}>{l.category}</div>
                            <div style={{ fontWeight: 950 }}>{l.points} p</div>
                          </div>
                          <div className="muted" style={{ fontSize: 13 }}>
                            {l.description}
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="muted">Ingen poänglogg ännu (kör omberäkning efter att resultat lagts in).</div>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
