import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useKonfirmasi } from "@/hooks/useKonfirmasi";
import { laporSchema } from "@/schemas";
import { rupiah, shortId } from "@/lib/solana";
import { useMyDistribusi } from "./penerima.index";
import { canConfirm } from "@/lib/confirmation";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";

export const Route = createFileRoute("/penerima/lapor")({
  validateSearch: (s: Record<string, unknown>) => z.object({ id: z.string().optional() }).parse(s),
  head: () => ({
    meta: [
      { title: "Lapor Selisih — AidTrace" },
      { name: "description", content: "Laporkan nominal bantuan yang tidak sesuai dengan tanda tangan wallet." },
      { property: "og:title", content: "Lapor Selisih — AidTrace" },
      { property: "og:description", content: "Catat nominal yang benar-benar diterima." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LaporSelisih,
});

function LaporSelisih() {
  const { id } = Route.useSearch();
  const q = useMyDistribusi();
  const { kirim, busy } = useKonfirmasi();
  const [nominal, setNominal] = useState("");
  const [catatan, setCatatan] = useState("");
  const [selesai, setSelesai] = useState(false);
  const [review, setReview] = useState(false);
  const d = (q.data ?? []).find((x) => x.id === id && canConfirm(x));

  if (q.isLoading) return <p className="text-muted-foreground">Memuat…</p>;
  if (selesai) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border bg-card p-6 text-center shadow-soft">
        <h1 className="text-xl font-extrabold">Laporan tercatat</h1>
        <p className="mt-2 text-muted-foreground">Status distribusi kini SELISIH dan bisa diperiksa auditor.</p>
        <Button asChild size="lg" className="mt-4"><Link to="/penerima">Kembali</Link></Button>
      </div>
    );
  }
  if (!d) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border bg-card p-6 text-center shadow-soft">
        <p>Pilih distribusi berstatus Disalurkan yang masih dalam batas konfirmasi 7 hari.</p>
        <Button asChild size="lg" className="mt-4"><Link to="/penerima">Distribusi Saya</Link></Button>
      </div>
    );
  }

  async function lapor() {
    if (!d) return;
    const parsed = laporSchema.safeParse({ nominal_diterima: Number(nominal.replace(/\D/g, "")), catatan });
    if (!parsed.success || nominal.trim() === "") { toast.error(parsed.error?.issues[0]?.message ?? "Isi nominal yang diterima"); return; }
    if (parsed.data.nominal_diterima === d.nominal) { toast.error("Nominal sama dengan tercatat. Gunakan tombol Saya Terima Utuh."); return; }
    try {
      await kirim(d, "selisih", parsed.data.nominal_diterima, parsed.data.catatan || undefined);
      setSelesai(true);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Gagal melapor");
    }
  }

  const n = Number(nominal.replace(/\D/g, ""));
  return (
    <div className="mx-auto max-w-lg space-y-4 rounded-2xl border bg-card p-6 shadow-soft">
      <h1 className="text-xl font-extrabold">Lapor Selisih</h1>
      <div className="rounded-xl bg-secondary p-4">
        <p className="text-sm text-muted-foreground">{d.tahap} · ID {shortId(d.id)} · Devnet</p>
        <p className="text-lg">Tercatat: <span className="font-extrabold">{rupiah(d.nominal)}</span></p>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="n">Nominal yang benar-benar diterima (Rp)</Label>
        <Input id="n" inputMode="numeric" className="h-12 text-lg" value={nominal} onChange={(e) => setNominal(e.target.value)} placeholder="mis. 500000" />
        {nominal && <p className="text-sm font-semibold text-destructive">Selisih: {rupiah(d.nominal - n)}</p>}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="c">Catatan singkat (jangan tulis data pribadi)</Label>
        <Textarea id="c" maxLength={280} value={catatan} onChange={(e) => setCatatan(e.target.value)} placeholder="mis. Dipotong untuk biaya administrasi" />
      </div>
      <Button size="lg" variant="destructive" className="h-14 w-full text-base font-bold" disabled={busy} onClick={() => {
        const parsed = laporSchema.safeParse({ nominal_diterima: n, catatan });
        if (!nominal.trim() || !parsed.success || n === d.nominal) { toast.error("Isi nominal yang berbeda dari nominal tercatat"); return; }
        setReview(true);
      }}>
        {busy ? "Menunggu tanda tangan…" : "Tanda Tangani Laporan"}
      </Button>
      <Dialog open={review} onOpenChange={(o) => { if (!busy) setReview(o); }}>
        <DialogContent><DialogHeader><DialogTitle>Konfirmasi laporan selisih</DialogTitle><DialogDescription>Nominal Tidak Sesuai</DialogDescription></DialogHeader>
          <dl className="grid grid-cols-2 gap-3"><dt>Tercatat</dt><dd className="font-bold">{rupiah(d.nominal)}</dd><dt>Dilaporkan</dt><dd className="font-bold text-destructive">{rupiah(n)}</dd><dt>Tahap</dt><dd>{d.tahap}</dd><dt>Jaringan</dt><dd>Solana Devnet</dd></dl>
          <DialogFooter><Button variant="destructive" size="lg" disabled={busy} onClick={lapor}>{busy ? "Menunggu tanda tangan…" : "Tanda Tangani Laporan"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
