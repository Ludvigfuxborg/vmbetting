import { Link, useSearchParams } from "react-router-dom";

export function TackPage() {
  const [sp] = useSearchParams();
  const id = sp.get("id");
  return (
    <div style={{ padding: "28px 0" }}>
      <div className="container">
        <div className="card" style={{ padding: 16 }}>
          <h1 className="h1" style={{ marginTop: 0 }}>
            Tack!
          </h1>
          <p style={{ fontSize: 18, fontWeight: 750, marginTop: 0 }}>Ditt tips är inskickat och låst.</p>
          <p className="muted" style={{ marginTop: 0 }}>
            Lycka till!
          </p>
          {id && (
            <p className="muted" style={{ fontSize: 13 }}>
              Referens: <span style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace" }}>{id}</span>
            </p>
          )}
          <div style={{ marginTop: 14 }}>
            <Link className="btn btn-primary" to="/">
              Till startsidan
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
