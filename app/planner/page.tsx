"use client";

import Link from "next/link";
import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, CalendarDays, Check, ChevronLeft, ChevronRight, Circle, Clock3, Download, Filter, List, Pencil, Plus, Search, Trash2, Upload, X } from "lucide-react";
import { addDaysToDate, formatDate, getCalendarDates, isOverdue, matchesDueDateFilter, parsePlannerBackup, sanitizeStoredTasks } from "@/lib/planner-utils.mjs";

type Priority = "Low" | "Medium" | "High";
type Task = { id: string; title: string; dueDate: string; priority: Priority; category: string; done: boolean; createdAt: number };
type FilterKey = "All" | "Open" | "Completed";
type DateFilterKey = "Any date" | "Today" | "Next 7 days" | "Overdue";
type CalendarView = "Month" | "Week" | "Day";
type PlannerView = "List" | "Calendar";

const STORAGE_KEY = "lifehub.planner.v1";
function localDate() {
  const date = new Date();
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}
export default function PlannerPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [ready, setReady] = useState(false);
  const [today, setToday] = useState(localDate);
  const [filter, setFilter] = useState<FilterKey>("All");
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [dateFilter, setDateFilter] = useState<DateFilterKey>("Any date");
  const [plannerView, setPlannerView] = useState<PlannerView>("List");
  const [calendarView, setCalendarView] = useState<CalendarView>("Month");
  const [calendarAnchor, setCalendarAnchor] = useState(localDate);
  const [selectedDate, setSelectedDate] = useState(localDate);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState(localDate());
  const [priority, setPriority] = useState<Priority>("Medium");
  const [category, setCategory] = useState("Personal");
  const importInput = useRef<HTMLInputElement>(null);
  const modalRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        setTasks(sanitizeStoredTasks(parsed) as Task[]);
      }
    } catch { /* Start with an empty list if local storage is unavailable or invalid. */ }
    setReady(true);
  }, []);

  useEffect(() => {
    function refreshToday() {
      setToday(localDate());
    }
    window.addEventListener("focus", refreshToday);
    document.addEventListener("visibilitychange", refreshToday);
    return () => {
      window.removeEventListener("focus", refreshToday);
      document.removeEventListener("visibilitychange", refreshToday);
    };
  }, []);

  useEffect(() => {
    function syncPlannerTasks(event: StorageEvent) {
      if (event.key !== STORAGE_KEY && event.key !== null) return;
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
    if (!ready) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks)); } catch { /* Session-only fallback. */ }
  }, [tasks, ready]);

  useEffect(() => {
    if (!showForm) return;
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const getFocusable = () => Array.from(
      modalRef.current?.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
      ) ?? []
    );
    getFocusable()[0]?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        resetForm();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = getFocusable();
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
      previouslyFocused?.focus();
    };
  }, [showForm]);

  const dateFilterCounts = {
    "Any date": tasks.length,
    Today: tasks.filter((task) => matchesDueDateFilter(task, today, "Today")).length,
    "Next 7 days": tasks.filter((task) => matchesDueDateFilter(task, today, "Next 7 days")).length,
    Overdue: tasks.filter((task) => matchesDueDateFilter(task, today, "Overdue")).length,
  };
  const categories = useMemo(() => [...new Set(tasks.map((task) => task.category))].sort((a, b) => a.localeCompare(b)), [tasks]);
  const visibleTasks = useMemo(() => tasks
    .filter((task) => filter === "All" || (filter === "Open" ? !task.done : task.done))
    .filter((task) => selectedCategory === "All" || task.category === selectedCategory)
    .filter((task) => matchesDueDateFilter(task, today, dateFilter))
    .filter((task) => (task.title + " " + task.category).toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => Number(a.done) - Number(b.done) || a.dueDate.localeCompare(b.dueDate) || b.createdAt - a.createdAt), [tasks, filter, selectedCategory, dateFilter, query, today]);
  const calendarDates = useMemo(() => getCalendarDates(calendarAnchor, calendarView), [calendarAnchor, calendarView]);
  const calendarTasks = useMemo(() => tasks
    .filter((task) => filter === "All" || (filter === "Open" ? !task.done : task.done))
    .filter((task) => selectedCategory === "All" || task.category === selectedCategory)
    .filter((task) => (task.title + " " + task.category).toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => Number(a.done) - Number(b.done) || a.dueDate.localeCompare(b.dueDate) || b.createdAt - a.createdAt),
    [tasks, filter, selectedCategory, query]);
  const selectedDateTasks = calendarTasks.filter((task) => task.dueDate === selectedDate);
  const calendarHeading = calendarView === "Day"
    ? formatDate(calendarAnchor)
    : calendarView === "Week"
      ? `${formatDate(calendarDates[0])} – ${formatDate(calendarDates[6])}`
      : new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric", timeZone: "UTC" })
        .format(new Date(calendarAnchor + "T12:00:00.000Z"));

  const completed = tasks.filter((task) => task.done).length;
  const openTasks = tasks.length - completed;
  const overdue = tasks.filter((task) => !task.done && isOverdue(task.dueDate, today)).length;
  const progress = tasks.length ? Math.round(completed / tasks.length * 100) : 0;

  function moveCalendar(direction: -1 | 1) {
    if (calendarView === "Month") {
      const [year, month] = calendarAnchor.split("-").map(Number);
      const next = new Date(Date.UTC(year, month - 1 + direction, 1));
      const nextAnchor = next.toISOString().slice(0, 10);
      setCalendarAnchor(nextAnchor);
      setSelectedDate(nextAnchor);
      return;
    }
    const nextAnchor = addDaysToDate(calendarAnchor, direction * (calendarView === "Week" ? 7 : 1));
    if (nextAnchor) {
      setCalendarAnchor(nextAnchor);
      setSelectedDate(nextAnchor);
    }
  }
  function openCreateFormForDate(date: string) {
    setTitle("");
    setDueDate(date);
    setPriority("Medium");
    setCategory("Personal");
    setEditingId(null);
    setShowForm(true);
  }

  function resetForm() {
    setTitle(""); setDueDate(localDate()); setPriority("Medium"); setCategory("Personal");
    setEditingId(null); setShowForm(false);
  }
  function openCreateForm() {
    setTitle(""); setDueDate(localDate()); setPriority("Medium"); setCategory("Personal");
    setEditingId(null); setShowForm(true);
  }
  function openEditForm(task: Task) {
    setTitle(task.title); setDueDate(task.dueDate); setPriority(task.priority); setCategory(task.category);
    setEditingId(task.id); setShowForm(true);
  }
  function saveTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) return;
    if (editingId) {
      setTasks((current) => current.map((task) => task.id === editingId ? { ...task, title: cleanTitle, dueDate, priority, category } : task));
    } else {
      setTasks((current) => [...current, { id: crypto.randomUUID(), title: cleanTitle, dueDate, priority, category, done: false, createdAt: Date.now() }]);
    }
    resetForm();
  }
  function exportBackup() {
    const backup = { schemaVersion: 1, exportedAt: new Date().toISOString(), tasks };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `lifehub-planner-${localDate()}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  async function importBackup(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      if (file.size > 2 * 1024 * 1024) throw new Error("The backup file is larger than 2 MB.");
      const parsed: unknown = JSON.parse(await file.text());
      const importedTasks = parsePlannerBackup(parsed) as Task[] | null;
      if (!importedTasks) throw new Error("This file is not a valid LifeHub Planner backup.");
      if (!window.confirm(`Replace your current ${tasks.length} task(s) with ${importedTasks.length} task(s) from this backup?`)) return;
      setTasks(importedTasks);
      window.alert("Planner backup imported successfully.");
    } catch (error) {
      window.alert(error instanceof Error ? error.message : "The backup could not be imported.");
    } finally {
      event.target.value = "";
    }
  }
  function toggleTask(id: string) { setTasks((current) => current.map((task) => task.id === id ? { ...task, done: !task.done } : task)); }
  function deleteTask(id: string) {
    const task = tasks.find((item) => item.id === id);
    if (!task || !window.confirm(`Delete "${task.title}"? This action cannot be undone.`)) return;
    setTasks((current) => current.filter((item) => item.id !== id));
  }

  return <main className="planner-page">
    <header className="planner-topbar"><Link href="/" className="planner-back"><ArrowLeft size={16}/> Dashboard</Link><span className="planner-brand">life<span>hub</span><i>.</i></span><span className="planner-local">Saved on this device</span></header>
    <div className="planner-content">
      <div className="planner-eyebrow"><CalendarDays size={14}/> YOUR PERSONAL PLANNER</div>
      <div className="planner-title-row"><div><h1>Make space for what matters.</h1><p>One clear list. A little less mental clutter.</p></div><div className="planner-utility-actions">
        <button className="planner-secondary" onClick={() => importInput.current?.click()} disabled={!ready}><Upload size={14}/> Import</button>
        <button className="planner-secondary" onClick={exportBackup} disabled={tasks.length === 0}><Download size={14}/> Export</button>
        <input ref={importInput} className="planner-file-input" type="file" accept="application/json,.json" onChange={importBackup} aria-label="Import Planner backup"/>
        <button className="planner-primary" onClick={openCreateForm} disabled={!ready}><Plus size={16}/> New task</button>
      </div></div>
      <section className="planner-summary" aria-label="Task progress"><div><span className="planner-muted">YOUR PROGRESS</span><strong>{completed}<small> / {tasks.length} completed</small></strong></div><div className="planner-progress" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}><span style={{width: progress + "%"}}/></div><b>{progress}%</b></section>
      <div className="planner-metrics"><span><b>{openTasks}</b> open</span><span className={overdue ? "has-overdue" : ""}><b>{overdue}</b> overdue</span><span><b>{completed}</b> completed</span></div>
      <section className="planner-list-panel">
        <div className="planner-toolbar"><div className="planner-filters">{(["All", "Open", "Completed"] as FilterKey[]).map((item) => <button key={item} className={filter === item ? "selected" : ""} aria-pressed={filter === item} onClick={() => setFilter(item)}>{item}<span>{item === "All" ? tasks.length : item === "Open" ? openTasks : completed}</span></button>)}</div><div className="planner-list-tools"><label className="planner-category-filter"><Filter size={14}/><select aria-label="Filter by category" value={selectedCategory} onChange={(e) => setSelectedCategory(e.target.value)}><option value="All">All categories</option>{categories.map((item) => <option key={item} value={item}>{item}</option>)}</select></label><label className="planner-search"><Search size={15}/><input aria-label="Find a task" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find a task..."/></label></div></div>
        {plannerView === "List" && <nav className="planner-date-filters" aria-label="Filter tasks by due date">
          {(["Any date", "Today", "Next 7 days", "Overdue"] as DateFilterKey[]).map((item) => <button key={item} type="button" className={dateFilter === item ? "selected" : ""} aria-pressed={dateFilter === item} onClick={() => setDateFilter(item)}>{item}<span>{dateFilterCounts[item]}</span></button>)}
        </nav>}
        <div className="planner-view-switch" aria-label="Planner display">
          <div className="planner-view-tabs">
            <button type="button" className={plannerView === "List" ? "selected" : ""} aria-pressed={plannerView === "List"} onClick={() => setPlannerView("List")}><List size={14}/> List</button>
            <button type="button" className={plannerView === "Calendar" ? "selected" : ""} aria-pressed={plannerView === "Calendar"} onClick={() => setPlannerView("Calendar")}><CalendarDays size={14}/> Calendar</button>
          </div>
          {plannerView === "Calendar" && <div className="planner-calendar-controls">
            <div className="planner-calendar-nav"><button type="button" onClick={() => moveCalendar(-1)} aria-label="Previous period"><ChevronLeft size={16}/></button><strong>{calendarHeading}</strong><button type="button" onClick={() => moveCalendar(1)} aria-label="Next period"><ChevronRight size={16}/></button></div>
            <div className="planner-view-tabs planner-calendar-modes">{(["Month", "Week", "Day"] as CalendarView[]).map((item) => <button type="button" key={item} className={calendarView === item ? "selected" : ""} aria-pressed={calendarView === item} onClick={() => {setCalendarView(item); setCalendarAnchor(selectedDate);}}>{item}</button>)}</div>
            <button type="button" className="planner-today-button" onClick={() => {setCalendarAnchor(today); setSelectedDate(today);}}>Today</button>
          </div>}
        </div>
        {plannerView === "Calendar" && <section className={`planner-calendar planner-calendar-${calendarView.toLowerCase()}`} aria-label={`${calendarView} calendar`}>
          {calendarView !== "Day" && <div className="planner-calendar-weekdays">{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => <span key={day}>{day}</span>)}</div>}
          <div className="planner-calendar-grid">
            {calendarDates.map((date) => {
              const dayTasks = calendarTasks.filter((task) => task.dueDate === date);
              const inCurrentMonth = calendarView !== "Month" || date.slice(0, 7) === calendarAnchor.slice(0, 7);
              return <article key={date} className={`planner-calendar-cell ${inCurrentMonth ? "" : "outside-month"} ${date === today ? "is-today" : ""} ${date === selectedDate ? "is-selected" : ""}`}>
                <button type="button" className="planner-calendar-date" aria-pressed={date === selectedDate} onClick={() => {setSelectedDate(date); setCalendarAnchor(date);}}>
                  <span>{Number(date.slice(8, 10))}</span>{date === today && <i>Today</i>}
                </button>
                <div className="planner-calendar-events">
                  {dayTasks.slice(0, calendarView === "Day" ? 8 : 3).map((task) => <button type="button" key={task.id} className={`planner-calendar-event ${task.done ? "is-done" : ""} priority-${task.priority.toLowerCase()}`} onClick={() => openEditForm(task)} title={task.title}>{task.title}</button>)}
                  {dayTasks.length > (calendarView === "Day" ? 8 : 3) && <span className="planner-calendar-more">+{dayTasks.length - (calendarView === "Day" ? 8 : 3)} more</span>}
                </div>
              </article>;
            })}
          </div>
        </section>}
        {plannerView === "Calendar" && <section className="planner-selected-day" aria-label={`Tasks for ${formatDate(selectedDate)}`}>
          <div><span className="planner-muted">SELECTED DAY</span><strong>{formatDate(selectedDate)}</strong></div>
          <button type="button" className="planner-primary" onClick={() => openCreateFormForDate(selectedDate)}><Plus size={14}/> Add task</button>
          {selectedDateTasks.length ? <div className="planner-selected-day-list">{selectedDateTasks.map((task) => <button type="button" key={task.id} onClick={() => openEditForm(task)} className={task.done ? "is-done" : ""}><span>{task.title}</span><small>{task.category} · {task.priority}</small></button>)}</div> : <p>No tasks scheduled for this day.</p>}
        </section>}
        {plannerView === "List" && <div className="planner-task-list" aria-live="polite" aria-relevant="additions removals" aria-busy={!ready}>{!ready ? <div className="planner-empty" role="status"><b>Loading your tasks…</b><span>Getting your local Planner ready.</span></div> : visibleTasks.length ? visibleTasks.map((task) => {
          const taskIsOverdue = !task.done && isOverdue(task.dueDate, today);
          return <article className={`planner-task ${task.done ? "is-done" : ""}`} key={task.id}>
            <button className="planner-check" aria-label={task.done ? "Mark as open" : "Complete task"} onClick={() => toggleTask(task.id)}>{task.done ? <Check size={14}/> : <Circle size={17}/>}</button>
            <div className="planner-task-main"><strong>{task.title}</strong><div><span>{task.category}</span><span className={`priority priority-${task.priority.toLowerCase()}`}>{task.priority} priority</span><span className={`planner-due ${taskIsOverdue ? "is-overdue" : ""}`}><Clock3 size={12}/>{taskIsOverdue ? "Overdue · " : ""}{formatDate(task.dueDate)}</span></div></div>
            <button className="planner-action" aria-label={`Edit ${task.title}`} onClick={() => openEditForm(task)}><Pencil size={14}/></button>
            <button className="planner-delete" aria-label={`Delete ${task.title}`} onClick={() => deleteTask(task.id)}><Trash2 size={15}/></button>
          </article>;
        }) : <div className="planner-empty"><Filter size={22}/><b>{tasks.length === 0 ? "Your planner is clear" : "No tasks found"}</b><span>{tasks.length === 0 ? "Add your first task to start organizing your day." : "Try another filter or adjust your search."}</span></div>}</div>}
      </section>
      <p className="planner-footnote">Your tasks are stored in this browser only. Export a backup regularly to keep a copy; imports replace the current list after confirmation.</p>
    </div>
    {showForm && <div className="planner-overlay" onMouseDown={(e) => {if(e.target === e.currentTarget) resetForm();}}><form ref={modalRef} className="planner-modal" role="dialog" aria-modal="true" aria-labelledby="planner-modal-title" onSubmit={saveTask}><div className="planner-modal-head"><div><span className="planner-eyebrow">{editingId ? "UPDATE YOUR PLAN" : "NEW PRIORITY"}</span><h2 id="planner-modal-title">{editingId ? "Edit task" : "Add a task"}</h2></div><button type="button" className="planner-close" onClick={resetForm} aria-label="Close"><X size={18}/></button></div><label>Task name<input autoFocus required maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What needs to get done?"/></label><div className="planner-form-grid"><label>Due date<input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} required/></label><label>Priority<select value={priority} onChange={(e) => setPriority(e.target.value as Priority)}><option>Low</option><option>Medium</option><option>High</option></select></label></div><label>Category<select value={category} onChange={(e) => setCategory(e.target.value)}>{!["Personal", "Work", "Shopping", "Health", "Study", "Other"].includes(category) && <option value={category}>{category}</option>}<option>Personal</option><option>Work</option><option>Shopping</option><option>Health</option><option>Study</option><option>Other</option></select></label><div className="planner-modal-actions"><button type="button" onClick={resetForm}>Cancel</button><button type="submit" className="planner-primary" disabled={!title.trim()}>{editingId ? "Save changes" : <><Plus size={15}/> Add task</>}</button></div></form></div>}
  </main>;
}
