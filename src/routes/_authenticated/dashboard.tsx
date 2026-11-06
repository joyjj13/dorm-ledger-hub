import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { StudentApp } from "@/components/dl/StudentApp";
import { LandlordApp } from "@/components/dl/LandlordApp";

export const Route = createFileRoute("/_authenticated/dashboard")({
  validateSearch: z.object({ tab: z.string().optional() }),
  head: () => ({
    meta: [
      { title: "Dashboard — DormLedge" },
      { name: "description", content: "Your DormLedge dashboard." },
      { property: "og:title", content: "Dashboard — DormLedge" },
      { property: "og:description", content: "Your DormLedge dashboard." },
    ],
  }),
  component: Dashboard,
});

export function useMe() {
  const { user } = Route.useRouteContext();
  return useQuery({
    queryKey: ["me", user.id],
    queryFn: async () => {
      const [{ data: profile, error }, { data: roleRow }] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", user.id).single(),
        supabase.from("user_roles").select("role").eq("user_id", user.id).maybeSingle(),
      ]);
      if (error) throw error;
      return { profile, role: roleRow?.role ?? "student" };
    },
  });
}

function Dashboard() {
  const { data, isLoading, error } = useMe();
  if (isLoading) return <div className="flex min-h-screen items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;
  if (error || !data) return <div className="p-10 text-center text-destructive">Could not load your account.</div>;
  return data.role === "landlord" ? <LandlordApp profile={data.profile} /> : <StudentApp profile={data.profile} />;
}
