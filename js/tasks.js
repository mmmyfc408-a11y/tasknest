/*
  TaskNest task manager (tasks.js) – used by index.html
  DOM for the interface, events for user actions, arrays for task operations,
  and localStorage (through common.js) for saving.
*/

// $ is a short name for document.querySelector, defined in common.js.
const el = {
  list: $("#task-list"), empty: $("#empty-state"), emptyTitle: $("#empty-title"),
  emptyCopy: $("#empty-copy"), emptyAdd: $("#empty-add-button"), visibleCount: $("#visible-count"),
  search: $("#search-input"), status: $("#status-filter"), priority: $("#priority-filter"),
  category: $("#category-filter"), sort: $("#sort-select"),
  dialog: $("#task-dialog"), form: $("#task-form"), dialogTitle: $("#dialog-title"), saveButton: $("#save-button"),
  title: $("#task-title"), description: $("#task-description"), dueDate: $("#task-due-date"),
  taskPriority: $("#task-priority"), taskCategory: $("#task-category"),
  titleError: $("#title-error"), dateError: $("#date-error"), formMessage: $("#form-message"),
  deleteModal: $("#delete-modal"), deleteName: $("#delete-task-name")
};

let tasks = loadTasks();     // in-memory copy of the saved tasks
let editingTaskId = null;    // task open in the form (null = adding a new one)
let pendingDeleteId = null;  // task waiting for delete confirmation

/** Update the four dashboard numbers from the full (unfiltered) array. */
function renderDashboard() {
  const completed = tasks.filter((task) => task.completed).length;
  $("#total-count").textContent = tasks.length;
  $("#completed-count").textContent = completed;
  $("#pending-count").textContent = tasks.length - completed;
  $("#overdue-count").textContent = tasks.filter((task) => getDueDateStatus(task) === "overdue").length;
}

