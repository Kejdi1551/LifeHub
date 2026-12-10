"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { formatDate, sanitizeStoredTasks } from "@/lib/planner-utils.mjs";
import { sanitizeShoppingItems, SHOPPING_STORAGE_KEY } from "@/lib/shopping-utils.mjs";
import { HABITS_STORAGE_KEY, sanitizeHabits, summarizeHabits, shiftHabitDate } from "@/lib/habits-utils.mjs";
import { FINANCE_BUDGET_KEY, FINANCE_STORAGE_KEY, sanitizeFinanceRecords, sanitizeMonthlyBudget, summarizeFinance } from "@/lib/finance-utils.mjs";
import { buildOverviewActivity } from "@/lib/overview-utils.mjs";
import {
  Activity, ArrowUpRight, Bell, CalendarDays, Check,
  CheckCircle2, ChevronDown, CircleHelp, Command, LayoutDashboard,
  Plus, Search, Settings2, ShoppingBag, Sparkles, Target, Wallet,
  Menu, MoreHorizontal, Clock3, Users
} from "lucide-react";

type Task = { id: string; title: string; dueDate: string; priority: "Low" | "Medium" | "High"; category: string; done: boolean; createdAt: number };
type ShoppingItem = { id: string; name: string; quantity: number; category: string; note: string; addedAt: string | null; purchased: boolean };
type Habit = { id: string; name: string; color: string; days: number[]; checkIns: string[]; createdAt: string };
type FinanceRecord = { id: string; type: "income" | "expense"; amountMinor: number; category: string; note: string; date: string; createdAt: number };

const PLANNER_STORAGE_KEY = "lifehub.planner.v1";
const financeMoney = (minor: number) => new Intl.NumberFormat("pl-PL", { style: "currency", currency: "PLN", maximumFractionDigits: 2 }).format(minor / 100);
function localDate() {
  const date = new Date();
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}

const navItems = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Planner", icon: CalendarDays },
  { label: "Finance", icon: Wallet },
  { label: "Shopping", icon: ShoppingBag },
  { label: "Family", icon: Users },
  { label: "Habits", icon: Activity },
];

