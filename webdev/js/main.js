import { getCurrentUser, login, logout, onAuthStateChange, register } from "./auth.js";
import { applyPunishment, completeHabit, createHabit, getHabits } from "./habits.js";
import { getCompletionRate, getUserStats, getWeeklyProgress } from "./stats.js";
import {
  clearMessage,
  renderCompletionRate,
  renderHabits,
  renderStats,
  renderWeeklyProgress,
  setActiveTab,
  setAuthView,
  showMessage,
} from "./ui.js";

let currentUser = null;

async function init() {
  bindEvents();

  onAuthStateChange(async (user) => {
    currentUser = user;
    await refreshApp();
  });

  currentUser = await getCurrentUser();
  await refreshApp();
}

function bindEvents() {
  document.getElementById("registerBtn").addEventListener("click", handleRegister);
  document.getElementById("loginBtn").addEventListener("click", handleLogin);
  document.getElementById("logoutBtn").addEventListener("click", handleLogout);

  document.getElementById("habitForm").addEventListener("submit", handleCreateHabit);

  document.getElementById("dashboardTab").addEventListener("click", () => {
    setActiveTab("dashboard");
  });

  document.getElementById("statsTab").addEventListener("click", async () => {
    setActiveTab("stats");
    if (currentUser) await loadStatsPanel(currentUser.id);
  });
}

async function handleRegister() {
  try {
    clearMessage();
    const email = document.getElementById("emailInput").value.trim();
    const password = document.getElementById("passwordInput").value;

    if (!email || !password) {
      throw new Error("Email and password are required.");
    }

    await register(email, password);
    showMessage("Registered successfully. You can now log in.", "ok");
  } catch (error) {
    showMessage(error.message, "error");
  }
}

async function handleLogin() {
  try {
    clearMessage();
    const email = document.getElementById("emailInput").value.trim();
    const password = document.getElementById("passwordInput").value;

    await login(email, password);
    showMessage("Welcome back!", "ok");
  } catch (error) {
    showMessage(error.message, "error");
  }
}

async function handleLogout() {
  try {
    await logout();
    showMessage("Logged out.", "ok");
  } catch (error) {
    showMessage(error.message, "error");
  }
}

async function handleCreateHabit(event) {
  event.preventDefault();

  if (!currentUser) return;

  try {
    const input = document.getElementById("habitNameInput");
    const name = input.value.trim();

    if (!name) throw new Error("Habit name is required.");

    await createHabit(currentUser.id, name);
    input.value = "";

    await loadDashboard(currentUser.id);
    showMessage("Habit created.", "ok");
  } catch (error) {
    showMessage(error.message, "error");
  }
}

async function handleCompleteHabit(habitId) {
  if (!currentUser) return;

  try {
    await completeHabit(currentUser.id, habitId);
    await refreshUserPanels(currentUser.id);
    showMessage("Great work! Habit completed.", "ok");
  } catch (error) {
    showMessage(error.message, "error");
  }
}

async function handleMissHabit(habitId) {
  if (!currentUser) return;

  try {
    await applyPunishment(currentUser.id, habitId);
    await refreshUserPanels(currentUser.id);
    showMessage("Penalty applied. Streak reset.", "error");
  } catch (error) {
    showMessage(error.message, "error");
  }
}

async function refreshApp() {
  if (!currentUser) {
    setAuthView(false);
    return;
  }

  setAuthView(true);
  setActiveTab("dashboard");
  await refreshUserPanels(currentUser.id);
}

async function refreshUserPanels(userId) {
  await loadDashboard(userId);
  await loadTopStats(userId);
}

async function loadDashboard(userId) {
  const habits = await getHabits(userId);
  renderHabits(habits, handleCompleteHabit, handleMissHabit);
}

async function loadTopStats(userId) {
  const stats = await getUserStats(userId);
  renderStats(stats);
}

async function loadStatsPanel(userId) {
  const weekly = await getWeeklyProgress(userId);
  const rate = await getCompletionRate(userId);

  renderWeeklyProgress(weekly);
  renderCompletionRate(rate);
}

init().catch((error) => {
  showMessage(`Initialization failed: ${error.message}`, "error");
});
