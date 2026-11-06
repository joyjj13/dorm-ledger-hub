import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { GraduationCap, Briefcase, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Brand } from "@/components/dl/Brand";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — DormLedge" },
      { name: "description", content: "Sign in or create your DormLedge student or landlord account." },
      { property: "og:title", content: "Sign in — DormLedge" },
      { property: "og:description", content: "Sign in or create your DormLedge student or landlord account." },
    ],
  }),
  component: AuthPage,
});

type Mode = "signin" | "signup" | "forgot";
type Dorm = { id: string; dorm_name: string; landlord_name: string };

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("signin");
  const [role, setRole] = useState<"student" | "landlord">("student");
  const [busy, setBusy] = useState(false);
  const [dorms, setDorms] = useState<Dorm[]>([]);
  const [f, setF] = useState({ email: "", password: "", fullName: "", dormName: "", landlordId: "", room: "" });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => data.user && navigate({ to: "/dashboard", replace: true }));
  }, [navigate]);

  useEffect(() => {
    if (mode === "signup") supabase.rpc("list_dorms").then(({ data }) => setDorms((data as Dorm[]) ?? []));
  }, [mode]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email: f.email, password: f.password });
        if (error) throw error;
        navigate({ to: "/dashboard", replace: true });
      } else if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(f.email, { redirectTo: `${window.location.origin}/reset-password` });
        if (error) throw error;
        toast.success("Check your email for a password reset link.");
        setMode("signin");
      } else {
        if (!f.fullName.trim()) throw new Error("Please enter your full name");
        if (f.password.length < 8) throw new Error("Password must be at least 8 characters");
        if (role === "landlord" && !f.dormName.trim()) throw new Error("Please enter your dorm name");
        if (role === "student" && !f.landlordId) throw new Error("Please select your dorm");
        if (role === "student" && !f.room.trim()) throw new Error("Please enter your room number");
        const { data, error } = await supabase.auth.signUp({
          email: f.email,
          password: f.password,
          options: {
            emailRedirectTo: window.location.origin + "/dashboard",
            data: {
              role,
              full_name: f.fullName.trim(),
              ...(role === "landlord" ? { dorm_name: f.dormName.trim() } : { landlord_id: f.landlordId, room_number: f.room.trim() }),
            },
          },
        });
        if (error) throw error;
        if (data.user && data.user.identities?.length === 0) throw new Error("An account with this email already exists. Please sign in.");
        if (data.session) navigate({ to: "/dashboard", replace: true });
        else {
          toast.success("Account created! Check your email to confirm, then sign in.");
          setMode("signin");
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Something went wrong";
      toast.error(/already registered/i.test(msg) ? "An account with this email already exists. Please sign in." : msg);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="glass w-full max-w-md p-7 sm:p-8">
        <Link to="/"><Brand /></Link>
        <h1 className="mt-7 text-2xl font-bold">
          {mode === "signin" ? "Welcome back" : mode === "signup" ? "Create your account" : "Reset your password"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {mode === "signin" ? "Sign in to your dashboard." : mode === "signup" ? "Choose your role to get started." : "We'll email you a secure reset link."}
        </p>

        <form onSubmit={submit} className="mt-6 space-y-4">
          {mode === "signup" && (
            <>
              <div className="grid grid-cols-2 gap-2">
                {([["student", GraduationCap, "Student"], ["landlord", Briefcase, "Landlord"]] as const).map(([r, Icon, label]) => (
                  <button
                    type="button"
                    key={r}
                    onClick={() => setRole(r)}
                    className={cn(
                      "flex items-center justify-center gap-2 rounded-lg border px-3 py-3 text-sm font-semibold transition",
                      role === r ? "border-primary bg-primary/15 text-foreground" : "border-border text-muted-foreground hover:bg-muted",
                    )}
                  >
                    <Icon className="h-4 w-4" /> {label}
                  </button>
                ))}
              </div>
              <Field label="Full name"><Input value={f.fullName} onChange={set("fullName")} required maxLength={80} /></Field>
              {role === "landlord" ? (
                <Field label="Dorm name"><Input value={f.dormName} onChange={set("dormName")} required maxLength={100} placeholder="e.g. Sunrise Dormitory" /></Field>
              ) : (
                <>
                  <Field label="Your dorm">
                    <Select value={f.landlordId} onValueChange={(v) => setF({ ...f, landlordId: v })}>
                      <SelectTrigger><SelectValue placeholder={dorms.length ? "Select your dorm" : "No dorms registered yet"} /></SelectTrigger>
                      <SelectContent>
                        {dorms.map((d) => (
                          <SelectItem key={d.id} value={d.id}>{d.dorm_name} — {d.landlord_name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field label="Room number"><Input value={f.room} onChange={set("room")} required maxLength={20} placeholder="e.g. 204-B" /></Field>
                </>
              )}
            </>
          )}
          <Field label="Email"><Input type="email" value={f.email} onChange={set("email")} required autoComplete="email" /></Field>
          {mode !== "forgot" && (
            <Field label="Password">
              <Input type="password" value={f.password} onChange={set("password")} required minLength={mode === "signup" ? 8 : 1}
                autoComplete={mode === "signup" ? "new-password" : "current-password"} />
            </Field>
          )}
          {mode === "signin" && (
            <button type="button" onClick={() => setMode("forgot")} className="text-xs font-medium text-primary hover:underline">
              Forgot password?
            </button>
          )}
          <Button type="submit" className="w-full" size="lg" disabled={busy}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {mode === "signin" ? "Sign in" : mode === "signup" ? "Create account" : "Send reset link"}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          {mode === "signin" ? "New to DormLedge? " : "Already have an account? "}
          <button className="font-semibold text-primary hover:underline" onClick={() => setMode(mode === "signin" ? "signup" : "signin")}>
            {mode === "signin" ? "Create an account" : "Sign in"}
          </button>
        </p>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-semibold text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}
