import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useWalletAuth } from "@/hooks/useWalletAuth";
import { adminCreateDistribusi, adminListPenerima, adminDashboard, adminMarkDisalurkan } from "@/lib/aidtrace.functions";
import { StatusBadge } from "@/components/StatusBadge";
import { distribusiSchema, TAHAP } from "@/schemas";
import { rupiah, shortId } from "@/lib/solana";

export const Route = createFileRoute("/admin/distribusi")({
  head: () => ({
    meta: [
      { title: "Catat Distribusi — AidTrace" },
      { name: "description", content: "Catat nominal dan tahap penyaluran bantuan dengan hash bersalt." },
      { property: "og:title", content: "Catat Distribusi — AidTrace" },
      { property: "og:description", content: "Pencatatan distribusi bantuan per tahap." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CatatDistribusi,
});

function CatatDistribusi() {
  const { getAuth, wallet } = useWalletAuth();
  const qc = useQueryClient();
  const [penerimaId, setPenerimaId] = useState("");
  const [nominal, setNominal] = useState("");
  const [tahap, setTahap] = useState<string>(TAHAP[0]);
  const [saving, setSaving] = useState(false);
  const [marking, setMarking] = useState<string | null>(null);
  const markFn = useServerFn(adminMarkDisalurkan);
  const createFn = useServerFn(adminCreateDistribusi);
  const distributions = useQuery({ queryKey: ["admin-dashboard", wallet.address], queryFn: async () => adminDashboard({ data: await getAuth() }) });
  async function tandai(id: string) {
    setMarking(id);
    try {
      await markFn({ data: { auth: await getAuth(), id } });
      await Promise.all([qc.invalidateQueries({ queryKey: ["admin-dashboard"] }), qc.invalidateQueries({ queryKey: ["audit"] }), qc.invalidateQueries({ queryKey: ["my-distribusi"] })]);
      toast.success("Distribusi ditandai sudah disalurkan");
    } catch (e) { toast.error(e instanceof Error ? e.message : "Gagal menandai distribusi"); }
    finally { setMarking(null); }
  }
  const [hasil, setHasil] = useState<{ id: string; hash: string } | null>(null);
  const list = useQuery({
    queryKey: ["penerima", wallet.address],
    queryFn: async () => adminListPenerima({ data: await getAuth() }),
  });

  async function simpan() {
    const parsed = distribusiSchema.safeParse({ penerima_id: penerimaId, nominal: Number(nominal.replace(/\D/g, "")), tahap });
    if (!parsed.success) { toast.error(parsed.error.issues[0]?.message ?? "Data tidak valid"); return; }
    setSaving(true);
    try {
      const r = await createFn({ data: { auth: await getAuth(), distribusi: parsed.data } });
      setHasil(r);
      setNominal("");
      toast.success("Distribusi tercatat");
      await qc.invalidateQueries({ queryKey: ["admin-dashboard"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Gagal menyimpan");
    } finally {
      setSaving(false);
    }
  }

  const nominalNum = Number(nominal.replace(/\D/g, ""));
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-xl font-extrabold">Catat Distribusi</h1>
      <div className="space-y-1.5">
        <Label>Penerima (UUID)</Label>
        <Select value={penerimaId} onValueChange={setPenerimaId}>
          <SelectTrigger className="h-12"><SelectValue placeholder="Pilih penerima" /></SelectTrigger>
          <SelectContent>
            {(list.data ?? []).map((p) => (
              <SelectItem key={p.id} value={p.id}>
                <span className="font-mono">{shortId(p.id)}</span> · {p.nama_dummy}{p.status_verifikasi === "belum" ? " (belum verifikasi)" : ""}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="nominal">Nominal (Rupiah)</Label>
        <Input id="nominal" inputMode="numeric" className="h-12 text-lg" placeholder="mis. 750000" value={nominal} onChange={(e) => setNominal(e.target.value)} />
        {nominalNum > 0 && <p className="text-sm text-muted-foreground">{rupiah(nominalNum)}</p>}
      </div>
      <div className="space-y-1.5">
        <Label>Tahap</Label>
        <Select value={tahap} onValueChange={setTahap}>
          <SelectTrigger className="h-12"><SelectValue /></SelectTrigger>
          <SelectContent>{TAHAP.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <Button size="lg" className="h-12 w-full font-bold" disabled={saving} onClick={simpan}>{saving ? "Menyimpan…" : "Simpan Distribusi"}</Button>
      {hasil && (
        <div className="rounded-xl bg-accent p-4 text-sm text-accent-foreground">
          <p className="font-bold">Tersimpan sebagai Dicatat. Belum ditandai disalurkan.</p>
          <p className="mt-1 break-all font-mono">ID: {hasil.id}</p>
          <p className="break-all font-mono">Hash: {hasil.hash}</p>
        </div>
      )}
      <section className="space-y-3 border-t pt-5">
        <h2 className="font-bold">Distribusi tercatat</h2>
        {distributions.error && <p className="text-destructive">{distributions.error.message}</p>}
        {(distributions.data?.terbaru ?? []).map((d) => <div key={d.id} className="flex flex-wrap items-center justify-between gap-3 border-b py-3">
          <div><p className="font-semibold">{d.nama_dummy} · {d.tahap}</p><p className="text-sm">{rupiah(d.nominal)} · <span className="font-mono">{shortId(d.id)}</span></p><StatusBadge status={d.status} />{d.is_dummy && <p className="text-xs text-muted-foreground">DATA DUMMY · Simulasi</p>}</div>
          {d.status === "dicatat" && <Button size="lg" disabled={marking !== null} onClick={() => tandai(d.id)}>{marking === d.id ? "Menyimpan…" : "Tandai Sudah Disalurkan"}</Button>}
        </div>)}
      </section>
    </div>
  );
}
