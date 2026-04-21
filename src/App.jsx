import { useState, useEffect, useRef, useCallback, createContext, useContext } from "react";

// ── Theme Context ─────────────────────────────────────────────────────────────
const ThemeContext = createContext({ dark: false, toggle: () => {} });
const useTheme = () => useContext(ThemeContext);

// ── helpers ───────────────────────────────────────────────────────────────────
const uid = () => Math.random().toString(36).slice(2, 10);
const today = () => new Date().toISOString().slice(0, 10);
function cls(...args) { return args.filter(Boolean).join(" "); }

const PRIORITY_META = {
  urgent: { label: "Urgent", light: "bg-red-100 text-red-700 border-red-200",         dark: "bg-red-900/40 text-red-300 border-red-800" },
  high:   { label: "High",   light: "bg-orange-100 text-orange-700 border-orange-200", dark: "bg-orange-900/40 text-orange-300 border-orange-800" },
  medium: { label: "Medium", light: "bg-yellow-100 text-yellow-700 border-yellow-200", dark: "bg-yellow-900/40 text-yellow-300 border-yellow-800" },
  low:    { label: "Low",    light: "bg-blue-100 text-blue-700 border-blue-200",        dark: "bg-blue-900/40 text-blue-300 border-blue-800" },
};

const STATUS_META = {
  "not-started": { label: "Not Started", dot: "bg-gray-400" },
  "in-progress":  { label: "In Progress", dot: "bg-blue-500" },
  "done":         { label: "Done",        dot: "bg-green-500" },
  "blocked":      { label: "Blocked",     dot: "bg-red-500" },
};

const VIEWS = ["board", "list", "calendar"];

// ── localStorage ──────────────────────────────────────────────────────────────
function loadState() {
  try { const r = localStorage.getItem("notion_tasks_v3"); return r ? JSON.parse(r) : null; }
  catch { return null; }
}
function saveState(s) { localStorage.setItem("notion_tasks_v3", JSON.stringify(s)); }
function loadTheme() { try { return localStorage.getItem("notion_theme") === "dark"; } catch { return false; } }
function saveTheme(d) { localStorage.setItem("notion_theme", d ? "dark" : "light"); }

// ── default data ──────────────────────────────────────────────────────────────
function defaultData() {
  const projects = [
    { id: uid(), name: "Design System", color: "#6366f1", emoji: "🎨" },
    { id: uid(), name: "Backend API",   color: "#10b981", emoji: "⚡" },
    { id: uid(), name: "Marketing",     color: "#f59e0b", emoji: "📣" },
  ];
  const tasks = [
    { id: uid(), title: "Design new landing page",  description: "Create wireframes and high-fidelity mockups for the new landing page.",  status: "in-progress", priority: "high",   tags: ["design","frontend"], dueDate: today(), subtasks: [{id:uid(),text:"Wireframes",done:true},{id:uid(),text:"Mockup",done:false}], comments: [], assignee: "Alice", createdAt: today(), project: projects[0].id },
    { id: uid(), title: "Set up CI/CD pipeline",    description: "Configure GitHub Actions for automated testing and deployment.",         status: "not-started", priority: "urgent", tags: ["devops"],            dueDate: today(), subtasks: [],                                                                                                  comments: [], assignee: "Bob",   createdAt: today(), project: projects[1].id },
    { id: uid(), title: "Write API documentation",  description: "Document all REST endpoints using OpenAPI 3.0 specification.",          status: "done",        priority: "medium", tags: ["docs","api"],        dueDate: today(), subtasks: [{id:uid(),text:"Auth endpoints",done:true}],                                                                 comments: [], assignee: "Carol", createdAt: today(), project: projects[1].id },
    { id: uid(), title: "Social media campaign",    description: "Plan Q3 social media content calendar across all platforms.",            status: "not-started", priority: "low",    tags: ["marketing"],         dueDate: today(), subtasks: [],                                                                                                  comments: [], assignee: "Dave",  createdAt: today(), project: projects[2].id },
    { id: uid(), title: "Component library audit",  description: "Review and update all shared UI components for accessibility.",         status: "blocked",     priority: "high",   tags: ["design","a11y"],     dueDate: today(), subtasks: [{id:uid(),text:"Button component",done:false},{id:uid(),text:"Input component",done:false}],              comments: [], assignee: "Alice", createdAt: today(), project: projects[0].id },
  ];
  return { tasks, projects, activeProject: null };
}

// ── Icons ─────────────────────────────────────────────────────────────────────
const Icon = {
  Board:    ()=><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><rect x="3" y="3" width="7" height="18" rx="1"/><rect x="14" y="3" width="7" height="11" rx="1"/></svg>,
  List:     ()=><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><circle cx="3" cy="6" r="1.5" fill="currentColor" stroke="none"/><circle cx="3" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="3" cy="18" r="1.5" fill="currentColor" stroke="none"/></svg>,
  Calendar: ()=><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>,
  Plus:     ()=><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-4 h-4"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
  X:        ()=><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-4 h-4"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
  Check:    ()=><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-4 h-4"><polyline points="20 6 9 17 4 12"/></svg>,
  Trash:    ()=><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>,
  Search:   ()=><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>,
  Comment:  ()=><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>,
  Tag:      ()=><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>,
  Inbox:    ()=><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>,
  Settings: ()=><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>,
  Home:     ()=><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>,
  Sun:      ()=><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3.5 h-3.5"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>,
  Moon:     ()=><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3.5 h-3.5"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>,
  Menu:     ()=><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>,
  Filter:   ()=><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>,
  ChevronDown: ()=><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><polyline points="6 9 12 15 18 9"/></svg>,
  ChevronUp: ()=><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><polyline points="18 15 12 9 6 15"/></svg>,
};

// ── useIsMobile hook ──────────────────────────────────────────────────────────
function useIsMobile() {
  const [isMobile, setIsMobile] = useState(() => typeof window !== "undefined" ? window.innerWidth < 768 : false);
  useEffect(() => {
    const fn = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", fn);
    return () => window.removeEventListener("resize", fn);
  }, []);
  return isMobile;
}

// ── Theme Toggle ──────────────────────────────────────────────────────────────
function ThemeToggle() {
  const { dark, toggle } = useTheme();
  return (
    <button onClick={toggle} title={dark ? "Switch to light mode" : "Switch to dark mode"}
      className={cls("relative flex items-center w-12 h-6 md:w-14 md:h-7 rounded-full transition-colors duration-300 focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-blue-500 flex-shrink-0",
        dark ? "bg-indigo-600 focus:ring-offset-gray-900" : "bg-gray-300 focus:ring-offset-white")}>
      <span className="absolute left-1 md:left-1.5 transition-opacity duration-200 text-yellow-400 flex items-center" style={{ opacity: dark ? 0 : 1 }}><Icon.Sun /></span>
      <span className="absolute right-1 md:right-1.5 transition-opacity duration-200 text-indigo-200 flex items-center" style={{ opacity: dark ? 1 : 0 }}><Icon.Moon /></span>
      <span className={cls("absolute w-4 h-4 md:w-5 md:h-5 rounded-full shadow-md transform transition-transform duration-300 bg-white",
        dark ? "translate-x-6 md:translate-x-7" : "translate-x-1")} />
    </button>
  );
}

