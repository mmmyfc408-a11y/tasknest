/*
  TaskNest task manager
  --------------------
  This file uses browser APIs only: the DOM for the interface, event listeners
  for user actions, arrays for task operations, and localStorage for saving.
*/

// Keep the names in one place so tasks and the selected theme are easy to find.
const TASKS_STORAGE_KEY = "tasknest.tasks.v1";
const THEME_STORAGE_KEY = "tasknest.theme.v1";
const PRIORITY_ORDER = { High: 0, Medium: 1, Low: 2 };

// Find the HTML elements once; the functions below reuse these references.
const elements = {
  taskList: document.querySelector("#task-list"),
  emptyState: document.querySelector("#empty-state"),
  emptyTitle: document.querySelector("#empty-title"),
  emptyCopy: document.querySelector("#empty-copy"),
  visibleCount: document.querySelector("#visible-count"),
  totalCount: document.querySelector("#total-count"),
  completedCount: document.querySelector("#completed-count"),
  pendingCount: document.querySelector("#pending-count"),
  overdueCount: document.querySelector("#overdue-count"),
  searchInput: document.querySelector("#search-input"),
  statusFilter: document.querySelector("#status-filter"),
  priorityFilter: document.querySelector("#priority-filter"),
  categoryFilter: document.querySelector("#category-filter"),
  sortSelect: document.querySelector("#sort-select"),
  themeToggle: document.querySelector("#theme-toggle"),
  themeIcon: document.querySelector("#theme-icon"),
  themeLabel: document.querySelector("#theme-label"),
  taskDialog: document.querySelector("#task-dialog"),
  taskForm: document.querySelector("#task-form"),
  dialogTitle: document.querySelector("#dialog-title"),
  taskTitle: document.querySelector("#task-title"),
  taskDescription: document.querySelector("#task-description"),
  taskDueDate: document.querySelector("#task-due-date"),
  taskPriority: document.querySelector("#task-priority"),
  taskCategory: document.querySelector("#task-category"),
  titleError: document.querySelector("#title-error"),
  dateError: document.querySelector("#date-error"),
  formMessage: document.querySelector("#form-message"),
  saveButton: document.querySelector("#save-button")
};

// The main array is the in-memory copy of the tasks saved in localStorage.
let tasks = loadTasks();
let editingTaskId = null;

/** Return today's date in local YYYY-MM-DD form (not UTC). */
function getLocalDateString() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Read saved tasks safely and use an empty array if storage is unavailable. */
function loadTasks() {
  try {
    const savedTasks = localStorage.getItem(TASKS_STORAGE_KEY);
    const parsedTasks = savedTasks ? JSON.parse(savedTasks) : [];
    return Array.isArray(parsedTasks) ? parsedTasks : [];
  } catch (error) {
    console.warn("TaskNest could not read saved tasks.", error);
    return [];
  }
}

/** Save the current tasks array as JSON so it survives a page refresh. */
function saveTasks() {
  try {
    localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(tasks));
  } catch (error) {
    console.warn("TaskNest could not save tasks in this browser.", error);
  }
}

/** Read the user's chosen theme, defaulting to light mode. */
function loadThemePreference() {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === "dark" ? "dark" : "light";
  } catch (error) {
    console.warn("TaskNest could not read the saved theme.", error);
    return "light";
  }
}

/** Apply the selected theme to the root element and update the toggle label. */
function applyTheme(theme) {
  const isDark = theme === "dark";
  document.documentElement.dataset.theme = isDark ? "dark" : "light";
  elements.themeToggle.setAttribute("aria-pressed", String(isDark));
  elements.themeToggle.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
  elements.themeIcon.textContent = isDark ? "☀" : "☾";
  elements.themeLabel.textContent = isDark ? "Light mode" : "Dark mode";
  document.querySelector('meta[name="theme-color"]').content = isDark ? "#121722" : "#f4f7fb";
}

/** Change the light/dark theme and remember that preference in localStorage. */
function toggleTheme() {
  const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(nextTheme);
  try {
    localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
  } catch (error) {
    console.warn("TaskNest could not save the theme preference.", error);
  }
}

