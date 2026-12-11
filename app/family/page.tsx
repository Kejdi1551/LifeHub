"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, CalendarDays, Check, CirclePlus, ClipboardList, Home, ShoppingBasket, Trash2, Users } from "lucide-react";
import { parseFamilyPreviewState, sanitizeFamilyPreviewState } from "@/lib/family-preview-utils.mjs";
import { useProfilePreferences } from "@/components/profile-preferences-provider";

type Person = { id: string; name: string; role: "Parent" | "Member"; initials: string };
type Chore = { id: string; title: string; assignee: string; due: string; done: boolean };
type Item = { id: string; name: string; quantity: number; assignee: string; bought: boolean };
const KEY = "lifehub.family.preview.v1";
const initialPeople: Person[] = [
  { id: "me", name: "You", role: "Parent", initials: "Y" },
  { id: "alex", name: "Alex", role: "Parent", initials: "A" },
  { id: "sam", name: "Sam", role: "Member", initials: "S" },
  { id: "jules", name: "Jules", role: "Member", initials: "J" },
];
const initialChores: Chore[] = [
  { id: "c1", title: "Take out the recycling", assignee: "sam", due: "Today", done: false },
  { id: "c2", title: "Tidy the living room", assignee: "jules", due: "Tomorrow", done: false },
  { id: "c3", title: "Water the plants", assignee: "alex", due: "Today", done: true },
];
const initialItems: Item[] = [
  { id: "i1", name: "Milk", quantity: 2, assignee: "alex", bought: false },
  { id: "i2", name: "Bread", quantity: 1, assignee: "sam", bought: false },
  { id: "i3", name: "Apples", quantity: 6, assignee: "", bought: true },
];
function interpolate(message: string, values: Record<string, string | number> = {}) {
  return Object.entries(values).reduce((result, [key, value]) => result.replaceAll(`{${key}}`, String(value)), message);
}

