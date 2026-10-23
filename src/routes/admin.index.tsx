import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Anchor as AnchorIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useWalletAuth } from "@/hooks/useWalletAuth";
import { adminAnchorPreview, adminDashboard, adminSimpanAnchor, adminPercepatWaktu } from "@/lib/aidtrace.functions";
import { StatCard } from "@/components/StatCard";
import { StatusBadge } from "@/components/StatusBadge";
import { anchorMemo, explorerTx, rupiah, shortAddr, shortId } from "@/lib/solana";

export const Route = createFileRoute("/admin/")({
  head: () => ({
    meta: [
      { title: "Dashboard Admin — AidTrace" },
      { name: "description", content: "Statistik dan status konfirmasi distribusi bantuan." },
      { property: "og:title", content: "Dashboard Admin — AidTrace" },
      { property: "og:description", content: "Statistik distribusi, SELISIH, dan audit trail." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AdminDashboard,
});

function AdminDashboard() {
  const { getAuth, wallet } = useWalletAuth();
  const qc = useQueryClient();
  const accelerateFn = useServerFn(adminPercepatWaktu);
  const [accelerating, setAccelerating] = useState(false);
  async function percepat() {
    setAccelerating(true);
    try {
      const r = await accelerateFn({ data: await getAuth() });
      toast.success(`Waktu demo maju 7 hari: ${r.jumlah} distribusi belum dikonfirmasi`);
      await Promise.all([qc.invalidateQueries({ queryKey: ["admin-dashboard"] }), qc.invalidateQueries({ queryKey: ["audit"] }), qc.invalidateQueries({ queryKey: ["my-distribusi"] })]);
    } catch (e) { toast.error(e instanceof Error ? e.message : "Gagal mempercepat waktu"); }
    finally { setAccelerating(false); }
  }
  const [anchoring, setAnchoring] = useState(false);
  const [anchorTx, setAnchorTx] = useState<string | null>(null);

  async function anchorHariIni() {
    setAnchoring(true);
    try {
      const auth = await getAuth();
      const tanggal = new Date().toISOString().slice(0, 10);
      const a = await adminAnchorPreview({ data: { auth, tanggal } });
      const sig = await wallet.sendMemo(anchorMemo(a));
      await adminSimpanAnchor({ data: { auth, tanggal, tx_signature: sig } });
      setAnchorTx(sig);
      toast.success(`Anchor ${tanggal} tercatat (${a.jumlah} record)`);
      await qc.invalidateQueries({ queryKey: ["admin-dashboard"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Gagal anchor");
    } finally {
      setAnchoring(false);
    }
  }
  const q = useQuery({
    queryKey: ["admin-dashboard", wallet.address],
    queryFn: async () => adminDashboard({ data: await getAuth() }),
  });
  if (q.isLoading) return <p className="text-muted-foreground">Memuat… (wallet mungkin meminta tanda tangan pesan login, gratis)</p>;
  if (q.error) return <p className="text-destructive">{q.error.message}</p>;
  if (!q.data) return null;
  const { stats, terbaru, log } = q.data;
  const chart = [
    { name: "Dicatat", v: stats.dicatat, c: "var(--muted-foreground)" },
    { name: "Disalurkan", v: stats.disalurkan, c: "var(--primary)" },
    { name: "Belum Dikonfirmasi", v: stats.belum_dikonfirmasi, c: "var(--warning)" },
    { name: "Diterima Utuh", v: stats.diterima, c: "var(--success)" },
    { name: "SELISIH", v: stats.selisih, c: "var(--destructive)" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">Dashboard Admin</h1>
        <div className="flex flex-col items-end gap-1">
          <Button size="lg" variant="outline" disabled={accelerating} onClick={percepat}>{accelerating ? "Mempercepat…" : "Percepat Waktu"}</Button>
          <p className="text-xs text-muted-foreground">Demo +7 hari · DATA DUMMY saja</p>
          <Button size="lg" className="h-12 font-bold" disabled={anchoring} onClick={anchorHariIni}>
            <AnchorIcon className="h-5 w-5" /> {anchoring ? "Mengirim…" : "Anchor Hash Hari Ini"}
          </Button>
          {anchorTx && <a className="text-sm font-semibold text-primary underline" href={explorerTx(anchorTx)} target="_blank" rel="noreferrer">Lihat anchor di Explorer</a>}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatCard label="Dicatat" value={stats.dicatat} tone="primary" />
        <StatCard label="Belum Dikonfirmasi" value={stats.belum_dikonfirmasi} tone="warning" />
        <StatCard label="Total distribusi" value={stats.total} tone="primary" />
        <StatCard label="Dikonfirmasi utuh" value={stats.diterima} tone="success" />
        <StatCard label="SELISIH" value={stats.selisih} tone="destructive" />
        <StatCard label="Disalurkan" value={stats.disalurkan} tone="warning" />
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="rounded-2xl border bg-card p-4 shadow-soft lg:col-span-2">
          <h2 className="mb-3 font-bold">Grafik status</h2>
          <div className="h-56">
            <ResponsiveContainer>
              <BarChart data={chart}>
                <XAxis dataKey="name" fontSize={11} interval={0} angle={-25} textAnchor="end" height={65} />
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
                  <td>{rupiah(d.nominal)}{d.status === "selisih" && <div className="text-xs text-destructive">Diterima {rupiah(d.nominal_dilaporkan ?? 0)}</div>}</td>
                  <td><StatusBadge status={d.status} />{d.is_dummy && <div className="text-xs text-muted-foreground">DATA DUMMY · Simulasi</div>}</td>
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