// ── Tag badge ─────────────────────────────────────────────────────────────────
const TAG_L = ["bg-purple-100 text-purple-700","bg-pink-100 text-pink-700","bg-indigo-100 text-indigo-700","bg-teal-100 text-teal-700","bg-cyan-100 text-cyan-700","bg-lime-100 text-lime-700","bg-amber-100 text-amber-700"];
const TAG_D = ["bg-purple-900/50 text-purple-300","bg-pink-900/50 text-pink-300","bg-indigo-900/50 text-indigo-300","bg-teal-900/50 text-teal-300","bg-cyan-900/50 text-cyan-300","bg-lime-900/50 text-lime-300","bg-amber-900/50 text-amber-300"];
function tagIdx(tag) { let h = 0; for (const c of tag) h = (h * 31 + c.charCodeAt(0)) % TAG_L.length; return h; }
function TagBadge({ tag, onRemove }) {
  const { dark } = useTheme();
  return (
    <span className={cls("inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full", dark ? TAG_D[tagIdx(tag)] : TAG_L[tagIdx(tag)])}>
      {tag}
      {onRemove && <button onClick={onRemove} className="hover:opacity-60 leading-none ml-0.5">×</button>}
    </span>
  );
}

// ── Avatar ────────────────────────────────────────────────────────────────────
function Avatar({ name, size = "sm" }) {
  if (!name) return null;
  const initials = name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();
  const colors = ["bg-violet-500", "bg-rose-500", "bg-emerald-500", "bg-amber-500", "bg-sky-500"];
  let h = 0; for (const c of name) h = (h * 31 + c.charCodeAt(0)) % colors.length;
  return <div className={cls(colors[h], size === "sm" ? "w-6 h-6 text-xs" : "w-8 h-8 text-sm", "rounded-full flex items-center justify-center text-white font-semibold flex-shrink-0")}>{initials}</div>;
}

// ── Priority Badge ────────────────────────────────────────────────────────────
function PriorityBadge({ priority }) {
  const { dark } = useTheme();
  const m = PRIORITY_META[priority];
  return <span className={cls("text-xs px-2 py-0.5 rounded-full border font-medium", dark ? m.dark : m.light)}>{m.label}</span>;
}

// ── Editable Text ─────────────────────────────────────────────────────────────
function EditableText({ value, onChange, placeholder, className, multiline }) {
  const { dark } = useTheme();
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(value);
  const ref = useRef();
  useEffect(() => { if (editing) ref.current?.focus(); }, [editing]);
  useEffect(() => { setVal(value); }, [value]);
  const commit = () => { setEditing(false); onChange(val); };
  const Tag = multiline ? "textarea" : "input";
  if (editing) return (
    <Tag ref={ref} value={val} onChange={e => setVal(e.target.value)} onBlur={commit}
      onKeyDown={e => { if (e.key === "Enter" && !multiline) commit(); if (e.key === "Escape") { setVal(value); setEditing(false); } }}
      className={cls(className, "border border-blue-500 rounded px-1 outline-none resize-none w-full", dark ? "bg-gray-800 text-gray-100" : "bg-white text-gray-900")}
      rows={multiline ? 3 : undefined} placeholder={placeholder} />
  );
  return (
    <span onClick={() => setEditing(true)} className={cls(className, "cursor-text rounded px-1 -mx-1 min-h-[1.5rem] block", dark ? "hover:bg-gray-700/60" : "hover:bg-gray-50")}>
      {value || <span className={dark ? "text-gray-600" : "text-gray-400"}>{placeholder}</span>}
    </span>
  );
}

