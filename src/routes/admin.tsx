import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { RequireRole } from "@/components/RequireRole";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Admin Penyalur — AidTrace" },
      { name: "description", content: "Area admin penyalur AidTrace." },
      { property: "og:title", content: "Admin Penyalur — AidTrace" },
      { property: "og:description", content: "Kelola penerima dan catat distribusi bantuan." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AdminLayout,
});

function AdminLayout() {
  const tab = "rounded-lg px-4 py-2.5 text-sm font-bold text-muted-foreground hover:bg-secondary";
  const active = { className: "bg-primary text-primary-foreground hover:bg-primary" };
  return (
    <RequireRole role="admin">
      <nav className="mb-6 flex gap-2 overflow-x-auto">
        <Link to="/admin" activeOptions={{ exact: true }} className={tab} activeProps={active}>Dashboard</Link>
        <Link to="/admin/penerima" className={tab} activeProps={active}>Kelola Penerima</Link>
        <Link to="/admin/distribusi" className={tab} activeProps={active}>Catat Distribusi</Link>
      </nav>
      <Outlet />
    </RequireRole>
  );
}
