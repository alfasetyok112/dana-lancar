import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useWalletAuth } from "@/hooks/useWalletAuth";
import { adminDashboard } from "@/lib/aidtrace.functions";
import { StatCard } from "@/components/StatCard";
import { StatusBadge } from "@/components/StatusBadge";
import { rupiah, shortAddr, shortId } from "@/lib/solana";

export const Route = createFileRoute("/admin/")({
  head: () => ({
    meta: [
      { title: "Dashboard Admin — AidTrace" },
      { name: "description", content: "Statistik dan status konfirmasi distribusi bantuan." },
      { property: "og:title", content: "Dashboard Admin — AidTrace" },
      { property: "og:description", content: "Statistik distribusi, SELISIH, dan audit trail." },
    ],
  }),
  component: AdminDashboard,
});

function AdminDashboard() {
  const { getAuth, wallet } = useWalletAuth();
  const q = useQuery({
    queryKey: ["admin-dashboard", wallet.address],
    queryFn: async () => adminDashboard({ data: await getAuth() }),
  });
  if (q.isLoading) return <p className="text-muted-foreground">Memuat… (wallet mungkin meminta tanda tangan pesan login, gratis)</p>;
  if (q.error) return <p className="text-destructive">{q.error.message}</p>;
  if (!q.data) return null;
  const { stats, terbaru, log } = q.data;
  const chart = [
    { name: "Menunggu", v: stats.menunggu, c: "var(--warning)" },
    { name: "Diterima Utuh", v: stats.diterima_utuh, c: "var(--success)" },
    { name: "SELISIH", v: stats.selisih, c: "var(--destructive)" },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">Dashboard Admin</h1>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Total distribusi" value={stats.total} tone="primary" />
        <StatCard label="Dikonfirmasi utuh" value={stats.diterima_utuh} tone="success" />
        <StatCard label="SELISIH" value={stats.selisih} tone="destructive" />
        <StatCard label="Menunggu" value={stats.menunggu} tone="warning" />
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="rounded-2xl border bg-card p-4 shadow-soft lg:col-span-2">
          <h2 className="mb-3 font-bold">Grafik status</h2>
          <div className="h-56">
            <ResponsiveContainer>
              <BarChart data={chart}>
                <XAxis dataKey="name" fontSize={12} />
                <YAxis allowDecimals={false} fontSize={12} />
                <Tooltip />
                <Bar dataKey="v" name="Jumlah" radius={[6, 6, 0, 0]}>
                  {chart.map((c) => <Cell key={c.name} fill={c.c} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            Tercatat {rupiah(stats.totalNominal)} · Dikonfirmasi diterima {rupiah(stats.totalDiterima)}
          </p>
        </div>

        <div className="overflow-x-auto rounded-2xl border bg-card p-4 shadow-soft lg:col-span-3">
          <h2 className="mb-3 font-bold">Distribusi terbaru</h2>
          <table className="w-full text-sm">
            <thead className="text-left text-muted-foreground">
              <tr><th className="py-2">ID</th><th>Penerima</th><th>Tahap</th><th>Nominal</th><th>Status</th></tr>
            </thead>
            <tbody>
              {terbaru.map((d) => (
                <tr key={d.id} className="border-t">
                  <td className="py-2 font-mono">{shortId(d.id)}</td>
                  <td>{d.nama_dummy}</td>
                  <td>{d.tahap}</td>
                  <td>{rupiah(d.nominal)}{d.status === "selisih" && <div className="text-xs text-destructive">Diterima {rupiah(d.nominal_diterima ?? 0)}</div>}</td>
                  <td><StatusBadge status={d.status} /></td>
                </tr>
              ))}
              {terbaru.length === 0 && <tr><td colSpan={5} className="py-6 text-center text-muted-foreground">Belum ada distribusi.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-2xl border bg-card p-4 shadow-soft">
        <h2 className="mb-3 font-bold">Audit trail (log aksi)</h2>
        <ul className="divide-y text-sm">
          {log.map((l) => (
            <li key={l.id} className="flex flex-wrap justify-between gap-2 py-2">
              <span><span className="font-semibold">{l.aksi.replaceAll("_", " ")}</span> oleh <span className="font-mono">{shortAddr(l.actor_wallet)}</span></span>
              <span className="text-muted-foreground">{new Date(l.created_at).toLocaleString("id-ID")}</span>
            </li>
          ))}
          {log.length === 0 && <li className="py-4 text-muted-foreground">Belum ada aktivitas.</li>}
        </ul>
      </div>
    </div>
  );
}
