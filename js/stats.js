/*
  TaskNest statistics page (stats.js) – used by stats.html
  Reads the saved tasks (loadTasks in common.js) and shows numbers,
  Bootstrap progress bars and list groups. It never changes the tasks.
*/

/** Whole-number percentage (0 when there is nothing to divide). */
const percent = (part, whole) => (whole === 0 ? 0 : Math.round((part / whole) * 100));

/** One labelled progress bar, e.g. "Study — 2 of 5 done". */
function createProgressRow(label, group, barClass = "") {
  const done = group.filter((task) => task.completed).length;
  const value = percent(done, group.length);
  return `
    <div>
      <div class="d-flex justify-content-between small mb-1">
        <span class="fw-semibold">${label}</span>
        <span class="tn-muted">${done} of ${group.length} done</span>
      </div>
      <div class="progress tn-progress tn-progress--thin" role="progressbar" aria-label="${label} completed" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${value}">
        <div class="progress-bar ${barClass}" style="width: ${value}%"></div>
      </div>
    </div>`;
}

/** Fill a list group with up to 6 tasks, or show a message when it is empty. */
function renderList(selector, list, badge, emptyText) {
  $(selector).innerHTML = list.length
    ? list.slice(0, 6).map((task) => {
      const [text, badgeClass] = badge(task);
      return `
        <li class="list-group-item d-flex justify-content-between align-items-center gap-2">
          <div class="text-truncate">
            <span class="fw-semibold">${escapeHTML(task.title)}</span>
            <span class="d-block small tn-muted">${escapeHTML(task.category)} · ${escapeHTML(task.priority)} priority</span>
          </div>
          <span class="badge rounded-pill ${badgeClass}">${text}</span>
        </li>`;
    }).join("")
    : `<li class="list-group-item tn-muted">${emptyText}</li>`;
}

/** Calculate every number on the page and write it into the HTML. */
function renderStatistics() {
  const tasks = loadTasks();
  const today = getLocalDateString();
  const weekEnd = getDateFromToday(7);
  const byDate = (a, b) => a.dueDate.localeCompare(b.dueDate);
  const active = tasks.filter((task) => !task.completed);
  const overdue = active.filter((task) => task.dueDate < today).sort(byDate);
  const upcoming = active.filter((task) => task.dueDate >= today && task.dueDate <= weekEnd).sort(byDate);
  const completed = tasks.length - active.length;
  const rate = percent(completed, tasks.length);

  $("#no-tasks-alert").hidden = tasks.length !== 0;
  $("#completion-rate").textContent = rate;
  $("#completion-bar").style.width = `${rate}%`;
  $("#completion-progress").setAttribute("aria-valuenow", rate);
  $("#completed-of-total").textContent = `${completed} of ${tasks.length}`;
  $("#due-today-count").textContent = active.filter((task) => task.dueDate === today).length;
  $("#due-week-count").textContent = $("#upcoming-badge").textContent = upcoming.length;
  $("#overdue-stat-count").textContent = $("#overdue-badge").textContent = overdue.length;

  const barColours = { High: "bg-danger", Medium: "bg-warning", Low: "bg-success" };
  $("#priority-breakdown").innerHTML = PRIORITIES.map((priority) =>
    createProgressRow(`${priority} priority`, tasks.filter((task) => task.priority === priority), barColours[priority])).join("");
  $("#category-breakdown").innerHTML = CATEGORIES.map((category) =>
    createProgressRow(category, tasks.filter((task) => task.category === category))).join("");

  renderList("#upcoming-list", upcoming,
    (task) => (task.dueDate === today ? ["Today", "text-bg-warning"] : [formatDueDate(task.dueDate), "tn-badge"]),
    "Nothing due in the next 7 days.");
  renderList("#overdue-list", overdue, (task) => [formatDueDate(task.dueDate), "text-bg-danger"], "Nothing overdue. Well done.");
}

renderStatistics();

// Keep the numbers fresh if tasks change in another open tab.
window.addEventListener("storage", (event) => { if (event.key === TASKS_STORAGE_KEY) renderStatistics(); });