/** Return a filtered and sorted COPY; the saved array keeps its order. */
function getVisibleTasks() {
  const search = el.search.value.trim().toLowerCase();
  const byPriority = (a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
  const byDate = (a, b) => a.dueDate.localeCompare(b.dueDate);

  return tasks
    .filter((task) => task.title.toLowerCase().includes(search)
      && (el.status.value === "all" || task.completed === (el.status.value === "completed"))
      && (el.priority.value === "all" || task.priority === el.priority.value)
      && (el.category.value === "all" || task.category === el.category.value))
    .sort(el.sort.value === "priority"
      ? (a, b) => byPriority(a, b) || byDate(a, b)
      : (a, b) => byDate(a, b) || byPriority(a, b));
}

/** Build the HTML of one task card. */
function createTaskCard(task) {
  const status = getDueDateStatus(task);
  const prefix = { overdue: "Overdue · ", today: "Due today · ", normal: "Due " }[status];
  const title = escapeHTML(task.title);

  return `
    <li class="task-card ${task.completed ? "task-card--completed" : ""} ${status === "normal" ? "" : `task-card--${status}`}" data-task-id="${escapeHTML(task.id)}">
      <button class="completion-toggle" type="button" data-action="toggle" aria-label="Mark ${title} as ${task.completed ? "active" : "completed"}" aria-pressed="${task.completed}">
        <span aria-hidden="true">✓</span>
      </button>
      <div class="task-main">
        <div class="task-title-line"><h3 class="task-title">${title}</h3></div>
        <p class="task-description">${task.description ? escapeHTML(task.description) : "No description added."}</p>
        <div class="task-tags">
          <span class="task-tag task-tag--${task.priority.toLowerCase()}">${escapeHTML(task.priority)} priority</span>
          <span class="task-tag">${escapeHTML(task.category)}</span>
          <span class="task-date">${prefix}${formatDueDate(task.dueDate)}</span>
        </div>
      </div>
      <div class="task-actions">
        <button class="icon-button" type="button" data-action="edit" aria-label="Edit ${title}" title="Edit task">✎</button>
        <button class="icon-button icon-button--delete" type="button" data-action="delete" aria-label="Delete ${title}" title="Delete task">×</button>
      </div>
    </li>`;
}

/** Draw the visible cards, the counter and the right empty message. */
function renderTasks() {
  const visible = getVisibleTasks();
  const noTasks = tasks.length === 0;
  el.list.innerHTML = visible.map(createTaskCard).join("");
  el.visibleCount.textContent = visible.length;
  el.list.hidden = visible.length === 0;
  el.empty.hidden = visible.length !== 0;
  el.emptyAdd.hidden = !noTasks;
  el.emptyTitle.textContent = noTasks ? "A fresh start." : "Nothing matches just now.";
  el.emptyCopy.textContent = noTasks
    ? "Your task list is clear. Add a task when you’re ready."
    : "Try another search or adjust the filters to see more tasks.";
}

/** Redraw everything after a change: dashboard + list. */
function renderApp() {
  renderDashboard();
  renderTasks();
}

/** Save the array, redraw, and show a short message. */
function commit(message, type) {
  saveTasks(tasks);
  renderApp();
  showToast(message, type);
}

/** Remove all error messages and red borders. */
function clearFormErrors() {
  el.titleError.textContent = el.dateError.textContent = el.formMessage.textContent = "";
  el.title.removeAttribute("aria-invalid");
  el.dueDate.removeAttribute("aria-invalid");
}

/** Check the form; show a message under each wrong field. Returns true when valid. */
function validateTaskForm() {
  clearFormErrors();
  const errors = [];
  if (!el.title.value.trim()) errors.push([el.title, el.titleError, "Please enter a task title."]);
  if (!el.dueDate.value) errors.push([el.dueDate, el.dateError, "Please choose a due date."]);
  else if (Number.isNaN(new Date(`${el.dueDate.value}T00:00:00`).getTime())) errors.push([el.dueDate, el.dateError, "Please enter a valid due date."]);

  errors.forEach(([field, errorText, message]) => {
    errorText.textContent = message;
    field.setAttribute("aria-invalid", "true");
  });
  if (errors.length === 0) return true;
  el.formMessage.textContent = "Please fix the highlighted fields before saving.";
  errors[0][0].focus();
  return false;
}

/** Open the shared form: empty for a new task, filled for editing. */
function openTaskDialog(task = null) {
  editingTaskId = task ? task.id : null;
  clearFormErrors();
  el.form.reset();
  el.dialogTitle.textContent = task ? "Edit task" : "Add a task";
  el.saveButton.textContent = task ? "Save changes" : "Save task";
  el.title.value = task ? task.title : "";
  el.description.value = task ? task.description || "" : "";
  el.dueDate.value = task ? task.dueDate : "";
  el.taskPriority.value = task ? task.priority : "Medium";
  el.taskCategory.value = task ? task.category : "Study";
  el.dialog.showModal();
  el.title.focus();
}

/** Close the form and forget the task being edited. */
function closeTaskDialog() {
  if (el.dialog.open) el.dialog.close();
  editingTaskId = null;
  clearFormErrors();
  el.form.reset();
}

/** Save a new task or the changes to the task being edited. */
function handleTaskSubmit(event) {
  event.preventDefault();
  if (!validateTaskForm()) return;

  const values = {
    title: el.title.value.trim(),
    description: el.description.value.trim(),
    dueDate: el.dueDate.value,
    priority: el.taskPriority.value,
    category: el.taskCategory.value
  };
  const wasEditing = Boolean(editingTaskId);
  if (wasEditing) {
    tasks = tasks.map((task) => task.id === editingTaskId ? { ...task, ...values } : task);
  } else {
    tasks.push({ id: createTaskId(), ...values, completed: false, createdAt: new Date().toISOString() });
  }
  closeTaskDialog();
  commit(wasEditing ? "Changes saved." : `“${values.title}” added.`);
}

/** Ask in a Bootstrap modal before deleting (browser confirm box if Bootstrap is missing). */
function requestDelete(task) {
  pendingDeleteId = task.id;
  if (!window.bootstrap) {
    if (window.confirm(`Delete “${task.title}”? This cannot be undone.`)) deletePendingTask();
    return;
  }
  el.deleteName.textContent = task.title;
  bootstrap.Modal.getOrCreateInstance(el.deleteModal).show();
}

/** Delete the task chosen in requestDelete. */
function deletePendingTask() {
  const task = tasks.find((t) => t.id === pendingDeleteId);
  if (!task) return;
  tasks = tasks.filter((t) => t.id !== pendingDeleteId);
  pendingDeleteId = null;
  if (window.bootstrap) bootstrap.Modal.getOrCreateInstance(el.deleteModal).hide();
  commit(`“${task.title}” deleted.`, "danger");
}

/** One click listener for every card button (event delegation). */
function handleTaskListClick(event) {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const task = tasks.find((t) => t.id === button.closest("[data-task-id]").dataset.taskId);
  if (!task) return;

  if (button.dataset.action === "toggle") {
    tasks = tasks.map((t) => t.id === task.id ? { ...t, completed: !t.completed } : t);
    commit(task.completed ? "Moved back to active." : "Nice work, task completed.", "info");
  } else if (button.dataset.action === "edit") {
    openTaskDialog(task);
  } else {
    requestDelete(task);
  }
}

/** Connect the events and draw the saved tasks. */
function initializeApp() {
  renderApp();

  $("#new-task-button").addEventListener("click", () => openTaskDialog());
  el.emptyAdd.addEventListener("click", () => openTaskDialog());
  $("#dialog-close").addEventListener("click", closeTaskDialog);
  $("#cancel-button").addEventListener("click", closeTaskDialog);
  $("#confirm-delete-button").addEventListener("click", deletePendingTask);
  el.form.addEventListener("submit", handleTaskSubmit);
  el.form.addEventListener("input", clearFormErrors);
  el.list.addEventListener("click", handleTaskListClick);

  // Search, filters and sort only redraw the list ("input" fires for text boxes and selects).
  [el.search, el.status, el.priority, el.category, el.sort].forEach((control) => control.addEventListener("input", renderTasks));

  // Click on the dim area around the dialog closes it (a click on the dialog's own padding does not).
  el.dialog.addEventListener("click", (event) => {
    if (event.target !== el.dialog) return;
    const box = el.dialog.getBoundingClientRect();
    const outside = event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom;
    if (outside) closeTaskDialog();
  });

  // "/" jumps to the search box, unless the user is typing or the form is open.
  document.addEventListener("keydown", (event) => {
    const typing = ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName);
    if (event.key === "/" && !typing && !el.dialog.open) {
      event.preventDefault();
      el.search.focus();
    }
  });

  // Tasks changed in another tab (e.g. sample tasks loaded on the Help page).
  window.addEventListener("storage", (event) => {
    if (event.key === TASKS_STORAGE_KEY) { tasks = loadTasks(); renderApp(); }
  });
}

initializeApp();
