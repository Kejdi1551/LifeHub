"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, CalendarDays, Check, ChevronDown, CirclePlus, ClipboardList, Home, ShoppingBasket, Trash2, Users } from "lucide-react";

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
export default function FamilyPage() {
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
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const data = JSON.parse(raw);
        if (Array.isArray(data.chores) && Array.isArray(data.items)) {
          setChores(data.chores.filter((x: any) => x && typeof x.id === "string" && typeof x.title === "string" && typeof x.assignee === "string" && typeof x.done === "boolean"));
          setItems(data.items.filter((x: any) => x && typeof x.id === "string" && typeof x.name === "string" && Number.isSafeInteger(x.quantity) && typeof x.bought === "boolean"));
        }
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
      try {
        const data = JSON.parse(event.newValue);
        if (!Array.isArray(data.chores) || !Array.isArray(data.items)) return;
        setChores(data.chores.slice(0, 300).filter((x: any) =>
          x && typeof x.id === "string" && x.id.length <= 128 &&
          typeof x.title === "string" && x.title.trim().length > 0 && x.title.length <= 120 &&
          typeof x.assignee === "string" && people.some(person => person.id === x.assignee) &&
          ["Today", "Tomorrow", "This weekend"].includes(x.due) && typeof x.done === "boolean"));
        setItems(data.items.slice(0, 500).filter((x: any) =>
          x && typeof x.id === "string" && x.id.length <= 128 &&
          typeof x.name === "string" && x.name.trim().length > 0 && x.name.length <= 120 &&
          Number.isSafeInteger(x.quantity) && x.quantity >= 1 && x.quantity <= 999 &&
          typeof x.assignee === "string" && (x.assignee === "" || people.some(person => person.id === x.assignee)) &&
          typeof x.bought === "boolean"));
      } catch { /* Ignore malformed updates from another tab. */ }
    };
    window.addEventListener("storage", syncPreview);
    return () => window.removeEventListener("storage", syncPreview);
  }, []);
  const openChores = chores.filter(x => !x.done).length;
  const bought = items.filter(x => x.bought).length;
  const nameOf = (id: string) => people.find(x => x.id === id)?.name ?? "Unassigned";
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
    <header className="family-top"><a href="/" className="family-back"><ArrowLeft size={16}/> Back to LifeHub</a><span className="family-preview-pill">LOCAL PREVIEW</span></header>
    <div className="family-wrap">
      <div className="family-hero"><div><div className="family-eyebrow"><Home size={14}/> YOUR SHARED SPACE</div><h1>The Greenfield family</h1><p>One place to keep the household moving together.</p></div><div className="family-avatar-stack">{people.map(p=><span key={p.id} title={p.name}>{p.initials}</span>)}</div></div>
      <section className="family-stats">
        <article><span>Family members</span><strong>{people.length}<small> / 4</small></strong><small>Everyone has a role</small></article>
        <article><span>Open chores</span><strong>{openChores}</strong><small>Tasks still to do</small></article>
        <article><span>Shopping progress</span><strong>{bought}<small> / {items.length}</small></strong><small>Items already picked up</small></article>
      </section>
      <div className="family-columns">
        <section className="family-panel"><div className="family-panel-title"><div><span className="family-icon"><ClipboardList size={17}/></span><div><h2>Family tasks</h2><p>Small jobs, shared fairly.</p></div></div><span className="family-count">{openChores} open</span></div>
          <div className="family-progress"><i style={{width:progress+"%"}}/></div><div className="family-progress-label">{progress}% of tasks completed</div>
          <form className="family-form" onSubmit={addChore}><label htmlFor="chore-title">Create a task</label><input id="chore-title" value={choreTitle} onChange={e=>setChoreTitle(e.target.value)} placeholder="e.g. Clean the kitchen" maxLength={120}/><div className="family-form-row"><select value={assignee} onChange={e=>setAssignee(e.target.value)} aria-label="Assign task">{people.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select><select value={due} onChange={e=>setDue(e.target.value)} aria-label="Due date"><option>Today</option><option>Tomorrow</option><option>This weekend</option></select><button type="submit" disabled={!choreTitle.trim()}><CirclePlus size={15}/> Add</button></div></form>
          <div className="family-list">{chores.map(task=><div className={"family-task "+(task.done?"is-done":"")} key={task.id}><button className="family-check" onClick={()=>setChores(list=>list.map(x=>x.id===task.id?{...x,done:!x.done}:x))} aria-label={task.done?"Reopen task":"Complete task"}>{task.done&&<Check size={13}/>}</button><div className="family-task-copy"><b>{task.title}</b><small>{nameOf(task.assignee)} · {task.due}</small></div><button className="family-remove" onClick={()=>setChores(list=>list.filter(x=>x.id!==task.id))} aria-label="Delete task"><Trash2 size={14}/></button></div>)}</div>
        </section>
        <section className="family-panel"><div className="family-panel-title"><div><span className="family-icon shopping"><ShoppingBasket size={17}/></span><div><h2>Shopping list</h2><p>Who is picking up what?</p></div></div><span className="family-count">{items.length-bought} to buy</span></div>
          <form className="family-form shopping-form" onSubmit={addItem}><label htmlFor="shopping-item">Add to the family list</label><input id="shopping-item" value={itemName} onChange={e=>setItemName(e.target.value)} placeholder="e.g. Fresh vegetables" maxLength={120}/><div className="family-form-row"><select value={itemAssignee} onChange={e=>setItemAssignee(e.target.value)} aria-label="Assign shopper"><option value="">Anyone can buy</option>{people.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select><button type="submit" disabled={!itemName.trim()}><CirclePlus size={15}/> Add item</button></div></form>
          <div className="family-list">{items.map(item=><div className={"family-task "+(item.bought?"is-done":"")} key={item.id}><button className="family-check" onClick={()=>setItems(list=>list.map(x=>x.id===item.id?{...x,bought:!x.bought}:x))} aria-label={item.bought?"Mark as needed":"Mark as bought"}>{item.bought&&<Check size={13}/>}</button><div className="family-task-copy"><b>{item.name} <span className="family-quantity">×{item.quantity}</span></b><small>{item.assignee?nameOf(item.assignee):"Anyone can pick this up"}</small></div><button className="family-remove" onClick={()=>setItems(list=>list.filter(x=>x.id!==item.id))} aria-label="Remove item"><Trash2 size={14}/></button></div>)}</div>
        </section>
      </div>
      <section className="family-panel family-people"><div className="family-panel-title"><div><span className="family-icon people"><Users size={17}/></span><div><h2>Your household</h2><p>Four individual accounts, one shared space.</p></div></div><span className="family-count">4 seats</span></div><div className="family-people-grid">{people.map(p=><div className="family-person" key={p.id}><span>{p.initials}</span><div><b>{p.name}</b><small>{p.role}</small></div></div>)}</div><p className="family-note">This is a local interactive preview. Changes are saved only in this browser and are not shared with real accounts or other devices.</p></section>
      <footer className="family-footer"><span>LifeHub Family</span><span><CalendarDays size={13}/> Made for everyday life, together.</span></footer>
    </div>
  </main>;
}
