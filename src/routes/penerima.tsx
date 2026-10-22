import { createFileRoute, Outlet } from "@tanstack/react-router";
import { RequireRole } from "@/components/RequireRole";

export const Route = createFileRoute("/penerima")({
  head: () => ({ meta: [
    { title: "Area Penerima — AidTrace" },
    { name: "description", content: "Area penerima bantuan AidTrace dengan akses wallet pribadi." },
    { property: "og:title", content: "Area Penerima — AidTrace" },
    { property: "og:description", content: "Akses distribusi bantuan milik wallet Anda." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: () => (
    <RequireRole role="penerima">
      <Outlet />
    </RequireRole>
  ),
});
