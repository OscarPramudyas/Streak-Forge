export function showMessage(text, type = "ok") {
  const box = document.getElementById("messageBox");
  box.textContent = text;
  box.className = `message ${type}`;
}

export function clearMessage() {
  showMessage("", "ok");
}

export function renderStats(stats) {
  document.getElementById("xpValue").textContent = String(stats.xp ?? 0);
  document.getElementById("levelValue").textContent = String(stats.level ?? 1);
  document.getElementById("streakValue").textContent = `${stats.streak ?? 0} 🔥`;
  document.getElementById("avatarValue").textContent = avatarByLevel(stats.level ?? 1);
}

export function renderHabits(habits, onComplete, onMiss) {
  const list = document.getElementById("habitList");
  list.innerHTML = "";

  if (!habits.length) {
    const li = document.createElement("li");
    li.className = "habit-item";
    li.textContent = "No habits yet. Add your first habit.";
    list.appendChild(li);
    return;
  }

  for (const habit of habits) {
    const li = document.createElement("li");
    li.className = "habit-item";

    const name = document.createElement("span");
    name.className = "habit-name";
    name.textContent = habit.name;

    const actions = document.createElement("div");
    actions.className = "habit-actions";

    const completeBtn = document.createElement("button");
    completeBtn.className = "btn accent";
    completeBtn.textContent = "Complete (+10 XP)";
    completeBtn.addEventListener("click", () => onComplete(habit.id));

    const missBtn = document.createElement("button");
    missBtn.className = "btn ghost";
    missBtn.textContent = "Missed (-20 XP)";
    missBtn.addEventListener("click", () => onMiss(habit.id));

    actions.appendChild(completeBtn);
    actions.appendChild(missBtn);

    li.appendChild(name);
    li.appendChild(actions);
    list.appendChild(li);
  }
}

export function renderWeeklyProgress(weekly) {
  const box = document.getElementById("weeklyProgress");
  box.innerHTML = "";

  for (const day of weekly) {
    const item = document.createElement("div");
    item.className = "day-box";
    item.innerHTML = `
      <div>${day.date.slice(5)}</div>
      <div>✅ ${day.completed}</div>
      <div>❌ ${day.missed}</div>
    `;
    box.appendChild(item);
  }
}

export function renderCompletionRate(rate) {
  const p = document.getElementById("completionRate");
  p.textContent = `Habit completion rate: ${rate}%`;
}

export function setAuthView(isLoggedIn) {
  document.getElementById("authSection").hidden = isLoggedIn;
  document.getElementById("appSection").hidden = !isLoggedIn;
  document.getElementById("logoutBtn").hidden = !isLoggedIn;
}

export function setActiveTab(tabName) {
  const dashboardTab = document.getElementById("dashboardTab");
  const statsTab = document.getElementById("statsTab");
  const dashboardPanel = document.getElementById("dashboardPanel");
  const statsPanel = document.getElementById("statsPanel");

  if (tabName === "dashboard") {
    dashboardTab.classList.add("active");
    statsTab.classList.remove("active");
    dashboardPanel.hidden = false;
    statsPanel.hidden = true;
    return;
  }

  statsTab.classList.add("active");
  dashboardTab.classList.remove("active");
  statsPanel.hidden = false;
  dashboardPanel.hidden = true;
}

function avatarByLevel(level) {
  if (level <= 3) return "Beginner ⚒️";
  if (level <= 7) return "Intermediate 🛡️";
  return "Advanced 👑";
}
