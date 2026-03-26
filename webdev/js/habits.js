import { supabase } from "./supabaseClient.js";

const XP_GAIN = 10;
const XP_PENALTY = 20;

export async function createHabit(userId, name) {
  const payload = { user_id: userId, name: name.trim() };

  const { data, error } = await supabase
    .from("habits")
    .insert(payload)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function getHabits(userId) {
  const { data, error } = await supabase
    .from("habits")
    .select("id, name, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: true });

  if (error) throw error;
  return data ?? [];
}

export async function completeHabit(userId, habitId) {
  const today = todayIso();

  const { data: existing, error: existingError } = await supabase
    .from("habit_logs")
    .select("id, status")
    .eq("habit_id", habitId)
    .eq("date", today)
    .maybeSingle();

  if (existingError) throw existingError;

  if (existing?.status === "completed") {
    throw new Error("Habit already completed today.");
  }

  const { error: logError } = await supabase
    .from("habit_logs")
    .upsert({ habit_id: habitId, date: today, status: "completed" }, { onConflict: "habit_id,date" });
  if (logError) throw logError;

  const stats = await getUserStatsRow(userId);
  const nextXp = Math.max(0, stats.xp + XP_GAIN);
  const streak = await calculateStreak(userId);
  const level = calculateLevel(nextXp);

  const { error: updateError } = await supabase
    .from("user_stats")
    .update({ xp: nextXp, level, streak, last_completed_date: today })
    .eq("user_id", userId);
  if (updateError) throw updateError;

  return { xp: nextXp, level, streak };
}

export async function calculateStreak(userId) {
  const { data, error } = await supabase
    .from("habit_logs")
    .select("date, habits!inner(user_id)")
    .eq("status", "completed")
    .eq("habits.user_id", userId)
    .order("date", { ascending: false });

  if (error) throw error;

  const uniqueDays = [...new Set((data ?? []).map((log) => log.date))];
  if (uniqueDays.length === 0) return 0;

  const dayMs = 24 * 60 * 60 * 1000;
  let streak = 0;
  let cursor = new Date(`${todayIso()}T00:00:00`);

  for (const dateText of uniqueDays) {
    const logDate = new Date(`${dateText}T00:00:00`);
    const diff = Math.round((cursor - logDate) / dayMs);

    if (diff === 0) {
      streak += 1;
      cursor = new Date(cursor.getTime() - dayMs);
      continue;
    }

    if (diff === 1 && streak === 0) {
      streak += 1;
      cursor = new Date(logDate.getTime() - dayMs);
      continue;
    }

    break;
  }

  return streak;
}

export async function applyPunishment(userId, habitId) {
  const today = todayIso();

  const { error: logError } = await supabase
    .from("habit_logs")
    .upsert({ habit_id: habitId, date: today, status: "missed" }, { onConflict: "habit_id,date" });
  if (logError) throw logError;

  const stats = await getUserStatsRow(userId);
  const nextXp = Math.max(0, stats.xp - XP_PENALTY);
  const nextLevel = calculateLevel(nextXp);

  const { error: updateError } = await supabase
    .from("user_stats")
    .update({ xp: nextXp, level: nextLevel, streak: 0 })
    .eq("user_id", userId);

  if (updateError) throw updateError;

  return { xp: nextXp, level: nextLevel, streak: 0 };
}

export function calculateLevel(xp) {
  return Math.floor(xp / 100) + 1;
}

async function getUserStatsRow(userId) {
  const { data, error } = await supabase
    .from("user_stats")
    .select("xp, level, streak")
    .eq("user_id", userId)
    .single();

  if (error) throw error;
  return data;
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}