export default function Home() {
  const [active, setActive] = useState("Overview");
  const [tasks, setTasks] = useState<Task[]>([]);
  const [shoppingItems, setShoppingItems] = useState<ShoppingItem[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [financeRecords, setFinanceRecords] = useState<FinanceRecord[]>([]);
  const [monthlyBudget, setMonthlyBudget] = useState(0);
  const [mobileNav, setMobileNav] = useState(false);
  const mobileMenuButtonRef = useRef<HTMLButtonElement>(null);
  const [tasksReady, setTasksReady] = useState(false);
  const [today, setToday] = useState(localDate);

  useEffect(() => {
    if (!mobileNav) return;
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const firstNavItem = document.querySelector<HTMLElement>(".sidebar .brand");
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    firstNavItem?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMobileNav(false);
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = Array.from(
        document.querySelectorAll<HTMLElement>(
          ".sidebar [href], .sidebar button:not([disabled]), .sidebar input:not([disabled]), .sidebar select:not([disabled]), .sidebar [tabindex]:not([tabindex='-1'])"
        )
      );
      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      mobileMenuButtonRef.current?.focus();
      if (!mobileMenuButtonRef.current?.isConnected) previouslyFocused?.focus();
    };
  }, [mobileNav]);

  useEffect(() => {
    const refreshToday = () => setToday(localDate());
    window.addEventListener("focus", refreshToday);
    document.addEventListener("visibilitychange", refreshToday);
    return () => {
      window.removeEventListener("focus", refreshToday);
      document.removeEventListener("visibilitychange", refreshToday);
    };
  }, []);

  useEffect(() => {
    const loadHabits = (raw = localStorage.getItem(HABITS_STORAGE_KEY)) => {
      try { setHabits(sanitizeHabits(raw ? JSON.parse(raw) : []) as Habit[]); }
      catch { setHabits([]); }
    };
    const syncHabits = (event: StorageEvent) => {
      if (event.key !== HABITS_STORAGE_KEY && event.key !== null) return;
      loadHabits(event.key === null ? null : event.newValue);
    };
    loadHabits();
    window.addEventListener("storage", syncHabits);
    return () => window.removeEventListener("storage", syncHabits);
  }, []);
  useEffect(() => {
    const loadFinance = () => {
      try {
        const raw = localStorage.getItem(FINANCE_STORAGE_KEY);
        setFinanceRecords(sanitizeFinanceRecords(raw ? JSON.parse(raw) : []) as FinanceRecord[]);
        const budgetRaw = localStorage.getItem(FINANCE_BUDGET_KEY);
        setMonthlyBudget(sanitizeMonthlyBudget(budgetRaw ? JSON.parse(budgetRaw) : 0));
      } catch {
        setFinanceRecords([]);
        setMonthlyBudget(0);
      }
    };
    const syncFinance = (event: StorageEvent) => {
      if (event.key !== FINANCE_STORAGE_KEY && event.key !== FINANCE_BUDGET_KEY && event.key !== null) return;
      loadFinance();
    };
    loadFinance();
    window.addEventListener("storage", syncFinance);
    return () => window.removeEventListener("storage", syncFinance);
  }, []);

  useEffect(() => {
    function syncShopping(event: StorageEvent) {
      if (event.key !== SHOPPING_STORAGE_KEY && event.key !== null) return;
      try { setShoppingItems(sanitizeShoppingItems(event.newValue ? JSON.parse(event.newValue) : []) as ShoppingItem[]); }
      catch { setShoppingItems([]); }
    }
    window.addEventListener("storage", syncShopping);
    return () => window.removeEventListener("storage", syncShopping);
  }, []);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SHOPPING_STORAGE_KEY);
      if (raw) setShoppingItems(sanitizeShoppingItems(JSON.parse(raw)) as ShoppingItem[]);
    } catch { setShoppingItems([]); }
  }, []);

  useEffect(() => {
    function syncPlannerTasks(event: StorageEvent) {
      if (event.key !== PLANNER_STORAGE_KEY && event.key !== null) return;
      try {
        const parsed: unknown = event.newValue ? JSON.parse(event.newValue) : [];
        setTasks(sanitizeStoredTasks(parsed) as Task[]);
      } catch {
        setTasks([]);
      }
    }
    window.addEventListener("storage", syncPlannerTasks);
    return () => window.removeEventListener("storage", syncPlannerTasks);
  }, []);

  useEffect(() => {
    try {
      const savedTasks = window.localStorage.getItem(PLANNER_STORAGE_KEY);
      if (savedTasks) {
        const parsed: unknown = JSON.parse(savedTasks);
        setTasks(sanitizeStoredTasks(parsed) as Task[]);
      }
    } catch {
      // If browser storage is unavailable or malformed, keep an empty local view.
    } finally {
      setTasksReady(true);
    }
  }, []);

  useEffect(() => {
    if (!tasksReady) return;
    try {
      window.localStorage.setItem(PLANNER_STORAGE_KEY, JSON.stringify(tasks));
    } catch {
      // The planner remains usable for this session if storage is unavailable.
    }
  }, [tasks, tasksReady]);

  const todayTasks = useMemo(() => tasks.filter((task) => task.dueDate === today), [tasks, today]);
  const completed = todayTasks.filter((task) => task.done).length;
  const progress = useMemo(() => Math.round((completed / Math.max(todayTasks.length, 1)) * 100), [completed, todayTasks.length]);
  const habitSummary = useMemo(() => summarizeHabits(habits, today), [habits, today]);
  const financeMonth = today.slice(0, 7);
  const financeSummary = useMemo(() => summarizeFinance(financeRecords, financeMonth), [financeRecords, financeMonth]);
  const budgetPercent = monthlyBudget > 0 ? Math.min(100, Math.round(financeSummary.expenseMinor / monthlyBudget * 100)) : 0;
  const habitBars = useMemo(() => Array.from({ length: 7 }, (_, index) => {
    const date = shiftHabitDate(today, index - 6);
    return date ? habits.filter(habit => habit.checkIns.includes(date)).length : 0;
  }), [habits, today]);
  const taskBars = useMemo(() => Array.from({ length: 7 }, (_, index) => {
    const date = shiftHabitDate(today, index - 6);
    return date ? tasks.filter(task => task.done && task.dueDate === date).length : 0;
  }), [tasks, today]);
  const maxTaskBar = Math.max(1, ...taskBars);
  const activity = useMemo(() => buildOverviewActivity({ tasks, financeRecords, shoppingItems, habits, limit: 6 }), [tasks, financeRecords, shoppingItems, habits]);

  return (
    <main className="app-shell">
      <aside id="main-navigation" className={`sidebar ${mobileNav ? "sidebar-open" : ""}`} role={mobileNav ? "dialog" : undefined} aria-modal={mobileNav ? true : undefined} aria-label="Main navigation">
        <a className="brand" href="/" onClick={() => { setActive("Overview"); setMobileNav(false); }}>
          <span className="brand-mark"><Command size={19} strokeWidth={2.4} /></span>
          <span>life<span className="brand-light">hub</span><i>.</i></span>
        </a>
        <div className="workspace-label">WORKSPACE</div>
        <button className="workspace-switch" type="button" disabled title="Workspace switching is not available in this preview"><span className="workspace-avatar">K</span><span><b>Personal space</b><small>Free plan</small></span><ChevronDown size={15} /></button>
        <div className="nav-label">MENU</div>
        <nav className="nav-list">
          {navItems.map(({ label, icon: Icon }) => (
            <button key={label} type="button" disabled={label !== "Overview" && label !== "Planner" && label !== "Finance" && label !== "Shopping" && label !== "Family" && label !== "Habits"} title={label !== "Overview" && label !== "Planner" && label !== "Finance" && label !== "Shopping" && label !== "Family" && label !== "Habits" ? `${label} is coming in a future release` : undefined} className={`nav-item ${active === label ? "active" : ""}`} onClick={() => { setMobileNav(false); if (label === "Planner") { window.location.assign("/planner"); return; } if (label === "Finance") { window.location.assign("/finance"); return; } if (label === "Family") { window.location.assign("/family"); return; } if (label === "Shopping") { window.location.assign("/shopping"); return; } if (label === "Habits") { window.location.assign("/habits"); return; } setActive(label); }}>
              <Icon size={18} /><span>{label}</span>{label === "Planner" && <span className="nav-count">{tasks.filter((task) => !task.done).length}</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="upgrade-card"><div className="upgrade-icon"><Sparkles size={16} /></div><b>Make room for more</b><p>Unlock deeper insights and smarter workflows with LifeHub Plus.</p><button onClick={() => alert("Premium plans will be available in a future release.")}>Explore plans <ArrowUpRight size={14} /></button></div>
          <button className="nav-item muted" type="button" disabled title="Settings are not available in this preview"><Settings2 size={18} /><span>Settings</span></button>
          <button className="nav-item muted" type="button" disabled title="Help is not available in this preview"><CircleHelp size={18} /><span>Help & support</span></button>
          <div className="profile-row"><div className="profile-avatar">K</div><div className="profile-copy"><b>Your account</b><small>Personal workspace</small></div><MoreHorizontal size={19} /></div>
        </div>
      </aside>

      {mobileNav && <button className="mobile-scrim" type="button" aria-label="Close navigation" onClick={() => setMobileNav(false)} />}
      <section className="main-area">
        <header className="topbar">
          <button ref={mobileMenuButtonRef} className="icon-button mobile-menu" type="button" aria-label="Open menu" aria-controls="main-navigation" aria-expanded={mobileNav} onClick={() => setMobileNav(true)}><Menu size={20} /></button>
          <div className="breadcrumbs">Workspace <span>/</span> <b>{active}</b></div>
          <div className="top-actions"><button className="search-trigger" type="button" disabled title="Search is coming soon"><Search size={16} /><span>Search anything</span><kbd>⌘ K</kbd></button><button className="icon-button notification" type="button" disabled aria-label="Notifications (coming soon)"><Bell size={18} /><i /></button><div className="top-avatar">K</div></div>
        </header>

        <div className="content">
          <div className="welcome-row"><div><div className="eyebrow"><span className="live-dot" /> YOUR DAY AT A GLANCE</div><h1>{active === "Overview" ? "A little more clarity." : active}</h1><p className="subtitle">{active === "Overview" ? "Your life, thoughtfully organized. Here’s your snapshot for today." : `Your ${active.toLowerCase()} space. More useful tools are on the way.`}</p></div><button className="date-button" type="button" disabled title="Date navigation is coming soon"><CalendarDays size={16} /> Today <ChevronDown size={14} /></button></div>

          <section className="ai-banner"><div className="ai-orb"><Sparkles size={22} /></div><div className="ai-copy"><div className="ai-label">A MOMENT WITH LIFE AI <span>PREVIEW</span></div><h2>What would make today feel easier?</h2><p>Your personal assistant will help connect the dots across your day.</p></div><button className="ai-button" onClick={() => alert("Life AI is planned for a future release. This preview does not send data to an AI service.")}>Meet Life AI <ArrowUpRight size={16} /></button><div className="banner-glow" /></section>

          <div className="section-heading"><div><h3>Your overview</h3><p>A clear view of what matters right now.</p></div><button className="text-button" type="button" disabled title="Date range selection is coming soon">Last 7 days <ChevronDown size={14} /></button></div>
          <div className="stats-grid">
            <article className="stat-card"><div className="stat-top"><span>Monthly spending</span><span className="stat-icon green"><Wallet size={17} /></span></div><div className="stat-value">{financeMoney(financeSummary.expenseMinor)}</div><div className="stat-foot"><span className="trend neutral">{financeSummary.transactionCount} transactions</span><span>{monthlyBudget ? `${budgetPercent}% of budget` : "No budget set"}</span></div><div className="budget-track"><i style={{width: `${budgetPercent}%`}} /></div><div className="stat-caption">{monthlyBudget ? `${financeMoney(Math.max(0, monthlyBudget-financeSummary.expenseMinor))} budget remaining` : `${financeMoney(financeSummary.incomeMinor)} income recorded`} <span>·</span> <button className="view-all" onClick={() => window.location.assign("/finance")}>Open finance <ArrowUpRight size={14}/></button></div></article>
            <article className="stat-card"><div className="stat-top"><span>Tasks completed</span><span className="stat-icon purple"><CheckCircle2 size={17} /></span></div><div className="stat-value">{completed}<span className="stat-unit">/{todayTasks.length}</span></div><div className="stat-foot"><span className="trend positive"><ArrowUpRight size={13} /> {progress}%</span><span>of today’s tasks</span></div><div className="mini-bars" aria-label="Completed tasks over the last seven days">{taskBars.map((count, index) => <i key={index} title={count + " completed"} style={{ height: Math.max(3, count / maxTaskBar * 19) + "px", opacity: count ? 1 : 0.3 }} />)}</div><div className="stat-caption">Keep your momentum going.</div></article>
            <article className="stat-card"><div className="stat-top"><span>Shopping list</span><span className="stat-icon orange"><ShoppingBag size={17} /></span></div><div className="stat-value">{shoppingItems.filter(item => !item.purchased).length}<span className="stat-unit"> items</span></div><div className="stat-foot"><span className="trend neutral">{shoppingItems.filter(item => item.purchased).length} purchased</span></div><div className="shopping-preview">{shoppingItems.filter(item => !item.purchased).slice(0,2).map(item => <span key={item.id}>{item.name}</span>)}{shoppingItems.filter(item => !item.purchased).length > 2 && <span>+{shoppingItems.filter(item => !item.purchased).length - 2} more</span>}{!shoppingItems.length && <span>Your list is empty</span>}</div><div className="stat-caption"><button className="view-all" onClick={() => window.location.assign("/shopping")}>Open shopping list <ArrowUpRight size={14}/></button></div></article>
          </div>

          <div className="lower-grid">
            <section className="panel tasks-panel"><div className="panel-heading"><div><h3>Today’s priorities</h3><p>{completed} of {todayTasks.length} completed</p></div><button className="add-button" onClick={() => window.location.assign("/planner")}><Plus size={16} /> Add task</button></div><div className="task-progress"><span style={{ width: `${progress}%` }} /></div><div className="task-list">{todayTasks.length ? todayTasks.map((task) => <div className={`task-row ${task.done ? "task-done" : ""}`} key={task.id}><span className="task-check" aria-hidden="true">{task.done && <Check size={13} />}</span><span className="task-title">{task.title}</span><span className="task-tag">{task.category}</span><span className="task-time"><Clock3 size={13} />{formatDate(task.dueDate)}</span></div>) : <p className="state-description">No tasks scheduled for today. Add one in your Planner.</p>}</div><button className="view-all" onClick={() => window.location.assign("/planner")}>Open planner <ArrowUpRight size={14} /></button></section>
            <section className="panel focus-panel"><div className="panel-heading"><div><h3>Your focus</h3><p>Small steps add up.</p></div><button className="subtle-icon" type="button" disabled aria-label="More focus options (coming soon)"><MoreHorizontal size={19} /></button></div><div className="focus-content"><div className="focus-ring" style={{ background: `conic-gradient(#82d69d 0 ${habitSummary.completionRate}%, #2b3930 ${habitSummary.completionRate}% 100%)` }}><div><Target size={22} /><b>{habitSummary.completedToday}<span>/{habitSummary.dueToday}</span></b><small>habits today</small></div></div><div className="focus-text"><b>{habitSummary.dueToday ? "You’re building consistency." : "Make space for a small win."}</b><p>{habitSummary.dueToday ? `${habitSummary.completedToday} of ${habitSummary.dueToday} scheduled habits checked in today.` : "Add a simple routine and start tracking your progress."}</p><button type="button" onClick={() => window.location.assign("/habits")}>View habits <ArrowUpRight size={14} /></button></div></div><div className="focus-footer"><span><span className="streak-dot" /> {habitSummary.checkInsLast7} check-ins this week</span><span>Personal growth</span></div></section>
          </div>
          <section className="panel overview-activity"><div className="panel-heading"><div><h3>Recent activity</h3><p>A combined timeline from your personal spaces.</p></div><Activity size={18} /></div><div className="overview-activity-list">{activity.length ? activity.map(event => <article key={event.id}><span className={`overview-activity-icon ${event.kind}`}>{event.kind === "finance" ? <Wallet size={14}/> : event.kind === "shopping" ? <ShoppingBag size={14}/> : event.kind === "habit" ? <Target size={14}/> : <CheckCircle2 size={14}/>}</span><div><b>{event.title}</b><small>{event.detail}</small></div><time>{event.date ?? "Recently"}</time></article>) : <p className="state-description">Your recent tasks, spending, shopping and habit check-ins will appear here as you use LifeHub.</p>}</div></section>
          <footer className="footer"><span>© 2026 LifeHub</span><span>Made for a more intentional everyday.</span><span className="footer-status"><i /> Prototype preview · Local data</span></footer>
        </div>
      </section>

    </main>
  );
}