// ── Slide-over Sidebar (mobile) + Static Sidebar (desktop) ───────────────────
function Sidebar({ projects, activeProject, onProject, onAddProject, tasks, open, onClose }) {
  const { dark: D } = useTheme();
  const isMobile = useIsMobile();
  const [newProjName, setNewProjName] = useState("");
  const [adding, setAdding] = useState(false);
  const EMOJIS = ["📋","🎯","🚀","💡","⚙️","📊","🎨","📝","🔥","⚡"];
  const COLORS = ["#6366f1","#10b981","#f59e0b","#ef4444","#3b82f6","#8b5cf6","#ec4899","#14b8a6"];
  const addProject = () => {
    if (!newProjName.trim()) return;
    onAddProject({ id: uid(), name: newProjName.trim(), color: COLORS[Math.floor(Math.random() * COLORS.length)], emoji: EMOJIS[Math.floor(Math.random() * EMOJIS.length)] });
    setNewProjName(""); setAdding(false);
  };
  const nb = (active) => cls("flex items-center gap-2.5 w-full px-3 py-2.5 md:py-2 rounded-lg text-sm font-medium transition-colors",
    active ? (D ? "bg-gray-700 text-gray-100" : "bg-gray-200 text-gray-900") : (D ? "text-gray-400 hover:bg-gray-700 hover:text-gray-200" : "text-gray-600 hover:bg-gray-100"));

  const handleProjectClick = (id) => { onProject(id); if (isMobile) onClose(); };

  const sidebarContent = (
    <div className={cls("flex flex-col h-full", D ? "bg-gray-900" : "bg-gray-50")}>
      {/* Brand */}
      <div className={cls("px-5 py-4 border-b flex items-center justify-between", D ? "border-gray-700" : "border-gray-100")}>
        <div className="flex items-center gap-2.5">
          <div className={cls("w-7 h-7 rounded-lg flex items-center justify-center", D ? "bg-gray-100" : "bg-gray-900")}>
            <span className={cls("text-sm font-bold", D ? "text-gray-900" : "text-white")}>N</span>
          </div>
          <span className={cls("font-semibold text-sm", D ? "text-gray-100" : "text-gray-900")}>Workspace</span>
        </div>
        {isMobile && (
          <button onClick={onClose} className={cls("p-1.5 rounded-lg transition-colors", D ? "text-gray-400 hover:bg-gray-700" : "text-gray-500 hover:bg-gray-200")}><Icon.X /></button>
        )}
      </div>
      {/* Nav */}
      <nav className="px-3 pt-3 space-y-0.5">
        <button onClick={() => handleProjectClick(null)} className={nb(!activeProject)}>
          <Icon.Home /> All Tasks
          <span className={cls("ml-auto text-xs", D ? "text-gray-600" : "text-gray-400")}>{tasks.length}</span>
        </button>
        <button className={nb(false)}><Icon.Inbox /> Inbox</button>
      </nav>
      {/* Projects */}
      <div className="px-3 mt-4 flex-1 overflow-y-auto">
        <div className="flex items-center justify-between px-3 mb-1">
          <span className={cls("text-xs font-semibold uppercase tracking-wider", D ? "text-gray-500" : "text-gray-400")}>Projects</span>
          <button onClick={() => setAdding(true)} className={cls("p-1 rounded transition-colors", D ? "text-gray-500 hover:text-gray-200 hover:bg-gray-700" : "text-gray-400 hover:text-gray-700 hover:bg-gray-200")}><Icon.Plus /></button>
        </div>
        <div className="space-y-0.5">
          {projects.map(p => (
            <button key={p.id} onClick={() => handleProjectClick(p.id)} className={nb(activeProject === p.id)}>
              <span>{p.emoji}</span><span className="truncate flex-1 text-left">{p.name}</span>
              <span className={cls("text-xs", D ? "text-gray-600" : "text-gray-400")}>{tasks.filter(t => t.project === p.id).length}</span>
            </button>
          ))}
        </div>
        {adding && (
          <div className="mt-2 flex gap-1.5">
            <input autoFocus value={newProjName} onChange={e => setNewProjName(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter") addProject(); if (e.key === "Escape") setAdding(false); }}
              placeholder="Project name…"
              className={cls("flex-1 text-xs border rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500", D ? "bg-gray-800 border-gray-600 text-gray-200" : "border-gray-200")} />
            <button onClick={addProject} className="p-1.5 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"><Icon.Plus /></button>
          </div>
        )}
      </div>
      {/* Footer */}
      <div className={cls("px-3 py-4 border-t space-y-0.5", D ? "border-gray-700" : "border-gray-100")}>
        <button className={nb(false)}><Icon.Settings /> Settings</button>
        <div className="flex items-center gap-2.5 px-3 py-2"><Avatar name="You" /><span className={cls("text-sm", D ? "text-gray-400" : "text-gray-600")}>You</span></div>
      </div>
    </div>
  );

  // Mobile: slide-over drawer
  if (isMobile) {
    return (
      <>
        {/* Backdrop */}
        <div className={cls("fixed inset-0 z-40 bg-black/50 backdrop-blur-sm transition-opacity duration-300", open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none")} onClick={onClose} />
        {/* Drawer */}
        <aside className={cls("fixed top-0 left-0 h-full w-72 z-50 shadow-2xl transform transition-transform duration-300 border-r",
          open ? "translate-x-0" : "-translate-x-full",
          D ? "border-gray-700" : "border-gray-100")}>
          {sidebarContent}
        </aside>
      </>
    );
  }

  // Desktop: static sidebar
  return (
    <aside className={cls("w-56 xl:w-60 flex-shrink-0 border-r flex flex-col h-full", D ? "bg-gray-900 border-gray-700" : "bg-gray-50 border-gray-100")}>
      {sidebarContent}
    </aside>
  );
}

// ── Mobile Bottom Navigation ──────────────────────────────────────────────────
function BottomNav({ view, setView, onNewTask }) {
  const { dark: D } = useTheme();
  const tabs = [
    { id: "board",    label: "Board",    Icon: Icon.Board },
    { id: "list",     label: "List",     Icon: Icon.List },
    { id: "calendar", label: "Calendar", Icon: Icon.Calendar },
  ];
  return (
    <nav className={cls("md:hidden fixed bottom-0 left-0 right-0 z-30 border-t safe-area-pb", D ? "bg-gray-900 border-gray-700" : "bg-white border-gray-100")}>
      <div className="flex items-center">
        {tabs.map(t => (
          <button key={t.id} onClick={() => setView(t.id)}
            className={cls("flex-1 flex flex-col items-center gap-0.5 py-2.5 text-xs font-medium transition-colors",
              view === t.id ? (D ? "text-blue-400" : "text-blue-600") : (D ? "text-gray-500" : "text-gray-400"))}>
            <t.Icon />
            <span>{t.label}</span>
          </button>
        ))}
        <button onClick={onNewTask}
          className="flex-1 flex flex-col items-center gap-0.5 py-2.5 text-xs font-medium text-blue-500">
          <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center -mt-5 shadow-lg border-2 border-white dark:border-gray-900">
            <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" className="w-4 h-4"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          </div>
          <span>New</span>
        </button>
      </div>
    </nav>
  );
}

// ── Mobile Filter Sheet ───────────────────────────────────────────────────────
function FilterSheet({ open, onClose, search, setSearch, filterStatus, setFilterStatus, filterPriority, setFilterPriority }) {
  const { dark: D } = useTheme();
  const iCls = cls("w-full text-sm border rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500", D ? "bg-gray-800 border-gray-600 text-gray-100" : "bg-white border-gray-200 text-gray-900");
  return (
    <>
      <div className={cls("fixed inset-0 z-40 bg-black/50 backdrop-blur-sm transition-opacity duration-300", open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none")} onClick={onClose} />
      <div className={cls("fixed bottom-0 left-0 right-0 z-50 rounded-t-2xl shadow-2xl transform transition-transform duration-300 p-5 pb-8 space-y-4", open ? "translate-y-0" : "translate-y-full", D ? "bg-gray-900 border-t border-gray-700" : "bg-white border-t border-gray-100")}>
        <div className="flex items-center justify-between mb-1">
          <h3 className={cls("font-semibold text-base", D ? "text-gray-100" : "text-gray-900")}>Filters</h3>
          <button onClick={onClose} className={cls("p-1.5 rounded-lg", D ? "text-gray-400 hover:bg-gray-700" : "text-gray-500 hover:bg-gray-100")}><Icon.X /></button>
        </div>
        {/* Search */}
        <div>
          <label className={cls("text-xs font-semibold uppercase tracking-wider mb-1.5 block", D ? "text-gray-500" : "text-gray-400")}>Search</label>
          <div className={cls("flex items-center gap-2 rounded-xl px-3 py-2.5 border", D ? "bg-gray-800 border-gray-600" : "bg-gray-50 border-gray-200")}>
            <Icon.Search />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search tasks…"
              className={cls("bg-transparent text-sm outline-none flex-1", D ? "text-gray-200 placeholder-gray-600" : "text-gray-700 placeholder-gray-400")} />
            {search && <button onClick={() => setSearch("")} className="text-gray-400 hover:text-gray-600"><Icon.X /></button>}
          </div>
        </div>
        {/* Status */}
        <div>
          <label className={cls("text-xs font-semibold uppercase tracking-wider mb-1.5 block", D ? "text-gray-500" : "text-gray-400")}>Status</label>
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className={iCls}>
            <option value="all">All statuses</option>
            {Object.entries(STATUS_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </div>
        {/* Priority */}
        <div>
          <label className={cls("text-xs font-semibold uppercase tracking-wider mb-1.5 block", D ? "text-gray-500" : "text-gray-400")}>Priority</label>
          <select value={filterPriority} onChange={e => setFilterPriority(e.target.value)} className={iCls}>
            <option value="all">All priorities</option>
            {Object.entries(PRIORITY_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </div>
        <button onClick={onClose} className="w-full py-3 bg-blue-500 text-white font-semibold rounded-xl hover:bg-blue-600 transition-colors">Apply Filters</button>
      </div>
    </>
  );
}

// ── Task Modal ────────────────────────────────────────────────────────────────
function TaskModal({ task, projects, onClose, onUpdate, onDelete }) {
  const { dark: D } = useTheme();
  const isMobile = useIsMobile();
  const [t, setT] = useState({ ...task });
  const [newTag, setNewTag] = useState("");
  const [newSubtask, setNewSubtask] = useState("");
  const [newComment, setNewComment] = useState("");
  const [confirmDel, setConfirmDel] = useState(false);
  const [activeTab, setActiveTab] = useState("details"); // mobile tabs

  const up = (field, val) => { const next = { ...t, [field]: val }; setT(next); onUpdate(next); };
  const done = t.subtasks.filter(s => s.done).length;
  const addTag = () => { if (newTag.trim() && !t.tags.includes(newTag.trim())) { up("tags", [...t.tags, newTag.trim()]); setNewTag(""); } };
  const addSubtask = () => { if (newSubtask.trim()) { up("subtasks", [...t.subtasks, { id: uid(), text: newSubtask.trim(), done: false }]); setNewSubtask(""); } };
  const addComment = () => { if (newComment.trim()) { up("comments", [...t.comments, { id: uid(), text: newComment.trim(), author: "You", time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) }]); setNewComment(""); } };

  const surface = D ? "bg-gray-900 border-gray-700" : "bg-white border-gray-200";
  const iCls = cls("w-full text-sm border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500", D ? "bg-gray-800 border-gray-600 text-gray-100" : "bg-white border-gray-200 text-gray-900");
  const lCls = cls("text-xs font-medium uppercase tracking-wider", D ? "text-gray-500" : "text-gray-400");
  const TABS = ["details", "subtasks", "comments"];

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-start md:justify-center md:pt-16 md:px-4 bg-black/50 backdrop-blur-sm" onClick={onClose}>
      {/* Mobile: bottom sheet | Desktop: centered modal */}
      <div className={cls(
        "border w-full overflow-hidden",
        isMobile
          ? cls("rounded-t-2xl shadow-2xl max-h-[92vh] flex flex-col", surface)
          : cls("rounded-2xl shadow-2xl max-w-2xl max-h-[82vh] flex flex-col", surface)
      )} onClick={e => e.stopPropagation()}>

        {/* Drag handle (mobile) */}
        {isMobile && <div className="flex justify-center pt-3 pb-1 flex-shrink-0"><div className={cls("w-10 h-1 rounded-full", D ? "bg-gray-700" : "bg-gray-200")} /></div>}

        {/* Header */}
        <div className={cls("border-b px-4 md:px-6 py-3 md:py-4 flex items-start justify-between flex-shrink-0", D ? "border-gray-700 bg-gray-900" : "border-gray-100 bg-white")}>
          <div className="flex-1 pr-3">
            <EditableText value={t.title} onChange={v => up("title", v)} placeholder="Task title…"
              className={cls("text-lg md:text-xl font-semibold block w-full", D ? "text-gray-100" : "text-gray-900")} />
          </div>
          <div className="flex items-center gap-1.5">
            <button onClick={() => setConfirmDel(true)} className={cls("p-2 rounded-lg transition-colors", D ? "text-gray-500 hover:text-red-400 hover:bg-red-900/30" : "text-gray-400 hover:text-red-500 hover:bg-red-50")}><Icon.Trash /></button>
            <button onClick={onClose} className={cls("p-2 rounded-lg transition-colors", D ? "text-gray-500 hover:text-gray-200 hover:bg-gray-700" : "text-gray-400 hover:text-gray-600 hover:bg-gray-100")}><Icon.X /></button>
          </div>
        </div>

        {/* Mobile Tabs */}
        {isMobile && (
          <div className={cls("flex border-b flex-shrink-0", D ? "border-gray-700" : "border-gray-100")}>
            {TABS.map(tab => (
              <button key={tab} onClick={() => setActiveTab(tab)}
                className={cls("flex-1 py-2.5 text-xs font-semibold capitalize transition-colors border-b-2",
                  activeTab === tab
                    ? (D ? "text-blue-400 border-blue-400" : "text-blue-600 border-blue-500")
                    : (D ? "text-gray-500 border-transparent" : "text-gray-400 border-transparent"))}>
                {tab}{tab === "subtasks" && t.subtasks.length > 0 ? ` (${done}/${t.subtasks.length})` : ""}
                {tab === "comments" && t.comments.length > 0 ? ` (${t.comments.length})` : ""}
              </button>
            ))}
          </div>
        )}

        {/* Body */}
        <div className="overflow-y-auto flex-1">
          <div className="px-4 md:px-6 py-4 space-y-5">

            {/* Details tab / always visible on desktop */}
            {(!isMobile || activeTab === "details") && (
              <>
                {/* Properties grid */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1"><label className={lCls}>Status</label>
                    <select value={t.status} onChange={e => up("status", e.target.value)} className={iCls}>
                      {Object.entries(STATUS_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1"><label className={lCls}>Priority</label>
                    <select value={t.priority} onChange={e => up("priority", e.target.value)} className={iCls}>
                      {Object.entries(PRIORITY_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1"><label className={lCls}>Assignee</label>
                    <input value={t.assignee} onChange={e => up("assignee", e.target.value)} placeholder="Name…" className={iCls} />
                  </div>
                  <div className="space-y-1"><label className={lCls}>Due Date</label>
                    <input type="date" value={t.dueDate} onChange={e => up("dueDate", e.target.value)} className={iCls} />
                  </div>
                  <div className="space-y-1 col-span-2"><label className={lCls}>Project</label>
                    <select value={t.project || ""} onChange={e => up("project", e.target.value)} className={iCls}>
                      <option value="">No project</option>
                      {projects.map(p => <option key={p.id} value={p.id}>{p.emoji} {p.name}</option>)}
                    </select>
                  </div>
                </div>
                {/* Description */}
                <div className="space-y-1">
                  <label className={lCls}>Description</label>
                  <EditableText value={t.description} onChange={v => up("description", v)} placeholder="Add a description…"
                    className={cls("text-sm leading-relaxed block w-full min-h-[3.5rem]", D ? "text-gray-300" : "text-gray-700")} multiline />
                </div>
                {/* Tags */}
                <div className="space-y-2">
                  <label className={cls(lCls, "flex items-center gap-1")}><Icon.Tag /> Tags</label>
                  <div className="flex flex-wrap gap-1.5">
                    {t.tags.map(tag => <TagBadge key={tag} tag={tag} onRemove={() => up("tags", t.tags.filter(x => x !== tag))} />)}
                    <div className="flex items-center gap-1">
                      <input value={newTag} onChange={e => setNewTag(e.target.value)}
                        onKeyDown={e => { if (e.key === "Enter") addTag(); if (e.key === "Escape") setNewTag(""); }}
                        placeholder="+ tag"
                        className={cls("text-xs border border-dashed rounded-full px-2 py-0.5 w-20 focus:outline-none", D ? "bg-gray-800 border-gray-600 text-gray-200 focus:border-blue-500" : "border-gray-300 focus:border-blue-400")} />
                      {newTag && <button onClick={addTag} className="text-blue-500"><Icon.Plus /></button>}
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* Subtasks tab / always visible on desktop */}
            {(!isMobile || activeTab === "subtasks") && (
              <div className="space-y-2">
                {isMobile && <label className={lCls}>Subtasks {t.subtasks.length > 0 && `(${done}/${t.subtasks.length})`}</label>}
                {!isMobile && <label className={lCls}>Subtasks {t.subtasks.length > 0 && <span className="normal-case ml-1">({done}/{t.subtasks.length})</span>}</label>}
                {t.subtasks.length > 0 && <div className={cls("w-full rounded-full h-1.5", D ? "bg-gray-700" : "bg-gray-100")}><div className="bg-green-500 h-1.5 rounded-full transition-all" style={{ width: `${t.subtasks.length ? done / t.subtasks.length * 100 : 0}%` }} /></div>}
                <div className="space-y-1.5">
                  {t.subtasks.map(s => (
                    <div key={s.id} className="flex items-center gap-2.5 group">
                      <button onClick={() => up("subtasks", t.subtasks.map(x => x.id === s.id ? { ...x, done: !x.done } : x))}
                        className={cls("w-5 h-5 rounded border flex-shrink-0 flex items-center justify-center transition-colors", s.done ? "bg-green-500 border-green-500 text-white" : D ? "border-gray-600 hover:border-green-500" : "border-gray-300 hover:border-green-400")}>
                        {s.done && <Icon.Check />}
                      </button>
                      <span className={cls("text-sm flex-1", s.done ? "line-through " + (D ? "text-gray-600" : "text-gray-400") : D ? "text-gray-200" : "text-gray-700")}>{s.text}</span>
                      <button onClick={() => up("subtasks", t.subtasks.filter(x => x.id !== s.id))} className={cls("opacity-0 group-hover:opacity-100 transition-all p-1", D ? "text-gray-600 hover:text-red-400" : "text-gray-400 hover:text-red-500")}><Icon.X /></button>
                    </div>
                  ))}
                  <div className="flex items-center gap-2 mt-2">
                    <input value={newSubtask} onChange={e => setNewSubtask(e.target.value)}
                      onKeyDown={e => { if (e.key === "Enter") addSubtask(); }}
                      placeholder="Add subtask…"
                      className={cls("text-sm flex-1 border border-dashed rounded-lg px-3 py-2 focus:outline-none", D ? "bg-gray-800 border-gray-600 text-gray-200 focus:border-blue-500" : "border-gray-300 focus:border-blue-400")} />
                    {newSubtask && <button onClick={addSubtask} className="text-blue-500 p-1"><Icon.Plus /></button>}
                  </div>
                </div>
              </div>
            )}

            {/* Comments tab / always visible on desktop */}
            {(!isMobile || activeTab === "comments") && (
              <div className="space-y-2">
                {!isMobile && <label className={cls(lCls, "flex items-center gap-1")}><Icon.Comment /> Comments</label>}
                <div className="space-y-3">
                  {t.comments.map(c => (
                    <div key={c.id} className="flex gap-2.5">
                      <Avatar name={c.author} />
                      <div className={cls("flex-1 rounded-xl px-3 py-2", D ? "bg-gray-800" : "bg-gray-50")}>
                        <div className="flex items-center gap-2 mb-0.5">
                          <span className={cls("text-xs font-semibold", D ? "text-gray-200" : "text-gray-700")}>{c.author}</span>
                          <span className={cls("text-xs", D ? "text-gray-500" : "text-gray-400")}>{c.time}</span>
                        </div>
                        <p className={cls("text-sm", D ? "text-gray-300" : "text-gray-700")}>{c.text}</p>
                      </div>
                    </div>
                  ))}
                  <div className="flex gap-2.5">
                    <Avatar name="You" />
                    <div className="flex-1 flex gap-2">
                      <input value={newComment} onChange={e => setNewComment(e.target.value)}
                        onKeyDown={e => { if (e.key === "Enter") addComment(); }}
                        placeholder="Write a comment…"
                        className={cls("flex-1 text-sm border rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500", D ? "bg-gray-800 border-gray-600 text-gray-200" : "border-gray-200")} />
                      {newComment && <button onClick={addComment} className="px-3 py-2 bg-blue-500 text-white text-sm rounded-xl hover:bg-blue-600 transition-colors">Send</button>}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Delete confirm */}
        {confirmDel && (
          <div className={cls("mx-4 md:mx-6 mb-4 md:mb-6 p-4 border rounded-xl flex items-center justify-between flex-shrink-0", D ? "bg-red-900/30 border-red-800" : "bg-red-50 border-red-200")}>
            <span className={cls("text-sm", D ? "text-red-300" : "text-red-700")}>Delete this task permanently?</span>
            <div className="flex gap-2">
              <button onClick={() => setConfirmDel(false)} className={cls("px-3 py-1 text-sm rounded-lg", D ? "text-gray-400 hover:bg-gray-700" : "text-gray-600 hover:bg-gray-100")}>Cancel</button>
              <button onClick={() => { onDelete(task.id); onClose(); }} className="px-3 py-1 text-sm bg-red-500 text-white rounded-lg hover:bg-red-600">Delete</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Task Card ─────────────────────────────────────────────────────────────────
function TaskCard({ task, projects, onOpen }) {
  const { dark: D } = useTheme();
  const proj = projects.find(p => p.id === task.project);
  const done = task.subtasks.filter(s => s.done).length;
  const isOverdue = task.dueDate && task.dueDate < today() && task.status !== "done";
  return (
    <div onClick={() => onOpen(task)} className={cls("rounded-xl border p-3 md:p-3.5 cursor-pointer select-none transition-all active:scale-[0.98]",
      D ? "bg-gray-800 border-gray-700 hover:border-gray-500 hover:shadow-lg hover:shadow-black/30" : "bg-white border-gray-100 hover:shadow-md hover:border-gray-200")}>
      {proj && <div className="mb-1.5"><span className="text-xs font-medium" style={{ color: proj.color }}>{proj.emoji} {proj.name}</span></div>}
      <p className={cls("text-sm font-medium leading-snug mb-2", task.status === "done" ? "line-through " + (D ? "text-gray-600" : "text-gray-400") : D ? "text-gray-100" : "text-gray-800")}>
        {task.title || <span className={D ? "text-gray-600 italic" : "text-gray-400 italic"}>Untitled</span>}
      </p>
      {task.tags.length > 0 && <div className="flex flex-wrap gap-1 mb-2">{task.tags.slice(0, 2).map(tg => <TagBadge key={tg} tag={tg} />)}{task.tags.length > 2 && <span className={cls("text-xs", D ? "text-gray-500" : "text-gray-400")}>+{task.tags.length - 2}</span>}</div>}
      <div className="flex items-center justify-between mt-2">
        <div className={cls("flex items-center gap-2 text-xs", D ? "text-gray-500" : "text-gray-400")}>
          {task.dueDate && <span className={isOverdue ? "text-red-400 font-medium" : ""}>{task.dueDate}</span>}
          {task.subtasks.length > 0 && <span className="flex items-center gap-0.5"><Icon.Check />{done}/{task.subtasks.length}</span>}
          {task.comments.length > 0 && <span className="flex items-center gap-0.5"><Icon.Comment />{task.comments.length}</span>}
        </div>
        <div className="flex items-center gap-1.5">
          <PriorityBadge priority={task.priority} />
          <Avatar name={task.assignee} />
        </div>
      </div>
    </div>
  );
}

// ── Board Column ──────────────────────────────────────────────────────────────
function BoardColumn({ status, tasks, projects, onOpen, onAdd, onDrop }) {
  const { dark: D } = useTheme();
  const [dragOver, setDragOver] = useState(false);
  const meta = STATUS_META[status];
  return (
    <div className={cls("flex flex-col rounded-2xl border flex-shrink-0 transition-colors",
      "w-[85vw] sm:w-72 md:w-72 min-w-[260px]",
      dragOver ? "bg-blue-500/10 border-blue-500/40" : D ? "bg-gray-800/60 border-gray-700" : "bg-gray-50/80 border-gray-100")}
      onDragOver={e => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={() => setDragOver(false)}
      onDrop={e => { e.preventDefault(); setDragOver(false); onDrop(e.dataTransfer.getData("taskId"), status); }}>
      <div className={cls("flex items-center justify-between px-4 py-3 sticky top-0 rounded-t-2xl backdrop-blur-sm z-10", D ? "bg-gray-800/90" : "bg-gray-50/90")}>
        <div className="flex items-center gap-2">
          <div className={cls("w-2.5 h-2.5 rounded-full", meta.dot)} />
          <span className={cls("text-sm font-semibold", D ? "text-gray-200" : "text-gray-700")}>{meta.label}</span>
          <span className={cls("text-xs rounded-full px-2 py-0.5", D ? "text-gray-400 bg-gray-700" : "text-gray-400 bg-gray-200")}>{tasks.length}</span>
        </div>
        <button onClick={() => onAdd(status)} className={cls("p-1 rounded-lg transition-colors", D ? "text-gray-500 hover:text-gray-200 hover:bg-gray-700" : "text-gray-400 hover:text-gray-700 hover:bg-gray-200")}><Icon.Plus /></button>
      </div>
      <div className="flex flex-col gap-2 p-3 flex-1 min-h-[40px]">
        {tasks.map(task => (
          <div key={task.id} draggable onDragStart={e => e.dataTransfer.setData("taskId", task.id)}>
            <TaskCard task={task} projects={projects} onOpen={onOpen} />
          </div>
        ))}
        {tasks.length === 0 && <div className={cls("flex items-center justify-center h-16 text-xs border-2 border-dashed rounded-xl", D ? "text-gray-600 border-gray-700" : "text-gray-400 border-gray-200")}>Drop tasks here</div>}
      </div>
      <button onClick={() => onAdd(status)} className={cls("flex items-center gap-1.5 mx-3 mb-3 px-3 py-2 text-sm rounded-xl transition-colors", D ? "text-gray-500 hover:text-gray-200 hover:bg-gray-700" : "text-gray-500 hover:text-gray-800 hover:bg-gray-100")}>
        <Icon.Plus /> Add task
      </button>
    </div>
  );
}

// ── List View ─────────────────────────────────────────────────────────────────
function ListView({ tasks, projects, onOpen, onUpdate }) {
  const { dark: D } = useTheme();
  const grouped = Object.keys(STATUS_META).map(s => ({ status: s, tasks: tasks.filter(t => t.status === s) }));
  return (
    <div className="space-y-3 md:space-y-4">
      {grouped.map(({ status, tasks: grp }) => (
        <div key={status} className={cls("rounded-xl md:rounded-2xl border overflow-hidden", D ? "bg-gray-800 border-gray-700" : "bg-white border-gray-100")}>
          <div className={cls("flex items-center gap-2 px-4 md:px-5 py-2.5 md:py-3 border-b", D ? "bg-gray-700/40 border-gray-700" : "bg-gray-50 border-gray-100")}>
            <div className={cls("w-2.5 h-2.5 rounded-full", STATUS_META[status].dot)} />
            <span className={cls("text-sm font-semibold", D ? "text-gray-200" : "text-gray-700")}>{STATUS_META[status].label}</span>
            <span className={cls("text-xs", D ? "text-gray-500" : "text-gray-400")}>({grp.length})</span>
          </div>
          {grp.length === 0
            ? <div className={cls("px-4 md:px-5 py-3 text-sm italic", D ? "text-gray-600" : "text-gray-400")}>No tasks</div>
            : <div className={cls("divide-y", D ? "divide-gray-700" : "divide-gray-50")}>
              {grp.map(task => {
                const proj = projects.find(p => p.id === task.project);
                const done = task.subtasks.filter(s => s.done).length;
                const isOverdue = task.dueDate && task.dueDate < today() && task.status !== "done";
                return (
                  <div key={task.id} onClick={() => onOpen(task)} className={cls("flex items-center gap-3 px-4 md:px-5 py-3 cursor-pointer transition-colors group active:scale-[0.99]", D ? "hover:bg-gray-700/40" : "hover:bg-gray-50")}>
                    <div onClick={e => { e.stopPropagation(); onUpdate({ ...task, status: task.status === "done" ? "not-started" : "done" }); }}
                      className={cls("w-4 h-4 md:w-5 md:h-5 rounded border flex-shrink-0 flex items-center justify-center transition-colors", task.status === "done" ? "bg-green-500 border-green-500 text-white" : D ? "border-gray-600 group-hover:border-green-500" : "border-gray-300 group-hover:border-green-400")}>
                      {task.status === "done" && <Icon.Check />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={cls("text-sm font-medium truncate", task.status === "done" ? "line-through " + (D ? "text-gray-600" : "text-gray-400") : D ? "text-gray-100" : "text-gray-800")}>{task.title}</p>
                      {/* Mobile meta row */}
                      <div className={cls("flex items-center gap-2 mt-0.5 md:hidden text-xs", D ? "text-gray-500" : "text-gray-400")}>
                        {proj && <span style={{ color: proj.color }}>{proj.emoji} {proj.name}</span>}
                        {task.dueDate && <span className={isOverdue ? "text-red-400 font-medium" : ""}>{task.dueDate}</span>}
                      </div>
                    </div>
                    {/* Desktop meta */}
                    <div className={cls("hidden md:flex items-center gap-3 text-xs flex-shrink-0", D ? "text-gray-500" : "text-gray-400")}>
                      {proj && <span className="font-medium" style={{ color: proj.color }}>{proj.emoji} {proj.name}</span>}
                      {task.tags.slice(0, 1).map(tg => <TagBadge key={tg} tag={tg} />)}
                      {task.dueDate && <span className={isOverdue ? "text-red-400 font-medium" : ""}>{task.dueDate}</span>}
                      {task.subtasks.length > 0 && <span>{done}/{task.subtasks.length}</span>}
                      <PriorityBadge priority={task.priority} />
                      <Avatar name={task.assignee} />
                    </div>
                    {/* Mobile priority only */}
                    <div className="md:hidden flex-shrink-0">
                      <PriorityBadge priority={task.priority} />
                    </div>
                  </div>
                );
              })}
            </div>
          }
        </div>
      ))}
    </div>
  );
}

// ── Calendar View ─────────────────────────────────────────────────────────────
function CalendarView({ tasks, projects, onOpen }) {
  const { dark: D } = useTheme();
  const [viewDate, setViewDate] = useState(new Date());
  const year = viewDate.getFullYear(), month = viewDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const days = Array.from({ length: firstDay + daysInMonth }, (_, i) => i < firstDay ? null : i - firstDay + 1);
  const todayDate = new Date().getDate(), todayMonth = new Date().getMonth(), todayYear = new Date().getFullYear();
  const tasksByDay = {};
  tasks.forEach(t => { if (t.dueDate) { const d = new Date(t.dueDate); if (d.getFullYear() === year && d.getMonth() === month) { const k = d.getDate(); (tasksByDay[k] = tasksByDay[k] || []).push(t); } } });
  const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  const SHORT_MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const DAY_LABELS = ["S","M","T","W","T","F","S"];
  const FULL_DAY_LABELS = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];

  return (
    <div className={cls("rounded-xl md:rounded-2xl border overflow-hidden", D ? "bg-gray-800 border-gray-700" : "bg-white border-gray-100")}>
      <div className={cls("flex items-center justify-between px-4 md:px-6 py-3 md:py-4 border-b", D ? "border-gray-700" : "border-gray-100")}>
        <h2 className={cls("text-base md:text-lg font-semibold", D ? "text-gray-100" : "text-gray-800")}>
          <span className="hidden sm:inline">{MONTHS[month]}</span>
          <span className="sm:hidden">{SHORT_MONTHS[month]}</span>
          {" "}{year}
        </h2>
        <div className="flex gap-1 md:gap-2">
          <button onClick={() => setViewDate(new Date(year, month - 1, 1))} className={cls("p-2 rounded-lg transition-colors", D ? "hover:bg-gray-700 text-gray-400" : "hover:bg-gray-100 text-gray-500")}>‹</button>
          <button onClick={() => setViewDate(new Date())} className={cls("px-2 md:px-3 py-1 text-xs md:text-sm rounded-lg transition-colors", D ? "hover:bg-gray-700 text-gray-400" : "hover:bg-gray-100 text-gray-500")}>Today</button>
          <button onClick={() => setViewDate(new Date(year, month + 1, 1))} className={cls("p-2 rounded-lg transition-colors", D ? "hover:bg-gray-700 text-gray-400" : "hover:bg-gray-100 text-gray-500")}>›</button>
        </div>
      </div>
      <div className="grid grid-cols-7">
        {FULL_DAY_LABELS.map((d, i) => (
          <div key={d} className={cls("text-center py-2 border-b", D ? "text-gray-500 border-gray-700" : "text-gray-400 border-gray-100")}>
            <span className="hidden sm:inline text-xs font-semibold">{d}</span>
            <span className="sm:hidden text-xs font-semibold">{DAY_LABELS[i]}</span>
          </div>
        ))}
        {days.map((day, i) => {
          const isToday = day === todayDate && month === todayMonth && year === todayYear;
          const dayTasks = day ? tasksByDay[day] || [] : [];
          return (
            <div key={i} className={cls("border-b border-r p-1 md:p-1.5 min-h-[60px] md:min-h-[90px]",
              D ? "border-gray-700" : "border-gray-50",
              !day ? (D ? "bg-gray-900/30" : "bg-gray-50/50") : isToday ? (D ? "bg-blue-900/20" : "bg-blue-50/30") : "")}>
              {day && <div className={cls("text-xs font-medium w-5 h-5 md:w-6 md:h-6 flex items-center justify-center rounded-full mb-0.5", isToday ? "bg-blue-500 text-white" : D ? "text-gray-400" : "text-gray-500")}>{day}</div>}
              {/* Mobile: just a colored dot per task */}
              <div className="flex flex-wrap gap-0.5 md:hidden">
                {dayTasks.slice(0, 3).map(t => (
                  <div key={t.id} onClick={() => onOpen(t)}
                    className={cls("w-1.5 h-1.5 rounded-full cursor-pointer", t.status === "done" ? "bg-green-500" : "bg-blue-500")} />
                ))}
              </div>
              {/* Desktop: title chips */}
              <div className="hidden md:block">
                {dayTasks.slice(0, 3).map(t => (
                  <div key={t.id} onClick={() => onOpen(t)} className={cls("text-xs px-1.5 py-0.5 rounded mb-0.5 truncate cursor-pointer font-medium hover:opacity-80 transition-opacity",
                    t.status === "done" ? (D ? "bg-green-900/50 text-green-400" : "bg-green-100 text-green-700") : (D ? "bg-blue-900/50 text-blue-300" : "bg-blue-100 text-blue-700"))}>{t.title}</div>
                ))}
                {dayTasks.length > 3 && <div className={cls("text-xs pl-1", D ? "text-gray-500" : "text-gray-400")}>+{dayTasks.length - 3}</div>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Quick Add ─────────────────────────────────────────────────────────────────
function QuickAdd({ onAdd, onCancel, defaultStatus, projects }) {
  const { dark: D } = useTheme();
  const [title, setTitle] = useState("");
  const [status, setStatus] = useState(defaultStatus || "not-started");
  const [priority, setPriority] = useState("medium");
  const [project, setProject] = useState("");
  const ref = useRef();
  useEffect(() => { ref.current?.focus(); }, []);
  const submit = () => { if (!title.trim()) return; onAdd({ id: uid(), title: title.trim(), description: "", status, priority, tags: [], dueDate: today(), subtasks: [], comments: [], assignee: "", createdAt: today(), project }); };
  const sCls = cls("text-xs border rounded-lg px-2 py-1.5 focus:outline-none", D ? "bg-gray-700 border-gray-600 text-gray-200" : "bg-white border-gray-200 text-gray-700");
  return (
    <div className={cls("rounded-xl border-2 border-blue-500 p-3 shadow-md", D ? "bg-gray-800" : "bg-white")}>
      <input ref={ref} value={title} onChange={e => setTitle(e.target.value)}
        onKeyDown={e => { if (e.key === "Enter") submit(); if (e.key === "Escape") onCancel(); }}
        placeholder="Task name…"
        className={cls("w-full text-sm font-medium outline-none mb-2 bg-transparent", D ? "text-gray-100 placeholder-gray-500" : "text-gray-800 placeholder-gray-400")} />
      <div className="flex items-center gap-2 flex-wrap">
        <select value={status} onChange={e => setStatus(e.target.value)} className={sCls}>
          {Object.entries(STATUS_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <select value={priority} onChange={e => setPriority(e.target.value)} className={sCls}>
          {Object.entries(PRIORITY_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <select value={project} onChange={e => setProject(e.target.value)} className={sCls}>
          <option value="">No project</option>
          {projects.map(p => <option key={p.id} value={p.id}>{p.emoji} {p.name}</option>)}
        </select>
        <div className="flex-1" />
        <button onClick={onCancel} className={cls("text-xs px-2 py-1 rounded-lg", D ? "text-gray-400 hover:bg-gray-700" : "text-gray-500 hover:bg-gray-100")}>Cancel</button>
        <button onClick={submit} className="text-xs bg-blue-500 text-white px-3 py-1.5 rounded-lg hover:bg-blue-600 transition-colors">Add task</button>
      </div>
    </div>
  );
}

// ── App ───────────────────────────────────────────────────────────────────────
export default function App() {
  const [dark, setDark] = useState(() => loadTheme());
  const toggleTheme = useCallback(() => setDark(d => { saveTheme(!d); return !d; }), []);
  const isMobile = useIsMobile();

  const [state, setState] = useState(() => loadState() || defaultData());
  const { tasks, projects, activeProject } = state;

  const [view, setView] = useState("board");
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterPriority, setFilterPriority] = useState("all");
  const [openTask, setOpenTask] = useState(null);
  const [quickAdd, setQuickAdd] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false); // closed by default on mobile
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);

  // On desktop, default sidebar open
  useEffect(() => { if (!isMobile) setSidebarOpen(true); }, [isMobile]);

  useEffect(() => { saveState(state); }, [state]);

  const setTasks = useCallback(fn => setState(s => ({ ...s, tasks: typeof fn === "function" ? fn(s.tasks) : fn })), []);
  const setProjects = useCallback(fn => setState(s => ({ ...s, projects: typeof fn === "function" ? fn(s.projects) : fn })), []);
  const setActiveProject = useCallback(id => setState(s => ({ ...s, activeProject: id })), []);

  let filtered = tasks;
  if (activeProject) filtered = filtered.filter(t => t.project === activeProject);
  if (search) filtered = filtered.filter(t => t.title.toLowerCase().includes(search.toLowerCase()) || t.description.toLowerCase().includes(search.toLowerCase()) || t.tags.some(tg => tg.toLowerCase().includes(search.toLowerCase())));
  if (filterStatus !== "all") filtered = filtered.filter(t => t.status === filterStatus);
  if (filterPriority !== "all") filtered = filtered.filter(t => t.priority === filterPriority);

  const handleAdd = t => { setTasks(p => [...p, t]); setQuickAdd(null); };
  const handleUpdate = useCallback(u => { setTasks(p => p.map(t => t.id === u.id ? u : t)); if (openTask?.id === u.id) setOpenTask(u); }, [openTask]);
  const handleDelete = useCallback(id => { setTasks(p => p.filter(t => t.id !== id)); setOpenTask(null); }, []);
  const handleDrop = (taskId, newStatus) => { const t = tasks.find(x => x.id === taskId); if (t) handleUpdate({ ...t, status: newStatus }); };

  const currentProject = projects.find(p => p.id === activeProject);
  const D = dark;
  const viewIcons = { board: Icon.Board, list: Icon.List, calendar: Icon.Calendar };
  const totalTasks = filtered.length, doneTasks = filtered.filter(t => t.status === "done").length;
  const inProgress = filtered.filter(t => t.status === "in-progress").length;
  const overdue = filtered.filter(t => t.dueDate && t.dueDate < today() && t.status !== "done").length;
  const activeFilters = (filterStatus !== "all" ? 1 : 0) + (filterPriority !== "all" ? 1 : 0) + (search ? 1 : 0);

  const iCls = cls("text-xs border rounded-lg px-2 py-1.5 focus:outline-none", D ? "bg-gray-800 border-gray-700 text-gray-200" : "bg-white border-gray-200 text-gray-600");

  return (
    <ThemeContext.Provider value={{ dark, toggle: toggleTheme }}>
      <div className={cls("flex h-screen font-sans overflow-hidden transition-colors duration-200", D ? "bg-gray-950 text-gray-100" : "bg-white text-gray-900")}>

        {/* Sidebar */}
        <Sidebar
          projects={projects} activeProject={activeProject}
          onProject={setActiveProject}
          onAddProject={p => setProjects(prev => [...prev, p])}
          tasks={tasks}
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />

        {/* Main column */}
        <div className="flex-1 flex flex-col overflow-hidden min-w-0">

          {/* ── Header ── */}
          <header className={cls("border-b flex-shrink-0", D ? "bg-gray-900 border-gray-700" : "bg-white border-gray-100")}>

            {/* Top row */}
            <div className="flex items-center gap-2 md:gap-3 px-3 md:px-6 py-2.5 md:py-3.5">
              {/* Hamburger */}
              <button onClick={() => setSidebarOpen(s => !s)}
                className={cls("p-2 rounded-lg transition-colors flex-shrink-0", D ? "text-gray-500 hover:text-gray-200 hover:bg-gray-700" : "text-gray-400 hover:text-gray-700 hover:bg-gray-100")}>
                <Icon.Menu />
              </button>

              {/* Title */}
              <div className="flex items-center gap-2 flex-1 min-w-0">
                {currentProject
                  ? <><span className="text-base">{currentProject.emoji}</span><h1 className={cls("text-sm md:text-base font-semibold truncate", D ? "text-gray-100" : "text-gray-900")}>{currentProject.name}</h1></>
                  : <h1 className={cls("text-sm md:text-base font-semibold", D ? "text-gray-100" : "text-gray-900")}>All Tasks</h1>}
              </div>

              {/* Desktop: view switcher */}
              <div className={cls("hidden md:flex items-center rounded-lg p-0.5 flex-shrink-0", D ? "bg-gray-800" : "bg-gray-100")}>
                {VIEWS.map(v => { const VI = viewIcons[v]; return (
                  <button key={v} onClick={() => setView(v)} className={cls("flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all capitalize",
                    view === v ? (D ? "bg-gray-600 shadow text-gray-100" : "bg-white shadow-sm text-gray-900") : (D ? "text-gray-500 hover:text-gray-300" : "text-gray-500 hover:text-gray-700")
                  )}><VI />{v}</button>
                ); })}
              </div>

              {/* Theme toggle */}
              <ThemeToggle />

              {/* Desktop: New Task button */}
              <button onClick={() => setQuickAdd({ status: "not-started" })}
                className="hidden md:flex items-center gap-1.5 px-3.5 py-2 bg-blue-500 hover:bg-blue-600 text-white text-sm font-medium rounded-xl transition-colors shadow-sm flex-shrink-0">
                <Icon.Plus /> New Task
              </button>
            </div>

            {/* Stats + filters row (desktop) / condensed (mobile) */}
            <div className={cls("flex items-center gap-2 md:gap-3 px-3 md:px-6 py-2 border-t flex-wrap", D ? "border-gray-700" : "border-gray-50")}>
              {/* Stats */}
              <div className={cls("flex items-center gap-3 md:gap-4 text-xs", D ? "text-gray-400" : "text-gray-500")}>
                <span className={cls("font-medium", D ? "text-gray-200" : "text-gray-700")}>{totalTasks} <span className="hidden sm:inline">tasks</span></span>
                <span className="flex items-center gap-1"><div className="w-1.5 h-1.5 md:w-2 md:h-2 rounded-full bg-green-500" />{doneTasks}</span>
                <span className="flex items-center gap-1"><div className="w-1.5 h-1.5 md:w-2 md:h-2 rounded-full bg-blue-500" />{inProgress}</span>
                {overdue > 0 && <span className="flex items-center gap-1 text-red-400 font-medium"><div className="w-1.5 h-1.5 md:w-2 md:h-2 rounded-full bg-red-500" />{overdue}</span>}
              </div>

              <div className="flex-1" />

              {/* Mobile: filter button */}
              <button onClick={() => setFilterSheetOpen(true)}
                className={cls("md:hidden flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors relative",
                  D ? "border-gray-700 text-gray-400 hover:bg-gray-800" : "border-gray-200 text-gray-600 hover:bg-gray-50")}>
                <Icon.Filter />
                <span>Filter</span>
                {activeFilters > 0 && <span className="absolute -top-1 -right-1 w-4 h-4 bg-blue-500 text-white text-xs rounded-full flex items-center justify-center font-bold">{activeFilters}</span>}
              </button>

              {/* Desktop: Search */}
              <div className={cls("hidden md:flex items-center gap-2 rounded-lg px-3 py-1.5", D ? "bg-gray-800" : "bg-gray-100")}>
                <span className={D ? "text-gray-400" : "text-gray-400"}><Icon.Search /></span>
                <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search tasks…"
                  className={cls("bg-transparent text-sm outline-none w-36", D ? "text-gray-200 placeholder-gray-600" : "text-gray-700 placeholder-gray-400")} />
                {search && <button onClick={() => setSearch("")} className={D ? "text-gray-500 hover:text-gray-300" : "text-gray-400 hover:text-gray-600"}><Icon.X /></button>}
              </div>

              {/* Desktop: dropdowns */}
              <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className={cls("hidden md:block", iCls)}>
                <option value="all">All statuses</option>
                {Object.entries(STATUS_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </select>
              <select value={filterPriority} onChange={e => setFilterPriority(e.target.value)} className={cls("hidden md:block", iCls)}>
                <option value="all">All priorities</option>
                {Object.entries(PRIORITY_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </select>
            </div>
          </header>

          {/* ── Content ── */}
          <main className={cls("flex-1 overflow-auto p-3 md:p-6 pb-20 md:pb-6", D ? "bg-gray-950" : "bg-gray-50/30")}>
            {view === "board" && (
              <div className="flex gap-3 md:gap-4 pb-4 overflow-x-auto snap-x snap-mandatory md:snap-none" style={{ WebkitOverflowScrolling: "touch" }}>
                {Object.keys(STATUS_META).map(status => (
                  <div key={status} className="snap-start flex-shrink-0">
                    <BoardColumn status={status} tasks={filtered.filter(t => t.status === status)} projects={projects}
                      onOpen={t => setOpenTask(t)} onDrop={handleDrop} onAdd={st => setQuickAdd({ status: st })} />
                  </div>
                ))}
                {quickAdd?.status && (
                  <div className="snap-start w-[85vw] sm:w-72 flex-shrink-0">
                    <QuickAdd onAdd={handleAdd} onCancel={() => setQuickAdd(null)} defaultStatus={quickAdd.status} projects={projects} />
                  </div>
                )}
              </div>
            )}
            {view === "list" && <ListView tasks={filtered} projects={projects} onOpen={t => setOpenTask(t)} onUpdate={handleUpdate} />}
            {view === "calendar" && <CalendarView tasks={filtered} projects={projects} onOpen={t => setOpenTask(t)} />}
          </main>
        </div>

        {/* Mobile Bottom Nav */}
        <BottomNav view={view} setView={setView} onNewTask={() => setQuickAdd({ status: "not-started" })} />

        {/* Mobile Filter Sheet */}
        <FilterSheet
          open={filterSheetOpen} onClose={() => setFilterSheetOpen(false)}
          search={search} setSearch={setSearch}
          filterStatus={filterStatus} setFilterStatus={setFilterStatus}
          filterPriority={filterPriority} setFilterPriority={setFilterPriority}
        />

        {/* Task Modal */}
        {openTask && <TaskModal task={openTask} projects={projects} onClose={() => setOpenTask(null)} onUpdate={handleUpdate} onDelete={handleDelete} />}

        {/* Mobile Quick Add overlay */}
        {quickAdd && isMobile && (
          <div className="fixed inset-0 z-50 flex items-end bg-black/50 backdrop-blur-sm md:hidden" onClick={() => setQuickAdd(null)}>
            <div className={cls("w-full rounded-t-2xl p-4 pb-8 shadow-2xl", D ? "bg-gray-900" : "bg-white")} onClick={e => e.stopPropagation()}>
              <QuickAdd onAdd={handleAdd} onCancel={() => setQuickAdd(null)} defaultStatus={quickAdd.status || "not-started"} projects={projects} />
            </div>
          </div>
        )}
      </div>
    </ThemeContext.Provider>
  );
}
