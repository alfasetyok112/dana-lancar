import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  ClientOnly,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { lazy, Suspense, useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { AppHeader, DevnetBanner } from "@/components/AppHeader";
import { Toaster } from "@/components/ui/sonner";

// Wallet libraries touch browser APIs, so they load only after hydration.
// Buffer must exist on globalThis before web3.js evaluates, so load the polyfill first.
const WalletProviders = lazy(async () => {
  await import("@/lib/buffer-polyfill");
  return import("@/components/WalletProviders");
});

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Halaman tidak ditemukan</h2>
        <div className="mt-6">
          <Link to="/" className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
            Ke beranda
          </Link>
        </div>
        <p className="mt-8 text-sm font-bold text-muted-foreground">DATA DUMMY</p>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold text-foreground">Halaman gagal dimuat</h1>
        <p className="mt-2 text-sm text-muted-foreground">Coba muat ulang atau kembali ke beranda.</p>
        <div className="mt-6 flex justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
          >
            Coba lagi
          </button>
          <a href="/" className="rounded-md border px-4 py-2 text-sm font-medium">Beranda</a>
        </div>
        <p className="mt-8 text-sm font-bold text-muted-foreground">DATA DUMMY</p>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "AidTrace — Bukti Penyaluran Bantuan di Solana" },
      { name: "description", content: "Catat dan buktikan penyaluran dana bantuan dengan tanda tangan wallet di Solana devnet." },
      { property: "og:title", content: "AidTrace — Bukti Penyaluran Bantuan" },
      { property: "og:description", content: "Penerima konfirmasi dana dengan wallet, auditor cek tanpa membuka identitas." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap" },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function Loading() {
  return (
    <div>
      <DevnetBanner />
      <p className="p-10 text-center text-muted-foreground">Memuat AidTrace…</p>
      <footer className="p-4 text-center text-sm font-bold text-muted-foreground">DATA DUMMY</footer>
    </div>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  return (
    <QueryClientProvider client={queryClient}>
      <ClientOnly fallback={<Loading />}>
        <Suspense fallback={<Loading />}>
          <WalletProviders>
            <AppHeader />
            <main className="mx-auto max-w-6xl px-4 py-6 pb-16">
              <Outlet />
            </main>
            <footer className="border-t px-4 py-5 text-center text-sm font-bold text-muted-foreground">DATA DUMMY</footer>
          </WalletProviders>
        </Suspense>
      </ClientOnly>
      <Toaster richColors position="top-center" />
    </QueryClientProvider>
  );
}
