function PenaltyModal({ habitName, xpLost, onClose }) {
  return (
    <div className="pen-overlay" onClick={onClose}>
      <div className="pen-box" onClick={(e) => e.stopPropagation()}>
        {/* Warning Icon */}
        <div className="pen-icon-wrap">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
        </div>

        {/* Title */}
        <h2 className="pen-title">THE FORGE GROWS COLD</h2>

        {/* Message */}
        <p className="pen-desc">
          You have failed to maintain your discipline.
          Your streaks have withered, and your soul has weakened.
        </p>

        {/* Habit name */}
        {habitName && (
          <div className="pen-habit-tag">
            <span className="pen-habit-label">FAILED DISCIPLINE</span>
            <span className="pen-habit-name">{habitName}</span>
          </div>
        )}

        {/* Punishment box */}
        <div className="pen-punishment">
          <span className="pen-punishment-label">PUNISHMENT APPLIED</span>
          <span className="pen-punishment-text">XP Lost &amp; Streaks Reset</span>
          <span className="pen-xp-amount">−{xpLost || 20} XP</span>
        </div>

        {/* Button */}
        <button className="pen-btn" onClick={onClose}>
          I WILL ENDURE
        </button>
      </div>
    </div>
  );
}

export default PenaltyModal;
