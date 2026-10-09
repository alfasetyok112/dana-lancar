import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { useWalletAuth } from "@/hooks/useWalletAuth";
import { claimAdmin } from "@/lib/aidtrace.functions";
import type { Role } from "@/types";

function Box({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mx-auto mt-12 max-w-md rounded-2xl border bg-card p-8 text-center shadow-soft">
      <h2 className="text-xl font-bold">{title}</h2>
      <div className="mt-4 flex flex-col items-center gap-3 text-muted-foreground">{children}</div>
    </div>
  );
}

export function RequireRole({ role, children }: { role: Exclude<Role, "publik">; children: ReactNode }) {
  const { wallet, roles, roleLoading, adminExists, getAuth, refetchRole } = useWalletAuth();
  const [err, setErr] = useState<string | null>(null);

  if (!wallet.connected) {
    return (
      <Box title="Hubungkan wallet dulu">
        <p>Gunakan Phantom atau Solflare di jaringan devnet.</p>
        <wallet.ConnectButton />
      </Box>
    );
  }
  if (roleLoading) return <Box title="Memeriksa peran wallet…" />;
  if (roles.includes(role)) return <>{children}</>;

  if (role === "admin" && !adminExists) {
    return (
      <Box title="Belum ada admin">
        <p>Jadikan wallet ini admin pertama (hanya bisa sekali).</p>
        <Button
          size="lg"
          onClick={async () => {
            try {
              await claimAdmin({ data: await getAuth() });
              await refetchRole();
            } catch (e) {
              setErr(e instanceof Error ? e.message : "Gagal");
            }
          }}
        >
          Jadikan Saya Admin
        </Button>
        {err && <p className="text-destructive">{err}</p>}
      </Box>
    );
  }
  return (
    <Box title="Akses ditolak">
      <p>
        {role === "admin"
          ? "Wallet ini tidak terdaftar sebagai admin penyalur."
          : "Wallet ini belum terdaftar sebagai penerima. Minta admin mendaftarkan alamat wallet Anda."}
      </p>
    </Box>
  );
}
