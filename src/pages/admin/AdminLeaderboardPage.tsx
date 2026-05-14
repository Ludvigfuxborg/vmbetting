import { useState } from "react";
import { getAdminToken } from "@/lib/adminSession";
import { invokeFunction, invokeExportCsv } from "@/lib/edge";

export function AdminLeaderboardPage() {
  const token = getAdminToken()!;
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const recalc = async () => {
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      const res = await invokeFunction<{ ok: boolean; updated: number }>("recalculate-leaderboard", {}, token);
      setMsg(`Omberäkning klar. Uppdaterade ${res.updated} deltagare.`);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Fel");
    } finally {
      setBusy(false);
    }
  };

  const exportCsv = async () => {
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      const blob = await invokeExportCsv(token);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "vm2026-submissions.csv";
      a.click();
      URL.revokeObjectURL(url);
      setMsg("CSV exporterad.");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Fel");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ display: "grid", gap: 12 }}>
      <div className="card" style={{ padding: 12 }}>
        <h2 className="h2" style={{ marginTop: 0 }}>
          Omberäkning
        </h2>
        <p className="muted">Räknar om alla deltagares poäng utifrån nuvarande faktiska resultat och uppdaterar leaderboard.</p>
        {err && <p style={{ color: "var(--danger)" }}>{err}</p>}
        {msg && <p className="muted">{msg}</p>}
        <div style={{ display: "grid", gap: 10 }}>
          <button type="button" className="btn btn-primary" disabled={busy} onClick={() => void recalc()}>
            {busy ? "Jobbar…" : "Räkna om leaderboard"}
          </button>
          <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => void exportCsv()}>
            Exportera deltagare (CSV)
          </button>
        </div>
      </div>
    </div>
  );
}
