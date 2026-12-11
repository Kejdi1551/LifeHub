"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { ArrowLeft, Check, CirclePlus, Download, Search, ShoppingBag, Trash2, X } from "lucide-react";
import { createShoppingItem, filterShoppingItems, sanitizeShoppingItems, SHOPPING_CATEGORIES, SHOPPING_STORAGE_KEY, summarizeShopping } from "@/lib/shopping-utils.mjs";
import { useProfilePreferences } from "@/components/profile-preferences-provider";

type ShoppingItem = { id: string; name: string; quantity: number; category: string; note: string; addedAt: string | null; purchased: boolean };
const today = () => { const d = new Date(); return [d.getFullYear(), String(d.getMonth()+1).padStart(2,"0"), String(d.getDate()).padStart(2,"0")].join("-"); };

function interpolate(message: string, values: Record<string, string | number> = {}) {
  return Object.entries(values).reduce((result, [key, value]) => result.replaceAll(`{${key}}`, String(value)), message);
}

export default function ShoppingPage() {
  const { t } = useProfilePreferences();
  const categoryLabel = (value: string) => value === "Food" ? t("shopping.food")
    : value === "Household" ? t("shopping.household")
    : value === "Personal care" ? t("shopping.personalCare")
    : t("shopping.other");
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
    const rows = [[t("shopping.csvItem"),t("shopping.csvQuantity"),t("shopping.csvCategory"),t("shopping.csvNote"),t("shopping.csvStatus")], ...items.map(item => [item.name,String(item.quantity),categoryLabel(item.category),item.note,item.purchased ? t("shopping.csvPurchased") : t("shopping.csvNeeded")])];
    const csv = rows.map(row => row.map(cell => '"' + cell.replaceAll('"','""') + '"').join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\\uFEFF"+csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = "lifehub-shopping.csv"; anchor.click(); URL.revokeObjectURL(url);
  }
  function clearPurchased() {
    if (!summary.purchased || !window.confirm(t("shopping.clearPurchasedConfirm"))) return;
    setItems(current => current.filter(item => !item.purchased));
  }

  return <main className="shopping-page">
    <header className="planner-topbar"><Link href="/" className="planner-back"><ArrowLeft size={16}/> {t("shopping.back")}</Link><span className="planner-brand">life<span>hub</span><i>.</i></span><span className="planner-local">{t("shopping.saved")}</span></header>
    <div className="shopping-content">
      <div className="planner-eyebrow"><ShoppingBag size={14}/> {t("shopping.eyebrow")}</div>
      <div className="planner-title-row"><div><h1>{t("shopping.title")}</h1><p>{t("shopping.subtitle")}</p></div><div className="shopping-actions"><button className="planner-secondary" onClick={exportList} disabled={!items.length}><Download size={14}/> {t("shopping.export")}</button><button className="planner-primary" onClick={() => setShowForm(true)} disabled={!ready}><CirclePlus size={16}/> {t("shopping.addItem")}</button></div></div>
      <section className="shopping-stats">
        <article><span>{t("shopping.itemsOnList")}</span><strong>{summary.total}</strong><small>{t("shopping.everything")}</small></article>
        <article><span>{t("shopping.stillNeeded")}</span><strong>{summary.remaining}</strong><small>{interpolate(t("shopping.unitsToPick"), { count: summary.unitsRemaining })}</small></article>
        <article><span>{t("shopping.purchased")}</span><strong>{summary.purchased}</strong><small>{interpolate(t("shopping.percent"), { percent: summary.total ? Math.round(summary.purchased / summary.total * 100) : 0 })}</small></article>
      </section>
      <section className="shopping-panel">
        <div className="shopping-toolbar"><label className="shopping-search"><Search size={16}/><input aria-label={t("shopping.searchLabel")} placeholder={t("shopping.search")} value={query} onChange={e=>setQuery(e.target.value)}/>{query && <button onClick={()=>setQuery("")} aria-label={t("shopping.clearSearch")}><X size={14}/></button>}</label>
          <select aria-label={t("shopping.filterCategory")} value={categoryFilter} onChange={e=>setCategoryFilter(e.target.value)}><option value="all">{t("shopping.allCategories")}</option>{SHOPPING_CATEGORIES.map(c=><option key={c} value={c}>{categoryLabel(c)}</option>)}</select>
        </div>
        <div className="shopping-tabs">{(["all","needed","purchased"] as const).map(value=><button key={value} className={status===value?"active":""} onClick={()=>setStatus(value)}>{value==="all"?t("shopping.allItems"):value==="needed"?t("shopping.toBuy"):t("shopping.purchased")}<span>{value==="all"?summary.total:value==="needed"?summary.remaining:summary.purchased}</span></button>)}</div>
        {visible.length ? <div className="shopping-list">{visible.map(item=><article className={"shopping-row "+(item.purchased?"purchased":"")} key={item.id}><button className="shopping-check" onClick={()=>setItems(current=>current.map(x=>x.id===item.id?{...x,purchased:!x.purchased}:x))} aria-label={item.purchased?t("shopping.markNeeded"):t("shopping.markPurchased")}>{item.purchased&&<Check size={14}/>}</button><div className="shopping-item-copy"><b>{item.name}<span>×{item.quantity}</span></b><small>{categoryLabel(item.category)}{item.note?" · "+item.note:""}</small></div><button className="shopping-delete" onClick={()=>{if(window.confirm(t("shopping.deleteConfirm")))setItems(current=>current.filter(x=>x.id!==item.id));}} aria-label={t("shopping.delete")+" "+item.name}><Trash2 size={15}/></button></article>)}</div> : <div className="shopping-empty"><ShoppingBag size={26}/><b>{items.length?t("shopping.noMatches"):t("shopping.listReady")}</b><span>{items.length?t("shopping.changeFilters"):t("shopping.firstHelp")}</span>{!items.length&&<button className="planner-primary" onClick={()=>setShowForm(true)}><CirclePlus size={14}/> {t("shopping.firstCta")}</button>}</div>}
        <div className="shopping-list-footer"><span>{interpolate(t("shopping.shown"), { visible: visible.length, total: items.length })}</span><button onClick={clearPurchased} disabled={!summary.purchased}>{t("shopping.clearPurchased")}</button></div>
      </section>
      <p className="shopping-disclaimer">{t("shopping.disclaimer")}</p>
    </div>
    {showForm&&<div className="planner-overlay" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setShowForm(false);}}><form className="planner-modal" onSubmit={addItem} aria-labelledby="shopping-form-title"><div className="planner-modal-head"><div><span className="planner-muted">{t("shopping.newItem")}</span><h2 id="shopping-form-title">{t("shopping.addToList")}</h2></div><button type="button" className="planner-close" onClick={()=>setShowForm(false)} aria-label={t("shopping.cancel")}><X size={17}/></button></div>
      <label>{t("shopping.itemName")}<input autoFocus required maxLength={120} value={name} onChange={e=>setName(e.target.value)} placeholder={t("shopping.itemPlaceholder")}/></label>
      <div className="planner-form-grid"><label>{t("shopping.quantity")}<input required type="number" min="1" max="999" step="1" value={quantity} onChange={e=>setQuantity(e.target.value)}/></label><label>{t("shopping.category")}<select value={category} onChange={e=>setCategory(e.target.value)}>{SHOPPING_CATEGORIES.map(c=><option key={c} value={c}>{categoryLabel(c)}</option>)}</select></label></div>
      <label>{t("shopping.noteOptional")}<input maxLength={240} value={note} onChange={e=>setNote(e.target.value)} placeholder={t("shopping.notePlaceholder")}/></label>
      <div className="planner-modal-actions"><button type="button" onClick={()=>setShowForm(false)}>{t("shopping.cancel")}</button><button className="planner-primary" type="submit" disabled={!name.trim()}>{t("shopping.addItem")}</button></div>
    </form></div>}
  </main>;
}
