import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, CheckCircle2, Eye, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useWalletAuth } from "@/hooks/useWalletAuth";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "AidTrace — Bukti Dana Bantuan yang Bisa Diperiksa" },
      { name: "description", content: "Penerima bantuan konfirmasi nominal dengan tanda tangan wallet di Solana devnet. Auditor cek selisih tanpa data pribadi." },
      { property: "og:title", content: "AidTrace — Bukti Dana Bantuan yang Bisa Diperiksa" },
      { property: "og:description", content: "Tanda tangan wallet, nominal, tahap, dan waktu tercatat di blockchain." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const LANGKAH = [
  { icon: Wallet, t: "Admin mencatat", d: "Penyalur mencatat nominal dan tahap bantuan." },
  { icon: CheckCircle2, t: "Penerima konfirmasi", d: "Penerima tanda tangan dengan wallet: utuh atau SELISIH." },
  { icon: Eye, t: "Publik memeriksa", d: "Siapa pun bisa cek bukti di Solana Explorer, tanpa identitas." },
];

function Landing() {
  const { wallet, roles, roleError } = useWalletAuth();
  return (
    <div className="space-y-10">
      <section className="hero-gradient rounded-3xl border px-6 py-12 text-center sm:py-16">
        <h1 className="mx-auto max-w-2xl text-3xl font-extrabold leading-tight sm:text-5xl">
          Bukti dana bantuan yang <span className="text-primary">tidak bisa dipotong diam-diam</span>
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-lg text-muted-foreground">
          Penerima mengonfirmasi nominal yang benar-benar diterima dengan tanda tangan wallet. Tercatat di Solana.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <wallet.ConnectButton />
          <Button asChild size="lg" variant="outline" className="h-11 font-bold">
            <Link to="/audit">Lihat Audit Publik</Link>
          </Button>
        </div>
        {wallet.connected && (
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {roles.includes("admin") && <Button asChild size="lg"><Link to="/admin">Masuk Dashboard Admin</Link></Button>}
            {roles.includes("penerima") && (
              <Button asChild size="lg" className="bg-success text-success-foreground hover:bg-success/90">
                <Link to="/penerima">Lihat Distribusi Saya</Link>
              </Button>
            )}
            {roleError && (
              <p role="alert" className="w-full text-sm font-semibold text-destructive">
                Wallet terhubung, tetapi server gagal memeriksa peran: {roleError.includes("SUPABASE_SERVICE_ROLE_KEY") ? "SUPABASE_SERVICE_ROLE_KEY belum diisi di .env server." : roleError}
              </p>
            )}
            {!roleError && roles.length === 0 && (
              <p className="text-sm text-muted-foreground">
                Wallet belum terdaftar. Penerima didaftarkan oleh admin. <Link to="/admin" className="font-semibold text-primary underline">Masuk sebagai admin</Link>
              </p>
            )}
          </div>
        )}
      </section>

      <div className="flex items-start gap-3 rounded-2xl border-2 border-destructive/40 bg-destructive/5 p-4">
        <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-destructive" />
        <p className="font-semibold">
          AidTrace tidak pernah meminta seed phrase. Jangan pernah ketik 12/24 kata rahasia wallet Anda di situs mana pun.
        </p>
      </div>

      <section className="grid gap-4 sm:grid-cols-3">
        {LANGKAH.map((l, i) => (
          <div key={l.t} className="rounded-2xl border bg-card p-6 shadow-soft">
            <l.icon className="h-8 w-8 text-primary" />
            <p className="mt-3 text-sm font-bold text-muted-foreground">Langkah {i + 1}</p>
            <h3 className="text-lg font-bold">{l.t}</h3>
            <p className="mt-1 text-muted-foreground">{l.d}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
