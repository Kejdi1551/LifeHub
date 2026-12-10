"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { ArrowLeft, Check, CirclePlus, Download, Search, ShoppingBag, Trash2, X } from "lucide-react";
import { createShoppingItem, filterShoppingItems, sanitizeShoppingItems, SHOPPING_CATEGORIES, SHOPPING_STORAGE_KEY, summarizeShopping } from "@/lib/shopping-utils.mjs";

type ShoppingItem = { id: string; name: string; quantity: number; category: string; note: string; addedAt: string | null; purchased: boolean };
const today = () => { const d = new Date(); return [d.getFullYear(), String(d.getMonth()+1).padStart(2,"0"), String(d.getDate()).padStart(2,"0")].join("-"); };

export default function ShoppingPage() {
  const [items, setItems] = useState<ShoppingItem[]>([]);
  const [ready, setReady] = useState(false);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"all"|"needed"|"purchased">("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [category, setCategory] = useState("Food");
  const [note, setNote] = useState("");

  useEffect(() => {
    try { const raw = localStorage.getItem(SHOPPING_STORAGE_KEY); if (raw) setItems(sanitizeShoppingItems(JSON.parse(raw)) as ShoppingItem[]); }
    catch { /* Start with a clean list if stored data is invalid or unavailable. */ }
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(SHOPPING_STORAGE_KEY, JSON.stringify(items)); }
    catch { /* The list remains usable for this session if storage is unavailable. */ }
  }, [items, ready]);
  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.key !== SHOPPING_STORAGE_KEY && event.key !== null) return;
      try { setItems(sanitizeShoppingItems(event.newValue ? JSON.parse(event.newValue) : []) as ShoppingItem[]); }
      catch { setItems([]); }
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  const summary = useMemo(() => summarizeShopping(items), [items]);
  const visible = useMemo(() => filterShoppingItems(items, { query, status, category: categoryFilter }), [items, query, status, categoryFilter]);
  function addItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const item = createShoppingItem({ id: crypto.randomUUID(), name, quantity: Number(quantity), category, note, addedAt: today() });
    if (!item) return;
    setItems(current => [item, ...current]); setName(""); setQuantity("1"); setNote(""); setShowForm(false);
  }
  function exportList() {
    const rows = [["Item","Quantity","Category","Note","Status"], ...items.map(item => [item.name,String(item.quantity),item.category,item.note,item.purchased ? "Purchased" : "Needed"])];
    const csv = rows.map(row => row.map(cell => '"' + cell.replaceAll('"','""') + '"').join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\\uFEFF"+csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = "lifehub-shopping.csv"; anchor.click(); URL.revokeObjectURL(url);
  }
  function clearPurchased() {
    if (!summary.purchased || !window.confirm("Remove all purchased items from this list?")) return;
    setItems(current => current.filter(item => !item.purchased));
  }

  return <main className="shopping-page">
    <header className="planner-topbar"><Link href="/" className="planner-back"><ArrowLeft size={16}/> Dashboard</Link><span className="planner-brand">life<span>hub</span><i>.</i></span><span className="planner-local">Saved on this device</span></header>
    <div className="shopping-content">
      <div className="planner-eyebrow"><ShoppingBag size={14}/> YOUR SHOPPING SPACE</div>
      <div className="planner-title-row"><div><h1>Make every shop a little simpler.</h1><p>Keep track of what you need, one list at a time.</p></div><div className="shopping-actions"><button className="planner-secondary" onClick={exportList} disabled={!items.length}><Download size={14}/> Export CSV</button><button className="planner-primary" onClick={() => setShowForm(true)} disabled={!ready}><CirclePlus size={16}/> Add item</button></div></div>
      <section className="shopping-stats">
        <article><span>Items on list</span><strong>{summary.total}</strong><small>Everything in one place</small></article>
        <article><span>Still needed</span><strong>{summary.remaining}</strong><small>{summary.unitsRemaining} units to pick up</small></article>
        <article><span>Already purchased</span><strong>{summary.purchased}</strong><small>{summary.total ? Math.round(summary.purchased / summary.total * 100) : 0}% of your list</small></article>
      </section>
      <section className="shopping-panel">
        <div className="shopping-toolbar"><label className="shopping-search"><Search size={16}/><input aria-label="Search shopping list" placeholder="Search items or notes…" value={query} onChange={e=>setQuery(e.target.value)}/>{query && <button onClick={()=>setQuery("")} aria-label="Clear search"><X size={14}/></button>}</label>
          <select aria-label="Filter by category" value={categoryFilter} onChange={e=>setCategoryFilter(e.target.value)}><option value="all">All categories</option>{SHOPPING_CATEGORIES.map(c=><option key={c}>{c}</option>)}</select>
        </div>
        <div className="shopping-tabs">{(["all","needed","purchased"] as const).map(value=><button key={value} className={status===value?"active":""} onClick={()=>setStatus(value)}>{value==="all"?"All items":value==="needed"?"To buy":"Purchased"}<span>{value==="all"?summary.total:value==="needed"?summary.remaining:summary.purchased}</span></button>)}</div>
        {visible.length ? <div className="shopping-list">{visible.map(item=><article className={"shopping-row "+(item.purchased?"purchased":"")} key={item.id}><button className="shopping-check" onClick={()=>setItems(current=>current.map(x=>x.id===item.id?{...x,purchased:!x.purchased}:x))} aria-label={item.purchased?"Mark as needed":"Mark as purchased"}>{item.purchased&&<Check size={14}/>}</button><div className="shopping-item-copy"><b>{item.name}<span>×{item.quantity}</span></b><small>{item.category}{item.note?" · "+item.note:""}</small></div><button className="shopping-delete" onClick={()=>{if(window.confirm("Delete this item?"))setItems(current=>current.filter(x=>x.id!==item.id));}} aria-label={"Delete "+item.name}><Trash2 size={15}/></button></article>)}</div> : <div className="shopping-empty"><ShoppingBag size={26}/><b>{items.length?"No matching items":"Your list is ready"}</b><span>{items.length?"Try changing your search or filters.":"Add your first item and keep your next shop organized."}</span>{!items.length&&<button className="planner-primary" onClick={()=>setShowForm(true)}><CirclePlus size={14}/> Add your first item</button>}</div>}
        <div className="shopping-list-footer"><span>{visible.length} of {items.length} items shown</span><button onClick={clearPurchased} disabled={!summary.purchased}>Clear purchased items</button></div>
      </section>
      <p className="shopping-disclaimer">Personal shopping list preview. Items are stored in this browser and are not yet synchronized with other devices or LifeHub Family.</p>
    </div>
    {showForm&&<div className="planner-overlay" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setShowForm(false);}}><form className="planner-modal" onSubmit={addItem} aria-labelledby="shopping-form-title"><div className="planner-modal-head"><div><span className="planner-muted">NEW ITEM</span><h2 id="shopping-form-title">Add to your list</h2></div><button type="button" className="planner-close" onClick={()=>setShowForm(false)} aria-label="Close"><X size={17}/></button></div>
      <label>Item name<input autoFocus required maxLength={120} value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. Oat milk"/></label>
      <div className="planner-form-grid"><label>Quantity<input required type="number" min="1" max="999" step="1" value={quantity} onChange={e=>setQuantity(e.target.value)}/></label><label>Category<select value={category} onChange={e=>setCategory(e.target.value)}>{SHOPPING_CATEGORIES.map(c=><option key={c}>{c}</option>)}</select></label></div>
      <label>Note (optional)<input maxLength={240} value={note} onChange={e=>setNote(e.target.value)} placeholder="Brand, size or other details"/></label>
      <div className="planner-modal-actions"><button type="button" onClick={()=>setShowForm(false)}>Cancel</button><button className="planner-primary" type="submit" disabled={!name.trim()}>Add item</button></div>
    </form></div>}
  </main>;
}
