import { useEffect, useMemo, useState } from "react";
import Avatar from "../components/Avatar";
import CreateHabitModal from "../components/CreateHabitModal";
import HabitCard from "../components/HabitCard";
import LevelUpModal from "../components/LevelUpModal";
import * as db from "../services/localDB";
import { addXP, calculateLevel, updateStreak } from "../utils/gamification";

function Dashboard({ auth }) {
  const { user, stats, refreshStats } = auth;
  const [habits, setHabits] = useState([]);
  const [todayLogs, setTodayLogs] = useState({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [levelUpLevel, setLevelUpLevel] = useState(null);

  const today = new Date().toISOString().slice(0, 10);

  // ── Load habits & logs, run yesterday auto-penalty ────────────────────────
  useEffect(() => {
    if (!user) return;
    const userHabits = db.getHabits(user.id);
    setHabits(userHabits);

    if (userHabits.length > 0) {
      const habitIds = userHabits.map((h) => h.id);
      const logMap = db.getLogsForDate(habitIds, today);
      setTodayLogs(logMap);

      // Auto-penalty for habits with NO log yesterday
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().slice(0, 10);

      const alreadyProcessed = db.getAutoMissedDate(user.id);
      if (alreadyProcessed !== yesterdayStr) {
        const yesterdayLogs = db.getLogsForDate(habitIds, yesterdayStr);
        let penaltyCount = 0;
        userHabits.forEach((h) => {
          if (h.created_at.slice(0, 10) <= yesterdayStr && !yesterdayLogs[h.id]) {
            db.upsertLog(h.id, yesterdayStr, "missed");
            penaltyCount++;
          }
        });
        if (penaltyCount > 0) {
          const freshStats = db.getStats(user.id);
          const penalizedXP = Math.max(0, (freshStats.xp || 0) - 20 * penaltyCount);
          db.updateStats(user.id, {
            xp: penalizedXP,
            level: Math.floor(penalizedXP / 100) + 1,
            streak: 0,
          });
          refreshStats();
        }
        db.setAutoMissedDate(user.id, yesterdayStr);
      }
    }
  }, [user, today]);

  // ── Refresh todayLogs periodically to pick up auto-missed from App ────
  useEffect(() => {
    if (!user || habits.length === 0) return;
    const sync = () => {
      const habitIds = habits.map((h) => h.id);
      const logMap = db.getLogsForDate(habitIds, today);
      setTodayLogs(logMap);
    };
    const interval = setInterval(sync, 5000);
    return () => clearInterval(interval);
  }, [user, habits, today]);

  const completedToday = useMemo(() => {
    return Object.values(todayLogs).filter((s) => s === "completed").length;
  }, [todayLogs]);

  const handleCreateHabit = (event) => {
    event.preventDefault();
    const name = (event.target._name ?? new FormData(event.target).get?.("name"))?.trim();
    const deadlineVal = event.target._deadline ?? "";
    if (!name) return;
    try {
      const habit = db.createHabit(user.id, name, deadlineVal || null);
      setHabits((prev) => [...prev, habit]);
      setShowCreateModal(false);
    } catch (err) {
      setError(err.message || "Failed to create habit.");
    }
  };

  const confirmDelete = (habitId) => { setDeleteTarget(habitId); };
  const cancelDelete = () => { setDeleteTarget(null); };

  const handleDelete = () => {
    const habitId = deleteTarget;
    if (!habitId) return;
    setDeleteTarget(null);
    try {
      db.deleteHabit(habitId);
      setHabits((prev) => prev.filter((h) => h.id !== habitId));
      setTodayLogs((prev) => {
        const next = { ...prev };
        delete next[habitId];
        return next;
      });
    } catch (err) {
      setError(err.message || "Failed to delete habit.");
    }
  };

  const handleComplete = (habitId) => {
    setBusyId(habitId);
    setError("");
    try {
      const existing = db.getExistingLog(habitId, today);
      if (existing?.status === "completed") {
        throw new Error("You already completed this habit today.");
      }
      db.upsertLog(habitId, today, "completed");

      const nextXP = addXP(stats.xp || 0);
      const streakDirective = updateStreak(stats.last_completed_date);
      const nextStreak =
        streakDirective === "increment"
          ? (stats.streak || 0) + 1
          : streakDirective === "reset"
            ? 1
            : (stats.streak || 0);

      const nextLevel = calculateLevel(nextXP);
      const prevLevel = stats.level || 1;

      db.updateStats(user.id, {
        xp: nextXP,
        level: nextLevel,
        streak: nextStreak,
        last_completed_date: today,
      });

      setTodayLogs((prev) => ({ ...prev, [habitId]: "completed" }));
      refreshStats();

      if (nextLevel > prevLevel) {
        setLevelUpLevel(nextLevel);
      }
    } catch (err) {
      setError(err.message || "Failed to complete habit.");
    } finally {
      setBusyId("");
    }
  };

  return (
    <section className="dash-layout">
      {/* Stats Grid */}
      <div className="dash-stats-grid">
        <div className="stat-card stat-xp">
          <div className="stat-icon-wrap">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
            </svg>
          </div>
          <div>
            <p className="stat-label">XP</p>
            <h3 className="stat-value">{stats.xp || 0}</h3>
          </div>
        </div>

        <div className="stat-card stat-level">
          <div className="stat-icon-wrap">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 20V10" /><path d="M18 20V4" /><path d="M6 20v-4" />
            </svg>
          </div>
          <div>
            <p className="stat-label">Level</p>
            <h3 className="stat-value">{stats.level || 1}</h3>
          </div>
        </div>

        <div className="stat-card stat-streak">
          <div className="stat-icon-wrap">🔥</div>
          <div>
            <p className="stat-label">Streak</p>
            <h3 className="stat-value">{stats.streak || 0} days</h3>
          </div>
        </div>

        <Avatar level={stats.level || 1} xp={stats.xp || 0} />
      </div>

      {/* Today's Progress */}
      {habits.length > 0 && (
        <div className="dash-progress-banner">
          <div className="progress-text">
            <span className="progress-emoji">📋</span>
            Today's Progress: <strong>{completedToday} / {habits.length}</strong> habits completed
          </div>
          <div className="progress-bar-wrap">
            <div
              className="progress-bar-fill"
              style={{ width: habits.length > 0 ? `${(completedToday / habits.length) * 100}%` : "0%" }}
            />
          </div>
        </div>
      )}

      {/* Create Habit */}
      <div className="dash-panel">
        <h2 className="dash-section-title">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="16" />
            <line x1="8" y1="12" x2="16" y2="12" />
          </svg>
          My Habits
        </h2>

        <button className="habit-forge-btn" onClick={() => setShowCreateModal(true)}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          Create Habit
        </button>

        {habits.length === 0 && (
          <div className="dash-empty">
            <span className="dash-empty-icon">🎯</span>
            <p>No habits yet. Create your first one!</p>
          </div>
        )}

        <ul className="habit-list-v2">
          {habits.map((habit) => (
            <HabitCard
              key={habit.id}
              habit={habit}
              busy={busyId === habit.id}
              todayStatus={todayLogs[habit.id] || null}
              onComplete={handleComplete}
              onDelete={confirmDelete}
            />
          ))}
        </ul>

        {error && (
          <div className="auth-error" style={{ marginTop: "12px" }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="15" y1="9" x2="9" y2="15" />
              <line x1="9" y1="9" x2="15" y2="15" />
            </svg>
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="modal-overlay" onClick={cancelDelete}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-icon">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#dc2626" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                <line x1="10" y1="11" x2="10" y2="17" />
                <line x1="14" y1="11" x2="14" y2="17" />
              </svg>
            </div>
            <h3 className="modal-title">Delete Habit?</h3>
            <p className="modal-desc">This action cannot be undone. All logs for this habit will also be removed.</p>
            <div className="modal-actions">
              <button className="modal-btn modal-btn-cancel" onClick={cancelDelete}>Cancel</button>
              <button className="modal-btn modal-btn-delete" onClick={handleDelete}>Delete</button>
            </div>
          </div>
        </div>
      )}

      {/* Level-Up Modal */}
      {levelUpLevel && (
        <LevelUpModal
          level={levelUpLevel}
          onClose={() => setLevelUpLevel(null)}
        />
      )}

      {/* Create Habit Modal */}
      {showCreateModal && (
        <CreateHabitModal
          onSubmit={handleCreateHabit}
          onClose={() => setShowCreateModal(false)}
        />
      )}
    </section>
  );
}

export default Dashboard;
