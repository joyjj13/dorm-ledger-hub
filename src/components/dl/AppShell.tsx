import { useState, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { LogOut, Menu, type LucideIcon } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Brand } from "./Brand";
import { cn } from "@/lib/utils";

export type NavItem = { id: string; label: string; icon: LucideIcon; badge?: number | undefined };

export function AppShell(props: {
  nav: { title: string; items: NavItem[] }[];
  userName: string;
  roleLabel: string;
  avatarIcon: LucideIcon;
  title: string;
  subtitle: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(props.nav[0]?.items[0]?.id);
  const navigate = useNavigate();
  const qc = useQueryClient();

  const go = (id: string) => {
    setActive(id);
    setOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const signOut = async () => {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };
  const Avatar = props.avatarIcon;

  const sidebar = (
    <div className="flex h-full flex-col justify-between p-5">
      <div>
        <div className="border-b border-sidebar-border pb-5"><Brand /></div>
        {props.nav.map((g) => (
          <div key={g.title}>
            <div className="mx-2 mb-2 mt-5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{g.title}</div>
            <nav className="flex flex-col gap-1">
              {g.items.map(({ id, label, icon: Icon, badge }) => (
                <button
                  key={id}
                  onClick={() => go(id)}
                  className={cn(
                    "flex items-center gap-3 rounded-lg border-l-[3px] px-3 py-2.5 text-left text-sm font-medium transition",
                    active === id
                      ? "border-primary bg-sidebar-accent text-sidebar-accent-foreground"
                      : "border-transparent text-sidebar-foreground hover:bg-sidebar-accent",
                  )}
                >
                  <Icon className="h-4 w-4" /> {label}
                  {!!badge && <span className="ml-auto rounded-full bg-warning px-2 text-[11px] font-extrabold text-primary-foreground">{badge}</span>}
                </button>
              ))}
            </nav>
          </div>
        ))}
      </div>
      <div className="flex items-center gap-3 border-t border-sidebar-border pt-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted text-primary"><Avatar className="h-5 w-5" /></div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-bold">{props.userName}</div>
          <div className="text-[11px] text-muted-foreground">{props.roleLabel}</div>
        </div>
        <Button size="icon" variant="ghost" onClick={signOut} aria-label="Sign out"><LogOut className="h-4 w-4" /></Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 overflow-y-auto border-r border-sidebar-border bg-sidebar backdrop-blur-xl lg:block">{sidebar}</aside>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-72 bg-sidebar p-0">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          {sidebar}
        </SheetContent>
      </Sheet>
      <main className="px-4 py-5 sm:px-6 lg:ml-64 lg:px-9 lg:py-8">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Button size="icon" variant="outline" className="lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu className="h-4 w-4" /></Button>
            <div>
              <h1 className="text-xl font-extrabold sm:text-2xl">{props.title}</h1>
              <p className="mt-1 text-sm text-muted-foreground">{props.subtitle}</p>
            </div>
          </div>
          {props.action}
        </header>
        <div className="space-y-6">{props.children}</div>
      </main>
    </div>
  );
}

export function Section({ id, title, icon: Icon, actions, children, className }: { id: string; title: string; icon?: LucideIcon; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section id={id} className={cn("glass scroll-mt-6 p-5 sm:p-6", className)}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-base font-bold">{Icon && <Icon className="h-4 w-4 text-primary" />}{title}</h2>
        {actions}
      </div>
      {children}
    </section>
  );
}

const tones = { primary: "text-primary", info: "text-info", warning: "text-warning", success: "text-success", destructive: "text-destructive" };
export function Kpi({ label, value, hint, icon: Icon, tone = "primary" }: { label: string; value: string; hint?: string; icon: LucideIcon; tone?: keyof typeof tones }) {
  return (
    <div className="glass p-5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</span>
        <Icon className={cn("h-5 w-5", tones[tone])} />
      </div>
      <div className="mt-3 font-display text-2xl font-extrabold">{value}</div>
      {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">{children}</div>;
}

export function Stars({ value, onChange, size = "h-4 w-4" }: { value: number; onChange?: (n: number) => void; size?: string }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" disabled={!onChange} onClick={() => onChange?.(n)} aria-label={`${n} star`}
          className={cn(n <= value ? "text-warning" : "text-muted-foreground/40", onChange && "hover:scale-110")}>
          <svg viewBox="0 0 24 24" className={size} fill="currentColor"><path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z" /></svg>
        </button>
      ))}
    </div>
  );
}
