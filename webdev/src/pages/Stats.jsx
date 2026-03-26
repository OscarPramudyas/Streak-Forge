import { useEffect, useMemo, useState } from "react";
import * as db from "../services/localDB";

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function formatDayLabel(dateStr) {
  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  if (dateStr === today) return "Today";
  if (dateStr === yesterday) return "Yesterday";
  const d = new Date(dateStr + "T00:00:00");
  return `${DAY_NAMES[d.getDay()]}, ${d.getDate()} ${MONTH_NAMES[d.getMonth()]}`;
}

function DayFolder({ dateStr, habits, dayLogs, isOpen, onToggle }) {
  const isToday = dateStr === new Date().toISOString().slice(0, 10);

  // For past days: only show habits that (a) existed on that date AND (b) have a log entry.
  // For today: show all habits (including pending/untracked).
  const visibleHabits = isToday
    ? habits.filter(h => h.created_at.slice(0, 10) <= dateStr)
    : habits.filter(h => h.created_at.slice(0, 10) <= dateStr && dayLogs[h.id]);

  const completed = visibleHabits.filter(h => dayLogs[h.id] === "completed").length;
  const missed = visibleHabits.filter(h => dayLogs[h.id] === "missed").length;
  const pending = isToday ? visibleHabits.length - completed - missed : 0;
  const total = visibleHabits.length;
  const ratio = total > 0 ? completed / total : 0;

  let dotClass = "day-folder-dot-empty";
  if (total > 0) {
    if (ratio >= 0.8) dotClass = "day-folder-dot-high";
    else if (ratio >= 0.4) dotClass = "day-folder-dot-mid";
    else if (completed > 0) dotClass = "day-folder-dot-low";
    else dotClass = "day-folder-dot-miss";
  }

  return (
    <div className={`day-folder ${isOpen ? "day-folder-open" : ""}`}>
      <button className="day-folder-header" onClick={onToggle}>
        <div className="day-folder-left">
          <div className={`day-folder-dot ${dotClass}`} />
          <div className="day-folder-title-wrap">
            <span className="day-folder-label">
              {formatDayLabel(dateStr)}
              {isToday && <span className="day-folder-today-badge">Today</span>}
            </span>
            <span className="day-folder-meta">
              {total === 0
                ? (isToday ? "No habits yet" : "No activity")
                : `${completed}/${total} completed`}
              {missed > 0 && ` · ${missed} missed`}
              {isToday && pending > 0 && ` · ${pending} pending`}
            </span>
          </div>
        </div>
        <div className="day-folder-right">
          {total > 0 && (
            <div className="day-folder-mini-bar">
              <div
                className="day-folder-mini-fill"
                style={{ width: `${ratio * 100}%` }}
              />
            </div>
          )}
          <svg
            className={`day-folder-chevron ${isOpen ? "rotated" : ""}`}
            width="16" height="16" viewBox="0 0 24 24"
            fill="none" stroke="currentColor" strokeWidth="2.5"
            strokeLinecap="round" strokeLinejoin="round"
          >
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </div>
      </button>

      {isOpen && (
        <div className="day-folder-body">
          {visibleHabits.length === 0 ? (
            <p className="day-folder-empty">
              {isToday ? "No habits yet. Create one from the Dashboard! 🎯" : "No activity recorded for this day."}
            </p>
          ) : (
            <ul className="day-folder-list">
              {visibleHabits.map(h => {
                const status = dayLogs[h.id];
                return (
                  <li key={h.id} className={`day-folder-item ${status ? `day-item-${status}` : "day-item-pending"}`}>
                    <div className="day-item-icon">
                      {status === "completed" && (
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      )}
                      {status === "missed" && (
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                          <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                      )}
                      {!status && (
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <circle cx="12" cy="12" r="9" />
                        </svg>
                      )}
                    </div>
                    <span className="day-item-name">{h.name}</span>
                    <span className="day-item-badge">
                      {status === "completed" ? "Done" : status === "missed" ? "Missed" : "Pending"}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

function Stats({ auth }) {
  const { user } = auth;
  const [logs, setLogs] = useState([]);
  const [habits, setHabits] = useState([]);
  const [openDays, setOpenDays] = useState({ [new Date().toISOString().slice(0, 10)]: true });
  const [showDays, setShowDays] = useState(14);

  useEffect(() => {
    if (!user) return;
    const today = new Date();
    const start = new Date(today);
    start.setDate(today.getDate() - 29);
    const data = db.getLogsForRange(user.id, start.toISOString().slice(0, 10), today.toISOString().slice(0, 10));
    setLogs(data || []);
    setHabits(db.getHabits(user.id));
  }, [user]);

  const weekLogs = useMemo(() => {
    const today = new Date();
    const start = new Date(today);
    start.setDate(today.getDate() - 6);
    return logs.filter(l => l.date >= start.toISOString().slice(0, 10));
  }, [logs]);

  const totalCompleted = useMemo(() => weekLogs.filter(l => l.status === "completed").length, [weekLogs]);
  const totalMissed = useMemo(() => weekLogs.filter(l => l.status === "missed").length, [weekLogs]);
  const completionRate = useMemo(() => {
    if (!weekLogs.length) return 0;
    return Math.round((totalCompleted / weekLogs.length) * 100);
  }, [weekLogs, totalCompleted]);

  const byDay = useMemo(() => {
    const today = new Date();
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(today);
      d.setDate(today.getDate() - (6 - i));
      const dateStr = d.toISOString().slice(0, 10);
      const dayLogs = weekLogs.filter(l => l.date === dateStr);
      const completed = dayLogs.filter(l => l.status === "completed").length;
      const missed = dayLogs.filter(l => l.status === "missed").length;
      return { date: dateStr, dayName: DAY_NAMES[d.getDay()], completed, missed, total: completed + missed };
    });
  }, [weekLogs]);

  const historyDays = useMemo(() => {
    const today = new Date();
    return Array.from({ length: showDays }, (_, i) => {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const dateStr = d.toISOString().slice(0, 10);
      const dayLogMap = {};
      logs.filter(l => l.date === dateStr).forEach(l => { dayLogMap[l.habit_id] = l.status; });
      return { dateStr, dayLogMap };
    });
  }, [logs, showDays]);

  const toggleDay = (dateStr) => {
    setOpenDays(prev => ({ ...prev, [dateStr]: !prev[dateStr] }));
  };

  const circumference = 2 * Math.PI * 54;
  const dashOffset = circumference - (completionRate / 100) * circumference;

  return (
    <section className="stats-layout">
      <div className="stats-header-row">
        <div className="stats-ring-card">
          <div className="stats-ring-wrap">
            <svg width="140" height="140" viewBox="0 0 120 120">
              <circle cx="60" cy="60" r="54" fill="none" stroke="#e8e3da" strokeWidth="8" />
              <circle
                cx="60" cy="60" r="54" fill="none"
                stroke="url(#ringGrad)" strokeWidth="8" strokeLinecap="round"
                strokeDasharray={circumference} strokeDashoffset={dashOffset}
                transform="rotate(-90 60 60)"
                style={{ transition: "stroke-dashoffset 0.8s ease" }}
              />
              <defs>
                <linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#e4542f" />
                  <stop offset="100%" stopColor="#ff8a5c" />
                </linearGradient>
              </defs>
            </svg>
            <div className="stats-ring-text">
              <span className="stats-ring-pct">{completionRate}%</span>
              <span className="stats-ring-label">completion</span>
            </div>
          </div>
          <p className="stats-ring-title">Weekly Rate</p>
        </div>

        <div className="stats-summary-col">
          <div className="stats-mini-card stats-mini-completed">
            <div className="stats-mini-icon">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <div><p className="stats-mini-label">Completed</p><h3 className="stats-mini-value">{totalCompleted}</h3></div>
          </div>
          <div className="stats-mini-card stats-mini-missed">
            <div className="stats-mini-icon">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#dc2626" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </div>
            <div><p className="stats-mini-label">Missed</p><h3 className="stats-mini-value">{totalMissed}</h3></div>
          </div>
          <div className="stats-mini-card stats-mini-total">
            <div className="stats-mini-icon">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6366f1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" />
              </svg>
            </div>
            <div><p className="stats-mini-label">Total Logs</p><h3 className="stats-mini-value">{weekLogs.length}</h3></div>
          </div>
        </div>
      </div>

      {/* Weekly Heatmap */}
      <div className="dash-panel">
        <h2 className="dash-section-title">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
            <line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" />
          </svg>
          Last 7 Days
        </h2>
        <div className="heatmap-grid">
          {byDay.map((day) => {
            const ratio = day.total > 0 ? day.completed / day.total : 0;
            let heat = "heatmap-empty";
            if (day.total > 0) {
              if (ratio >= 0.8) heat = "heatmap-high";
              else if (ratio >= 0.5) heat = "heatmap-mid";
              else heat = "heatmap-low";
            }
            return (
              <div key={day.date} className={`heatmap-day ${heat}`}>
                <span className="heatmap-dayname">{day.dayName}</span>
                <span className="heatmap-count">{day.total === 0 ? "—" : `${day.completed}/${day.total}`}</span>
                <span className="heatmap-date">{day.date.slice(5)}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Day-by-Day History Folders */}
      <div className="dash-panel">
        <h2 className="dash-section-title">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
          </svg>
          Habit History
        </h2>

        <div className="day-folders-list">
          {historyDays.map(({ dateStr, dayLogMap }) => (
            <DayFolder
              key={dateStr}
              dateStr={dateStr}
              habits={habits}
              dayLogs={dayLogMap}
              isOpen={!!openDays[dateStr]}
              onToggle={() => toggleDay(dateStr)}
            />
          ))}
        </div>

        {showDays < 30 && (
          <button className="day-folder-load-more" onClick={() => setShowDays(30)}>
            📂 Show more days (last 30)
          </button>
        )}
      </div>
    </section>
  );
}

export default Stats;
