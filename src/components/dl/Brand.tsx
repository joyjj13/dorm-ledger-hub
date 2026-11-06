import { Building2 } from "lucide-react";

export function Brand({ subtitle = "Allowance & Dorm Portal" }: { subtitle?: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand text-primary-foreground shadow-glow">
        <Building2 className="h-5 w-5" />
      </div>
      <div>
        <div className="font-display text-xl font-extrabold text-brand">DormLedge</div>
        <div className="text-[11px] font-semibold uppercase tracking-wider text-info">{subtitle}</div>
      </div>
    </div>
  );
}
