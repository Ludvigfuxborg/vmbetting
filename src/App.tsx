import { Navigate, Route, Routes } from "react-router-dom";
import { HomePage } from "./pages/HomePage";
import { TippaPage } from "./pages/TippaPage";
import { TackPage } from "./pages/TackPage";
import { AdminLoginPage } from "./pages/admin/AdminLoginPage";
import { AdminSubmissionsPage } from "./pages/admin/AdminSubmissionsPage";
import { AdminResultsPage } from "./pages/admin/AdminResultsPage";
import { AdminLeaderboardPage } from "./pages/admin/AdminLeaderboardPage";
import { AdminLayout } from "./pages/admin/AdminLayout";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/tippa" element={<TippaPage />} />
      <Route path="/tack" element={<TackPage />} />
      <Route path="/admin" element={<AdminLoginPage />} />
      <Route element={<AdminLayout />}>
        <Route path="/admin/submissions" element={<AdminSubmissionsPage />} />
        <Route path="/admin/results" element={<AdminResultsPage />} />
        <Route path="/admin/leaderboard" element={<AdminLeaderboardPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
