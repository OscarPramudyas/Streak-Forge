/**
 * localDB.js — localStorage-based backend for StreakForge
 * Replaces Supabase with instant, offline-first persistence.
 */

const KEYS = {
    users: "sf_users",
    currentUser: "sf_current_user",
    habits: "sf_habits",
    logs: "sf_logs",
    stats: "sf_stats",
    profiles: "sf_profiles",
    achievements: "sf_achievements",
    autoMissed: "sf_auto_missed",
};

function read(key) {
    try {
        return JSON.parse(localStorage.getItem(key)) || null;
    } catch {
        return null;
    }
}

function write(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
}

function uuid() {
    return crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

// ─── Auth ───────────────────────────────────────────────

export function register(email, password) {
    const users = read(KEYS.users) || [];
    const existing = users.find((u) => u.email === email);
    if (existing) throw new Error("An account with this email already exists.");
    if (password.length < 6) throw new Error("Password must be at least 6 characters.");

    const newUser = { id: uuid(), email, password };
    users.push(newUser);
    write(KEYS.users, users);

    const safeUser = { id: newUser.id, email: newUser.email };
    write(KEYS.currentUser, safeUser);

    // Init stats for new user
    const allStats = read(KEYS.stats) || {};
    if (!allStats[newUser.id]) {
        allStats[newUser.id] = { xp: 0, level: 1, streak: 0, last_completed_date: null };
        write(KEYS.stats, allStats);
    }

    return safeUser;
}

export function login(email, password) {
    const users = read(KEYS.users) || [];
    const found = users.find((u) => u.email === email && u.password === password);
    if (!found) throw new Error("Invalid email or password.");

    const safeUser = { id: found.id, email: found.email };
    write(KEYS.currentUser, safeUser);
    return safeUser;
}

export function logout() {
    localStorage.removeItem(KEYS.currentUser);
}

export function getUser() {
    return read(KEYS.currentUser);
}

// ─── Habits ─────────────────────────────────────────────

export function getHabits(userId) {
    const all = read(KEYS.habits) || [];
    return all
        .filter((h) => h.user_id === userId)
        .sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
}

export function createHabit(userId, name, deadline = null) {
    const all = read(KEYS.habits) || [];
    const habit = {
        id: uuid(),
        user_id: userId,
        name,
        deadline: deadline || null,
        created_at: new Date().toISOString(),
    };
    all.push(habit);
    write(KEYS.habits, all);
    return { id: habit.id, name: habit.name, deadline: habit.deadline, created_at: habit.created_at };
}

export function deleteHabit(habitId) {
    // Remove habit
    const all = read(KEYS.habits) || [];
    write(KEYS.habits, all.filter((h) => h.id !== habitId));
    // Remove associated logs
    const logs = read(KEYS.logs) || [];
    write(KEYS.logs, logs.filter((l) => l.habit_id !== habitId));
}

// ─── Habit Logs ─────────────────────────────────────────

export function getLogsForDate(habitIds, date) {
    const all = read(KEYS.logs) || [];
    const map = {};
    all.forEach((log) => {
        if (habitIds.includes(log.habit_id) && log.date === date) {
            map[log.habit_id] = log.status;
        }
    });
    return map;
}

export function upsertLog(habitId, date, status) {
    const all = read(KEYS.logs) || [];
    const idx = all.findIndex((l) => l.habit_id === habitId && l.date === date);
    if (idx >= 0) {
        all[idx].status = status;
    } else {
        all.push({ id: uuid(), habit_id: habitId, date, status });
    }
    write(KEYS.logs, all);
}

export function getExistingLog(habitId, date) {
    const all = read(KEYS.logs) || [];
    return all.find((l) => l.habit_id === habitId && l.date === date) || null;
}

export function getLogsForRange(userId, startDate, endDate) {
    const habits = getHabits(userId);
    const habitIds = habits.map((h) => h.id);
    const all = read(KEYS.logs) || [];
    return all.filter(
        (l) => habitIds.includes(l.habit_id) && l.date >= startDate && l.date <= endDate
    );
}

// ─── User Stats ─────────────────────────────────────────

export function getStats(userId) {
    const all = read(KEYS.stats) || {};
    return all[userId] || { xp: 0, level: 1, streak: 0, last_completed_date: null };
}

export function updateStats(userId, patch) {
    const all = read(KEYS.stats) || {};
    const current = all[userId] || { xp: 0, level: 1, streak: 0, last_completed_date: null };
    all[userId] = { ...current, ...patch };
    write(KEYS.stats, all);
    return all[userId];
}

export function ensureUserStats(userId) {
    const all = read(KEYS.stats) || {};
    if (!all[userId]) {
        all[userId] = { xp: 0, level: 1, streak: 0, last_completed_date: null };
        write(KEYS.stats, all);
    }
    return all[userId];
}

// ─── Profile ────────────────────────────────────────────

export function getProfile(userId) {
    const all = read(KEYS.profiles) || {};
    return all[userId] || { displayName: "", avatar: "" };
}

export function updateProfile(userId, patch) {
    const all = read(KEYS.profiles) || {};
    const current = all[userId] || { displayName: "", avatar: "" };
    all[userId] = { ...current, ...patch };
    write(KEYS.profiles, all);

    // Also update currentUser display info
    const currentUser = read(KEYS.currentUser);
    if (currentUser && currentUser.id === userId) {
        write(KEYS.currentUser, { ...currentUser, ...patch });
    }

    return all[userId];
}

export function changePassword(userId, currentPassword, newPassword) {
    const users = read(KEYS.users) || [];
    const idx = users.findIndex((u) => u.id === userId);
    if (idx < 0) throw new Error("User not found.");
    if (users[idx].password !== currentPassword) throw new Error("Current password is incorrect.");
    if (newPassword.length < 6) throw new Error("New password must be at least 6 characters.");
    users[idx].password = newPassword;
    write(KEYS.users, users);
}

export function deleteAccount(userId) {
    // Remove all user data
    const users = read(KEYS.users) || [];
    write(KEYS.users, users.filter((u) => u.id !== userId));

    const habits = read(KEYS.habits) || [];
    const userHabitIds = habits.filter((h) => h.user_id === userId).map((h) => h.id);
    write(KEYS.habits, habits.filter((h) => h.user_id !== userId));

    const logs = read(KEYS.logs) || [];
    write(KEYS.logs, logs.filter((l) => !userHabitIds.includes(l.habit_id)));

    const allStats = read(KEYS.stats) || {};
    delete allStats[userId];
    write(KEYS.stats, allStats);

    const allProfiles = read(KEYS.profiles) || {};
    delete allProfiles[userId];
    write(KEYS.profiles, allProfiles);

    localStorage.removeItem(KEYS.currentUser);

    const allAch = read(KEYS.achievements) || {};
    delete allAch[userId];
    write(KEYS.achievements, allAch);
}

// ─── Achievements ───────────────────────────────────────

export function getUnlockedAchievements(userId) {
    const all = read(KEYS.achievements) || {};
    return all[userId] || [];
}

export function saveUnlockedAchievements(userId, unlockedIds) {
    const all = read(KEYS.achievements) || {};
    all[userId] = unlockedIds;
    write(KEYS.achievements, all);
}

export function getTotalCompleted(userId) {
    const habits = getHabits(userId);
    const habitIds = habits.map((h) => h.id);
    const logs = read(KEYS.logs) || [];
    return logs.filter((l) => habitIds.includes(l.habit_id) && l.status === "completed").length;
}

// ─── Auto-Miss Tracking ─────────────────────────────────
// Tracks the last date auto-penalty was applied, per user.
// Prevents running the penalty more than once per day.

export function getAutoMissedDate(userId) {
    const all = read(KEYS.autoMissed) || {};
    return all[userId] || null;
}

export function setAutoMissedDate(userId, dateStr) {
    const all = read(KEYS.autoMissed) || {};
    all[userId] = dateStr;
    write(KEYS.autoMissed, all);
}
