export const FEEDBACK_CATEGORIES = ["Maintenance", "Facilities", "Cleanliness", "Management", "WiFi & Utilities", "General"] as const;

export const CATEGORIES = ["Food", "Rent", "Electricity", "Water", "School", "Transportation", "Other"] as const;
export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_COLORS: Record<Category, string> = {
  Food: "var(--chart-1)",
  Rent: "var(--chart-2)",
  Electricity: "var(--chart-3)",
  Water: "var(--chart-5)",
  School: "var(--chart-6)",
  Transportation: "var(--chart-4)",
  Other: "var(--chart-7)",
};

export const peso = (n: number) =>
  "₱" + (Number(n) || 0).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const todayISO = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

export type Expense = { id: string; name: string; amount: number; category: string; expense_date: string };

/** Student analytics for the current calendar month. */
export function studentAnalytics(expenses: Expense[], allowance: number, now = new Date()) {
  const y = now.getFullYear();
  const m = now.getMonth();
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const day = now.getDate();
  const prefix = `${y}-${String(m + 1).padStart(2, "0")}`;
  const month = expenses.filter((e) => e.expense_date.startsWith(prefix));
  const spent = month.reduce((s, e) => s + Number(e.amount), 0);
  const remaining = allowance - spent;
  const dailyRate = spent / day;
  const forecast = dailyRate * daysInMonth;
  const byCategory = Object.fromEntries(CATEGORIES.map((c) => [c, 0])) as Record<Category, number>;
  month.forEach((e) => {
    const c = (CATEGORIES as readonly string[]).includes(e.category) ? (e.category as Category) : "Other";
    byCategory[c] += Number(e.amount);
  });
  const trend = Array.from({ length: daysInMonth }, (_, i) => {
    const d = `${prefix}-${String(i + 1).padStart(2, "0")}`;
    return { day: i + 1, amount: month.filter((e) => e.expense_date === d).reduce((s, e) => s + Number(e.amount), 0) };
  });
  return { spent, remaining, dailyRate, forecast, daysLeft: daysInMonth - day, byCategory, trend, spentPct: allowance > 0 ? (spent / allowance) * 100 : 0 };
}

export type Bill = { id: string; rent: number; utilities: number; due_date: string; paid: boolean; student_id: string };

export function landlordAnalytics(bills: Bill[]) {
  const total = (b: Bill) => Number(b.rent) + Number(b.utilities);
  const paid = bills.filter((b) => b.paid);
  const unpaid = bills.filter((b) => !b.paid);
  const collected = paid.reduce((s, b) => s + total(b), 0);
  const outstanding = unpaid.reduce((s, b) => s + total(b), 0);
  const receivables = collected + outstanding;
  const months = new Map<string, { month: string; rent: number; utilities: number }>();
  bills.forEach((b) => {
    const k = b.due_date.slice(0, 7);
    const row = months.get(k) ?? { month: k, rent: 0, utilities: 0 };
    row.rent += Number(b.rent);
    row.utilities += Number(b.utilities);
    months.set(k, row);
  });
  const monthly = [...months.values()].sort((a, b) => a.month.localeCompare(b.month));
  const byTotal = [...monthly].sort((a, b) => b.rent + b.utilities - (a.rent + a.utilities));
  return {
    collected, outstanding, receivables,
    paidCount: paid.length, unpaidCount: unpaid.length,
    collectionRate: receivables > 0 ? (collected / receivables) * 100 : 0,
    peak: byTotal[0] ?? null,
    lowest: byTotal[byTotal.length - 1] ?? null,
    monthly,
  };
}

export const monthLabel = (ym: string) => {
  const [y = 0, m = 1] = ym.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("en-US", { month: "short", year: "numeric" });
};

export function toCSV(rows: Expense[]) {
  const esc = (v: string) => `"${String(v).replace(/"/g, '""')}"`;
  return ["Date,Expense,Category,Amount", ...rows.map((r) => [r.expense_date, esc(r.name), r.category, Number(r.amount).toFixed(2)].join(","))].join("\n");
}
