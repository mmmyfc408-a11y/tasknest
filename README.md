# TaskNest — Make room for what matters

TaskNest is a front-end web application for managing personal tasks. Students can add tasks with a due date, priority and category, tick them off, search and filter them, and follow their progress on a statistics page. Everything runs in the browser, and tasks are saved in `localStorage`, so no server or database is needed.

Course: **CF311 Web Application Development** (Front-End: HTML, CSS, JavaScript and Bootstrap).

---

## 1. Features

| Feature | Where | How it works |
|---|---|---|
| Add, edit, delete tasks | Tasks page | One reusable `<dialog>` form for add and edit; delete asks first in a Bootstrap modal |
| Mark complete / active | Tasks page | Tick button on each card; completed tasks are crossed out |
| Form validation | Tasks page | Title and due date are required; messages appear under each field and the first wrong field gets focus |
| Search, filter, sort | Tasks page | Search by title, filter by status, priority and category, sort by due date or priority. Filters never change the saved data |
| Due-date highlighting | Tasks page | Overdue tasks get a red edge, tasks due today an amber edge |
| Dashboard | Tasks page | Total, completed, pending and overdue counts, in a Bootstrap grid |
| Statistics | Statistics page | Completion rate, due today, next 7 days, overdue, progress bars by priority and category, upcoming and overdue lists |
| Help and demo data | Help page | Steps, shortcuts, FAQ accordion, load sample tasks, download tasks as JSON, delete all tasks |
| About | About page | Project idea, features, technologies and team |
| Light / dark theme | All pages | Saved in `localStorage`; switches our CSS variables and Bootstrap's `data-bs-theme` together |
| Toast messages | All pages | Short Bootstrap toasts confirm each action |
| Keyboard shortcut | Tasks page | Press `/` to jump to the search box, `Esc` to close the form |
| Responsive layout | All pages | Navbar collapses into a menu button on phones; grids go from 4 to 2 to 1 column |

## 2. Technologies

- **HTML5**: semantic elements (`nav`, `main`, `section`, `article`, `footer`, `dialog`), forms and ARIA attributes for accessibility.
- **CSS3**: custom properties (variables) for the light and dark themes, Flexbox, CSS Grid, media queries at 760 px and 520 px, transitions and a small animation.
- **Bootstrap 5.3.3**: navbar with collapse, grid (`row`, `col-*`, `row-cols-*`, gutters), cards, modal, toast, accordion, progress bars, list groups, tables, badges, alert and utility classes. Bootstrap is included locally in `vendor/bootstrap/` so the demo works without internet.
- **JavaScript (ES6+)**: DOM selection and updates, event listeners and event delegation, array methods (`filter`, `map`, `sort`, `find`), template literals, `localStorage` with `JSON`, `Blob` download, and the Bootstrap JavaScript API (`bootstrap.Modal`, `bootstrap.Toast`).
- No back end, no build step, no framework besides Bootstrap.

## 3. Project structure

```
TaskNest/
├── index.html            Tasks page: dashboard, search/filter/sort, task list, form dialog, delete modal
├── stats.html            Statistics page: completion rate, breakdowns, upcoming and overdue lists
├── help.html             Help page: how-to steps, shortcuts table, FAQ accordion, demo data tools
├── about.html            About page: idea, features, technologies, team
├── css/
│   └── style.css         All TaskNest styles: theme variables, layout, task cards, responsive rules,
│                         and the rules that restyle Bootstrap components
├── js/
│   ├── common.js         Shared by every page: storage keys, load/save tasks, theme, date helpers,
│   │                     escapeHTML, showToast (Bootstrap toast)
│   ├── tasks.js          Tasks page logic: render, validate, add, edit, toggle, delete, filter, sort
│   ├── stats.js          Statistics page logic (read-only)
│   └── help.js           Help page tools: sample tasks, JSON export, delete all
├── vendor/bootstrap/     Bootstrap 5.3.3 CSS and JS bundle (with Popper) + licence
├── assets/favicon.svg    Site icon
└── README.md             This file
```

Script order on every page: `bootstrap.bundle.min.js` → `common.js` → page script. All use `defer`, so they run in that order after the HTML is ready. They are plain scripts (not ES modules) because browsers block modules on `file://` pages, and the project must open by double-clicking `index.html`.

### Data model

Each task is one object in an array saved under the key `tasknest.tasks.v1`:

```json
{
  "id": "6f1c…",
  "title": "Submit CF311 project report",
  "description": "Final PDF with screenshots",
  "dueDate": "2026-12-20",
  "priority": "High",
  "category": "Study",
  "completed": false,
  "createdAt": "2026-12-14T20:15:00.000Z"
}
```

The theme is saved separately under `tasknest.theme.v1` (`"light"` or `"dark"`).

## 4. Setup

Nothing to install.

1. Unzip the project.
2. Double-click `index.html` (Chrome, Edge or Firefox, recent version).

Optional, with a local server (for example in VS Code with the **Live Server** extension, or from a terminal):

```bash
cd TaskNest
python -m http.server 8000
# then open http://localhost:8000
```

Note: tasks are stored per browser and per address. Tasks added on `file://` will not appear on `http://localhost` and the other way round.

## 5. Usage

1. Open **Help** and press **Load sample tasks** to fill the app with eight example tasks (dates are around today, so some are overdue and some are due today).
2. On **Tasks**, press **New task**. Try saving empty to see the validation, then fill the title and date and save.
3. Tick a task to complete it, press ✎ to edit, × to delete (confirm in the modal).
4. Type in the search box or press `/`, change the filters and the sort order.
5. Open **Statistics** to see the completion rate and progress bars update.
6. Press **Dark mode**; refresh and move between pages to see that it is remembered.
7. Narrow the browser window (or use the phone view in DevTools) to see the responsive layout and the collapsed menu.

## 6. Testing

The app was tested in headless Chromium with an automated script (40 checks): validation, add, edit, toggle, delete with cancel and confirm, search, each filter, both sort orders, the `/` shortcut, HTML escaping, reload persistence, theme persistence across pages, navigation, statistics numbers, sample data, JSON export, delete all, phone width (375 px) with no sideways scrolling, collapsed navbar, grid columns, and no JavaScript errors. Result: 40 of 40 passed. The full table is in the project report.

## 7. Team

| # | Name | Student ID |
|---|---|---|
| 1 | Mahmoud Ahmed Farouk | 24030114 |
| 2 | Mostafa Ahmed Rayad | 24030102 |
| 3 | Yousef Mohamed Abdelraouf | 24030311 |
| 4 | Yousef Mohamed Mohamed Yousef | 24030306 |

Bootstrap is © The Bootstrap Authors, MIT licence (see `vendor/bootstrap/LICENSE`).
