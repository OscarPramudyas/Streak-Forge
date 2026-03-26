import { useEffect, useState } from "react";
import * as db from "../services/localDB";
import { ACHIEVEMENTS, computeAchievements } from "../utils/achievements";

function LockIcon() {
  return (
    <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

function UnlockIcon() {
  return (
    <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 9.9-1" />
    </svg>
  );
}

function AchievementCard({ achievement, isUnlocked, isNew }) {
  const [popped, setPopped] = useState(false);

  useEffect(() => {
    if (isNew) {
      const t = setTimeout(() => setPopped(true), 50);
      return () => clearTimeout(t);
    }
  }, [isNew]);

  return (
    <div
      className={`ach-card ${isUnlocked ? "ach-unlocked" : "ach-locked"} ${isNew && popped ? "ach-pop" : ""}`}
      style={isUnlocked ? { "--ach-gradient": achievement.gradient, "--ach-color": achievement.color } : {}}
    >
      {/* Icon area */}
      <div className={`ach-icon-wrap ${isUnlocked ? "ach-icon-unlocked" : "ach-icon-locked"}`}>
        {isUnlocked ? (
          <>
            <span className="ach-emoji">{achievement.icon}</span>
            <div className="ach-unlock-badge">
              <UnlockIcon />
            </div>
          </>
        ) : (
          <div className="ach-lock-icon">
            <LockIcon />
          </div>
        )}
      </div>

      {/* Content */}
      <div className="ach-content">
        <div className="ach-header">
          <h3 className={`ach-title ${isUnlocked ? "ach-title-unlocked" : ""}`}>
            {achievement.title}
          </h3>
          {isNew && (
            <span className="ach-new-badge">NEW!</span>
          )}
          {isUnlocked && !isNew && (
            <span className="ach-done-badge">✓ Unlocked</span>
          )}
        </div>
        <p className="ach-desc">{achievement.description}</p>
        <div className="ach-benefit-row">
          <span className="ach-benefit-label">🎁 Benefit:</span>
          <span className={`ach-benefit-text ${isUnlocked ? "ach-benefit-active" : ""}`}>
            {achievement.benefit}
          </span>
        </div>
        <div className="ach-req">
          <span className="ach-req-label">Requirement:</span>
          <span className="ach-req-value">{achievement.requirement}</span>
        </div>
      </div>
    </div>
  );
}

function Achievements({ auth }) {
  const { user, stats } = auth;
  const [unlockedIds, setUnlockedIds] = useState([]);
  const [newlyUnlockedIds, setNewlyUnlockedIds] = useState([]);
  const [totalHabits, setTotalHabits] = useState(0);
  const [totalCompleted, setTotalCompleted] = useState(0);
  const [showUnlockModal, setShowUnlockModal] = useState(null); // achievement id

  useEffect(() => {
    if (!user) return;

    const habits = db.getHabits(user.id);
    const completed = db.getTotalCompleted(user.id);
    const stored = db.getUnlockedAchievements(user.id);

    setTotalHabits(habits.length);
    setTotalCompleted(completed);

    const { newlyUnlocked, allUnlocked } = computeAchievements({
      totalCompleted: completed,
      streak: stats?.streak || 0,
      level: stats?.level || 1,
      totalHabits: habits.length,
      alreadyUnlocked: stored,
    });

    if (newlyUnlocked.length > 0) {
      db.saveUnlockedAchievements(user.id, allUnlocked);
      setNewlyUnlockedIds(newlyUnlocked);
      // Show unlock modal for first new achievement
      setShowUnlockModal(newlyUnlocked[0]);
    }

    setUnlockedIds(allUnlocked);
  }, [user, stats]);

  const unlockedCount = unlockedIds.length;
  const totalCount = ACHIEVEMENTS.length;
  const progress = Math.round((unlockedCount / totalCount) * 100);

  // Sort: unlocked first, then locked
  const sorted = [...ACHIEVEMENTS].sort((a, b) => {
    const aU = unlockedIds.includes(a.id);
    const bU = unlockedIds.includes(b.id);
    if (aU && !bU) return -1;
    if (!aU && bU) return 1;
    return 0;
  });

  const modalAch = showUnlockModal ? ACHIEVEMENTS.find(a => a.id === showUnlockModal) : null;

  return (
    <section className="ach-page">
      {/* Header */}
      <div className="ach-page-header">
        <h1 className="ach-page-title">Achievements</h1>
        <p className="ach-page-sub">Unlock prizes by completing legendary feats.</p>

        {/* Progress bar */}
        <div className="ach-progress-wrap">
          <div className="ach-progress-info">
            <span className="ach-progress-label">
              🏆 {unlockedCount} / {totalCount} Unlocked
            </span>
            <span className="ach-progress-pct">{progress}%</span>
          </div>
          <div className="ach-progress-bar">
            <div
              className="ach-progress-fill"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Stats breakdown */}
        <div className="ach-stats-row">
          <div className="ach-stat-pill">
            <span>⚡</span>
            <span>Level {stats?.level || 1}</span>
          </div>
          <div className="ach-stat-pill">
            <span>🔥</span>
            <span>{stats?.streak || 0} day streak</span>
          </div>
          <div className="ach-stat-pill">
            <span>✅</span>
            <span>{totalCompleted} completed</span>
          </div>
          <div className="ach-stat-pill">
            <span>📋</span>
            <span>{totalHabits} habits</span>
          </div>
        </div>
      </div>

      {/* Achievement Grid */}
      <div className="ach-grid">
        {sorted.map((ach) => (
          <AchievementCard
            key={ach.id}
            achievement={ach}
            isUnlocked={unlockedIds.includes(ach.id)}
            isNew={newlyUnlockedIds.includes(ach.id)}
          />
        ))}
      </div>

      {/* Unlock Celebration Modal */}
      {modalAch && (
        <div className="ach-modal-overlay" onClick={() => setShowUnlockModal(null)}>
          <div className="ach-modal-box" onClick={e => e.stopPropagation()}>
            <div className="ach-modal-confetti">
              {["🎉", "⭐", "✨", "🎊", "💥"].map((c, i) => (
                <span key={i} className="ach-confetti-piece" style={{ "--delay": `${i * 0.15}s`, "--x": `${(i - 2) * 30}px` }}>{c}</span>
              ))}
            </div>
            <div
              className="ach-modal-icon"
              style={{ background: modalAch.gradient }}
            >
              <span>{modalAch.icon}</span>
              <div className="ach-modal-unlock-anim">
                <UnlockIcon />
              </div>
            </div>
            <div className="ach-modal-badge">Achievement Unlocked! 🔓</div>
            <h2 className="ach-modal-title">{modalAch.title}</h2>
            <p className="ach-modal-desc">{modalAch.description}</p>
            <div className="ach-modal-benefit">
              <span>🎁</span>
              <span>{modalAch.benefit}</span>
            </div>
            {newlyUnlockedIds.length > 1 && (
              <p className="ach-modal-more">+{newlyUnlockedIds.length - 1} more achievement{newlyUnlockedIds.length > 2 ? "s" : ""} unlocked!</p>
            )}
            <button
              className="ach-modal-close"
              onClick={() => setShowUnlockModal(null)}
            >
              Awesome! 🎯
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

export default Achievements;
