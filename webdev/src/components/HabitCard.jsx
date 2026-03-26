import { useEffect, useState } from "react";

function useCountdown(deadlineTime) {
  const [timeLeft, setTimeLeft] = useState(null);

  useEffect(() => {
    if (!deadlineTime) return;

    const calc = () => {
      const now = new Date();
      const [h, m] = deadlineTime.split(":").map(Number);
      const deadline = new Date(now);
      deadline.setHours(h, m, 0, 0);
      const diff = deadline - now;
      return diff;
    };

    const update = () => setTimeLeft(calc());
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [deadlineTime]);

  return timeLeft;
}

function formatCountdown(ms) {
  if (ms <= 0) return null; // deadline passed
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const pad = (n) => String(n).padStart(2, "0");
  if (h > 0) return `${pad(h)}:${pad(m)}:${pad(s)}`;
  return `${pad(m)}:${pad(s)}`;
}

function HabitCard({ habit, onComplete, onDelete, busy, todayStatus }) {
  const isCompleted = todayStatus === "completed";
  const isMissed = todayStatus === "missed";
  const timeLeft = useCountdown(habit.deadline);

  const deadlinePassed = habit.deadline && timeLeft !== null && timeLeft <= 0;
  const countdown = habit.deadline && timeLeft !== null && timeLeft > 0
    ? formatCountdown(timeLeft)
    : null;

  // Urgency level for styling
  const isUrgent = timeLeft !== null && timeLeft > 0 && timeLeft < 60 * 60 * 1000; // < 1 hour
  const isCritical = timeLeft !== null && timeLeft > 0 && timeLeft < 10 * 60 * 1000; // < 10 min

  return (
    <li className={`habit-card-v2 ${isCompleted ? "habit-done" : ""} ${isMissed ? "habit-missed" : ""} ${isCritical && !isCompleted ? "habit-critical" : ""}`}>
      <div className="habit-info">
        <div className="habit-icon-wrap">
          {isCompleted ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          ) : isMissed ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#dc2626" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
            </svg>
          )}
        </div>
        <div className="habit-info-text">
          <p className="habit-title-v2">{habit.name}</p>
          <div className="habit-badges-row">
            {isCompleted && <span className="habit-badge habit-badge-done">✓ Done today</span>}
            {isMissed && <span className="habit-badge habit-badge-miss">✗ Missed — XP deducted</span>}
            {!isCompleted && !isMissed && <span className="habit-badge habit-badge-pending">Pending</span>}

            {/* Deadline badge */}
            {habit.deadline && !isCompleted && !isMissed && (
              <>
                {countdown && (
                  <span className={`habit-deadline-badge ${isUrgent ? "deadline-urgent" : ""} ${isCritical ? "deadline-critical" : ""}`}>
                    ⏱ {countdown}
                  </span>
                )}
                {deadlinePassed && (
                  <span className="habit-deadline-badge deadline-passed">⏰ Time's up!</span>
                )}
              </>
            )}
            {habit.deadline && isCompleted && (
              <span className="habit-deadline-badge deadline-done">⏰ Before {habit.deadline}</span>
            )}
            {habit.deadline && isMissed && !isCompleted && (
              <span className="habit-deadline-badge deadline-passed">⏰ Missed by {habit.deadline}</span>
            )}
          </div>
        </div>
      </div>
      <div className="habit-actions-v2">
        {!isCompleted && !isMissed && (
          <button className="habit-btn habit-btn-complete" disabled={busy} onClick={() => onComplete(habit.id)}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
            +10 XP
          </button>
        )}
        <button className="habit-btn habit-btn-delete" disabled={busy} onClick={() => onDelete(habit.id)} title="Delete habit">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="3 6 5 6 21 6" />
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
          </svg>
        </button>
      </div>
    </li>
  );
}

export default HabitCard;
