import type { ReactNode } from "react";
import { DashboardShell } from "@/ui/navigation/DashboardShell";
// TODO(auth): add auth guard here

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <DashboardShell>{children}</DashboardShell>;
}
