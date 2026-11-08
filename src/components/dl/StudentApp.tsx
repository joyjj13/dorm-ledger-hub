import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  LayoutDashboard, Wallet, Receipt, Megaphone, Phone, MessageSquareHeart, Plus, Pencil, Trash2, Download,
  Search, GraduationCap, PieChart as PieIcon, TrendingUp, CalendarClock, PiggyBank, Target, MapPin, Clock, Facebook, Smartphone, Building2, FileText,
} from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend, AreaChart, Area } from "recharts";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AppShell, Empty, Kpi, Section, Stars } from "./AppShell";
import { FeedbackWall } from "./FeedbackWall";
import { CATEGORIES, CATEGORY_COLORS, FEEDBACK_CATEGORIES, peso, studentAnalytics, todayISO, toCSV, type Expense } from "@/lib/dormledge";

const tooltipStyle = { background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 10, color: "var(--foreground)" };

export function StudentApp({ profile }: { profile: Tables<"profiles"> }) {
  const qc = useQueryClient();
  const [expenseDialog, setExpenseDialog] = useState<Expense | "new" | null>(null);
  const [budgetOpen, setBudgetOpen] = useState(false);
  const [search, setSearch] = useState("");

  const expenses = useQuery({
    queryKey: ["expenses"],
    queryFn: async () => {
      const { data, error } = await supabase.from("expenses").select("id,name,amount,category,expense_date").order("expense_date", { ascending: false }).order("created_at", { ascending: false });
      if (error) throw error;
      return data as Expense[];
    },
  });
  const budgets = useQuery({
    queryKey: ["budgets"],
    queryFn: async () => (await supabase.from("budget_targets").select("category,amount")).data ?? [],
  });
  const landlord = useQuery({
    queryKey: ["landlord", profile.landlord_id],
    enabled: !!profile.landlord_id,
    queryFn: async () => {
      const [{ data: c }, { data: p }] = await Promise.all([
        supabase.from("landlord_contacts").select("*").eq("landlord_id", profile.landlord_id!).maybeSingle(),
        supabase.from("profiles").select("full_name,dorm_name").eq("id", profile.landlord_id!).maybeSingle(),
      ]);
      return { contact: c, profile: p };
    },
  });
  const announcements = useQuery({
    queryKey: ["announcements"],
    queryFn: async () => (await supabase.from("announcements").select("*").order("created_at", { ascending: false })).data ?? [],
  });
  const bills = useQuery({
    queryKey: ["my-bills"],
    queryFn: async () => (await supabase.from("bills").select("*").order("due_date", { ascending: false })).data ?? [],
  });

  const allowance = Number(profile.monthly_allowance);
  const a = useMemo(() => studentAnalytics(expenses.data ?? [], allowance), [expenses.data, allowance]);
  const targetMap = Object.fromEntries((budgets.data ?? []).map((b) => [b.category, Number(b.amount)]));
  const pie = CATEGORIES.map((c) => ({ name: c, value: a.byCategory[c] })).filter((d) => d.value > 0);
  const variance = CATEGORIES.map((c) => ({ category: c, Target: targetMap[c] ?? 0, Actual: a.byCategory[c] }));
  const filtered = (expenses.data ?? []).filter((e) => `${e.name} ${e.category} ${e.expense_date}`.toLowerCase().includes(search.toLowerCase()));

  const del = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("expenses").delete().eq("id", id); if (error) throw error; },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["expenses"] }); toast.success("Expense deleted"); },
    onError: (e: Error) => toast.error(e.message),
  });

  const exportCSV = () => {
    const blob = new Blob([toCSV(filtered)], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `dormledge-expenses-${todayISO()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const health = allowance <= 0
    ? { tone: "border-info/40", title: "Set your monthly allowance", msg: "Add your allowance and budget targets to unlock forecasts." }
    : a.forecast > allowance
      ? { tone: "border-destructive/50", title: "Over budget pace", msg: `At this rate you'll spend ${peso(a.forecast)} — ${peso(a.forecast - allowance)} over your allowance.` }
      : a.spentPct > 75
        ? { tone: "border-warning/50", title: "Watch your spending", msg: `You've used ${a.spentPct.toFixed(0)}% of your allowance.` }
        : { tone: "border-success/50", title: "On track", msg: `Forecast ${peso(a.forecast)} of ${peso(allowance)} this month.` };

  const contact = landlord.data?.contact;
  return (
    <AppShell
      nav={[
        { title: "MY BUDGET", items: [
          { id: "s-dashboard", label: "Dashboard", icon: LayoutDashboard },
          { id: "s-budget", label: "Budget vs Actual", icon: Target },
          { id: "s-expenses", label: "Expense Ledger", icon: Receipt },
        ] },
        { title: "MY DORM", items: [
          { id: "s-announcements", label: "Announcements", icon: Megaphone, badge: announcements.data?.length },
          { id: "s-bills", label: "My Bills", icon: FileText },
          { id: "s-contact", label: "Landlord Contact", icon: Phone },
          { id: "s-feedback", label: "Feedback Wall", icon: MessageSquareHeart },
        ] },
      ]}
      userName={profile.full_name || profile.email}
      roleLabel={`Student · Room ${profile.room_number ?? "—"}`}
      avatarIcon={GraduationCap}
      title="Student Allowance & Expenses"
      subtitle={`${landlord.data?.profile?.dorm_name ?? "Your dorm"} · track your allowance and daily spending`}
      action={
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setBudgetOpen(true)}><Wallet className="h-4 w-4" /> Allowance</Button>
          <Button onClick={() => setExpenseDialog("new")} className="shadow-glow"><Plus className="h-4 w-4" /> Log expense</Button>
        </div>
      }
    >
      <div id="s-dashboard" className={`glass scroll-mt-6 border-l-4 p-5 ${health.tone}`}>
        <div className="font-bold">{health.title}</div>
        <div className="mt-1 text-sm text-muted-foreground">{health.msg}</div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Kpi label="Monthly allowance" value={peso(allowance)} icon={Wallet} hint="Tap Allowance to update" />
        <Kpi label="Total expenses" value={peso(a.spent)} icon={Receipt} tone="warning" hint={`${a.spentPct.toFixed(1)}% of allowance this month`} />
        <Kpi label="Remaining balance" value={peso(a.remaining)} icon={PiggyBank} tone={a.remaining < 0 ? "destructive" : "success"} hint={`${a.daysLeft} days left this month`} />
        <Kpi label="Daily spending rate" value={peso(a.dailyRate)} icon={TrendingUp} tone="info" hint="Average per day so far" />
        <Kpi label="Forecast spending" value={peso(a.forecast)} icon={CalendarClock} tone={a.forecast > allowance && allowance > 0 ? "destructive" : "primary"} hint="Projected month-end total" />
        <Kpi label="Safe daily budget" value={peso(a.daysLeft > 0 ? Math.max(a.remaining, 0) / a.daysLeft : 0)} icon={Target} tone="success" hint="To stay within allowance" />
      </div>

      <div id="s-budget" className="grid scroll-mt-6 gap-6 xl:grid-cols-5">
        <Section id="s-cat" title="Spending by category" icon={PieIcon} className="xl:col-span-2">
          {pie.length ? (
            <div className="h-72">
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={pie} dataKey="value" nameKey="name" innerRadius={60} outerRadius={100} paddingAngle={2} stroke="none">
                    {pie.map((d) => <Cell key={d.name} fill={CATEGORY_COLORS[d.name as keyof typeof CATEGORY_COLORS]} />)}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => peso(v)} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : <Empty>No expenses this month yet.</Empty>}
        </Section>
        <Section id="s-variance" title="Budget target vs actual" icon={Target} className="xl:col-span-3"
          actions={<Button size="sm" variant="ghost" onClick={() => setBudgetOpen(true)}>Edit targets</Button>}>
          <div className="h-72">
            <ResponsiveContainer>
              <BarChart data={variance}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="category" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} interval={0} angle={-20} textAnchor="end" height={50} />
                <YAxis tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} />
                <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => peso(v)} cursor={{ fill: "var(--muted)" }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Target" fill="var(--chart-2)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Actual" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Section>
      </div>

      <Section id="s-trend" title="Daily spending trend" icon={TrendingUp}>
        <div className="h-64">
          <ResponsiveContainer>
            <AreaChart data={a.trend}>
              <defs>
                <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.5} />
                  <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="day" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} />
              <YAxis tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} />
              <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => peso(v)} labelFormatter={(d) => `Day ${d}`} />
              <Area type="monotone" dataKey="amount" stroke="var(--chart-1)" fill="url(#trendFill)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Section>

      <Section id="s-expenses" title="Expense ledger" icon={Receipt}
        actions={
          <div className="flex flex-wrap gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input placeholder="Search expenses…" value={search} onChange={(e) => setSearch(e.target.value)} className="w-52 pl-9" />
            </div>
            <Button variant="outline" onClick={exportCSV} disabled={!filtered.length}><Download className="h-4 w-4" /> Export CSV</Button>
          </div>
        }>
        {filtered.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead className="text-left text-xs uppercase tracking-wide text-muted-foreground">
                <tr className="border-b border-border"><th className="py-2.5">Date</th><th>Expense</th><th>Category</th><th className="text-right">Amount</th><th className="w-24" /></tr>
              </thead>
              <tbody>
                {filtered.map((e) => (
                  <tr key={e.id} className="border-b border-border/60 last:border-0">
                    <td className="py-3 text-muted-foreground">{e.expense_date}</td>
                    <td className="font-medium">{e.name}</td>
                    <td><span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-0.5 text-xs"><span className="h-2 w-2 rounded-full" style={{ background: CATEGORY_COLORS[e.category as keyof typeof CATEGORY_COLORS] }} />{e.category}</span></td>
                    <td className="text-right font-semibold">{peso(e.amount)}</td>
                    <td className="text-right">
                      <Button size="icon" variant="ghost" onClick={() => setExpenseDialog(e)} aria-label="Edit"><Pencil className="h-4 w-4" /></Button>
                      <Button size="icon" variant="ghost" onClick={() => confirm(`Delete "${e.name}"?`) && del.mutate(e.id)} aria-label="Delete"><Trash2 className="h-4 w-4 text-destructive" /></Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <Empty>{search ? "No expenses match your search." : "No expenses logged yet. Click “Log expense” to add one."}</Empty>}
      </Section>

      <div className="grid gap-6 xl:grid-cols-2">
        <Section id="s-announcements" title="Dorm announcements" icon={Megaphone}>
          {announcements.data?.length ? (
            <div className="space-y-3">
              {announcements.data.map((n) => (
                <div key={n.id} className="rounded-xl border border-border bg-muted/40 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">{n.title}</span>
                    <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[11px] font-semibold text-primary">{n.tag}</span>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{n.content}</p>
                  <div className="mt-2 text-[11px] text-muted-foreground">{new Date(n.created_at).toLocaleString()}</div>
                </div>
              ))}
            </div>
          ) : <Empty>No announcements from your landlord yet.</Empty>}
        </Section>
        <Section id="s-contact" title="Landlord contact" icon={Phone}>
          <div className="space-y-3 text-sm">
            <div>
              <div className="text-lg font-bold">{contact?.landlord_name || landlord.data?.profile?.full_name || "—"}</div>
              <div className="text-muted-foreground">{landlord.data?.profile?.dorm_name}{contact?.dorm_location ? ` · ${contact.dorm_location}` : ""}</div>
            </div>
            <ContactRow icon={Phone} label="Phone" value={contact?.phone} />
            <ContactRow icon={Smartphone} label="GCash" value={contact?.gcash} />
            <ContactRow icon={Facebook} label="Facebook" value={contact?.facebook} link />
            <ContactRow icon={Building2} label="Office" value={contact?.office_location} />
            <ContactRow icon={Clock} label="Consultation hours" value={contact?.consultation_hours} />
            {contact?.dorm_location && <ContactRow icon={MapPin} label="Dorm location" value={contact.dorm_location} />}
          </div>
        </Section>
      </div>

      <Section id="s-bills" title="My rent & utility bills" icon={FileText}>
        {bills.data?.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-sm">
              <thead className="text-left text-xs uppercase text-muted-foreground"><tr className="border-b border-border"><th className="py-2.5">Due date</th><th>Rent</th><th>Utilities</th><th>Total</th><th>Status</th></tr></thead>
              <tbody>
                {bills.data.map((b) => (
                  <tr key={b.id} className="border-b border-border/60 last:border-0">
                    <td className="py-3">{b.due_date}</td><td>{peso(b.rent)}</td><td>{peso(b.utilities)}</td>
                    <td className="font-semibold">{peso(Number(b.rent) + Number(b.utilities))}</td>
                    <td><StatusPill paid={b.paid} due={b.due_date} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <Empty>No bills issued to you yet.</Empty>}
      </Section>

      <Section id="s-feedback" title="Feedback & ratings" icon={MessageSquareHeart}>
        <FeedbackForm landlordId={profile.landlord_id} />
        <div className="mt-6"><FeedbackWall /></div>
      </Section>

      {expenseDialog && <ExpenseDialog expense={expenseDialog === "new" ? null : expenseDialog} onClose={() => setExpenseDialog(null)} />}
      {budgetOpen && <BudgetDialog allowance={allowance} targets={targetMap} studentId={profile.id} onClose={() => setBudgetOpen(false)} />}
    </AppShell>
  );
}

export function StatusPill({ paid, due }: { paid: boolean; due: string }) {
  const overdue = !paid && due < todayISO();
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${paid ? "bg-success/15 text-success" : overdue ? "bg-destructive/15 text-destructive" : "bg-warning/15 text-warning"}`}>
      {paid ? "Paid" : overdue ? "Overdue" : "Unpaid"}
    </span>
  );
}

function ContactRow({ icon: Icon, label, value, link }: { icon: typeof Phone; label: string; value?: string | null | undefined; link?: boolean }) {
  const safe = link && value && /^https?:\/\//i.test(value);
  return (
    <div className="flex items-center gap-3 rounded-lg bg-muted/40 px-3 py-2.5">
      <Icon className="h-4 w-4 shrink-0 text-primary" />
      <span className="w-36 shrink-0 text-xs text-muted-foreground">{label}</span>
      {safe ? <a href={value!} target="_blank" rel="noopener noreferrer" className="truncate font-medium text-primary hover:underline">{value}</a>
        : <span className="truncate font-medium">{value || "Not provided"}</span>}
    </div>
  );
}

function ExpenseDialog({ expense, onClose }: { expense: Expense | null; onClose: () => void }) {
  const qc = useQueryClient();
  const [f, setF] = useState({ name: expense?.name ?? "", amount: expense ? String(expense.amount) : "", category: expense?.category ?? "Food", date: expense?.expense_date ?? todayISO() });
  const save = useMutation({
    mutationFn: async () => {
      const amount = Number(f.amount);
      if (!f.name.trim()) throw new Error("Enter an expense name");
      if (!(amount > 0)) throw new Error("Amount must be greater than zero");
      const row = { name: f.name.trim(), amount, category: f.category, expense_date: f.date };
      const { error } = expense ? await supabase.from("expenses").update(row).eq("id", expense.id) : await supabase.from("expenses").insert(row);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["expenses"] }); toast.success(expense ? "Expense updated" : "Expense added"); onClose(); },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>{expense ? "Edit expense" : "Log expense"}</DialogTitle></DialogHeader>
        <form id="expense-form" onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="space-y-4">
          <div className="space-y-1.5"><Label>Expense name</Label><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} maxLength={120} required /></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5"><Label>Amount (₱)</Label><Input type="number" step="0.01" min="0.01" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} required /></div>
            <div className="space-y-1.5"><Label>Date</Label><Input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} required /></div>
          </div>
          <div className="space-y-1.5">
            <Label>Category</Label>
            <Select value={f.category} onValueChange={(v) => setF({ ...f, category: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="expense-form" disabled={save.isPending}>{expense ? "Save changes" : "Add expense"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function BudgetDialog({ allowance, targets, studentId, onClose }: { allowance: number; targets: Record<string, number>; studentId: string; onClose: () => void }) {
  const qc = useQueryClient();
  const [amt, setAmt] = useState(String(allowance || ""));
  const [t, setT] = useState<Record<string, string>>(Object.fromEntries(CATEGORIES.map((c) => [c, targets[c] ? String(targets[c]) : ""])));
  const save = useMutation({
    mutationFn: async () => {
      const a = Number(amt);
      if (!(a >= 0)) throw new Error("Allowance must be zero or more");
      const { error } = await supabase.from("profiles").update({ monthly_allowance: a }).eq("id", studentId);
      if (error) throw error;
      const rows = CATEGORIES.map((c) => ({ student_id: studentId, category: c, amount: Math.max(Number(t[c]) || 0, 0) }));
      const { error: e2 } = await supabase.from("budget_targets").upsert(rows, { onConflict: "student_id,category" });
      if (e2) throw e2;
    },
    onSuccess: () => { qc.invalidateQueries(); toast.success("Budget saved"); onClose(); },
    onError: (e: Error) => toast.error(e.message),
  });
  const totalTargets = CATEGORIES.reduce((s, c) => s + (Number(t[c]) || 0), 0);
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Allowance & budget targets</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5"><Label>Monthly allowance (₱)</Label><Input type="number" min="0" step="0.01" value={amt} onChange={(e) => setAmt(e.target.value)} /></div>
          <div className="grid grid-cols-2 gap-3">
            {CATEGORIES.map((c) => (
              <div key={c} className="space-y-1"><Label className="text-xs text-muted-foreground">{c}</Label>
                <Input type="number" min="0" step="0.01" value={t[c]} onChange={(e) => setT({ ...t, [c]: e.target.value })} placeholder="0" /></div>
            ))}
          </div>
          <p className={`text-xs ${totalTargets > Number(amt) ? "text-warning" : "text-muted-foreground"}`}>Targets total {peso(totalTargets)} of {peso(Number(amt) || 0)}</p>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={() => save.mutate()} disabled={save.isPending}>Save budget</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function FeedbackForm({ landlordId }: { landlordId: string | null }) {
  const qc = useQueryClient();
  const [rating, setRating] = useState(5);
  const [msg, setMsg] = useState("");
  const [anon, setAnon] = useState(false);
  const [category, setCategory] = useState<string>("General");
  const send = useMutation({
    mutationFn: async () => {
      if (!landlordId) throw new Error("You're not linked to a dorm");
      if (!msg.trim()) throw new Error("Write a short message");
      const { error } = await supabase.from("feedback").insert({ landlord_id: landlordId, rating, message: msg.trim(), anonymous: anon, category });
      if (error) throw error;
    },
    onSuccess: () => { setMsg(""); setAnon(false); setRating(5); setCategory("General"); qc.invalidateQueries({ queryKey: ["feedback_wall"] }); toast.success("Thanks for your feedback!"); },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <form onSubmit={(e) => { e.preventDefault(); send.mutate(); }} className="space-y-3 rounded-xl border border-border bg-muted/30 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2"><Label>Your rating</Label><Stars value={rating} onChange={setRating} size="h-6 w-6" /></div>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger className="w-44"><SelectValue placeholder="Category" /></SelectTrigger>
          <SelectContent>
            {FEEDBACK_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <Textarea value={msg} onChange={(e) => setMsg(e.target.value)} maxLength={2000} placeholder="Share your experience with the dorm…" rows={3} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-sm text-muted-foreground"><Switch checked={anon} onCheckedChange={setAnon} /> Post anonymously</label>
        <Button type="submit" disabled={send.isPending}>Submit feedback</Button>
      </div>
    </form>
  );
}
