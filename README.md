# 📋 Notion-Clone Task Manager

A feature-rich, Notion-inspired task manager built with **React** and **Tailwind CSS**. Fully responsive across mobile, tablet, and desktop. Supports dark/light themes, three views (Board, List, Calendar), drag-and-drop, projects, subtasks, comments, and full localStorage persistence.

![React](https://img.shields.io/badge/React-18+-61DAFB?logo=react&logoColor=white&style=flat-square)
![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-3.x-38BDF8?logo=tailwindcss&logoColor=white&style=flat-square)
![Vite](https://img.shields.io/badge/Vite-5.x-646CFF?logo=vite&logoColor=white&style=flat-square)
![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)

---

## ✨ Features

| Feature | Details |
|---|---|
| 📱 **Fully Responsive** | Mobile, tablet, and desktop layouts with breakpoint-aware components |
| 🌗 **Dark / Light Theme** | Toggle with persistent preference via localStorage |
| 📋 **Board View** | Kanban columns with drag-and-drop (desktop) and horizontal scroll snap (mobile) |
| 📄 **List View** | Grouped by status; inline checkbox to mark done; compact mobile rows |
| 📅 **Calendar View** | Monthly calendar — dot indicators on mobile, full chips on desktop |
| 🗂️ **Projects** | Color-coded projects with emoji; filter tasks per project |
| ✅ **Subtasks** | Nested checklist with animated progress bar |
| 💬 **Comments** | Per-task comment thread with timestamps |
| 🏷️ **Tags** | Color-coded tag badges; add/remove inline |
| 🔍 **Search & Filter** | Desktop inline filters; mobile bottom sheet filter panel |
| 💾 **localStorage** | All data (tasks, projects, theme) persists across page refreshes |

---

## 📱 Responsive Design

The app is built mobile-first with three distinct layout tiers:

### Mobile (< 768px)
- **Slide-over sidebar** — off-canvas drawer with backdrop, opened via hamburger button
- **Bottom navigation bar** — fixed bottom nav with Board / List / Calendar tabs + floating "New" button
- **Bottom sheet modal** — task detail opens as a slide-up sheet from the bottom, full-width
- **Tabbed task detail** — Details / Subtasks / Comments tabs inside the modal to save vertical space
- **Bottom sheet filter panel** — filter options open as a bottom drawer instead of inline dropdowns
- **Horizontal scroll snap** — Board columns snap into place as you swipe horizontally
- **Compact list rows** — metadata shown in a secondary sub-row on mobile
- **Dot calendar** — each day shows colored dots instead of text chips to fit the small grid

### Tablet (768px – 1024px)
- **Static sidebar** — visible by default, narrower (224px)
- **Desktop header** — full view switcher and inline filter controls
- **Full modal** — task detail centers in a scrollable overlay
- **Standard board** — horizontal scroll with wider columns

### Desktop (> 1024px)
- **Wider sidebar** (240px)
- **Full filter bar** — search input, status and priority dropdowns all visible inline
- **Drag-and-drop board** — HTML5 drag-and-drop between columns
- **Large calendar cells** — full task title chips in calendar cells
- **Full task row** — all metadata visible in list view rows

---

## 🚀 Quick Start

### Prerequisites

- [Node.js](https://nodejs.org/) v18 or higher
- npm v9+ or [yarn](https://yarnpkg.com/)

```bash
node -v   # should be 18+
npm -v    # should be 9+
```

---

### Step 1 — Create a Vite + React project

```bash
npm create vite@latest notion-task-manager -- --template react
cd notion-task-manager
```

### Step 2 — Install dependencies

```bash
npm install
```

### Step 3 — Install Tailwind CSS

```bash
npm install -D tailwindcss@3 postcss autoprefixer
npx tailwindcss init -p
```

### Step 4 — Configure Tailwind

Open `tailwind.config.js` and update:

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

### Step 5 — Add Tailwind to CSS

Replace all contents of `src/index.css`:

```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

### Step 6 — Add the component

Copy `notion-task-manager.jsx` to your project:

```bash
cp notion-task-manager.jsx src/App.jsx
```

### Step 7 — Clean up main.jsx

Make sure `src/main.jsx` looks like:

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

You can also delete `src/App.css` (it's not needed).

### Step 8 — Run

```bash
npm run dev
```

Open **http://localhost:5173** 🎉

---

## 🏗️ Build for Production

```bash
npm run build
npm run preview   # preview the build locally
```

Output lands in `dist/`.

---

## 📁 Project Structure

```
notion-task-manager/
├── public/
│   └── vite.svg
├── src/
│   ├── App.jsx              ← All components (single file)
│   ├── main.jsx             ← React entry point
│   └── index.css            ← Tailwind directives
├── index.html
├── tailwind.config.js
├── postcss.config.js
├── vite.config.js
└── package.json
```

---

## 🧩 Component Architecture

```
App (ThemeContext.Provider)
├── Sidebar                  ← Slide-over on mobile / static on desktop
├── Header
│   ├── ThemeToggle          ← Animated pill toggle
│   ├── ViewSwitcher         ← Hidden on mobile (handled by BottomNav)
│   ├── FilterBar            ← Inline on desktop
│   └── NewTaskButton        ← Hidden on mobile (handled by BottomNav)
├── Main Content
│   ├── BoardView            ← Snap-scroll on mobile
│   │   └── BoardColumn × 4
│   │       └── TaskCard
│   ├── ListView             ← Compact rows on mobile
│   └── CalendarView         ← Dot indicators on mobile
├── BottomNav                ← Mobile only (fixed bottom)
├── FilterSheet              ← Mobile only (bottom drawer)
├── TaskModal                ← Bottom sheet on mobile / centered on desktop
│   ├── Tabbed layout (mobile)
│   └── Full layout (desktop)
└── QuickAdd                 ← Bottom sheet overlay on mobile
```

---

## 🎨 Theme System

Uses React Context API. Theme preference is saved to `localStorage` key `notion_theme`.

```js
// In any child component:
const { dark, toggle } = useTheme();
toggle(); // flip between light and dark
```

---

## 💾 Data Storage

Stored in `localStorage` key `notion_tasks_v3`:

```json
{
  "tasks": [...],
  "projects": [...],
  "activeProject": null
}
```

**Reset all data:**
```js
localStorage.removeItem("notion_tasks_v3");
location.reload();
```

---

## 🌐 Deploy to Vercel (recommended)

```bash
npm i -g vercel
vercel
```

## 🌐 Deploy to GitHub Pages

```bash
npm install -D gh-pages
```

Add to `package.json`:
```json
"scripts": {
  "predeploy": "npm run build",
  "deploy": "gh-pages -d dist"
}
```

Set base in `vite.config.js`:
```js
export default { base: '/YOUR-REPO-NAME/' }
```

```bash
npm run deploy
```

---

## 📦 Dependencies

| Package | Purpose |
|---|---|
| `react` + `react-dom` | UI library |
| `tailwindcss` | Utility-first styling |
| `vite` | Build tool & dev server |
| `postcss` + `autoprefixer` | CSS processing |

Zero runtime dependencies beyond React and Tailwind.

---

## 📄 License

MIT — free to use, modify, and distribute.

---

*Inspired by [Notion](https://notion.so). Built from scratch with no official affiliation.*
