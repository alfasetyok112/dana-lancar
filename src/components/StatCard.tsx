import { cn } from "@/lib/utils";

const TONE = {
  primary: "border-l-primary text-primary",
  success: "border-l-success text-success",
  destructive: "border-l-destructive text-destructive",
  warning: "border-l-warning text-warning-foreground",
} as const;

export function StatCard({ label, value, tone }: { label: string; value: string | number; tone: keyof typeof TONE }) {
  return (
    <div className={cn("rounded-2xl border border-l-4 bg-card p-4 shadow-soft", TONE[tone])}>
      <p className="text-sm font-semibold text-muted-foreground">{label}</p>
      <p className="mt-1 text-3xl font-extrabold">{value}</p>
    </div>
  );
}
