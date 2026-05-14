import { Navigate, NavLink, Outlet, useLocation } from "react-router-dom";
import { clearAdminToken, getAdminToken } from "@/lib/adminSession";

export function AdminLayout() {
  const loc = useLocation();
  if (!getAdminToken()) return <Navigate to="/admin" replace state={{ from: loc.pathname }} />;

  return (
    <div style={{ padding: "18px 0 40px" }}>
      <div className="container">
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
          <h1 className="h1" style={{ margin: 0 }}>
            Admin
          </h1>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              clearAdminToken();
              window.location.href = "/admin";
            }}
          >
            Logga ut
          </button>
        </div>

        <nav className="admin-nav">
          <NavLink to="/admin/submissions" data-on={loc.pathname.startsWith("/admin/submissions") ? "true" : "false"}>
            Inskickade tips
          </NavLink>
          <NavLink to="/admin/results" data-on={loc.pathname.startsWith("/admin/results") ? "true" : "false"}>
            Resultat
          </NavLink>
          <NavLink to="/admin/leaderboard" data-on={loc.pathname.startsWith("/admin/leaderboard") ? "true" : "false"}>
            Leaderboard
          </NavLink>
          <NavLink to="/" data-on={"false"}>
            Publik sida
          </NavLink>
        </nav>

        <Outlet />
      </div>
    </div>
  );
}
