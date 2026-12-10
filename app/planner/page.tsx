"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { ArrowLeft, CalendarDays, Check, Circle, Clock3, Filter, Plus, Search, Trash2, X } from "lucide-react";

type Priority = "Low" | "Medium" | "High";
type Task = { id: string; title: string; dueDate: string; priority: Priority; category: string; done: boolean; createdAt: number };
type FilterKey = "All" | "Open" | "Completed";

const STORAGE_KEY = "lifehub.planner.v1";
const today = () => new Date().toLocaleDateString("en-CA");
const starterTasks: Task[] = [
  { id: "starter-1", title: "Review weekly priorities", dueDate: today(), priority: "High", category: "Work", done: false, createdAt: 1 },
  { id: "starter-2", title: "Pay electricity bill", dueDate: today(), priority: "Medium", category: "Personal", done: false, createdAt: 2 },
  { id: "starter-3", title: "Pick up groceries", dueDate: today(), priority: "Low", category: "Shopping", done: true, createdAt: 3 },
];

export default function PlannerPage() {
  const [tasks, setTasks] = useState<Task[]>(starterTasks);
  const [ready, setReady] = useState(false);
  const [filter, setFilter] = useState<FilterKey>("All");
  const [query, setQuery] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState(today());
  const [priority, setPriority] = useState<Priority>("Medium");
  const [category, setCategory] = useState("Personal");

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.every((t) => t && typeof t.id === "string" && typeof t.title === "string" && typeof t.dueDate === "string" && ["Low", "Medium", "High"].includes(t.priority) && typeof t.category === "string" && typeof t.done === "boolean" && typeof t.createdAt === "number")) setTasks(parsed as Task[]);
      }
    } catch { /* Keep starter tasks if local storage is unavailable or invalid. */ }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks)); } catch { /* Session-only fallback. */ }
  }, [tasks, ready]);

  const visibleTasks = useMemo(() => tasks
    .filter((task) => filter === "All" || (filter === "Open" ? !task.done : task.done))
    .filter((task) => (task.title + " " + task.category).toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => Number(a.done) - Number(b.done) || a.dueDate.localeCompare(b.dueDate) || b.createdAt - a.createdAt), [tasks, filter, query]);
  const completed = tasks.filter((task) => task.done).length;
  const progress = tasks.length ? Math.round(completed / tasks.length * 100) : 0;

  function addTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) return;
    setTasks((current) => [...current, { id: crypto.randomUUID(), title: cleanTitle, dueDate, priority, category, done: false, createdAt: Date.now() }]);
    setTitle(""); setDueDate(today()); setPriority("Medium"); setCategory("Personal"); setShowForm(false);
  }

  function toggleTask(id: string) { setTasks((current) => current.map((task) => task.id === id ? { ...task, done: !task.done } : task)); }
  function deleteTask(id: string) { setTasks((current) => current.filter((task) => task.id !== id)); }

  return <main className="planner-page">
    <header className="planner-topbar"><Link href="/" className="planner-back"><ArrowLeft size={16}/> Dashboard</Link><span className="planner-brand">life<span>hub</span><i>.</i></span><span className="planner-local">Saved on this device</span></header>
    <div className="planner-content">
      <div className="planner-eyebrow"><CalendarDays size={14}/> YOUR PERSONAL PLANNER</div>
      <div className="planner-title-row"><div><h1>Make space for what matters.</h1><p>One clear list. A little less mental clutter.</p></div><button className="planner-primary" onClick={() => setShowForm(true)}><Plus size={16}/> New task</button></div>
      <section className="planner-summary"><div><span className="planner-muted">YOUR PROGRESS</span><strong>{completed}<small> / {tasks.length} completed</small></strong></div><div className="planner-progress"><span style={{width: progress + "%"}}/></div><b>{progress}%</b></section>
      <section className="planner-list-panel">
        <div className="planner-toolbar"><div className="planner-filters">{(["All", "Open", "Completed"] as FilterKey[]).map((item) => <button key={item} className={filter === item ? "selected" : ""} onClick={() => setFilter(item)}>{item}{item === "All" ? <span>{tasks.length}</span> : item === "Open" ? <span>{tasks.length-completed}</span> : <span>{completed}</span>}</button>)}</div><label className="planner-search"><Search size={15}/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find a task..."/></label></div>
        <div className="planner-task-list">{visibleTasks.length ? visibleTasks.map((task) => <article className={`planner-task ${task.done ? "is-done" : ""}`} key={task.id}><button className="planner-check" aria-label={task.done ? "Mark as open" : "Complete task"} onClick={() => toggleTask(task.id)}>{task.done ? <Check size={14}/> : <Circle size={17}/>}</button><div className="planner-task-main"><strong>{task.title}</strong><div><span>{task.category}</span><span className={`priority priority-${task.priority.toLowerCase()}`}>{task.priority} priority</span><span className="planner-due"><Clock3 size={12}/>{task.dueDate}</span></div></div><button className="planner-delete" aria-label={`Delete ${task.title}`} onClick={() => deleteTask(task.id)}><Trash2 size={15}/></button></article>) : <div className="planner-empty"><Filter size={22}/><b>No tasks found</b><span>Try another filter or add a new task.</span></div>}</div>
      </section>
      <p className="planner-footnote">Your tasks are currently stored in this browser only. They are not synced between devices yet.</p>
    </div>
    {showForm && <div className="planner-overlay" onMouseDown={(e) => {if(e.target === e.currentTarget) setShowForm(false);}}><form className="planner-modal" onSubmit={addTask}><div className="planner-modal-head"><div><span className="planner-eyebrow">NEW PRIORITY</span><h2>Add a task</h2></div><button type="button" className="planner-close" onClick={() => setShowForm(false)} aria-label="Close"><X size={18}/></button></div><label>Task name<input autoFocus required maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What needs to get done?"/></label><div className="planner-form-grid"><label>Due date<input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} required/></label><label>Priority<select value={priority} onChange={(e) => setPriority(e.target.value as Priority)}><option>Low</option><option>Medium</option><option>High</option></select></label></div><label>Category<select value={category} onChange={(e) => setCategory(e.target.value)}><option>Personal</option><option>Work</option><option>Shopping</option><option>Health</option><option>Study</option><option>Other</option></select></label><div className="planner-modal-actions"><button type="button" onClick={() => setShowForm(false)}>Cancel</button><button type="submit" className="planner-primary" disabled={!title.trim()}><Plus size={15}/> Add task</button></div></form></div>}
  </main>;
}
