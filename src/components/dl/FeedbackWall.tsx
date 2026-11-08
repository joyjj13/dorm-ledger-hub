import { useQuery } from "@tanstack/react-query";
import { UserRound, EyeOff } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Empty, Stars } from "./AppShell";

export function useFeedbackWall() {
  return useQuery({
    queryKey: ["feedback_wall"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("feedback_wall");
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function FeedbackWall() {
  const { data = [] } = useFeedbackWall();
  if (!data.length) return <Empty>No feedback yet.</Empty>;
  const avg = data.reduce((s, f) => s + f.rating, 0) / data.length;
  return (
    <div>
      <div className="mb-4 flex items-center gap-3 text-sm text-muted-foreground">
        <Stars value={Math.round(avg)} /> <span className="font-semibold text-foreground">{avg.toFixed(1)}</span> average from {data.length} review{data.length > 1 ? "s" : ""}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {data.map((f) => (
          <div key={f.id} className="rounded-xl border border-border bg-muted/40 p-4">
            <div className="flex items-center justify-between gap-2">
              <Stars value={f.rating} />
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">{f.category}</span>
              <span className="text-[11px] text-muted-foreground">{new Date(f.created_at).toLocaleDateString()}</span>
            </div>
            <p className="mt-3 whitespace-pre-wrap text-sm">{f.message}</p>
            <div className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
              {f.anonymous ? <><EyeOff className="h-3.5 w-3.5" /> Anonymous boarder</> : <><UserRound className="h-3.5 w-3.5" /> {f.author_name}{f.room_number ? ` · Room ${f.room_number}` : ""}</>}
              {f.is_mine && <span className="ml-auto rounded bg-primary/15 px-1.5 py-0.5 text-[10px] font-semibold text-primary">You</span>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
