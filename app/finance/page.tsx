"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowDownLeft, ArrowUpRight, Plus, Wallet, Download, Trash2, TrendingUp } from "lucide-react";
import { FINANCE_BUDGET_KEY, FINANCE_CATEGORIES, FINANCE_STORAGE_KEY, sanitizeFinanceRecords, sanitizeMonthlyBudget, summarizeFinance } from "@/lib/finance-utils.mjs";
import { useProfilePreferences } from "@/components/profile-preferences-provider";

type FinanceRecord = { id: string; type: "income" | "expense"; amountMinor: number; category: string; note: string; date: string; createdAt: number };
const today = () => { const d = new Date(); return [d.getFullYear(), String(d.getMonth()+1).padStart(2,"0"), String(d.getDate()).padStart(2,"0")].join("-"); };
const monthDate = (month: string, locale: string) => new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(month + "-15T12:00:00Z"));

export default function FinancePage() {\n  const { locale, defaultCurrency, formatMoney, t } = useProfilePreferences();\n  const monthLabel = (value: string) => monthDate(value, locale);
  const [records, setRecords] = useState<FinanceRecord[]>([]);
  const [budget, setBudget] = useState(0);
  const [month, setMonth] = useState(today().slice(0,7));
  const [ready, setReady] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [type, setType] = useState<"income"|"expense">("expense");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Food");
  const [note, setNote] = useState("");
  const [date, setDate] = useState(today());
  const [budgetInput, setBudgetInput] = useState("");

  useEffect(() => {
    try {
      const raw = localStorage.getItem(FINANCE_STORAGE_KEY);
      if (raw) setRecords(sanitizeFinanceRecords(JSON.parse(raw)) as FinanceRecord[]);
      const storedBudget = localStorage.getItem(FINANCE_BUDGET_KEY);
      if (storedBudget) setBudget(sanitizeMonthlyBudget(JSON.parse(storedBudget)));
    } catch { /* Keep a clean local state if browser storage is unavailable or invalid. */ }
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(FINANCE_STORAGE_KEY, JSON.stringify(records)); } catch { /* Session-only fallback. */ }
  }, [records, ready]);
  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(FINANCE_BUDGET_KEY, JSON.stringify(budget)); } catch { /* Session-only fallback. */ }
  }, [budget, ready]);

  const summary = useMemo(() => summarizeFinance(records, month), [records, month]);
  const recent = useMemo(() => records.filter((r) => r.date.startsWith(month)).sort((a,b) => b.date.localeCompare(a.date) || b.createdAt-a.createdAt), [records, month]);
  const budgetPercent = budget > 0 ? Math.min(100, Math.round(summary.expenseMinor / budget * 100)) : 0;
  const categoryRows = Object.entries(summary.byCategory).sort((a,b) => b[1]-a[1]);
  const maxCategory = Math.max(1, ...categoryRows.map(([,value]) => value));

  function saveRecord(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = Number(amount.replace(",", "."));
    const amountMinor = Math.round(parsed * 100);
    if (!Number.isFinite(parsed) || !Number.isSafeInteger(amountMinor) || amountMinor <= 0 || amountMinor > 10_000_000_000 || !date) return;
    setRecords((current) => [...current, { id: crypto.randomUUID(), type, amountMinor, category, note: note.trim().slice(0,120), date, createdAt: Date.now() }]);
    setShowForm(false); setAmount(""); setNote(""); setDate(today());
  }
  function exportCsv() {
    const rows = [["Date","Type","Category","Note",`Amount (${defaultCurrency})`], ...recent.map((r) => [r.date,r.type,r.category,r.note,(r.amountMinor/100).toFixed(2)])];
    const csv = rows.map((row) => row.map((cell) => '"' + String(cell).replaceAll('"','""') + '"').join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF"+csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a"); link.href=url; link.download="lifehub-finance-"+month+".csv"; link.click(); URL.revokeObjectURL(url);
  }
  function removeRecord(id: string) {
    const item = records.find((r) => r.id === id);
    if (!item || !window.confirm("Delete this transaction?")) return;
    setRecords((current) => current.filter((r) => r.id !== id));
  }

  return <main className="finance-page">
    <header className="planner-topbar"><Link href="/" className="planner-back"><ArrowLeft size={16}/> Dashboard</Link><span className="planner-brand">life<span>hub</span><i>.</i></span><span className="planner-local">{t("finance.saved")}</span></header>
    <div className="finance-content">
      <div className="planner-eyebrow"><Wallet size={14}/> YOUR PERSONAL FINANCE</div>
      <div className="planner-title-row"><div><h1>{t("finance.title")}</h1><p>{t("finance.subtitle")}</p></div><div className="finance-actions"><button className="planner-secondary" onClick={exportCsv} disabled={!recent.length}><Download size={14}/> {t("finance.export")}</button><button className="planner-primary" onClick={() => setShowForm(true)} disabled={!ready}><Plus size={16}/> {t("finance.add")}</button></div></div>
      <div className="finance-month-row"><button onClick={() => setMonth((m) => {const [y,mo]=m.split("-").map(Number); return new Date(Date.UTC(y,mo-2,1)).toISOString().slice(0,7);})} aria-label="Previous month">‹</button><strong>{monthLabel(month)}</strong><button onClick={() => setMonth((m) => {const [y,mo]=m.split("-").map(Number); return new Date(Date.UTC(y,mo,1)).toISOString().slice(0,7);})} aria-label="Next month">›</button><button className="finance-today" onClick={() => setMonth(today().slice(0,7))}>{t("finance.thisMonth")}</button></div>
      <section className="finance-stats">
        <article className="finance-stat"><span>{t("finance.income")}</span><div className="finance-stat-icon income"><ArrowDownLeft size={17}/></div><strong>{formatMoney(summary.incomeMinor)}</strong><small>{t("finance.monthlyIncome")}</small></article>
        <article className="finance-stat"><span>{t("finance.expenses")}</span><div className="finance-stat-icon expense"><ArrowUpRight size={17}/></div><strong>{formatMoney(summary.expenseMinor)}</strong><small>{t("finance.monthlyExpenses")}</small></article>
        <article className="finance-stat"><span>{t("finance.balance")}</span><div className="finance-stat-icon balance"><Wallet size={17}/></div><strong className={summary.balanceMinor < 0 ? "negative" : ""}>{formatMoney(summary.balanceMinor)}</strong><small>Income minus expenses</small></article>
      </section>
      <div className="finance-grid">
        <section className="finance-panel"><div className="finance-panel-heading"><div><h2>{t("finance.monthlyLimit")}</h2><p>{t("finance.budgetHelp")}</p></div><TrendingUp size={18}/></div>
          <form className="finance-budget-form" onSubmit={(e) => {e.preventDefault(); const value=Math.round(Number(budgetInput.replace(",","."))*100); if(Number.isSafeInteger(value)&&value>=0&&value<=10_000_000_000){setBudget(value);setBudgetInput("");}}}><label htmlFor="monthly-budget">{t("finance.budget")} ({defaultCurrency})</label><div><input id="monthly-budget" inputMode="decimal" placeholder={budget ? (budget/100).toFixed(2) : "e.g. 3500"} value={budgetInput} onChange={(e)=>setBudgetInput(e.target.value)}/><button className="planner-secondary" type="submit">{t("finance.saveBudget")}</button></div></form>
          {budget > 0 ? <><div className="finance-budget-numbers"><strong>{formatMoney(summary.expenseMinor)} <small>spent</small></strong><span>{formatMoney(Math.max(0,budget-summary.expenseMinor))} {t("finance.remaining")}</span></div><div className="finance-budget-track"><i style={{width:budgetPercent+"%"}}/></div><small className={summary.expenseMinor>budget?"finance-over-budget":"finance-muted"}>{summary.expenseMinor>budget?t("finance.overBudget"):budgetPercent+t("finance.budgetUsed")}</small></> : <p className="finance-empty-inline">Add a monthly budget to see your spending progress.</p>}
        </section>
        <section className="finance-panel"><div className="finance-panel-heading"><div><h2>{t("finance.category")}</h2><p>{t("finance.categoryHelp")}</p></div></div>
          {categoryRows.length ? <div className="finance-category-list">{categoryRows.map(([name,value])=><div className="finance-category" key={name}><div><span>{name}</span><b>{formatMoney(value)}</b></div><div className="finance-category-track"><i style={{width:(value/maxCategory*100)+"%"}}/></div></div>)}</div> : <p className="finance-empty-inline">Your category breakdown will appear after your first expense.</p>}
        </section>
      </div>
      <section className="finance-panel finance-transactions"><div className="finance-panel-heading"><div><h2>{t("finance.transactions")}</h2><p>{recent.length} records in {monthLabel(month)}.</p></div></div>
        {recent.length ? <div className="finance-table-wrap"><table className="finance-table"><thead><tr><th>Transaction</th><th>Category</th><th>Date</th><th className="align-right">Amount</th><th/></tr></thead><tbody>{recent.map((r)=><tr key={r.id}><td><b>{r.note || r.category}</b><small>{r.type === "income" ? "Income" : "Expense"}</small></td><td>{r.category}</td><td>{r.date}</td><td className={"align-right "+(r.type==="income"?"income-text":"expense-text")}>{r.type==="income"?"+":"−"}{formatMoney(r.amountMinor)}</td><td><button className="finance-delete" onClick={()=>removeRecord(r.id)} aria-label={"Delete "+r.category+" transaction"}><Trash2 size={14}/></button></td></tr>)}</tbody></table></div> : <div className="finance-empty"><Wallet size={24}/><b>{t("finance.noTransactions")}</b><span>{t("finance.addFirst")}</span><button className="planner-primary" onClick={()=>setShowForm(true)}><Plus size={14}/> Add transaction</button></div>}
      </section>
      <p className="finance-disclaimer">{t("finance.manual")}</p>
    </div>
    {showForm && <div className="planner-overlay" role="presentation" onMouseDown={(e)=>{if(e.target===e.currentTarget)setShowForm(false);}}><form className="planner-modal" onSubmit={saveRecord} aria-labelledby="finance-form-title"><div className="planner-modal-head"><div><span className="planner-muted">NEW RECORD</span><h2 id="finance-form-title">{t("finance.add")}</h2></div><button type="button" className="planner-close" onClick={()=>setShowForm(false)} aria-label="Close"><span>×</span></button></div>
      <label>Transaction type<select value={type} onChange={(e)=>{const next=e.target.value as "income"|"expense";setType(next);setCategory(FINANCE_CATEGORIES[next][0]);}}><option value="expense">Expense</option><option value="income">Income</option></select></label>
      <label>Amount ({defaultCurrency})<input autoFocus required type="number" min="0.01" max="10000000000" step="0.01" value={amount} onChange={(e)=>setAmount(e.target.value)} placeholder="0.00"/></label>
      <div className="planner-form-grid"><label>Category<select value={category} onChange={(e)=>setCategory(e.target.value)}>{FINANCE_CATEGORIES[type].map((c)=><option key={c}>{c}</option>)}</select></label><label>Date<input required type="date" value={date} onChange={(e)=>setDate(e.target.value)}/></label></div>
      <label>Note (optional)<input maxLength={120} value={note} onChange={(e)=>setNote(e.target.value)} placeholder="What was it for?"/></label>
      <div className="planner-modal-actions"><button type="button" onClick={()=>setShowForm(false)}>Cancel</button><button className="planner-primary" type="submit">Save transaction</button></div>
    </form></div>}
  </main>;
}
