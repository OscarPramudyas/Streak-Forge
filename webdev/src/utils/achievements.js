/**
 * achievements.js — Achievement definitions & unlock logic for StreakForge
 */

export const ACHIEVEMENTS = [
  {
    id: "first_strike",
    title: "First Strike",
    description: "Complete your very first habit.",
    benefit: "+50 Bonus XP & Forge Initiate badge",
    icon: "⚡",
    color: "#f59e0b",
    gradient: "linear-gradient(135deg, #f59e0b, #d97706)",
    requirement: "1 habit completed",
    check: ({ totalCompleted }) => totalCompleted >= 1,
  },
  {
    id: "week_of_iron",
    title: "Week of Iron",
    description: "Maintain a 7-day streak on any habit.",
    benefit: "Unlock Iron Frame profile border",
    icon: "🛡️",
    color: "#6366f1",
    gradient: "linear-gradient(135deg, #6366f1, #4f46e5)",
    requirement: "7 day streak",
    check: ({ streak }) => streak >= 7,
  },
  {
    id: "ascending",
    title: "Ascending",
    description: "Reach Level 10.",
    benefit: "Unlock Ascending title & gold avatar glow",
    icon: "🚀",
    color: "#10b981",
    gradient: "linear-gradient(135deg, #10b981, #059669)",
    requirement: "Level 10",
    check: ({ level }) => level >= 10,
  },
  {
    id: "master_of_forge",
    title: "Master of Forge",
    description: "Complete 50 total habits.",
    benefit: "Unlock Master of Forge title & exclusive theme",
    icon: "🔨",
    color: "#ef4444",
    gradient: "linear-gradient(135deg, #ef4444, #dc2626)",
    requirement: "50 habits completed",
    check: ({ totalCompleted }) => totalCompleted >= 50,
  },
  {
    id: "on_fire",
    title: "On Fire",
    description: "Maintain a 30-day streak.",
    benefit: "Unlock Fire Aura animation on profile",
    icon: "🔥",
    color: "#f97316",
    gradient: "linear-gradient(135deg, #f97316, #ea580c)",
    requirement: "30 day streak",
    check: ({ streak }) => streak >= 30,
  },
  {
    id: "centurion",
    title: "Centurion",
    description: "Complete 100 total habits.",
    benefit: "Unlock Centurion badge & special XP multiplier",
    icon: "💯",
    color: "#8b5cf6",
    gradient: "linear-gradient(135deg, #8b5cf6, #7c3aed)",
    requirement: "100 habits completed",
    check: ({ totalCompleted }) => totalCompleted >= 100,
  },
  {
    id: "consistency_king",
    title: "Consistency King",
    description: "Create and track 5 different habits.",
    benefit: "Unlock Consistency King title",
    icon: "👑",
    color: "#eab308",
    gradient: "linear-gradient(135deg, #eab308, #ca8a04)",
    requirement: "5 habits tracked",
    check: ({ totalHabits }) => totalHabits >= 5,
  },
  {
    id: "legend",
    title: "Forge Legend",
    description: "Reach Level 25.",
    benefit: "Unlock Legendary aura & exclusive Forge Legend status",
    icon: "🌟",
    color: "#ec4899",
    gradient: "linear-gradient(135deg, #ec4899, #db2777)",
    requirement: "Level 25",
    check: ({ level }) => level >= 25,
  },
];

/**
 * Compute which achievements are unlocked given user data.
 * @param {object} params
 * @param {number} params.totalCompleted - total habit completions ever
 * @param {number} params.streak - current streak
 * @param {number} params.level - current level
 * @param {number} params.totalHabits - number of habits created
 * @param {string[]} params.alreadyUnlocked - ids already stored as unlocked
 * @returns {{ newlyUnlocked: string[], allUnlocked: string[] }}
 */
export function computeAchievements({ totalCompleted, streak, level, totalHabits, alreadyUnlocked = [] }) {
  const context = { totalCompleted, streak, level, totalHabits };
  const newlyUnlocked = [];

  for (const ach of ACHIEVEMENTS) {
    if (!alreadyUnlocked.includes(ach.id) && ach.check(context)) {
      newlyUnlocked.push(ach.id);
    }
  }

  return {
    newlyUnlocked,
    allUnlocked: [...alreadyUnlocked, ...newlyUnlocked],
  };
}
