"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { ArrowLeft, Check, Flame, Pencil, Plus, Target, Trash2, TrendingUp, X } from "lucide-react";
import { createHabit, HABIT_DAYS, HABITS_STORAGE_KEY, getHabitStats, shiftHabitDate, summarizeHabits, sanitizeHabits, toggleHabitCheckIn } from "@/lib/habits-utils.mjs";
import { useProfilePreferences } from "@/components/profile-preferences-provider";

type Habit = { id: string; name: string; color: string; days: number[]; checkIns: string[]; createdAt: string };
function interpolate(message: string, values: Record<string, string | number> = {}) {
  return Object.entries(values).reduce((result, [key, value]) => result.replaceAll(`{${key}}`, String(value)), message);
}
const todayDate = () => { const d = new Date(); return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-"); };
const formatLongDate = (value: string, locale: string) => new Intl.DateTimeFormat(locale,{weekday:"long",month:"long",day:"numeric",year:"numeric"}).format(new Date(value+"T12:00:00"));
const formatHabitWeekday = (dayIndex: number, locale: string, weekday: "short" | "long" = "short") =>
  new Intl.DateTimeFormat(locale,{weekday}).format(new Date(Date.UTC(2024,0,7+dayIndex)));
const colors = ["green","blue","orange","purple"];

export default function HabitsPage() {
  const { t, locale } = useProfilePreferences();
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
    if(!window.confirm(t("habits.deleteConfirm")))return;
    setHabits(current=>current.filter(h=>h.id!==habit.id));
  };

  return <main className="habits-page">
    <header className="planner-topbar"><Link href="/" className="planner-back"><ArrowLeft size={16}/> {t("habits.back")}</Link><span className="planner-brand">life<span>hub</span><i>.</i></span><span className="planner-local">{t("habits.saved")}</span></header>
    <div className="habits-content">
      <div className="planner-eyebrow"><Target size={14}/> {t("habits.eyebrow")}</div>
      <div className="planner-title-row"><div><h1>{t("habits.title")}</h1><p>{t("habits.subtitle")}</p></div><button className="planner-primary" onClick={openNewHabit} disabled={!ready}><Plus size={16}/> {t("habits.new")}</button></div>
      <section className="habits-summary">
        <article><span>{t("habits.todayProgress")}</span><strong>{summary.completedToday}<small> / {summary.dueToday}</small></strong><div className="habits-progress"><i style={{width:summary.completionRate+"%"}}/></div><small>{interpolate(t("habits.todayRate"), { percent: summary.completionRate })}</small></article>
        <article><span>{t("habits.active")}</span><strong>{summary.total}</strong><small>{t("habits.routines")}</small></article>
        <article><span>{t("habits.weekCheckins")}</span><strong>{summary.checkInsLast7}</strong><small>{t("habits.smallWins")}</small></article>
      </section>
      <section className="habits-panel">
        <div className="habits-panel-head"><div><h2>{t("habits.yourWeek")}</h2><p>{t("habits.chooseDay")}</p></div><button className="habits-today" onClick={()=>setSelectedDate(today)}>{t("habits.today")}</button></div>
        <div className="habits-week">{week.map(date=>{const day=new Date(date+"T12:00:00");const dueThatDay=habits.filter(h=>h.days.includes(day.getDay())&&date>=h.createdAt);const done=dueThatDay.filter(h=>h.checkIns.includes(date)).length;return <button key={date} className={selectedDate===date?"selected":""} onClick={()=>setSelectedDate(date)}><small>{new Intl.DateTimeFormat(locale,{weekday:"short"}).format(day)}</small><b>{day.getDate()}</b><span>{dueThatDay.length>0&&<i style={{width:Math.max(4,Math.round(done/dueThatDay.length*16))+"px"}}/>}</span></button>;})}</div>
        <div className="habits-selected-date"><div><span>{t("habits.dailyCheckin")}</span><h3>{selectedDate===today?t("habits.today"):formatLongDate(selectedDate, locale)}</h3></div><span>{interpolate(t("habits.completedToday"), { checked, due: due.length })}</span></div>
        {due.length ? <div className="habits-list">{due.map(h=>{const done=h.checkIns.includes(selectedDate);const stats=getHabitStats(h,today);return <article className={"habit-row "+(done?"habit-complete":"")} key={h.id}><button className={"habit-check "+h.color} onClick={()=>toggle(h,selectedDate)} aria-label={done?t("habits.undo"):t("habits.complete")}>{done&&<Check size={15}/>}</button><div className="habit-copy"><b>{h.name}</b><small>{h.days.length===7?t("habits.everyDay"):" "+h.days.map(d=>formatHabitWeekday(d, locale)).join(" · ")}</small></div><div className="habit-streak"><Flame size={14}/><b>{stats?.currentStreak??0}</b><small>{t("habits.dayStreak")}</small></div><button className="habit-edit" onClick={()=>openEditHabit(h)} aria-label={t("habits.edit")+" "+h.name}><Pencil size={14}/></button><button className="habit-delete" onClick={()=>remove(h)} aria-label={t("habits.delete")+" "+h.name}><Trash2 size={15}/></button></article>;})}</div> : <div className="habits-empty"><Target size={26}/><b>{habits.length?t("habits.quietDay"):t("habits.startOne")}</b><span>{habits.length?t("habits.noHabitsDate"):t("habits.startHelp")}</span>{!habits.length&&<button className="planner-primary" onClick={openNewHabit}><Plus size={14}/> {t("habits.createFirst")}</button>}</div>}
      </section>
      <section className="habits-history"><div><h2>{t("habits.consistency")}</h2><p>{t("habits.streakDescription")}</p></div><div className="habits-history-grid">{habits.map(h=>{const stats=getHabitStats(h,today);return <article key={h.id}><div><span className={"habit-color-dot "+h.color}/><b>{h.name}</b></div><section><strong><Flame size={15}/>{stats?.currentStreak??0}</strong><small>{t("habits.currentStreak")}</small></section><section><strong><TrendingUp size={15}/>{stats?.bestStreak??0}</strong><small>{t("habits.bestStreak")}</small></section><section><strong>{stats?.weeklyRate??0}%</strong><small>{t("habits.last7")}</small></section></article>;})}{!habits.length&&<p className="habits-history-empty">{t("habits.statsEmpty")}</p>}</div></section>
      <p className="habits-disclaimer">{t("habits.disclaimer")}</p>
    </div>
    {showForm&&<div className="planner-overlay" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setShowForm(false);}}><form className="planner-modal habits-modal" onSubmit={addHabit} aria-labelledby="habit-form-title"><div className="planner-modal-head"><div><span className="planner-muted">{t("habits.newRoutine")}</span><h2 id="habit-form-title">{editingId?t("habits.editHabit"):t("habits.createHabit")}</h2></div><button type="button" className="planner-close" onClick={()=>setShowForm(false)} aria-label={t("habits.cancel")}><X size={17}/></button></div>
      <label>{t("habits.practice")}<input autoFocus required maxLength={80} value={name} onChange={e=>setName(e.target.value)} placeholder={t("habits.namePlaceholder")}/></label>
      <fieldset className="habits-day-picker"><legend>{t("habits.whichDays")}</legend><div>{HABIT_DAYS.map(day=><button type="button" key={day.value} className={days.includes(day.value)?"chosen":""} onClick={()=>setDays(current=>current.includes(day.value)?current.filter(x=>x!==day.value):[...current,day.value])} aria-pressed={days.includes(day.value)}>{formatHabitWeekday(day.value, locale)}</button>)}</div></fieldset>
      <fieldset className="habits-color-picker"><legend>{t("habits.chooseColor")}</legend><div>{colors.map(value=><button type="button" key={value} className={"habit-color-choice "+value+(color===value?" chosen":"")} onClick={()=>setColor(value)} aria-label={t(value==="green"?"habits.colorGreen":value==="blue"?"habits.colorBlue":value==="orange"?"habits.colorOrange":"habits.colorPurple")} aria-pressed={color===value}/>)}</div></fieldset>
      <div className="planner-modal-actions"><button type="button" onClick={()=>setShowForm(false)}>{t("habits.cancel")}</button><button className="planner-primary" type="submit" disabled={!name.trim()||days.length===0}>{editingId?t("habits.saveChanges"):t("habits.create")}</button></div>
    </form></div>}
  </main>;
}
