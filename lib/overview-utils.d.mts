export type OverviewTask = { id: string; title: string; done: boolean; dueDate: string | null; createdAt: number };
export type OverviewFinanceRecord = { id: string; type: "income" | "expense"; category: string; date: string; createdAt: number };
export type OverviewShoppingItem = { id: string; name: string; purchased: boolean; addedAt: string | null };
export type OverviewHabit = { id: string; name: string; checkIns: string[] };
export type OverviewActivity = {
  id: string;
  kind: "task" | "finance" | "shopping" | "habit";
  title: string;
  detail: string;
  date: string | null;
  timestamp: number;
};
export function buildOverviewActivity(options?: {
  tasks?: OverviewTask[];
  financeRecords?: OverviewFinanceRecord[];
  shoppingItems?: OverviewShoppingItem[];
  habits?: OverviewHabit[];
  limit?: number;
}): OverviewActivity[];
