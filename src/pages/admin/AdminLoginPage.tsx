import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { invokeFunction } from "@/lib/edge";
import { getAdminToken, setAdminToken } from "@/lib/adminSession";

export function AdminLoginPage() {
  const nav = useNavigate();
  const loc = useLocation();
  const fromRaw = (loc.state as { from?: string } | null)?.from;
  const from =
    fromRaw && fromRaw.startsWith("/admin") && fromRaw !== "/admin" ? fromRaw : "/admin/submissions";
  const [pw, setPw] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (getAdminToken()) return <Navigate to={from} replace />;

  const login = async () => {
    setBusy(true);
    setErr(null);
    try {
      const res = await invokeFunction<{ token: string }>("admin-login", { password: pw });
      setAdminToken(res.token);
      nav(from, { replace: true });
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Fel");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ padding: "28px 0" }}>
      <div className="container">
        <div className="card" style={{ padding: 16, maxWidth: 520 }}>
          <h1 className="h1" style={{ marginTop: 0 }}>
            Admininloggning
          </h1>
          <p className="muted">Ange adminlösenordet (lagrat som hemlighet i Supabase, inte i frontend).</p>
          {err && <p style={{ color: "var(--danger)" }}>{err}</p>}
          <div className="field">
            <label style={{ fontWeight: 900 }}>Lösenord</label>
            <input className="input" type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" />
          </div>
          <div style={{ marginTop: 12, display: "grid", gap: 10 }}>
            <button type="button" className="btn btn-primary" disabled={busy || !pw} onClick={() => void login()}>
              {busy ? "Loggar in…" : "Logga in"}
            </button>
            <a className="btn btn-secondary" href="/" style={{ textAlign: "center" }}>
              Tillbaka
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
