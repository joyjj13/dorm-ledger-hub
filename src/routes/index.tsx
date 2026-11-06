import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { Wallet, Receipt, Megaphone, MessageSquareHeart, ArrowRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Brand } from "@/components/dl/Brand";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "DormLedge — Student allowance & dorm management" },
      { name: "description", content: "One shared place for students to track allowances and for landlords to manage bills, notices and feedback." },
      { property: "og:title", content: "DormLedge — Student allowance & dorm management" },
      { property: "og:description", content: "Students track allowances. Landlords manage bills, notices and feedback. One shared ledger." },
    ],
  }),
  component: Landing,
});

const features = [
  { icon: Wallet, title: "Allowance tracking", text: "Budgets, daily spending rate and month-end forecasts." },
  { icon: Receipt, title: "Rent & utility bills", text: "Landlords issue bills, set due dates and track collection." },
  { icon: Megaphone, title: "Dorm announcements", text: "Notices reach every boarder in your dorm instantly." },
  { icon: MessageSquareHeart, title: "Feedback wall", text: "Ratings and comments — anonymously if you prefer." },
];

function Landing() {
  const navigate = useNavigate();
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => data.session && navigate({ to: "/dashboard", replace: true }));
  }, [navigate]);
  return (
    <div className="mx-auto flex min-h-screen max-w-6xl flex-col px-5 py-6">
      <header className="flex items-center justify-between">
        <Brand />
        <Button asChild variant="outline"><Link to="/auth">Sign in</Link></Button>
      </header>
      <main className="flex flex-1 flex-col justify-center py-16">
        <p className="text-sm font-semibold uppercase tracking-widest text-primary">For boarders & landlords</p>
        <h1 className="mt-4 max-w-3xl text-4xl font-extrabold leading-tight sm:text-6xl">
          Your allowance and your dorm, <span className="text-brand">on one ledger.</span>
        </h1>
        <p className="mt-5 max-w-xl text-lg text-muted-foreground">
          Students see where every peso goes. Landlords see who has paid. Everyone sees the same notices.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild size="lg" className="shadow-glow"><Link to="/auth">Get started <ArrowRight className="h-4 w-4" /></Link></Button>
        </div>
        <div className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map(({ icon: Icon, title, text }) => (
            <div key={title} className="glass p-5">
              <Icon className="h-6 w-6 text-primary" />
              <h3 className="mt-3 font-bold">{title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{text}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
