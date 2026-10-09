import { Link } from "@tanstack/react-router";
import { ShieldCheck } from "lucide-react";
import { useWalletAuth } from "@/hooks/useWalletAuth";

export function DevnetBanner() {
  return (
    <div className="bg-warning text-warning-foreground px-4 py-1.5 text-center text-sm font-semibold">
      Mode Devnet – Data Dummy · AidTrace tidak pernah meminta seed phrase.
    </div>
  );
}

export function AppHeader() {
  const { wallet, roles } = useWalletAuth();
  const linkCls = "rounded-md px-3 py-2 text-sm font-semibold text-muted-foreground hover:bg-secondary hover:text-foreground";
  const active = { className: "bg-secondary text-primary" };
  return (
    <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur">
      <DevnetBanner />
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-3">
        <Link to="/" className="mr-auto flex items-center gap-2 text-lg font-extrabold text-primary">
          <ShieldCheck className="h-6 w-6 text-success" /> AidTrace
        </Link>
        <nav className="flex flex-wrap items-center gap-1">
          {roles.includes("admin") && (
            <Link to="/admin" className={linkCls} activeProps={active}>Admin</Link>
          )}
          {roles.includes("penerima") && (
            <Link to="/penerima" className={linkCls} activeProps={active}>Distribusi Saya</Link>
          )}
          <Link to="/audit" className={linkCls} activeProps={active}>Audit Publik</Link>
        </nav>
        <wallet.ConnectButton />
      </div>
    </header>
  );
}
