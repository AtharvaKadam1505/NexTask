# 📋 Notion-Clone Task Manager

A feature-rich, Notion-inspired task manager built with **React** and **Tailwind CSS**. Supports dark/light themes, three views (Board, List, Calendar), drag-and-drop, projects, subtasks, comments, and full localStorage persistence.

![React](https://img.shields.io/badge/React-18+-61DAFB?logo=react&logoColor=white&style=flat-square)
![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-3.x-38BDF8?logo=tailwindcss&logoColor=white&style=flat-square)
![Vite](https://img.shields.io/badge/Vite-5.x-646CFF?logo=vite&logoColor=white&style=flat-square)
![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)

---

## ✨ Features

| Feature | Details |
|---|---|
| 🌗 **Dark / Light Theme** | Toggle with persistent preference via localStorage |
| 📋 **Board View** | Kanban columns with drag-and-drop between statuses |
| 📄 **List View** | Grouped by status; inline checkbox to mark done |
| 📅 **Calendar View** | Monthly calendar with tasks plotted by due date |
| 🗂️ **Projects** | Color-coded projects with emoji; filter tasks per project |
| ✅ **Subtasks** | Nested checklist with animated progress bar |
| 💬 **Comments** | Per-task comment thread with timestamps |
| 🏷️ **Tags** | Color-coded tag badges; add/remove inline |
| 🔍 **Search & Filter** | Search titles/descriptions/tags; filter by status & priority |
| 💾 **localStorage** | All data (tasks, projects, theme) persists across page refreshes |

---

## 🚀 Quick Start

### Prerequisites

Make sure you have the following installed:

- [Node.js](https://nodejs.org/) v18 or higher
- npm v9+ (comes with Node.js) or [yarn](https://yarnpkg.com/)

Check versions:
```bash
node -v
npm -v
```

---

### 1. Create a Vite + React project

```bash
npm create vite@latest notion-task-manager -- --template react
cd notion-task-manager
```

### 2. Install dependencies

```bash
npm install
```

### 3. Install and configure Tailwind CSS

```bash
npm install -D tailwindcss@3 postcss autoprefixer
npx tailwindcss init -p
```

Open `tailwind.config.js` and update the `content` field:

```js
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}
```

### 4. Add Tailwind directives to your CSS

Open `src/index.css` and replace all contents with:

```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

### 5. Add the component

Copy `notion-task-manager.jsx` into your project:

```bash
# From the repo root, copy the file:
cp notion-task-manager.jsx src/App.jsx
```

Or manually replace `src/App.jsx` with the contents of `notion-task-manager.jsx`.

### 6. Clean up default files (optional)

You can delete the default Vite boilerplate:
```bash
rm src/App.css
```

Make sure `src/main.jsx` looks like this:

```jsx
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
```

### 7. Run the development server

```bash
npm run dev
```

Open your browser at **http://localhost:5173** 🎉

---

## 🏗️ Build for Production

```bash
npm run build
```

The output will be in the `dist/` folder. You can serve it with:

```bash
npm run preview
```

---

## 📁 Project Structure

```
notion-task-manager/
├── public/
│   └── vite.svg
├── src/
│   ├── App.jsx              ← Main component (this file)
│   ├── main.jsx             ← React entry point
│   └── index.css            ← Tailwind directives
├── index.html
├── tailwind.config.js
├── postcss.config.js
├── vite.config.js
└── package.json
```

---

## 🧩 Component Overview

```
App
├── ThemeContext (dark/light)
├── Sidebar
│   └── Project list + nav
├── Header
│   ├── View switcher (Board | List | Calendar)
│   ├── ThemeToggle 🌗
│   ├── Search + Filters
│   └── New Task button
├── BoardView
│   └── BoardColumn × 4 (drag & drop)
│       └── TaskCard
├── ListView
│   └── Grouped rows with inline toggle
├── CalendarView
│   └── Monthly grid with task chips
├── TaskModal (detail panel)
│   ├── Editable fields
│   ├── Tags
│   ├── Subtasks + progress bar
│   └── Comments
└── QuickAdd (inline task creation)
```

---

## 🎨 Theme System

The app uses a `ThemeContext` (React Context API) to propagate dark/light mode throughout all components. The preference is saved to `localStorage` under the key `notion_theme`.

To toggle the theme programmatically:
```js
const { dark, toggle } = useTheme(); // inside any child component
toggle(); // flips the theme
```

---

## 💾 Data Storage

All data is stored in `localStorage` under the key `notion_tasks_v3`. The shape is:

```json
{
  "tasks": [...],
  "projects": [...],
  "activeProject": null
}
```

To **reset all data**, open the browser console and run:
```js
localStorage.removeItem("notion_tasks_v3");
location.reload();
```

---

## 🛠️ Customization

### Add a new status
In `STATUS_META`, add a new entry:
```js
"review": { label: "In Review", dot: "bg-purple-500" }
```

### Add a new priority level
In `PRIORITY_META`, add a new entry with both `light` and `dark` color classes.

### Change default sample data
Edit the `defaultData()` function at the top of `App.jsx`.

---

## 📦 Dependencies

| Package | Purpose |
|---|---|
| `react` | UI library |
| `react-dom` | DOM renderer |
| `tailwindcss` | Utility-first CSS framework |
| `vite` | Build tool & dev server |
| `postcss` | CSS processing (required by Tailwind) |
| `autoprefixer` | CSS vendor prefixes (required by Tailwind) |

No other runtime dependencies — no UI library, no date library, no state management library.

---

## 🌐 Deploy to GitHub Pages

1. Install the GitHub Pages plugin:
```bash
npm install -D gh-pages
```

2. Add to `package.json` scripts:
```json
"scripts": {
  "predeploy": "npm run build",
  "deploy": "gh-pages -d dist"
}
```

3. Set the `base` in `vite.config.js`:
```js
export default {
  base: '/YOUR-REPO-NAME/',
}
```

4. Deploy:
```bash
npm run deploy
```

---

## 🌐 Deploy to Vercel (recommended)

```bash
npm install -g vercel
vercel
```

Follow the prompts — Vite projects are auto-detected.

---

## 📄 License

MIT — free to use, modify, and distribute.

---

## 🙏 Inspiration

Inspired by [Notion](https://notion.so) — built from scratch with no official affiliation.
