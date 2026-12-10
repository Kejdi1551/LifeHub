"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Activity, ArrowUpRight, Bell, CalendarDays, Check,
  CheckCircle2, ChevronDown, CircleHelp, Command, LayoutDashboard,
  Plus, Search, Settings2, ShoppingBag, Sparkles, Target, Wallet,
  X, Menu, MoreHorizontal, Clock3
} from "lucide-react";

type Task = { id: number; title: string; time: string; done: boolean; tag: string };

const initialTasks: Task[] = [
  { id: 1, title: "Review weekly priorities", time: "09:30", done: true, tag: "Work" },
  { id: 2, title: "Pay electricity bill", time: "11:00", done: false, tag: "Personal" },
  { id: 3, title: "Pick up groceries", time: "17:30", done: false, tag: "Shopping" },
];

const navItems = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Planner", icon: CalendarDays },
  { label: "Finance", icon: Wallet },
  { label: "Shopping", icon: ShoppingBag },
  { label: "Habits", icon: Activity },
];

export default function Home() {
  const [active, setActive] = useState("Overview");
  const [tasks, setTasks] = useState(initialTasks);
  const [showAdd, setShowAdd] = useState(false);
  const [newTask, setNewTask] = useState("");
  const [mobileNav, setMobileNav] = useState(false);
  const [tasksReady, setTasksReady] = useState(false);

  useEffect(() => {
    try {
      const savedTasks = window.localStorage.getItem("lifehub.tasks.v1");
      if (savedTasks) {
        const parsed: unknown = JSON.parse(savedTasks);
        if (Array.isArray(parsed) && parsed.every((item) =>
          item && typeof item.id === "number" && typeof item.title === "string" &&
          typeof item.time === "string" && typeof item.done === "boolean" &&
          typeof item.tag === "string"
        )) {
          setTasks(parsed as Task[]);
        }
      }
    } catch {
      // If browser storage is unavailable or malformed, keep the safe starter tasks.
    } finally {
      setTasksReady(true);
    }
  }, []);

  useEffect(() => {
    if (!tasksReady) return;
    try {
      window.localStorage.setItem("lifehub.tasks.v1", JSON.stringify(tasks));
    } catch {
      // The planner remains usable for this session if storage is unavailable.
    }
  }, [tasks, tasksReady]);

  const completed = tasks.filter((task) => task.done).length;
  const progress = useMemo(() => Math.round((completed / Math.max(tasks.length, 1)) * 100), [completed, tasks.length]);

  function addTask(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!newTask.trim()) return;
    setTasks((current) => [...current, { id: Date.now(), title: newTask.trim(), time: "Anytime", done: false, tag: "Personal" }]);
    setNewTask("");
    setShowAdd(false);
  }

  return (
    <main className="app-shell">
      <aside className={`sidebar ${mobileNav ? "sidebar-open" : ""}`}>
        <a className="brand" href="#" onClick={() => setActive("Overview")}>
          <span className="brand-mark"><Command size={19} strokeWidth={2.4} /></span>
          <span>life<span className="brand-light">hub</span><i>.</i></span>
        </a>
        <div className="workspace-label">WORKSPACE</div>
        <button className="workspace-switch"><span className="workspace-avatar">K</span><span><b>Personal space</b><small>Free plan</small></span><ChevronDown size={15} /></button>
        <div className="nav-label">MENU</div>
        <nav className="nav-list">
          {navItems.map(({ label, icon: Icon }) => (
            <button key={label} className={`nav-item ${active === label ? "active" : ""}`} onClick={() => { setMobileNav(false); if (label === "Planner") { window.location.assign("/planner"); return; } setActive(label); }}>
              <Icon size={18} /><span>{label}</span>{label === "Planner" && <span className="nav-count">3</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="upgrade-card"><div className="upgrade-icon"><Sparkles size={16} /></div><b>Make room for more</b><p>Unlock deeper insights and smarter workflows with LifeHub Plus.</p><button onClick={() => alert("Premium plans will be available in a future release.")}>Explore plans <ArrowUpRight size={14} /></button></div>
          <button className="nav-item muted"><Settings2 size={18} /><span>Settings</span></button>
          <button className="nav-item muted"><CircleHelp size={18} /><span>Help & support</span></button>
          <div className="profile-row"><div className="profile-avatar">K</div><div className="profile-copy"><b>Your account</b><small>Personal workspace</small></div><MoreHorizontal size={19} /></div>
        </div>
      </aside>

      {mobileNav && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setMobileNav(false)} />}
      <section className="main-area">
        <header className="topbar">
          <button className="icon-button mobile-menu" aria-label="Open menu" onClick={() => setMobileNav(true)}><Menu size={20} /></button>
          <div className="breadcrumbs">Workspace <span>/</span> <b>{active}</b></div>
          <div className="top-actions"><button className="search-trigger" onClick={() => alert("Search is coming soon.")}><Search size={16} /><span>Search anything</span><kbd>⌘ K</kbd></button><button className="icon-button notification" aria-label="Notifications"><Bell size={18} /><i /></button><div className="top-avatar">K</div></div>
        </header>

        <div className="content">
          <div className="welcome-row"><div><div className="eyebrow"><span className="live-dot" /> YOUR DAY AT A GLANCE</div><h1>{active === "Overview" ? "A little more clarity." : active}</h1><p className="subtitle">{active === "Overview" ? "Your life, thoughtfully organized. Here’s your snapshot for today." : `Your ${active.toLowerCase()} space. More useful tools are on the way.`}</p></div><button className="date-button"><CalendarDays size={16} /> Today <ChevronDown size={14} /></button></div>

          <section className="ai-banner"><div className="ai-orb"><Sparkles size={22} /></div><div className="ai-copy"><div className="ai-label">A MOMENT WITH LIFE AI <span>PREVIEW</span></div><h2>What would make today feel easier?</h2><p>Your personal assistant will help connect the dots across your day.</p></div><button className="ai-button" onClick={() => alert("Life AI is planned for a future release. This preview does not send data to an AI service.")}>Meet Life AI <ArrowUpRight size={16} /></button><div className="banner-glow" /></section>

          <div className="section-heading"><div><h3>Your overview</h3><p>A clear view of what matters right now.</p></div><button className="text-button">Last 7 days <ChevronDown size={14} /></button></div>
          <div className="stats-grid">
            <article className="stat-card"><div className="stat-top"><span>Monthly budget</span><span className="stat-icon green"><Wallet size={17} /></span></div><div className="stat-value">€2,450<span className="stat-unit">.00</span></div><div className="stat-foot"><span className="trend positive"><ArrowUpRight size={13} /> 8.2%</span><span>vs. last month</span></div><div className="budget-track"><i /></div><div className="stat-caption">€1,620 spent <span>·</span> €830 remaining</div></article>
            <article className="stat-card"><div className="stat-top"><span>Tasks completed</span><span className="stat-icon purple"><CheckCircle2 size={17} /></span></div><div className="stat-value">{completed}<span className="stat-unit">/{tasks.length}</span></div><div className="stat-foot"><span className="trend positive"><ArrowUpRight size={13} /> {progress}%</span><span>of today’s tasks</span></div><div className="mini-bars"><i /><i /><i /><i /><i /><i /><i /></div><div className="stat-caption">Keep your momentum going.</div></article>
            <article className="stat-card"><div className="stat-top"><span>Shopping list</span><span className="stat-icon orange"><ShoppingBag size={17} /></span></div><div className="stat-value">4<span className="stat-unit"> items</span></div><div className="stat-foot"><span className="trend neutral">Ready when you are</span></div><div className="shopping-preview"><span>Avocados</span><span>Oat milk</span><span>+2 more</span></div><div className="stat-caption">Your next shop, made simple.</div></article>
          </div>

          <div className="lower-grid">
            <section className="panel tasks-panel"><div className="panel-heading"><div><h3>Today’s priorities</h3><p>{completed} of {tasks.length} completed</p></div><button className="add-button" onClick={() => setShowAdd(true)}><Plus size={16} /> Add task</button></div><div className="task-progress"><span style={{ width: `${progress}%` }} /></div><div className="task-list">{tasks.map((task) => <div className={`task-row ${task.done ? "task-done" : ""}`} key={task.id}><button className="task-check" aria-label={task.done ? "Mark incomplete" : "Mark complete"} onClick={() => setTasks((current) => current.map((item) => item.id === task.id ? { ...item, done: !item.done } : item))}>{task.done && <Check size={13} />}</button><span className="task-title">{task.title}</span><span className="task-tag">{task.tag}</span><span className="task-time"><Clock3 size={13} />{task.time}</span></div>)}</div><button className="view-all" onClick={() => setActive("Planner")}>Open planner <ArrowUpRight size={14} /></button></section>
            <section className="panel focus-panel"><div className="panel-heading"><div><h3>Your focus</h3><p>Small steps add up.</p></div><button className="subtle-icon" aria-label="More focus options"><MoreHorizontal size={19} /></button></div><div className="focus-content"><div className="focus-ring"><div><Target size={22} /><b>2<span>/3</span></b><small>habits today</small></div></div><div className="focus-text"><b>You’re building consistency.</b><p>You’ve checked in on 2 of your 3 daily habits. One more to go.</p><button onClick={() => setActive("Habits")}>View habits <ArrowUpRight size={14} /></button></div></div><div className="focus-footer"><span><span className="streak-dot" /> 4-day streak</span><span>Personal growth</span></div></section>
          </div>
          <footer className="footer"><span>© 2026 LifeHub</span><span>Made for a more intentional everyday.</span><span className="footer-status"><i /> Prototype preview · Sample data</span></footer>
        </div>
      </section>

      {showAdd && <div className="modal-backdrop" onClick={() => setShowAdd(false)}><form className="task-modal" onSubmit={addTask} onClick={(e) => e.stopPropagation()}><div className="modal-heading"><div><span className="eyebrow">YOUR PLANNER</span><h2>Add a priority</h2></div><button type="button" className="subtle-icon" onClick={() => setShowAdd(false)} aria-label="Close"><X size={19} /></button></div><label htmlFor="task-title">Task name</label><input id="task-title" autoFocus value={newTask} onChange={(e) => setNewTask(e.target.value)} placeholder="What needs to get done?" /><div className="modal-actions"><button type="button" className="cancel-button" onClick={() => setShowAdd(false)}>Cancel</button><button type="submit" className="primary-button" disabled={!newTask.trim()}>Add task <Plus size={15} /></button></div></form></div>}
    </main>
  );
}