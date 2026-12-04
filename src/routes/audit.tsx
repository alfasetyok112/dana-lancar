import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, ExternalLink, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { publicAudit } from "@/lib/aidtrace.functions";
import { StatCard } from "@/components/StatCard";
import { AsistenAI } from "@/components/AsistenAI";
import { STATUS_VALUES } from "@/lib/confirmation";
import { StatusBadge, STATUS_LABEL } from "@/components/StatusBadge";
import { buildMemo, buildMemoV1, cocokId, explorerTx, fetchMemoTx, rupiah, shortId } from "@/lib/solana";
import { TAHAP } from "@/schemas";
import type { Distribusi, StatusDistribusi } from "@/types";

export const Route = createFileRoute("/audit")({
  head: () => ({
    meta: [
      { title: "Audit Publik — AidTrace" },
      { name: "description", content: "Periksa penyaluran bantuan secara anonim dan verifikasi di Solana Explorer devnet." },
      { property: "og:title", content: "Audit Publik — AidTrace" },
      { property: "og:description", content: "Record anonim: tahap, nominal, status, tanda tangan, dan hash." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuditPublik,
});

interface HasilCek {
  ditemukan: boolean;
  record?: Distribusi;
  onchain?: boolean;
  memoCocok?: boolean;
  memo?: string | null;
}

function AuditPublik() {
  const q = useQuery({ queryKey: ["audit"], queryFn: () => publicAudit() });
  const [status, setStatus] = useState<"semua" | StatusDistribusi>("semua");
  const [tahap, setTahap] = useState("semua");
  const [cari, setCari] = useState("");
  const [cek, setCek] = useState<HasilCek | null>(null);
  const [checking, setChecking] = useState(false);

  const rows = useMemo(
    () => (q.data?.rows ?? []).filter((r) => (status === "semua" || r.status === status) && (tahap === "semua" || r.tahap === tahap)),
    [q.data, status, tahap],
  );

  async function verifikasi() {
    const key = cari.trim();
    if (!key) return;
    const r = (q.data?.rows ?? []).find((x) => x.hash === key || x.tx_signature === key || cocokId(x.id, key));
    if (!r) return setCek({ ditemukan: false });
    if (!r.tx_signature) return setCek({ ditemukan: true, record: r });
    setChecking(true);
    try {
      const tx = await fetchMemoTx(r.tx_signature);
      const base = {
        id: r.id,
        hash: r.hash,
        jenis: r.status === "selisih" ? ("selisih" as const) : ("utuh" as const),
        nominal: r.status === "selisih" ? (r.nominal_dilaporkan ?? 0) : r.nominal,
      };
      const cocok = tx.memo === buildMemo({ ...base, tahap: r.tahap, nonce: r.nonce }) || tx.memo === buildMemoV1(base);
      setCek({ ditemukan: true, record: r, onchain: tx.ok, memoCocok: cocok, memo: tx.memo });
    } finally {
      setChecking(false);
    }
  }

  const s = q.data?.stats;
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold">Audit Publik</h1>
        <p className="text-muted-foreground">Tanpa login. Identitas penerima tidak ditampilkan — hanya ID distribusi pendek, tanpa nama atau wallet.</p>
      </div>

      {s && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          <StatCard label="Dicatat" value={s.dicatat} tone="primary" />
          <StatCard label="Belum Dikonfirmasi" value={s.belum_dikonfirmasi} tone="warning" />
          <StatCard label="Total record" value={s.total} tone="primary" />
          <StatCard label="Diterima utuh" value={s.diterima} tone="success" />
          <StatCard label="SELISIH" value={s.selisih} tone="destructive" />
          <StatCard label="Disalurkan" value={s.disalurkan} tone="warning" />
          <div className="col-span-2 rounded-2xl border bg-card p-4 shadow-soft lg:col-span-3">
            <p className="text-sm text-muted-foreground">Total tercatat <b className="text-foreground">{rupiah(s.totalNominal)}</b> · Dikonfirmasi diterima <b className="text-foreground">{rupiah(s.totalDiterima)}</b></p>
          </div>
        </div>
      )}

      <div className="rounded-2xl border-2 border-primary/30 bg-card p-5 shadow-soft">
        <h2 className="font-bold">Verifikasi satu record</h2>
        <p className="text-sm text-muted-foreground">Tempel ID (seperti di tabel, mis. a1d0…0003, atau UUID lengkap), hash, atau signature transaksi.</p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <Input className="h-12 font-mono" value={cari} onChange={(e) => setCari(e.target.value)} placeholder="mis. 3f9a2b1c" />
          <Button size="lg" className="h-12 font-bold" disabled={checking} onClick={verifikasi}>{checking ? "Memeriksa…" : "Verifikasi"}</Button>
        </div>
        {cek && (
          <div className="mt-4 space-y-1 text-sm">
            {!cek.ditemukan && <p className="font-semibold text-destructive">Record tidak ditemukan.</p>}
            {cek.record && (
              <>
                <p>Record <span className="font-mono">{shortId(cek.record.id)}</span> · {cek.record.tahap} · {rupiah(cek.record.nominal)} · <StatusBadge status={cek.record.status} /></p>
                {!cek.record.tx_signature && <p className="text-muted-foreground">{cek.record.is_dummy ? "DATA DUMMY · Status simulasi, bukan bukti on-chain." : "Belum dikonfirmasi penerima, belum ada bukti on-chain."}</p>}
                {cek.record.tx_signature && (
                  <>
                    <Check ok={!!cek.onchain} label="Transaksi berhasil di Solana devnet" />
                    <Check ok={!!cek.memoCocok} label="Memo on-chain cocok dengan hash, status, dan nominal" />
                    <a href={explorerTx(cek.record.tx_signature)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-primary underline">
                      Verifikasi di Solana Explorer <ExternalLink className="h-4 w-4" />
                    </a>
                  </>
                )}
              </>
            )}
          </div>
        )}
      </div>

      <AsistenAI />

      <div className="flex flex-wrap gap-2">
        <Select value={status} onValueChange={(v) => setStatus(v === "dicatat" || v === "disalurkan" || v === "diterima" || v === "selisih" || v === "belum_dikonfirmasi" ? v : "semua")}>
          <SelectTrigger className="h-11 w-56"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="semua">Semua status</SelectItem>
            {STATUS_VALUES.map((v) => <SelectItem key={v} value={v}>{STATUS_LABEL[v]}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={tahap} onValueChange={setTahap}>
          <SelectTrigger className="h-11 w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="semua">Semua tahap</SelectItem>
            {TAHAP.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="overflow-x-auto rounded-2xl border bg-card shadow-soft">
        <table className="w-full text-sm">
          <thead className="bg-secondary text-left text-secondary-foreground">
            <tr><th className="p-3">ID</th><th>Tahap</th><th>Nominal</th><th>Status</th><th>Waktu</th><th>Signature</th><th>Hash</th><th /></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t">
                <td className="p-3 font-mono">{shortId(r.id)}</td>
                <td>{r.tahap}</td>
                <td>{rupiah(r.nominal)}{r.status === "selisih" && <div className="text-xs font-semibold text-destructive">Diterima {rupiah(r.nominal_dilaporkan ?? 0)}</div>}</td>
                <td><StatusBadge status={r.status} />{r.status === "belum_dikonfirmasi" && <div className="text-xs font-bold text-warning-foreground">Lewat 7 hari tanpa konfirmasi</div>}{r.is_dummy && <div className="text-xs text-muted-foreground">DATA DUMMY · Simulasi</div>}</td>
                <td className="whitespace-nowrap">{new Date(r.confirmed_at ?? r.created_at).toLocaleString("id-ID")}</td>
                <td className="font-mono">{r.tx_signature ? shortId(r.tx_signature, 10) : "-"}</td>
                <td className="font-mono">{shortId(r.hash, 10)}</td>
                <td className="pr-3">
                  {r.tx_signature && (
                    <a href={explorerTx(r.tx_signature)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 whitespace-nowrap font-semibold text-primary underline">
                      Explorer <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={8} className="p-6 text-center text-muted-foreground">{q.isLoading ? "Memuat…" : "Tidak ada record."}</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Check({ ok, label }: { ok: boolean; label: string }) {
  return (
    <p className={ok ? "flex items-center gap-1 font-semibold text-success" : "flex items-center gap-1 font-semibold text-destructive"}>
      {ok ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />} {label}
    </p>
  );
}
