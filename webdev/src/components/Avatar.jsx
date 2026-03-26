import { getTierInfo } from "./LevelUpModal";

function Avatar({ level, xp }) {
  const tierInfo = getTierInfo(level);
  const nextLevelXP = level * 100;
  const currentLevelXP = (level - 1) * 100;
  const progress = Math.min(100, Math.round(((xp - currentLevelXP) / (nextLevelXP - currentLevelXP)) * 100));

  return (
    <div className="avatar-card-v2">
      <div className="avatar-header">
        <div className="avatar-icon-v2" style={{ background: tierInfo.gradient }}>
          {tierInfo.svgIcon}
        </div>
        <div>
          <p className="avatar-tier" style={{ color: tierInfo.color }}>{tierInfo.name}</p>
          <p className="avatar-level-text">Level {level}</p>
        </div>
      </div>
      <div className="avatar-progress-wrap">
        <div className="avatar-progress-bar">
          <div
            className="avatar-progress-fill"
            style={{ width: `${progress}%`, background: tierInfo.gradient }}
          />
        </div>
        <p className="avatar-progress-label">{xp} / {nextLevelXP} XP</p>
      </div>
    </div>
  );
}

export default Avatar;
