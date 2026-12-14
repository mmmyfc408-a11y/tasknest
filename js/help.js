/*
  TaskNest help page (help.js) – used by help.html
  Demo tools: load sample tasks, download tasks as JSON, delete all (after a Bootstrap modal).
*/

const clearModal = $("#clear-modal");

/** Show how many tasks are saved right now. */
const renderSavedCount = () => { $("#saved-count").textContent = loadTasks().length; };

// [title, description, days from today, priority, category, completed]
const SAMPLE_TASKS = [
  ["Submit CF311 project report", "Final PDF with screenshots and test table.", 0, "High", "Study", false],
  ["Revise JavaScript events", "addEventListener, event delegation, preventDefault.", 1, "Medium", "Study", false],
  ["Prepare demo slides", "Six slides, one per feature.", 2, "High", "Study", false],
  ["Reply to team on WhatsApp", "", -2, "Low", "Personal", false],
  ["Pay internet bill", "Before the weekend.", -1, "High", "Personal", false],
  ["Update CV", "Add the TaskNest project.", 5, "Medium", "Work", false],
  ["Read Bootstrap grid docs", "Rows, columns and breakpoints.", -3, "Medium", "Study", true],
  ["Team meeting notes", "Share the task split.", -4, "Low", "Work", true]
];

/** Add the sample tasks (dates around today) after the existing ones. */
function loadSampleTasks() {
  const samples = SAMPLE_TASKS.map(([title, description, days, priority, category, completed]) => ({
    id: createTaskId(), title, description, dueDate: getDateFromToday(days),
    priority, category, completed, createdAt: new Date().toISOString()
  }));
  saveTasks(loadTasks().concat(samples));
  renderSavedCount();
  showToast("8 sample tasks added. Open the Tasks page to see them.");
}

/** Download the tasks as a .json file (Blob + temporary link). */
function exportTasks() {
  const tasks = loadTasks();
  if (tasks.length === 0) return showToast("There are no tasks to download yet.", "info");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([JSON.stringify(tasks, null, 2)], { type: "application/json" }));
  link.download = `tasknest-tasks-${getLocalDateString()}.json`;
  link.click();
  URL.revokeObjectURL(link.href);
  showToast(`${tasks.length} task(s) downloaded.`, "info");
}

/** Ask before deleting everything (browser confirm box if Bootstrap is missing). */
function requestClearAll() {
  if (loadTasks().length === 0) return showToast("Your list is already empty.", "info");
  if (window.bootstrap) bootstrap.Modal.getOrCreateInstance(clearModal).show();
  else if (window.confirm("Delete all tasks? This cannot be undone.")) clearAllTasks();
}

/** Remove every task. */
function clearAllTasks() {
  saveTasks([]);
  renderSavedCount();
  if (window.bootstrap) bootstrap.Modal.getOrCreateInstance(clearModal).hide();
  showToast("All tasks deleted.", "danger");
}

$("#load-sample-button").addEventListener("click", loadSampleTasks);
$("#export-button").addEventListener("click", exportTasks);
$("#clear-button").addEventListener("click", requestClearAll);
$("#confirm-clear-button").addEventListener("click", clearAllTasks);
renderSavedCount();
