import { createFileRoute, Outlet } from "@tanstack/react-router";
import { RequireRole } from "@/components/RequireRole";

export const Route = createFileRoute("/penerima")({
  component: () => (
    <RequireRole role="penerima">
      <Outlet />
    </RequireRole>
  ),
});