/** Escape text before inserting task data into the HTML template. */
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    };
    return entities[character];
  });
}

/** Convert a YYYY-MM-DD date to a readable label without a UTC shift. */
function formatDueDate(dateString) {
  if (!dateString) return "No due date";
  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" }).format(date);
}

/** Return the visual due-date state used by the dashboard and task cards. */
function getDueDateStatus(task) {
  if (task.completed) return "normal";
  const today = getLocalDateString();
  if (task.dueDate < today) return "overdue";
  if (task.dueDate === today) return "today";
  return "normal";
}

/** Update the four dashboard numbers using the complete, unfiltered task array. */
function renderDashboard() {
  const completed = tasks.filter((task) => task.completed).length;
  const pending = tasks.length - completed;
  const overdue = tasks.filter((task) => !task.completed && task.dueDate < getLocalDateString()).length;

  elements.totalCount.textContent = tasks.length;
  elements.completedCount.textContent = completed;
  elements.pendingCount.textContent = pending;
  elements.overdueCount.textContent = overdue;
}

/** Return a filtered and sorted copy, leaving the saved tasks array in its original order. */
function getVisibleTasks() {
  const searchText = elements.searchInput.value.trim().toLowerCase();
  const selectedStatus = elements.statusFilter.value;
  const selectedPriority = elements.priorityFilter.value;
  const selectedCategory = elements.categoryFilter.value;
  const sortBy = elements.sortSelect.value;

  const visibleTasks = tasks.filter((task) => {
    const matchesTitle = task.title.toLowerCase().includes(searchText);
    const matchesStatus = selectedStatus === "all"
      || (selectedStatus === "completed" && task.completed)
      || (selectedStatus === "active" && !task.completed);
    const matchesPriority = selectedPriority === "all" || task.priority === selectedPriority;
    const matchesCategory = selectedCategory === "all" || task.category === selectedCategory;
    return matchesTitle && matchesStatus && matchesPriority && matchesCategory;
  });

  // Sorting a copy keeps the original data and localStorage order untouched.
  visibleTasks.sort((firstTask, secondTask) => {
    if (sortBy === "priority") {
      return PRIORITY_ORDER[firstTask.priority] - PRIORITY_ORDER[secondTask.priority]
        || firstTask.dueDate.localeCompare(secondTask.dueDate);
    }
    return firstTask.dueDate.localeCompare(secondTask.dueDate)
      || PRIORITY_ORDER[firstTask.priority] - PRIORITY_ORDER[secondTask.priority];
  });

  return visibleTasks;
}

/** Build the HTML for one task card, including its state and accessible actions. */
function createTaskCard(task) {
  const status = getDueDateStatus(task);
  const dueLabel = status === "overdue"
    ? `Overdue · ${formatDueDate(task.dueDate)}`
    : status === "today"
      ? `Due today · ${formatDueDate(task.dueDate)}`
      : `Due ${formatDueDate(task.dueDate)}`;
  const statusClass = status === "overdue" ? "task-card--overdue" : status === "today" ? "task-card--today" : "";
  const priorityClass = `task-tag--${task.priority.toLowerCase()}`;
  const description = task.description ? escapeHTML(task.description) : "No description added.";

  return `
    <li class="task-card ${task.completed ? "task-card--completed" : ""} ${statusClass}" data-task-id="${escapeHTML(task.id)}">
      <button class="completion-toggle" type="button" data-action="toggle" aria-label="Mark ${escapeHTML(task.title)} as ${task.completed ? "active" : "completed"}" aria-pressed="${task.completed}">
        <span aria-hidden="true">✓</span>
      </button>
      <div class="task-main">
        <div class="task-title-line"><h3 class="task-title">${escapeHTML(task.title)}</h3></div>
        <p class="task-description">${description}</p>
        <div class="task-tags">
          <span class="task-tag ${priorityClass}">${escapeHTML(task.priority)} priority</span>
          <span class="task-tag">${escapeHTML(task.category)}</span>
          <span class="task-date">${escapeHTML(dueLabel)}</span>
        </div>
      </div>
      <div class="task-actions">
        <button class="icon-button" type="button" data-action="edit" aria-label="Edit ${escapeHTML(task.title)}" title="Edit task">✎</button>
        <button class="icon-button icon-button--delete" type="button" data-action="delete" aria-label="Delete ${escapeHTML(task.title)}" title="Delete task">×</button>
      </div>
    </li>`;
}

