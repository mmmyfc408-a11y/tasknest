/*
  TaskNest shared code (common.js) – loaded first on every page.
  Storage keys, load/save tasks, light/dark theme, date helpers, safe HTML and toasts.
  Plain (non-module) scripts on purpose: browsers block ES modules on file:// pages,
  and the project must open by double-clicking index.html. Everything here is global.
*/

const TASKS_STORAGE_KEY = "tasknest.tasks.v1";
const THEME_STORAGE_KEY = "tasknest.theme.v1";
const PRIORITY_ORDER = { High: 0, Medium: 1, Low: 2 };
const PRIORITIES = ["High", "Medium", "Low"];
const CATEGORIES = ["Study", "Work", "Personal"];

/** Short name for document.querySelector. */
const $ = (selector) => document.querySelector(selector);

/** A date as local YYYY-MM-DD text (not UTC). Today by default. */
function getLocalDateString(date = new Date()) {
  const pad = (number) => String(number).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** The YYYY-MM-DD date a number of days from today (negative = in the past). */
function getDateFromToday(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return getLocalDateString(date);
}

/** Read the saved tasks; an empty array if there are none or storage fails. */
function loadTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem(TASKS_STORAGE_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch (error) {
    console.warn("TaskNest could not read saved tasks.", error);
    return [];
  }
}

/** Save a tasks array as JSON so it survives a refresh. */
function saveTasks(taskArray) {
  try {
    localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(taskArray));
  } catch (error) {
    console.warn("TaskNest could not save tasks in this browser.", error);
  }
}

/** A unique id for a new task. */
function createTaskId() {
  return window.crypto?.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

/**
  Apply a theme. data-theme switches our CSS variables (style.css);
  data-bs-theme switches Bootstrap's components (navbar, modal, accordion...).
*/
function applyTheme(theme) {
  const isDark = theme === "dark";
  document.documentElement.dataset.theme = document.documentElement.dataset.bsTheme = isDark ? "dark" : "light";
  $("#theme-toggle").setAttribute("aria-pressed", String(isDark));
  $("#theme-toggle").setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
  $("#theme-icon").textContent = isDark ? "☀" : "☾";
  $("#theme-label").textContent = isDark ? "Light mode" : "Dark mode";
  $('meta[name="theme-color"]').content = isDark ? "#121722" : "#f4f7fb";
}

/** Switch light/dark and remember the choice. */
function toggleTheme() {
  const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(nextTheme);
  try {
    localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
  } catch (error) {
    console.warn("TaskNest could not save the theme preference.", error);
  }
}

/** Escape user text before putting it inside HTML (stops HTML/script injection). */
function escapeHTML(value) {
  const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  return String(value).replace(/[&<>"']/g, (character) => entities[character]);
}

/** YYYY-MM-DD → readable label such as "Dec 14, 2026", without a UTC shift. */
function formatDueDate(dateString) {
  if (!dateString) return "No due date";
  const [year, month, day] = dateString.split("-").map(Number);
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" }).format(new Date(year, month - 1, day));
}

/** "overdue", "today" or "normal" for one task (completed tasks are always "normal"). */
function getDueDateStatus(task) {
  const today = getLocalDateString();
  if (task.completed || task.dueDate > today) return "normal";
  return task.dueDate === today ? "today" : "overdue";
}

/** Show a short Bootstrap toast. type ("success", "danger", "info") only changes the dot colour. */
function showToast(message, type = "success") {
  let area = $("#toast-area");
  if (!area) {
    area = document.createElement("div");
    area.id = "toast-area";
    area.className = "toast-container position-fixed bottom-0 end-0 p-3";
    document.body.append(area);
  }
  const toast = document.createElement("div");
  toast.className = `toast tasknest-toast tasknest-toast--${type}`;
  toast.setAttribute("role", "status");
  toast.innerHTML = `
    <div class="d-flex align-items-center">
      <div class="toast-body"><span class="toast-dot" aria-hidden="true"></span>${escapeHTML(message)}</div>
      <button type="button" class="btn-close me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
    </div>`;
  area.append(toast);

  if (window.bootstrap) {
    toast.addEventListener("hidden.bs.toast", () => toast.remove());
    bootstrap.Toast.getOrCreateInstance(toast, { delay: 2600 }).show();
  } else { // Bootstrap JS missing: still show the message for a moment.
    toast.classList.add("show");
    setTimeout(() => toast.remove(), 2600);
  }
}

/** The saved theme, "light" by default or if storage is blocked. */
function loadThemePreference() {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

// Every page: apply the saved theme and connect the theme button.
applyTheme(loadThemePreference());
$("#theme-toggle").addEventListener("click", toggleTheme);
