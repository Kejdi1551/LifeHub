"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { ArrowLeft, Check, Flame, Pencil, Plus, Target, Trash2, TrendingUp, X } from "lucide-react";
import { createHabit, HABIT_DAYS, HABITS_STORAGE_KEY, getHabitStats, shiftHabitDate, summarizeHabits, sanitizeHabits, toggleHabitCheckIn } from "@/lib/habits-utils.mjs";

type Habit = { id: string; name: string; color: string; days: number[]; checkIns: string[]; createdAt: string };
const todayDate = () => { const d = new Date(); return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-"); };
const formatLongDate = (value: string) => new Intl.DateTimeFormat("en",{weekday:"long",month:"long",day:"numeric",year:"numeric"}).format(new Date(value+"T12:00:00"));
const colors = ["green","blue","orange","purple"];

export default function HabitsPage() {
  const [habits,setHabits] = useState<Habit[]>([]);
  const [today,setToday] = useState(todayDate());
  const [selectedDate,setSelectedDate] = useState(todayDate());
  const [ready,setReady] = useState(false);
  const [showForm,setShowForm] = useState(false);
  const [editingId,setEditingId] = useState<string|null>(null);
  const [name,setName] = useState("");
  const [days,setDays] = useState<number[]>([0,1,2,3,4,5,6]);
  const [color,setColor] = useState("green");

  useEffect(() => {
    try { const raw=localStorage.getItem(HABITS_STORAGE_KEY); if(raw) setHabits(sanitizeHabits(JSON.parse(raw)) as Habit[]); } catch { /* Start clean if saved data is malformed. */ }
    setReady(true);
  },[]);
  useEffect(() => {
    if(!ready) return;
    try { localStorage.setItem(HABITS_STORAGE_KEY,JSON.stringify(habits)); } catch { /* Keep current session usable if storage is unavailable. */ }
  },[habits,ready]);
  useEffect(() => {
    function syncHabits(event: StorageEvent) {
      if (event.key !== HABITS_STORAGE_KEY && event.key !== null) return;
      try { setHabits(sanitizeHabits(event.newValue ? JSON.parse(event.newValue) : []) as Habit[]); }
      catch { setHabits([]); }
    }
    window.addEventListener("storage", syncHabits);
    return () => window.removeEventListener("storage", syncHabits);
  },[]);
  useEffect(() => {
    const refresh=()=>{const current=todayDate();setToday(current);setSelectedDate(current);};
    window.addEventListener("focus",refresh);
    return ()=>window.removeEventListener("focus",refresh);
  },[]);

  const summary=useMemo(()=>summarizeHabits(habits,today),[habits,today]);
  const week=useMemo(()=>Array.from({length:7},(_,i)=>shiftHabitDate(today,i-6) as string),[today]);
  const due=habits.filter(h=>h.days.includes(new Date(selectedDate+"T12:00:00").getDay()) && selectedDate>=h.createdAt);
  const checked=due.filter(h=>h.checkIns.includes(selectedDate)).length;
  const openNewHabit=()=>{setEditingId(null);setName("");setDays([0,1,2,3,4,5,6]);setColor("green");setShowForm(true);};
  const openEditHabit=(habit:Habit)=>{setEditingId(habit.id);setName(habit.name);setDays([...habit.days]);setColor(habit.color);setShowForm(true);};
  const addHabit=(event:FormEvent<HTMLFormElement>)=>{
    event.preventDefault();
    const existing=habits.find(h=>h.id===editingId);
    const habit=createHabit({id:existing?.id??crypto.randomUUID(),name,days,color,createdAt:existing?.createdAt??today});
    if(!habit)return;
    if(existing)setHabits(current=>current.map(h=>h.id===existing.id?{...habit,checkIns:existing.checkIns} as Habit:h));
    else setHabits(current=>[habit as Habit,...current]);
    setName("");setDays([0,1,2,3,4,5,6]);setColor("green");setEditingId(null);setShowForm(false);
  };
  const toggle=(habit:Habit,date:string)=>{
    const updated=toggleHabitCheckIn(habit,date);
    if(updated)setHabits(current=>current.map(h=>h.id===habit.id?updated as Habit:h));
  };
  const remove=(habit:Habit)=>{
    if(!window.confirm("Delete this habit and its check-in history?"))return;
    setHabits(current=>current.filter(h=>h.id!==habit.id));
  };

  return <main className="habits-page">
    <header className="planner-topbar"><Link href="/" className="planner-back"><ArrowLeft size={16}/> Dashboard</Link><span className="planner-brand">life<span>hub</span><i>.</i></span><span className="planner-local">Saved on this device</span></header>
    <div className="habits-content">
      <div className="planner-eyebrow"><Target size={14}/> YOUR PERSONAL GROWTH</div>
      <div className="planner-title-row"><div><h1>Small actions. Lasting change.</h1><p>Build routines that fit your life, one day at a time.</p></div><button className="planner-primary" onClick={openNewHabit} disabled={!ready}><Plus size={16}/> New habit</button></div>
      <section className="habits-summary">
        <article><span>Today's progress</span><strong>{summary.completedToday}<small> / {summary.dueToday}</small></strong><div className="habits-progress"><i style={{width:summary.completionRate+"%"}}/></div><small>{summary.completionRate}% of today's habits completed</small></article>
        <article><span>Active habits</span><strong>{summary.total}</strong><small>Routines you're working on</small></article>
        <article><span>Check-ins this week</span><strong>{summary.checkInsLast7}</strong><small>Small wins add up</small></article>
      </section>
      <section className="habits-panel">
        <div className="habits-panel-head"><div><h2>Your week</h2><p>Choose a day to review or update your history.</p></div><button className="habits-today" onClick={()=>setSelectedDate(today)}>Today</button></div>
        <div className="habits-week">{week.map(date=>{const day=new Date(date+"T12:00:00");const dueThatDay=habits.filter(h=>h.days.includes(day.getDay())&&date>=h.createdAt);const done=dueThatDay.filter(h=>h.checkIns.includes(date)).length;return <button key={date} className={selectedDate===date?"selected":""} onClick={()=>setSelectedDate(date)}><small>{new Intl.DateTimeFormat("en",{weekday:"short"}).format(day)}</small><b>{day.getDate()}</b><span>{dueThatDay.length>0&&<i style={{width:Math.max(4,Math.round(done/dueThatDay.length*16))+"px"}}/>}</span></button>;})}</div>
        <div className="habits-selected-date"><div><span>DAILY CHECK-IN</span><h3>{selectedDate===today?"Today":formatLongDate(selectedDate)}</h3></div><span>{checked} of {due.length} completed</span></div>
        {due.length ? <div className="habits-list">{due.map(h=>{const done=h.checkIns.includes(selectedDate);const stats=getHabitStats(h,today);return <article className={"habit-row "+(done?"habit-complete":"")} key={h.id}><button className={"habit-check "+h.color} onClick={()=>toggle(h,selectedDate)} aria-label={done?"Undo check-in":"Complete habit"}>{done&&<Check size={15}/>}</button><div className="habit-copy"><b>{h.name}</b><small>{h.days.length===7?"Every day":" "+h.days.map(d=>HABIT_DAYS[d].short).join(" · ")}</small></div><div className="habit-streak"><Flame size={14}/><b>{stats?.currentStreak??0}</b><small>day streak</small></div><button className="habit-edit" onClick={()=>openEditHabit(h)} aria-label={"Edit "+h.name}><Pencil size={14}/></button><button className="habit-delete" onClick={()=>remove(h)} aria-label={"Delete "+h.name}><Trash2 size={15}/></button></article>;})}</div> : <div className="habits-empty"><Target size={26}/><b>{habits.length?"A quiet day in your schedule":"Start with one small habit"}</b><span>{habits.length?"No habits are scheduled for this date.":"Choose something simple you can repeat consistently."}</span>{!habits.length&&<button className="planner-primary" onClick={openNewHabit}><Plus size={14}/> Create your first habit</button>}</div>}
      </section>
      <section className="habits-history"><div><h2>Your consistency</h2><p>Streaks are calculated from each habit's scheduled days. Today stays open until the day is over.</p></div><div className="habits-history-grid">{habits.map(h=>{const stats=getHabitStats(h,today);return <article key={h.id}><div><span className={"habit-color-dot "+h.color}/><b>{h.name}</b></div><section><strong><Flame size={15}/>{stats?.currentStreak??0}</strong><small>Current streak</small></section><section><strong><TrendingUp size={15}/>{stats?.bestStreak??0}</strong><small>Best streak</small></section><section><strong>{stats?.weeklyRate??0}%</strong><small>Last 7 days</small></section></article>;})}{!habits.length&&<p className="habits-history-empty">Your habit statistics will appear here after you add a habit.</p>}</div></section>
      <p className="habits-disclaimer">Your habits and check-in history are stored in this browser only. They are not yet synchronized across devices or connected to an account.</p>
    </div>
    {showForm&&<div className="planner-overlay" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setShowForm(false);}}><form className="planner-modal habits-modal" onSubmit={addHabit} aria-labelledby="habit-form-title"><div className="planner-modal-head"><div><span className="planner-muted">NEW ROUTINE</span><h2 id="habit-form-title">{editingId?"Edit your habit":"Create a habit"}</h2></div><button type="button" className="planner-close" onClick={()=>setShowForm(false)} aria-label="Close"><X size={17}/></button></div>
      <label>What do you want to practice?<input autoFocus required maxLength={80} value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. Read 10 pages"/></label>
      <fieldset className="habits-day-picker"><legend>Which days?</legend><div>{HABIT_DAYS.map(day=><button type="button" key={day.value} className={days.includes(day.value)?"chosen":""} onClick={()=>setDays(current=>current.includes(day.value)?current.filter(x=>x!==day.value):[...current,day.value])} aria-pressed={days.includes(day.value)}>{day.short}</button>)}</div></fieldset>
      <fieldset className="habits-color-picker"><legend>Choose a color</legend><div>{colors.map(value=><button type="button" key={value} className={"habit-color-choice "+value+(color===value?" chosen":"")} onClick={()=>setColor(value)} aria-label={value} aria-pressed={color===value}/>)}</div></fieldset>
      <div className="planner-modal-actions"><button type="button" onClick={()=>setShowForm(false)}>Cancel</button><button className="planner-primary" type="submit" disabled={!name.trim()||days.length===0}>{editingId?"Save changes":"Create habit"}</button></div>
    </form></div>}
  </main>;
}
