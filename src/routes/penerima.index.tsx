import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useWalletAuth } from "@/hooks/useWalletAuth";
import { useKonfirmasi } from "@/hooks/useKonfirmasi";
import { myDistribusi } from "@/lib/aidtrace.functions";
import { StatusBadge } from "@/components/StatusBadge";
import { explorerTx, rupiah, shortId } from "@/lib/solana";
import type { Distribusi } from "@/types";
import { canConfirm } from "@/lib/confirmation";

export const Route = createFileRoute("/penerima/")({
  head: () => ({
    meta: [
      { title: "Distribusi Saya — AidTrace" },
      { name: "description", content: "Lihat dan konfirmasi dana bantuan yang Anda terima." },
      { property: "og:title", content: "Distribusi Saya — AidTrace" },
      { property: "og:description", content: "Konfirmasi dana bantuan dengan tanda tangan wallet." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DistribusiSaya,
});

export function useMyDistribusi() {
  const { wallet: w, getAuth } = useWalletAuth();
  return useQuery({
    queryKey: ["my-distribusi", w.address],
    queryFn: async () => myDistribusi({ data: await getAuth() }),
    enabled: !!w.address,
  });
}

function DistribusiSaya() {
  const q = useMyDistribusi();
  const navigate = useNavigate();
  const { kirim, busy } = useKonfirmasi();
  const [pilih, setPilih] = useState<Distribusi | null>(null);
  const [jenis, setJenis] = useState<"utuh" | "selisih">("utuh");

  async function konfirmasi() {
    if (!pilih) return;
    if (jenis === "selisih") {
      navigate({ to: "/penerima/lapor", search: { id: pilih.id } });
      setPilih(null);
      return;
    }
    try {
      await kirim(pilih, "utuh", pilih.nominal);
      toast.success("Terima kasih! Konfirmasi tercatat di Solana devnet.");
      setPilih(null);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Gagal konfirmasi");
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-2xl font-extrabold">Distribusi Saya</h1>
      {q.isLoading && <p className="text-muted-foreground">Memuat…</p>}
      {q.error && <p className="text-destructive">{q.error.message}</p>}
      {q.data?.length === 0 && <p className="rounded-xl border bg-card p-6 text-center text-muted-foreground">Belum ada distribusi untuk wallet ini.</p>}
      {(q.data ?? []).map((d) => (
        <div key={d.id} className="rounded-2xl border bg-card p-5 shadow-soft">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-muted-foreground">{d.tahap} · ID {shortId(d.id)}</p>
              <p className="text-3xl font-extrabold">{rupiah(d.nominal)}</p>
              {d.status === "selisih" && (
                <p className="font-semibold text-destructive">Anda melaporkan menerima {rupiah(d.nominal_dilaporkan ?? 0)}</p>
              )}
            </div>
            <StatusBadge status={d.status} />
          </div>
          {d.status === "disalurkan" && <p className="mt-3 rounded-md border border-warning/40 bg-warning/15 p-3 font-bold text-warning-foreground">Menunggu konfirmasi Anda</p>}
          {d.status === "belum_dikonfirmasi" && <p className="mt-3 font-semibold text-warning-foreground">Belum Dikonfirmasi · Batas 7 hari telah lewat.</p>}
          {d.is_dummy ? <p className="mt-3 text-sm text-muted-foreground">DATA DUMMY · Status simulasi, bukan bukti on-chain.</p> : canConfirm(d) ? (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Button size="lg" className="h-14 bg-success text-base font-bold text-success-foreground hover:bg-success/90" onClick={() => { setJenis("utuh"); setPilih(d); }}>
                Saya Terima Utuh
              </Button>
              <Button size="lg" variant="outline" className="h-14 border-2 border-destructive text-base font-bold text-destructive hover:bg-destructive/5"
                onClick={() => { setJenis("selisih"); setPilih(d); }}>
                Nominal Tidak Sesuai
              </Button>
            </div>
          ) : (
            d.tx_signature && (
              <a href={explorerTx(d.tx_signature)} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary underline">
                Lihat bukti di Solana Explorer <ExternalLink className="h-4 w-4" />
              </a>
            )
          )}
        </div>
      ))}
      <p className="text-sm text-muted-foreground">
        Butuh SOL devnet untuk biaya transaksi? Minta gratis di <a className="font-semibold text-primary underline" href="https://faucet.solana.com" target="_blank" rel="noreferrer">faucet.solana.com</a>. <Link to="/audit" className="underline">Audit publik</Link>
      </p>

      <Dialog open={!!pilih} onOpenChange={(o) => !o && !busy && setPilih(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Konfirmasi penerimaan</DialogTitle>
            <DialogDescription>Periksa ringkasan sebelum wallet menandatangani.</DialogDescription>
          </DialogHeader>
          {pilih && (
            <dl className="grid grid-cols-2 gap-y-2 text-base">
              <dt className="text-muted-foreground">Nominal</dt><dd className="font-bold">{rupiah(pilih.nominal)}</dd>
              <dt className="text-muted-foreground">Tahap</dt><dd className="font-bold">{pilih.tahap}</dd>
              <dt className="text-muted-foreground">Jaringan</dt><dd className="font-bold">Solana Devnet</dd>
              <dt className="text-muted-foreground">Pernyataan</dt><dd className="font-bold">{jenis === "utuh" ? "Diterima utuh" : "Nominal tidak sesuai"}</dd>
            </dl>
          )}
          <p className="text-sm text-muted-foreground">Wallet akan meminta persetujuan transaksi kecil (biaya devnet, bukan uang asli). Tidak pernah meminta seed phrase.</p>
          <DialogFooter>
            <Button size="lg" className="h-12 w-full bg-success font-bold text-success-foreground hover:bg-success/90" disabled={busy} onClick={konfirmasi}>
              {busy ? "Menunggu tanda tangan…" : jenis === "selisih" ? "Lanjut Lapor Selisih" : "Tanda Tangani"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