export default function FamilyPage() {
  const { t } = useProfilePreferences();
  const dueLabel = (value: string) => value === "Today" ? t("family.today") : value === "Tomorrow" ? t("family.tomorrow") : t("family.weekend");
  const [people, setPeople] = useState(initialPeople);
  const [chores, setChores] = useState(initialChores);
  const [items, setItems] = useState(initialItems);
  const [choreTitle, setChoreTitle] = useState("");
  const [assignee, setAssignee] = useState("sam");
  const [due, setDue] = useState("Today");
  const [itemName, setItemName] = useState("");
  const [itemAssignee, setItemAssignee] = useState("");
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const state = parseFamilyPreviewState(localStorage.getItem(KEY), initialPeople.map(person => person.id));
      if (state) {
        setChores(state.chores);
        setItems(state.items);
      }
    } catch { /* Keep preview defaults when local storage is unavailable. */ }
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    try { const serialized = JSON.stringify({ chores, items }); if (localStorage.getItem(KEY) !== serialized) localStorage.setItem(KEY, serialized); } catch { /* Session-only fallback. */ }
  }, [chores, items, ready]);
  useEffect(() => {
    const syncPreview = (event: StorageEvent) => {
      if (event.key !== KEY && event.key !== null) return;
      if (!event.newValue) {
        setChores(initialChores);
        setItems(initialItems);
        return;
      }
      const state = parseFamilyPreviewState(event.newValue, people.map(person => person.id));
      if (!state) return;
      setChores(state.chores);
      setItems(state.items);
    };
    window.addEventListener("storage", syncPreview);
    return () => window.removeEventListener("storage", syncPreview);
  }, []);
  const openChores = chores.filter(x => !x.done).length;
  const bought = items.filter(x => x.bought).length;
  const nameOf = (id: string) => id === "me" ? t("family.you") : people.find(x => x.id === id)?.name ?? t("family.unassigned");
  const addChore = (event: React.FormEvent) => {
    event.preventDefault();
    const title = choreTitle.trim();
    if (!title) return;
    setChores(current => [{ id: crypto.randomUUID(), title, assignee, due, done: false }, ...current]);
    setChoreTitle("");
  };
  const addItem = (event: React.FormEvent) => {
    event.preventDefault();
    const name = itemName.trim();
    if (!name) return;
    setItems(current => [{ id: crypto.randomUUID(), name, quantity: 1, assignee: itemAssignee, bought: false }, ...current]);
    setItemName("");
  };
  const progress = useMemo(() => chores.length ? Math.round((chores.length - openChores) / chores.length * 100) : 0, [chores.length, openChores]);
  return <main className="family-page">
    <header className="family-top"><a href="/" className="family-back"><ArrowLeft size={16}/> {t("family.back")}</a><span className="family-preview-pill">{t("family.preview")}</span></header>
    <div className="family-wrap">
      <div className="family-hero"><div><div className="family-eyebrow"><Home size={14}/> {t("family.eyebrow")}</div><h1>{t("family.name")}</h1><p>{t("family.subtitle")}</p></div><div className="family-avatar-stack">{people.map(p=><span key={p.id} title={p.name}>{p.initials}</span>)}</div></div>
      <section className="family-stats">
        <article><span>{t("family.members")}</span><strong>{people.length}<small> / 4</small></strong><small>{t("family.roles")}</small></article>
        <article><span>{t("family.openChores")}</span><strong>{openChores}</strong><small>{t("family.tasksLeft")}</small></article>
        <article><span>{t("family.shoppingProgress")}</span><strong>{bought}<small> / {items.length}</small></strong><small>{t("family.pickedUp")}</small></article>
      </section>
      <div className="family-columns">
        <section className="family-panel"><div className="family-panel-title"><div><span className="family-icon"><ClipboardList size={17}/></span><div><h2>{t("family.tasks")}</h2><p>{t("family.tasksSubtitle")}</p></div></div><span className="family-count">{openChores} {t("family.open")}</span></div>
          <div className="family-progress"><i style={{width:progress+"%"}}/></div><div className="family-progress-label">{interpolate(t("family.progress"), { percent: progress })}</div>
          <form className="family-form" onSubmit={addChore}><label htmlFor="chore-title">{t("family.createTask")}</label><input id="chore-title" value={choreTitle} onChange={e=>setChoreTitle(e.target.value)} placeholder={t("family.taskPlaceholder")} maxLength={120}/><div className="family-form-row"><select value={assignee} onChange={e=>setAssignee(e.target.value)} aria-label={t("family.assignTask")}>{people.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select><select value={due} onChange={e=>setDue(e.target.value)} aria-label={t("family.dueDate")}><option value="Today">{t("family.today")}</option><option value="Tomorrow">{t("family.tomorrow")}</option><option value="This weekend">{t("family.weekend")}</option></select><button type="submit" disabled={!choreTitle.trim()}><CirclePlus size={15}/> {t("family.add")}</button></div></form>
          <div className="family-list">{chores.map(task=><div className={"family-task "+(task.done?"is-done":"")} key={task.id}><button className="family-check" onClick={()=>setChores(list=>list.map(x=>x.id===task.id?{...x,done:!x.done}:x))} aria-label={task.done?t("family.reopen"):t("family.complete")}>{task.done&&<Check size={13}/>}</button><div className="family-task-copy"><b>{task.title}</b><small>{nameOf(task.assignee)} · {dueLabel(task.due)}</small></div><button className="family-remove" onClick={()=>setChores(list=>list.filter(x=>x.id!==task.id))} aria-label={t("family.deleteTask")}><Trash2 size={14}/></button></div>)}</div>
        </section>
        <section className="family-panel"><div className="family-panel-title"><div><span className="family-icon shopping"><ShoppingBasket size={17}/></span><div><h2>{t("family.shoppingList")}</h2><p>{t("family.shoppingSubtitle")}</p></div></div><span className="family-count">{items.length-bought} {t("family.toBuy")}</span></div>
          <form className="family-form shopping-form" onSubmit={addItem}><label htmlFor="shopping-item">{t("family.addFamilyItem")}</label><input id="shopping-item" value={itemName} onChange={e=>setItemName(e.target.value)} placeholder={t("family.itemPlaceholder")} maxLength={120}/><div className="family-form-row"><select value={itemAssignee} onChange={e=>setItemAssignee(e.target.value)} aria-label={t("family.assignShopper")}><option value="">{t("family.anyoneBuy")}</option>{people.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select><button type="submit" disabled={!itemName.trim()}><CirclePlus size={15}/> {t("family.addItem")}</button></div></form>
          <div className="family-list">{items.map(item=><div className={"family-task "+(item.bought?"is-done":"")} key={item.id}><button className="family-check" onClick={()=>setItems(list=>list.map(x=>x.id===item.id?{...x,bought:!x.bought}:x))} aria-label={item.bought?t("family.markNeeded"):t("family.markBought")}>{item.bought&&<Check size={13}/>}</button><div className="family-task-copy"><b>{item.name} <span className="family-quantity">×{item.quantity}</span></b><small>{item.assignee?nameOf(item.assignee):t("family.anyonePickup")}</small></div><button className="family-remove" onClick={()=>setItems(list=>list.filter(x=>x.id!==item.id))} aria-label={t("family.removeItem")}><Trash2 size={14}/></button></div>)}</div>
        </section>
      </div>
      <section className="family-panel family-people"><div className="family-panel-title"><div><span className="family-icon people"><Users size={17}/></span><div><h2>{t("family.household")}</h2><p>{t("family.householdSubtitle")}</p></div></div><span className="family-count">4 {t("family.seats")}</span></div><div className="family-people-grid">{people.map(p=><div className="family-person" key={p.id}><span>{p.initials}</span><div><b>{p.name}</b><small>{p.role==="Parent"?t("family.parent"):t("family.member")}</small></div></div>)}</div><p className="family-note">{t("family.note")}</p></section>
      <footer className="family-footer"><span>LifeHub Family</span><span><CalendarDays size={13}/> Made for everyday life, together.</span></footer>
    </div>
  </main>;
}