/** Render filtered tasks, update the visible count, and show the correct empty state. */
function renderTasks() {
  const visibleTasks = getVisibleTasks();
  elements.taskList.innerHTML = visibleTasks.map(createTaskCard).join("");
  elements.visibleCount.textContent = visibleTasks.length;

  const hasNoSavedTasks = tasks.length === 0;
  elements.emptyState.hidden = visibleTasks.length !== 0;
  elements.taskList.hidden = visibleTasks.length === 0;

  if (hasNoSavedTasks) {
    elements.emptyTitle.textContent = "A fresh start.";
    elements.emptyCopy.textContent = "Your task list is clear. Add a task when you’re ready.";
    document.querySelector("#empty-add-button").hidden = false;
  } else {
    elements.emptyTitle.textContent = "Nothing matches just now.";
    elements.emptyCopy.textContent = "Try another search or adjust the filters to see more tasks.";
    document.querySelector("#empty-add-button").hidden = true;
  }
}

/** Refresh dashboard and task cards after a task change or filter action. */
function renderApp() {
  renderDashboard();
  renderTasks();
}

/** Clear old validation text and accessibility error states before rechecking. */
function clearFormErrors() {
  elements.titleError.textContent = "";
  elements.dateError.textContent = "";
  elements.formMessage.textContent = "";
  elements.taskTitle.removeAttribute("aria-invalid");
  elements.taskDueDate.removeAttribute("aria-invalid");
}

/** Show a clear required-field message beside the affected input. */
function validateTaskForm() {
  clearFormErrors();
  const title = elements.taskTitle.value.trim();
  const dueDate = elements.taskDueDate.value;
  let firstInvalidField = null;

  if (!title) {
    elements.titleError.textContent = "Please enter a task title.";
    elements.taskTitle.setAttribute("aria-invalid", "true");
    firstInvalidField = elements.taskTitle;
  }

  if (!dueDate) {
    elements.dateError.textContent = "Please choose a due date.";
    elements.taskDueDate.setAttribute("aria-invalid", "true");
    firstInvalidField = firstInvalidField || elements.taskDueDate;
  } else if (Number.isNaN(new Date(`${dueDate}T00:00:00`).getTime())) {
    elements.dateError.textContent = "Please enter a valid due date.";
    elements.taskDueDate.setAttribute("aria-invalid", "true");
    firstInvalidField = firstInvalidField || elements.taskDueDate;
  }

  if (firstInvalidField) {
    elements.formMessage.textContent = "Please fix the highlighted fields before saving.";
    firstInvalidField.focus();
    return false;
  }

  return true;
}

/** Open the shared form dialog with empty defaults or the chosen task's values. */
function openTaskDialog(task = null) {
  editingTaskId = task ? task.id : null;
  clearFormErrors();
  elements.taskForm.reset();
  elements.dialogTitle.textContent = task ? "Edit task" : "Add a task";
  elements.saveButton.textContent = task ? "Save changes" : "Save task";

  if (task) {
    elements.taskTitle.value = task.title;
    elements.taskDescription.value = task.description || "";
    elements.taskDueDate.value = task.dueDate;
    elements.taskPriority.value = task.priority;
    elements.taskCategory.value = task.category;
  } else {
    elements.taskPriority.value = "Medium";
    elements.taskCategory.value = "Study";
  }

  elements.taskDialog.showModal();
  elements.taskTitle.focus();
}

/** Close the form and clear edit state so the next open starts fresh. */
function closeTaskDialog() {
  if (elements.taskDialog.open) elements.taskDialog.close();
  editingTaskId = null;
  clearFormErrors();
  elements.taskForm.reset();
}

