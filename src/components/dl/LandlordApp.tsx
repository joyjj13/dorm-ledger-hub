import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  LayoutDashboard, Briefcase, Wallet, AlertCircle, Percent, TrendingUp, TrendingDown, BarChart3, Users, Receipt,
  Megaphone, Contact, MessageSquareHeart, Trash2, CheckCircle2, Undo2, LogOut as MoveOut, UserX, Plus,
} from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from "recharts";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AppShell, Empty, Kpi, Section } from "./AppShell";
import { FeedbackWall, useFeedbackWall } from "./FeedbackWall";
import { StatusPill } from "./StudentApp";
import { landlordAnalytics, monthLabel, peso, todayISO } from "@/lib/dormledge";
import { deleteMovedOutStudent } from "@/lib/students.functions";

const tooltipStyle = { background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 10, color: "var(--foreground)" };
const TAGS = ["General", "Maintenance", "Payment", "Rules", "Urgent", "Event"];

export function LandlordApp({ profile }: { profile: Tables<"profiles"> }) {
  const qc = useQueryClient();
  const [filter, setFilter] = useState<"all" | "paid" | "unpaid">("all");

  const students = useQuery({
    queryKey: ["students"],
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("id,full_name,email,room_number,moved_out,created_at").eq("landlord_id", profile.id).order("room_number");
      if (error) throw error;
      return data;
    },
  });
  const bills = useQuery({
    queryKey: ["bills"],
    queryFn: async () => {
      const { data, error } = await supabase.from("bills").select("*").eq("landlord_id", profile.id).order("due_date", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const announcements = useQuery({
    queryKey: ["announcements"],
    queryFn: async () => (await supabase.from("announcements").select("*").eq("landlord_id", profile.id).order("created_at", { ascending: false })).data ?? [],
  });
  const feedback = useFeedbackWall();

  const a = useMemo(() => landlordAnalytics(bills.data ?? []), [bills.data]);
  const studentName = (id: string) => {
    const s = students.data?.find((x) => x.id === id);
    return s ? `${s.full_name} · Rm ${s.room_number ?? "—"}` : "Former student";
  };
  const shownBills = (bills.data ?? []).filter((b) => filter === "all" || (filter === "paid") === b.paid);
  const active = (students.data ?? []).filter((s) => !s.moved_out);

  const togglePaid = useMutation({
    mutationFn: async (b: { id: string; paid: boolean }) => {
      const { error } = await supabase.from("bills").update({ paid: !b.paid, paid_at: !b.paid ? new Date().toISOString() : null }).eq("id", b.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["bills"] }),
    onError: (e: Error) => toast.error(e.message),
  });
  const delBill = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("bills").delete().eq("id", id); if (error) throw error; },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["bills"] }); toast.success("Bill deleted"); },
  });
  const moveOut = useMutation({
    mutationFn: async (s: { id: string; moved_out: boolean }) => {
      const { error } = await supabase.rpc("set_student_moved_out", { _student: s.id, _moved: !s.moved_out });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["students"] }),
    onError: (e: Error) => toast.error(e.message),
  });
  const deleteFn = useServerFn(deleteMovedOutStudent);
  const delStudent = useMutation({
    mutationFn: async (id: string) => deleteFn({ data: { studentId: id } }),
    onSuccess: () => { qc.invalidateQueries(); toast.success("Student account deleted"); },
    onError: (e: Error) => toast.error(e.message),
  });
  const delAnn = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("announcements").delete().eq("id", id); if (error) throw error; },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["announcements"] }),
  });

  return (
    <AppShell
      nav={[
        { title: "OVERVIEW", items: [
          { id: "l-dashboard", label: "Dashboard", icon: LayoutDashboard },
          { id: "l-analytics", label: "Monthly Analytics", icon: BarChart3 },
        ] },
        { title: "MANAGE", items: [
          { id: "l-add-bill", label: "Add Bill", icon: Plus },
          { id: "l-bills", label: "Tenant Bills", icon: Receipt, badge: a.unpaidCount },
          { id: "l-students", label: "Students", icon: Users, badge: active.length },
          { id: "l-announce", label: "Announcements", icon: Megaphone },
          { id: "l-contact", label: "Contact Info", icon: Contact },
          { id: "l-feedback", label: "Feedback", icon: MessageSquareHeart, badge: feedback.data?.length },
        ] },
      ]}
      userName={profile.full_name || profile.email}
      roleLabel={`Landlord · ${profile.dorm_name ?? ""}`}
      avatarIcon={Briefcase}
      title="Landlord Portal & Dorm Management"
      subtitle={`${profile.dorm_name} · track payments, peak months and boarder notices`}
      action={<Button className="shadow-glow" onClick={() => document.getElementById("l-announce")?.scrollIntoView({ behavior: "smooth" })}><Megaphone className="h-4 w-4" /> New notice</Button>}
    >
      <div id="l-dashboard" className="grid scroll-mt-6 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Total collected" value={peso(a.collected)} icon={Wallet} tone="success" hint={`${a.paidCount} paid bill${a.paidCount === 1 ? "" : "s"}`} />
        <Kpi label="Unpaid bills" value={peso(a.outstanding)} icon={AlertCircle} tone="destructive" hint={`${a.unpaidCount} outstanding`} />
        <Kpi label="Collection rate" value={`${a.collectionRate.toFixed(1)}%`} icon={Percent} tone="info" hint={`of ${peso(a.receivables)} billed`} />
        <Kpi label="Active boarders" value={String(active.length)} icon={Users} hint={`${(students.data?.length ?? 0) - active.length} moved out`} />
        <Kpi label="Peak bill month" value={a.peak ? monthLabel(a.peak.month) : "—"} icon={TrendingUp} tone="warning" hint={a.peak ? peso(a.peak.rent + a.peak.utilities) : "No bills yet"} />
        <Kpi label="Lowest bill month" value={a.lowest ? monthLabel(a.lowest.month) : "—"} icon={TrendingDown} tone="primary" hint={a.lowest ? peso(a.lowest.rent + a.lowest.utilities) : "No bills yet"} />
      </div>

      <Section id="l-analytics" title="Monthly rent & utilities" icon={BarChart3}>
        {a.monthly.length ? (
          <div className="h-72">
            <ResponsiveContainer>
              <BarChart data={a.monthly.map((m) => ({ ...m, label: monthLabel(m.month) }))}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="label" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} />
                <YAxis tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} />
                <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => peso(v)} cursor={{ fill: "var(--muted)" }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="rent" name="Rent" stackId="a" fill="var(--chart-2)" />
                <Bar dataKey="utilities" name="Utilities" stackId="a" fill="var(--chart-3)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : <Empty>Add bills to see monthly trends.</Empty>}
      </Section>

      <div className="grid gap-6 xl:grid-cols-2">
        <Section id="l-add-bill" title="Add rent & utility bill" icon={Plus}>
          <BillForm students={active} />
        </Section>
        <Section id="l-contact" title="Landlord contact information" icon={Contact}>
          <ContactForm landlordId={profile.id} dormName={profile.dorm_name ?? ""} />
        </Section>
      </div>

      <Section id="l-bills" title="Tenant bills" icon={Receipt}
        actions={
          <div className="flex rounded-lg border border-border p-0.5">
            {(["all", "unpaid", "paid"] as const).map((k) => (
              <button key={k} onClick={() => setFilter(k)} className={`rounded-md px-3 py-1 text-xs font-semibold capitalize ${filter === k ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>{k}</button>
            ))}
          </div>
        }>
        {shownBills.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-sm">
              <thead className="text-left text-xs uppercase text-muted-foreground"><tr className="border-b border-border"><th className="py-2.5">Student</th><th>Due</th><th>Rent</th><th>Utilities</th><th>Total</th><th>Status</th><th /></tr></thead>
              <tbody>
                {shownBills.map((b) => (
                  <tr key={b.id} className="border-b border-border/60 last:border-0">
                    <td className="py-3 font-medium">{studentName(b.student_id)}</td>
                    <td>{b.due_date}</td><td>{peso(b.rent)}</td><td>{peso(b.utilities)}</td>
                    <td className="font-semibold">{peso(Number(b.rent) + Number(b.utilities))}</td>
                    <td><StatusPill paid={b.paid} due={b.due_date} /></td>
                    <td className="whitespace-nowrap text-right">
                      <Button size="sm" variant="ghost" onClick={() => togglePaid.mutate(b)}>
                        {b.paid ? <><Undo2 className="h-4 w-4" /> Mark unpaid</> : <><CheckCircle2 className="h-4 w-4 text-success" /> Mark paid</>}
                      </Button>
                      <Button size="icon" variant="ghost" aria-label="Delete bill" onClick={() => confirm("Delete this bill?") && delBill.mutate(b.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <Empty>No bills{filter !== "all" ? ` marked ${filter}` : ""}.</Empty>}
      </Section>

      <Section id="l-students" title="Registered students" icon={Users}>
        {students.data?.length ? (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {students.data.map((s) => (
              <div key={s.id} className={`rounded-xl border border-border p-4 ${s.moved_out ? "opacity-60" : "bg-muted/40"}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate font-semibold">{s.full_name}</div>
                    <div className="truncate text-xs text-muted-foreground">{s.email}</div>
                  </div>
                  <span className="shrink-0 rounded-full bg-info/15 px-2 py-0.5 text-[11px] font-semibold text-info">Rm {s.room_number}</span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => moveOut.mutate(s)}>
                    {s.moved_out ? <><Undo2 className="h-4 w-4" /> Restore</> : <><MoveOut className="h-4 w-4" /> Mark moved out</>}
                  </Button>
                  {s.moved_out && (
                    <Button size="sm" variant="destructive" disabled={delStudent.isPending}
                      onClick={() => confirm(`Permanently delete ${s.full_name}'s account and all their data?`) && delStudent.mutate(s.id)}>
                      <UserX className="h-4 w-4" /> Delete account
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : <Empty>No students have registered under {profile.dorm_name} yet.</Empty>}
      </Section>

      <Section id="l-announce" title="Dorm announcements" icon={Megaphone}>
        <AnnouncementForm />
        <div className="mt-5 space-y-3">
          {announcements.data?.length ? announcements.data.map((n) => (
            <div key={n.id} className="rounded-xl border border-border bg-muted/40 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold">{n.title}</span>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[11px] font-semibold text-primary">{n.tag}</span>
                  <Button size="icon" variant="ghost" aria-label="Delete announcement" onClick={() => confirm("Delete this announcement?") && delAnn.mutate(n.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                </div>
              </div>
              <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{n.content}</p>
              <div className="mt-2 text-[11px] text-muted-foreground">{new Date(n.created_at).toLocaleString()}</div>
            </div>
          )) : <Empty>No announcements posted yet.</Empty>}
        </div>
      </Section>

      <Section id="l-feedback" title="Student feedback & ratings" icon={MessageSquareHeart}>
        <FeedbackWall />
      </Section>
    </AppShell>
  );
}

function BillForm({ students }: { students: { id: string; full_name: string; room_number: string | null }[] }) {
  const qc = useQueryClient();
  const [f, setF] = useState({ student: "", rent: "", utilities: "", due: todayISO() });
  const save = useMutation({
    mutationFn: async () => {
      if (!f.student) throw new Error("Select a student");
      const rent = Number(f.rent) || 0, utilities = Number(f.utilities) || 0;
      if (rent < 0 || utilities < 0 || rent + utilities <= 0) throw new Error("Enter a rent or utility amount");
      const { error } = await supabase.from("bills").insert({ student_id: f.student, rent, utilities, due_date: f.due });
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["bills"] }); setF({ ...f, rent: "", utilities: "" }); toast.success("Bill added"); },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="space-y-4">
      <div className="space-y-1.5">
        <Label>Student</Label>
        <Select value={f.student} onValueChange={(v) => setF({ ...f, student: v })}>
          <SelectTrigger><SelectValue placeholder={students.length ? "Select a student" : "No active students"} /></SelectTrigger>
          <SelectContent>{students.map((s) => <SelectItem key={s.id} value={s.id}>{s.full_name} — Room {s.room_number}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5"><Label>Rent (₱)</Label><Input type="number" min="0" step="0.01" value={f.rent} onChange={(e) => setF({ ...f, rent: e.target.value })} /></div>
        <div className="space-y-1.5"><Label>Utilities (₱)</Label><Input type="number" min="0" step="0.01" value={f.utilities} onChange={(e) => setF({ ...f, utilities: e.target.value })} /></div>
      </div>
      <div className="space-y-1.5"><Label>Due date</Label><Input type="date" value={f.due} onChange={(e) => setF({ ...f, due: e.target.value })} required /></div>
      <Button type="submit" className="w-full" disabled={save.isPending}>Add bill</Button>
    </form>
  );
}

const CONTACT_FIELDS = [
  ["landlord_name", "Landlord name"], ["dorm_location", "Dorm location"], ["phone", "Phone number"], ["gcash", "GCash number"],
  ["facebook", "Facebook profile link"], ["office_location", "Office location"], ["consultation_hours", "Consultation hours"],
] as const;
type ContactKey = (typeof CONTACT_FIELDS)[number][0];

function ContactForm({ landlordId, dormName }: { landlordId: string; dormName: string }) {
  const qc = useQueryClient();
  const contact = useQuery({
    queryKey: ["my-contact"],
    queryFn: async () => (await supabase.from("landlord_contacts").select("*").eq("landlord_id", landlordId).maybeSingle()).data,
  });
  const [dorm, setDorm] = useState(dormName);
  const [f, setF] = useState<Record<ContactKey, string>>(Object.fromEntries(CONTACT_FIELDS.map(([k]) => [k, ""])) as Record<ContactKey, string>);
  useEffect(() => {
    if (contact.data) setF(Object.fromEntries(CONTACT_FIELDS.map(([k]) => [k, contact.data?.[k] ?? ""])) as Record<ContactKey, string>);
  }, [contact.data]);
  const save = useMutation({
    mutationFn: async () => {
      if (!dorm.trim()) throw new Error("Dorm name is required");
      if (f.facebook && !/^https?:\/\//i.test(f.facebook)) throw new Error("Facebook link must start with https://");
      const { error } = await supabase.from("landlord_contacts").upsert({ landlord_id: landlordId, ...f, updated_at: new Date().toISOString() });
      if (error) throw error;
      const { error: e2 } = await supabase.from("profiles").update({ dorm_name: dorm.trim() }).eq("id", landlordId);
      if (e2) throw e2;
    },
    onSuccess: () => { qc.invalidateQueries(); toast.success("Contact info saved"); },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="grid gap-3 sm:grid-cols-2">
      <div className="space-y-1.5 sm:col-span-2"><Label>Dorm name</Label><Input value={dorm} onChange={(e) => setDorm(e.target.value)} maxLength={100} /></div>
      {CONTACT_FIELDS.map(([k, label]) => (
        <div key={k} className="space-y-1.5"><Label>{label}</Label><Input value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} maxLength={200} /></div>
      ))}
      <Button type="submit" className="sm:col-span-2" disabled={save.isPending}>Save contact info</Button>
    </form>
  );
}

function AnnouncementForm() {
  const qc = useQueryClient();
  const [f, setF] = useState({ title: "", tag: "General", content: "" });
  const post = useMutation({
    mutationFn: async () => {
      if (!f.title.trim() || !f.content.trim()) throw new Error("Add a title and message");
      const { error } = await supabase.from("announcements").insert({ title: f.title.trim(), tag: f.tag, content: f.content.trim() });
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["announcements"] }); setF({ title: "", tag: "General", content: "" }); toast.success("Announcement posted"); },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <form onSubmit={(e) => { e.preventDefault(); post.mutate(); }} className="space-y-3 rounded-xl border border-border bg-muted/30 p-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1.5 sm:col-span-2"><Label>Title</Label><Input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} maxLength={150} /></div>
        <div className="space-y-1.5"><Label>Tag</Label>
          <Select value={f.tag} onValueChange={(v) => setF({ ...f, tag: v })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>{TAGS.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-1.5"><Label>Message</Label><Textarea rows={3} value={f.content} onChange={(e) => setF({ ...f, content: e.target.value })} maxLength={3000} /></div>
      <Button type="submit" disabled={post.isPending}><Megaphone className="h-4 w-4" /> Post announcement</Button>
    </form>
  );
}
