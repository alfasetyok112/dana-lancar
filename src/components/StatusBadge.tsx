import type { StatusDistribusi } from "@/types";
import { cn } from "@/lib/utils";

const MAP: Record<StatusDistribusi, { label: string; cls: string }> = {
  menunggu: { label: "Menunggu", cls: "bg-warning/15 text-warning-foreground border-warning/40" },
  diterima_utuh: { label: "Diterima Utuh", cls: "bg-success/15 text-success border-success/40" },
  selisih: { label: "SELISIH", cls: "bg-destructive/10 text-destructive border-destructive/40 font-bold" },
};

export function StatusBadge({ status }: { status: StatusDistribusi }) {
  const m = MAP[status];
  return (
    <span className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold", m.cls)}>
      {m.label}
    </span>
  );
}

export const STATUS_LABEL: Record<StatusDistribusi, string> = {
  menunggu: "Menunggu",
  diterima_utuh: "Diterima Utuh",
  selisih: "SELISIH",
};
