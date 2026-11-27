import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Bot } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { tanyaAsisten } from "@/lib/aidtrace.functions";
import { PERTANYAAN_MAKS } from "@/lib/ai-knowledge";
import { tanyaAiSchema } from "@/schemas";

function potong(s: string, n = 120): string {
  return s.length > n ? `${s.slice(0, n)}Ã¢â‚¬Â¦` : s;
}

export function AsistenAI() {
  const [pertanyaan, setPertanyaan] = useState("");
  const [kunci, setKunci] = useState("");
  const [galat, setGalat] = useState<string | null>(null);

  const tanya = useMutation({
    mutationFn: (v: { pertanyaan: string; kunci?: string }) => tanyaAsisten({ data: v }),
  });

  function kirim() {
    setGalat(null);
    const parsed = tanyaAiSchema.safeParse({ pertanyaan, kunci: kunci.trim() || undefined });
    if (!parsed.success) return setGalat(parsed.error.issues[0]?.message ?? "Input tidak valid");
    const { pertanyaan: q, kunci: k } = parsed.data;
    tanya.mutate(k ? { pertanyaan: q, kunci: k } : { pertanyaan: q }, { onError: (e) => setGalat(e instanceof Error ? e.message : "Asisten AI gagal menjawab.") });
  }

  const hasil = tanya.data;
  return (
    <section className="rounded-2xl border-2 border-primary/30 bg-card p-5 shadow-soft" aria-labelledby="judul-asisten">
      <h2 id="judul-asisten" className="flex items-center gap-2 font-bold">
        <Bot className="h-5 w-5 text-primary" /> Tanya Asisten AI
      </h2>
      <p className="text-sm text-muted-foreground">
        AI hanya memberi penjelasan dari basis pengetahuan AidTrace dan data audit publik. AI tidak memvonis, tidak bisa
        menandatangani transaksi, dan tidak menerima seed phrase atau data pribadi.
      </p>
      <div className="mt-3 space-y-2">
        <Textarea
          value={pertanyaan}
          maxLength={PERTANYAAN_MAKS}
          onChange={(e) => setPertanyaan(e.target.value)}
          placeholder="Contoh: Apa arti status SELISIH?"
          aria-label="Pertanyaan untuk asisten AI"
        />
        <Input
          className="font-mono"
          value={kunci}
          onChange={(e) => setKunci(e.target.value)}
          placeholder="Opsional: ID (8+ karakter), hash, atau signature record untuk dicek agent"
          aria-label="Kunci record opsional"
        />
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-muted-foreground">{pertanyaan.length}/{PERTANYAAN_MAKS}</span>
          <Button size="lg" className="h-11 font-bold" disabled={tanya.isPending || pertanyaan.trim().length === 0} onClick={kirim}>
            {tanya.isPending ? "Mikir dulu..." : "Tanya"}
          </Button>
        </div>
      </div>
      {galat && <p role="alert" className="mt-3 text-sm font-semibold text-destructive">{galat}</p>}
      {hasil && (
        <div className="mt-4 space-y-2 text-sm">
          {hasil.jejak.length > 0 && (
            <ul className="space-y-1 text-xs text-muted-foreground">
              {hasil.jejak.map((j, i) => (
                <li key={i} className="break-all">AI memanggil {j.tool}: {potong(j.output)}</li>
              ))}
            </ul>
          )}
          <p className="whitespace-pre-wrap break-words">{hasil.jawaban}</p>
          {hasil.sumber.length > 0 && (
            <p className="text-xs text-muted-foreground">Sumber: {hasil.sumber.map((s) => `${s.id} ${s.judul}`).join(", ")}</p>
          )}
          <p className="text-xs italic text-muted-foreground">
            {hasil.dariAI ? "Jawaban AI adalah saran, bukan keputusan. Verifikasi bukti lewat Solana Explorer." : "Dijawab otomatis tanpa memanggil AI."}
          </p>
        </div>
      )}
    </section>
  );
}
