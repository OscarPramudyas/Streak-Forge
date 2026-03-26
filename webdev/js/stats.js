import { supabase } from "./supabaseClient.js";

export async function getUserStats(userId) {
  const { data, error } = await supabase
    .from("user_stats")
    .select("xp, level, streak, last_completed_date")
    .eq("user_id", userId)
    .single();

  if (error) throw error;
  return data;
}

export async function getWeeklyProgress(userId) {
  const today = new Date();
  const start = new Date(today);
  start.setDate(today.getDate() - 6);

  const startIso = toDateIso(start);
  const endIso = toDateIso(today);

  const { data, error } = await supabase
    .from("habit_logs")
    .select("date, status, habits!inner(user_id)")
    .eq("habits.user_id", userId)
    .gte("date", startIso)
    .lte("date", endIso);

  if (error) throw error;

  const map = new Map();

  for (let i = 0; i < 7; i += 1) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const key = toDateIso(d);
    map.set(key, { date: key, completed: 0, missed: 0 });
  }

  for (const row of data ?? []) {
    const bucket = map.get(row.date);
    if (!bucket) continue;

    if (row.status === "completed") bucket.completed += 1;
    if (row.status === "missed") bucket.missed += 1;
  }

  return [...map.values()];
}

export async function getCompletionRate(userId) {
  const { data, error } = await supabase
    .from("habit_logs")
    .select("status, habits!inner(user_id)")
    .eq("habits.user_id", userId);

  if (error) throw error;

  const completed = (data ?? []).filter((row) => row.status === "completed").length;
  const total = (data ?? []).length;

  if (total === 0) return 0;
  return Math.round((completed / total) * 100);
}

function toDateIso(date) {
  return date.toISOString().slice(0, 10);
}