/** Save a new task or update the task currently being edited. */
function handleTaskSubmit(event) {
  event.preventDefault();
  if (!validateTaskForm()) return;

  const formValues = {
    title: elements.taskTitle.value.trim(),
    description: elements.taskDescription.value.trim(),
    dueDate: elements.taskDueDate.value,
    priority: elements.taskPriority.value,
    category: elements.taskCategory.value
  };

  if (editingTaskId) {
    tasks = tasks.map((task) => task.id === editingTaskId ? { ...task, ...formValues } : task);
  } else {
    const newTask = {
      id: window.crypto && window.crypto.randomUUID ? window.crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      ...formValues,
      completed: false,
      createdAt: new Date().toISOString()
    };
    tasks.push(newTask);
  }

  saveTasks();
  renderApp();
  closeTaskDialog();
}

/** Handle complete, edit, and delete clicks using one event listener on the list. */
function handleTaskListClick(event) {
  const actionButton = event.target.closest("[data-action]");
  if (!actionButton) return;

  const taskCard = actionButton.closest("[data-task-id]");
  const task = tasks.find((savedTask) => savedTask.id === taskCard.dataset.taskId);
  if (!task) return;

  const action = actionButton.dataset.action;
  if (action === "toggle") {
    tasks = tasks.map((savedTask) => savedTask.id === task.id
      ? { ...savedTask, completed: !savedTask.completed }
      : savedTask);
    saveTasks();
    renderApp();
  } else if (action === "edit") {
    openTaskDialog(task);
  } else if (action === "delete") {
    if (window.confirm(`Delete “${task.title}”? This cannot be undone.`)) {
      tasks = tasks.filter((savedTask) => savedTask.id !== task.id);
      saveTasks();
      renderApp();
    }
  }
}

/** Start or close the dialog when either Add Task button is clicked. */
function handleNewTaskButtonClick() {
  openTaskDialog();
}

/** Re-render the visible task list when search, filter, or sort controls change. */
function handleViewControlChange() {
  renderTasks();
}

/** Clear the inline validation message as soon as the user edits a form field. */
function handleFormInput() {
  clearFormErrors();
}

/** Register events and draw the saved data when the page first loads. */
function initializeApp() {
  applyTheme(loadThemePreference());
  renderApp();

  document.querySelector("#new-task-button").addEventListener("click", handleNewTaskButtonClick);
  document.querySelector("#empty-add-button").addEventListener("click", handleNewTaskButtonClick);
  document.querySelector("#dialog-close").addEventListener("click", closeTaskDialog);
  document.querySelector("#cancel-button").addEventListener("click", closeTaskDialog);
  elements.taskForm.addEventListener("submit", handleTaskSubmit);
  elements.taskForm.addEventListener("input", handleFormInput);
  elements.taskList.addEventListener("click", handleTaskListClick);
  elements.searchInput.addEventListener("input", handleViewControlChange);
  elements.statusFilter.addEventListener("change", handleViewControlChange);
  elements.priorityFilter.addEventListener("change", handleViewControlChange);
  elements.categoryFilter.addEventListener("change", handleViewControlChange);
  elements.sortSelect.addEventListener("change", handleViewControlChange);
  elements.themeToggle.addEventListener("click", toggleTheme);

  // Close the dialog only when the click is really outside its box (on the dim area).
  elements.taskDialog.addEventListener("click", (event) => {
    if (event.target !== elements.taskDialog) return;
    const box = elements.taskDialog.getBoundingClientRect();
    const clickedOutside = event.clientX < box.left || event.clientX > box.right
      || event.clientY < box.top || event.clientY > box.bottom;
    if (clickedOutside) closeTaskDialog();
  });

  // Pressing "/" jumps to the search box (unless the user is already typing).
  document.addEventListener("keydown", (event) => {
    const isTyping = ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName);
    if (event.key === "/" && !isTyping && !elements.taskDialog.open) {
      event.preventDefault();
      elements.searchInput.focus();
    }
  });
}

// defer in index.html means all elements exist before this initialization runs.
initializeApp();
