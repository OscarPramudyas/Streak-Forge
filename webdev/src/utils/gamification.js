export function addXP(currentXP) {
  return Math.max(0, currentXP + 10);
}

export function calculateLevel(xp) {
  return Math.floor(Math.max(0, xp) / 100) + 1;
}

export function updateStreak(lastCompletedDate) {
  if (!lastCompletedDate) return 1;

  const today = startOfDay(new Date());
  const last = startOfDay(new Date(lastCompletedDate));
  const oneDay = 24 * 60 * 60 * 1000;
  const diff = Math.round((today - last) / oneDay);

  if (diff === 0) return null;
  if (diff === 1) return "increment";
  return "reset";
}

export function applyPenalty(userStats) {
  const penalizedXP = Math.max(0, (userStats?.xp || 0) - 20);
  return {
    ...userStats,
    xp: penalizedXP,
    level: calculateLevel(penalizedXP),
    streak: 0,
  };
}

function startOfDay(date) {
  const value = new Date(date);
  value.setHours(0, 0, 0, 0);
  return value;
}
