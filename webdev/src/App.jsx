import { useEffect, useMemo, useRef, useState } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import Navbar from "./components/Navbar";
import PenaltyModal from "./components/PenaltyModal";
import Dashboard from "./pages/Dashboard";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Stats from "./pages/Stats";
import Achievements from "./pages/Achievements";
import * as db from "./services/localDB";

const initialStats = {
  xp: 0,
  level: 1,
  streak: 0,
  last_completed_date: null,
};

function App() {
  const [user, setUser] = useState(() => db.getUser());
  const [stats, setStats] = useState(() => {
    const u = db.getUser();
    return u ? db.getStats(u.id) : initialStats;
  });
  const [error, setError] = useState("");
  const [penaltyPopup, setPenaltyPopup] = useState(null);
  const penaltyRef = useRef(new Set());
  const navigate = useNavigate();

  function refreshStats() {
    if (!user) return;
    setStats(db.getStats(user.id));
  }

  // ── GLOBAL deadline checker — runs on every page ──────────────────────
  useEffect(() => {
    if (!user) return;

    const checkDeadlines = () => {
      const habits = db.getHabits(user.id);
      if (habits.length === 0) return;

      const today = new Date().toISOString().slice(0, 10);
      const now = new Date();
      const currentTime = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

      const habitIds = habits.map((h) => h.id);
      const logMap = db.getLogsForDate(habitIds, today);

      habits.forEach((h) => {
        if (!h.deadline) return;
        if (logMap[h.id]) return;
        if (penaltyRef.current.has(h.id + "_" + today)) return;

        if (currentTime >= h.deadline) {
          penaltyRef.current.add(h.id + "_" + today);
          db.upsertLog(h.id, today, "missed");

          const freshStats = db.getStats(user.id);
          const penalizedXP = Math.max(0, (freshStats.xp || 0) - 20);
          db.updateStats(user.id, {
            xp: penalizedXP,
            level: Math.floor(penalizedXP / 100) + 1,
            streak: 0,
          });

          refreshStats();
          setPenaltyPopup({ habitName: h.name, xpLost: 20 });
        }
      });
    };

    checkDeadlines();
    const interval = setInterval(checkDeadlines, 10000);
    return () => clearInterval(interval);
  }, [user]);

  const authContext = useMemo(
    () => ({
      user,
      stats,
      loading: false,
      error,
      setError,
      setUser,
      refreshStats,
      logout: () => {
        db.logout();
        setUser(null);
        setStats(initialStats);
        navigate("/login");
      },
    }),
    [user, stats, error, navigate]
  );

  const location = useLocation();
  const isAuthPage = location.pathname === "/login" || location.pathname === "/register";

  if (isAuthPage) {
    return (
      <>
        {error ? <p className="error-banner" style={{ textAlign: "center", padding: "12px" }}>{error}</p> : null}
        <Routes>
          <Route
            path="/login"
            element={!user ? <Login auth={authContext} /> : <Navigate to="/dashboard" replace />}
          />
          <Route
            path="/register"
            element={!user ? <Register auth={authContext} /> : <Navigate to="/dashboard" replace />}
          />
        </Routes>
      </>
    );
  }

  return (
    <div className="app-bg">
      <div className="orb orb-a"></div>
      <div className="orb orb-b"></div>
      <div className="container">
        <Navbar auth={authContext} />
        {error ? <p className="error-banner">{error}</p> : null}

        <Routes>
          <Route
            path="/dashboard"
            element={user ? <Dashboard auth={authContext} /> : <Navigate to="/login" replace />}
          />
          <Route
            path="/stats"
            element={user ? <Stats auth={authContext} /> : <Navigate to="/login" replace />}
          />
          <Route
            path="/achievements"
            element={user ? <Achievements auth={authContext} /> : <Navigate to="/login" replace />}
          />
          <Route path="*" element={<Navigate to={user ? "/dashboard" : "/login"} replace />} />
        </Routes>
      </div>

      {/* GLOBAL Penalty Popup — works on ALL pages */}
      {penaltyPopup && (
        <PenaltyModal
          habitName={penaltyPopup.habitName}
          xpLost={penaltyPopup.xpLost}
          onClose={() => setPenaltyPopup(null)}
        />
      )}
    </div>
  );
}

export default App;
