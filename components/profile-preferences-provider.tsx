"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { formatMoney as formatMinorMoney, sanitizeProfilePreferences } from "@/lib/profile-preferences.mjs";

type Locale = "en" | "pl" | "de" | "es" | "fr" | "it";
type Currency = "PLN" | "USD" | "EUR" | "GBP" | "CHF";
type Preferences = { locale: Locale; defaultCurrency: Currency };
type PreferencesContextValue = Preferences & {
  formatMoney: (minorUnits: number) => string;
  t: (key: string) => string;
};

const messages: Record<Locale, Record<string, string>> = {
  en: {
    "finance.title":"Know where your money goes.","finance.subtitle":"A clear picture of your income, spending and monthly budget.","finance.income":"Income","finance.expenses":"Expenses","finance.balance":"Net balance","finance.monthlyIncome":"Money received this month","finance.monthlyExpenses":"Money spent this month","finance.monthlyLimit":"Monthly spending limit","finance.budgetHelp":"Set a budget and keep an eye on your spending.","finance.budget":"Monthly budget","finance.saveBudget":"Save budget","finance.spent":"spent","finance.remaining":"remaining","finance.overBudget":"You are over budget. Review your spending.","finance.budgetUsed":"of your monthly budget used.","finance.category":"Spending by category","finance.categoryHelp":"Where your money went this month.","finance.transactions":"Transactions","finance.noTransactions":"No transactions yet","finance.addFirst":"Add your first income or expense to start tracking.","finance.add":"Add transaction","finance.export":"Export CSV","finance.thisMonth":"This month","finance.saved":"Saved on this device","finance.manual":"Manual tracking only. No bank accounts are connected. Your records are stored in this browser on this device."
  },
  pl: {
    "finance.title":"Zobacz, na co idą Twoje pieniądze.","finance.subtitle":"Przejrzysty obraz przychodów, wydatków i miesięcznego budżetu.","finance.income":"Przychody","finance.expenses":"Wydatki","finance.balance":"Saldo","finance.monthlyIncome":"Przychody w tym miesiącu","finance.monthlyExpenses":"Wydatki w tym miesiącu","finance.monthlyLimit":"Miesięczny limit wydatków","finance.budgetHelp":"Ustal budżet i kontroluj swoje wydatki.","finance.budget":"Budżet miesięczny","finance.saveBudget":"Zapisz budżet","finance.spent":"wydano","finance.remaining":"pozostało","finance.overBudget":"Przekroczono budżet. Sprawdź swoje wydatki.","finance.budgetUsed":"% miesięcznego budżetu wykorzystano.","finance.category":"Wydatki według kategorii","finance.categoryHelp":"Na co wydano pieniądze w tym miesiącu.","finance.transactions":"Transakcje","finance.noTransactions":"Brak transakcji","finance.addFirst":"Dodaj pierwszy przychód lub wydatek, aby rozpocząć śledzenie.","finance.add":"Dodaj transakcję","finance.export":"Eksportuj CSV","finance.thisMonth":"Ten miesiąc","finance.saved":"Zapisano na tym urządzeniu","finance.manual":"Ręczne śledzenie. Brak połączonych kont bankowych. Dane są zapisane w tej przeglądarce na tym urządzeniu."
  },
  de: {
    "finance.title":"Behalte den Überblick über dein Geld.","finance.subtitle":"Eine klare Übersicht über Einnahmen, Ausgaben und Monatsbudget.","finance.income":"Einnahmen","finance.expenses":"Ausgaben","finance.balance":"Saldo","finance.monthlyIncome":"Einnahmen in diesem Monat","finance.monthlyExpenses":"Ausgaben in diesem Monat","finance.monthlyLimit":"Monatliches Ausgabenlimit","finance.budgetHelp":"Lege ein Budget fest und behalte deine Ausgaben im Blick.","finance.budget":"Monatsbudget","finance.saveBudget":"Budget speichern","finance.spent":"ausgegeben","finance.remaining":"übrig","finance.overBudget":"Budget überschritten. Überprüfe deine Ausgaben.","finance.budgetUsed":"% des Monatsbudgets verwendet.","finance.category":"Ausgaben nach Kategorie","finance.categoryHelp":"Wofür du diesen Monat Geld ausgegeben hast.","finance.transactions":"Transaktionen","finance.noTransactions":"Noch keine Transaktionen","finance.addFirst":"Füge deine erste Einnahme oder Ausgabe hinzu.","finance.add":"Transaktion hinzufügen","finance.export":"CSV exportieren","finance.thisMonth":"Dieser Monat","finance.saved":"Auf diesem Gerät gespeichert","finance.manual":"Manuelle Erfassung. Keine Bankkonten verbunden. Deine Daten werden lokal in diesem Browser gespeichert."
  },
  es: {
    "finance.title":"Controla a dónde va tu dinero.","finance.subtitle":"Una visión clara de tus ingresos, gastos y presupuesto mensual.","finance.income":"Ingresos","finance.expenses":"Gastos","finance.balance":"Saldo neto","finance.monthlyIncome":"Ingresos de este mes","finance.monthlyExpenses":"Gastos de este mes","finance.monthlyLimit":"Límite de gastos mensual","finance.budgetHelp":"Define un presupuesto y controla tus gastos.","finance.budget":"Presupuesto mensual","finance.saveBudget":"Guardar presupuesto","finance.spent":"gastado","finance.remaining":"restante","finance.overBudget":"Has superado el presupuesto. Revisa tus gastos.","finance.budgetUsed":"% del presupuesto mensual utilizado.","finance.category":"Gastos por categoría","finance.categoryHelp":"En qué gastaste dinero este mes.","finance.transactions":"Transacciones","finance.noTransactions":"Aún no hay transacciones","finance.addFirst":"Añade tu primer ingreso o gasto para empezar.","finance.add":"Añadir transacción","finance.export":"Exportar CSV","finance.thisMonth":"Este mes","finance.saved":"Guardado en este dispositivo","finance.manual":"Registro manual. No hay cuentas bancarias conectadas. Tus datos se guardan en este navegador."
  },
  fr: {
    "finance.title":"Sachez où va votre argent.","finance.subtitle":"Une vue claire de vos revenus, dépenses et budget mensuel.","finance.income":"Revenus","finance.expenses":"Dépenses","finance.balance":"Solde net","finance.monthlyIncome":"Revenus ce mois-ci","finance.monthlyExpenses":"Dépenses ce mois-ci","finance.monthlyLimit":"Limite de dépenses mensuelle","finance.budgetHelp":"Définissez un budget et suivez vos dépenses.","finance.budget":"Budget mensuel","finance.saveBudget":"Enregistrer le budget","finance.spent":"dépensé","finance.remaining":"restant","finance.overBudget":"Budget dépassé. Vérifiez vos dépenses.","finance.budgetUsed":"% du budget mensuel utilisé.","finance.category":"Dépenses par catégorie","finance.categoryHelp":"Où votre argent a été dépensé ce mois-ci.","finance.transactions":"Transactions","finance.noTransactions":"Aucune transaction","finance.addFirst":"Ajoutez votre premier revenu ou dépense pour commencer.","finance.add":"Ajouter une transaction","finance.export":"Exporter CSV","finance.thisMonth":"Ce mois-ci","finance.saved":"Enregistré sur cet appareil","finance.manual":"Suivi manuel. Aucun compte bancaire connecté. Vos données sont stockées dans ce navigateur."
  },
  it: {
    "finance.title":"Scopri dove finiscono i tuoi soldi.","finance.subtitle":"Una panoramica chiara di entrate, spese e budget mensile.","finance.income":"Entrate","finance.expenses":"Spese","finance.balance":"Saldo netto","finance.monthlyIncome":"Entrate di questo mese","finance.monthlyExpenses":"Spese di questo mese","finance.monthlyLimit":"Limite di spesa mensile","finance.budgetHelp":"Imposta un budget e tieni sotto controllo le spese.","finance.budget":"Budget mensile","finance.saveBudget":"Salva budget","finance.spent":"speso","finance.remaining":"rimanente","finance.overBudget":"Budget superato. Controlla le spese.","finance.budgetUsed":"% del budget mensile utilizzato.","finance.category":"Spese per categoria","finance.categoryHelp":"Dove hai speso denaro questo mese.","finance.transactions":"Transazioni","finance.noTransactions":"Nessuna transazione","finance.addFirst":"Aggiungi la prima entrata o spesa per iniziare.","finance.add":"Aggiungi transazione","finance.export":"Esporta CSV","finance.thisMonth":"Questo mese","finance.saved":"Salvato su questo dispositivo","finance.manual":"Tracciamento manuale. Nessun conto bancario collegato. I dati sono salvati in questo browser."
  }
};

const PreferencesContext = createContext<PreferencesContextValue>({
  locale: "en",
  defaultCurrency: "USD",
  formatMoney: (minorUnits) => formatMinorMoney(minorUnits, "USD", "en") ?? "—",
  t: (key) => messages.en[key] ?? key,
});

export function ProfilePreferencesProvider({ children, initialPreferences }: { children: ReactNode; initialPreferences: unknown }) {
  const preferences = sanitizeProfilePreferences(initialPreferences) as Preferences;
  const value = useMemo<PreferencesContextValue>(() => ({
    ...preferences,
    formatMoney: (minorUnits) => formatMinorMoney(minorUnits, preferences.defaultCurrency, preferences.locale) ?? "—",
    t: (key) => messages[preferences.locale][key] ?? messages.en[key] ?? key,
  }), [preferences.locale, preferences.defaultCurrency]);
  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function useProfilePreferences() {
  return useContext(PreferencesContext);
}
