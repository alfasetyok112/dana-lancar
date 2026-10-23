import type { StatusDistribusi } from "@/types";
import { cn } from "@/lib/utils";

const MAP: Record<StatusDistribusi, { label: string; cls: string }> = {
  dicatat: { label: "Dicatat", cls: "bg-secondary text-secondary-foreground border-border" },
  disalurkan: { label: "Disalurkan", cls: "bg-primary/10 text-primary border-primary/40" },
  diterima: { label: "Diterima", cls: "bg-success/15 text-success border-success/40" },
  belum_dikonfirmasi: { label: "Belum Dikonfirmasi", cls: "bg-warning/15 text-warning-foreground border-warning/40 font-bold" },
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
  dicatat: "Dicatat",
  disalurkan: "Disalurkan",
  diterima: "Diterima",
  belum_dikonfirmasi: "Belum Dikonfirmasi",
  selisih: "SELISIH",
};
