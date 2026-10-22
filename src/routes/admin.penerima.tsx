import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useWalletAuth } from "@/hooks/useWalletAuth";
import { adminListPenerima, adminSavePenerima } from "@/lib/aidtrace.functions";
import { penerimaSchema, type PenerimaInput } from "@/schemas";
import { shortAddr, shortId } from "@/lib/solana";

export const Route = createFileRoute("/admin/penerima")({
  head: () => ({
    meta: [
      { title: "Kelola Penerima — AidTrace" },
      { name: "description", content: "Tambah dan ubah penerima dummy dengan UUID dan wallet." },
      { property: "og:title", content: "Kelola Penerima — AidTrace" },
      { property: "og:description", content: "Data penerima dummy tanpa NIK." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: KelolaPenerima,
});

const EMPTY: PenerimaInput = { nama_dummy: "", wallet_address: "", status_verifikasi: "belum" };

function KelolaPenerima() {
  const { getAuth, wallet } = useWalletAuth();
  const qc = useQueryClient();
  const [form, setForm] = useState<PenerimaInput>(EMPTY);
  const [saving, setSaving] = useState(false);
  const list = useQuery({
    queryKey: ["penerima", wallet.address],
    queryFn: async () => adminListPenerima({ data: await getAuth() }),
  });

  async function simpan() {
    const parsed = penerimaSchema.safeParse(form);
    if (!parsed.success) { toast.error(parsed.error.issues[0]?.message ?? "Data tidak valid"); return; }
    setSaving(true);
    try {
      await adminSavePenerima({ data: { auth: await getAuth(), penerima: parsed.data } });
      toast.success(form.id ? "Penerima diperbarui" : "Penerima ditambahkan");
      setForm(EMPTY);
      await qc.invalidateQueries({ queryKey: ["penerima"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Gagal menyimpan");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <div className="space-y-4 rounded-2xl border bg-card p-5 shadow-soft lg:col-span-2">
        <h1 className="text-xl font-extrabold">{form.id ? "Ubah penerima" : "Tambah penerima dummy"}</h1>
        <p className="text-sm text-muted-foreground">ID dibuat otomatis (UUID). Jangan masukkan NIK atau data asli.</p>
        {form.id && <p className="font-mono text-xs">UUID: {form.id}</p>}
        <div className="space-y-1.5">
          <Label htmlFor="nama">Nama dummy</Label>
          <Input id="nama" className="h-12" placeholder="mis. Siswa A-01" value={form.nama_dummy} onChange={(e) => setForm({ ...form, nama_dummy: e.target.value })} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="wallet">Alamat wallet (devnet)</Label>
          <Input id="wallet" className="h-12 font-mono" placeholder="Alamat publik Solana" value={form.wallet_address} onChange={(e) => setForm({ ...form, wallet_address: e.target.value })} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="alamat">Alamat dummy (rahasia, tidak on-chain)</Label>
          <Input id="alamat" className="h-12" placeholder="mis. Jl. Contoh No. 1" value={form.alamat_dummy ?? ""} onChange={(e) => setForm({ ...form, alamat_dummy: e.target.value })} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="hp">No. HP dummy (rahasia, tidak on-chain)</Label>
          <Input id="hp" className="h-12" inputMode="tel" placeholder="mis. 0800-0000-0000" value={form.no_hp_dummy ?? ""} onChange={(e) => setForm({ ...form, no_hp_dummy: e.target.value })} />
        </div>
        <div className="space-y-1.5">
          <Label>Status verifikasi</Label>
          <Select value={form.status_verifikasi} onValueChange={(v) => setForm({ ...form, status_verifikasi: v === "terverifikasi" ? "terverifikasi" : "belum" })}>
            <SelectTrigger className="h-12"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="belum">Belum diverifikasi</SelectItem>
              <SelectItem value="terverifikasi">Terverifikasi</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex gap-2">
          <Button size="lg" className="h-12 flex-1 font-bold" disabled={saving} onClick={simpan}>{saving ? "Menyimpan…" : "Simpan"}</Button>
          {form.id && <Button size="lg" variant="outline" className="h-12" onClick={() => setForm(EMPTY)}>Batal</Button>}
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border bg-card p-5 shadow-soft lg:col-span-3">
        <h2 className="mb-3 font-bold">Daftar penerima</h2>
        {list.error && <p className="text-destructive">{list.error.message}</p>}
        <table className="w-full text-sm">
          <thead className="text-left text-muted-foreground"><tr><th className="py-2">UUID</th><th>Nama</th><th>Wallet</th><th>Status</th><th /></tr></thead>
          <tbody>
            {(list.data ?? []).map((p) => (
              <tr key={p.id} className="border-t">
                <td className="py-2 font-mono">{shortId(p.id)}</td>
                <td>{p.nama_dummy}</td>
                <td className="font-mono">{shortAddr(p.wallet_address)}</td>
                <td>{p.status_verifikasi === "terverifikasi" ? <span className="font-semibold text-success">Terverifikasi</span> : <span className="text-muted-foreground">Belum</span>}</td>
                <td><Button size="sm" variant="ghost" onClick={() => setForm({ id: p.id, nama_dummy: p.nama_dummy, wallet_address: p.wallet_address, alamat_dummy: p.alamat_dummy ?? "", no_hp_dummy: p.no_hp_dummy ?? "", status_verifikasi: p.status_verifikasi })}>Ubah</Button></td>
              </tr>
            ))}
            {list.data?.length === 0 && <tr><td colSpan={5} className="py-6 text-center text-muted-foreground">Belum ada penerima.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
