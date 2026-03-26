import { supabase } from "./supabaseClient.js";

export async function register(email, password) {
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) throw error;

  if (data.user) {
    await ensureUserRows(data.user.id, data.user.email ?? email);
  }

  return data.user;
}

export async function login(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data.user;
}

export async function logout() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getCurrentUser() {
  const { data, error } = await supabase.auth.getUser();
  if (error) throw error;
  return data.user;
}

export function onAuthStateChange(callback) {
  return supabase.auth.onAuthStateChange((_event, session) => {
    callback(session?.user ?? null);
  });
}

async function ensureUserRows(userId, email) {
  const { error: userError } = await supabase
    .from("users")
    .upsert({ id: userId, email }, { onConflict: "id" });
  if (userError) throw userError;

  const { error: statsError } = await supabase
    .from("user_stats")
    .upsert({ user_id: userId, xp: 0, level: 1, streak: 0 }, { onConflict: "user_id" });
  if (statsError) throw statsError;
}
