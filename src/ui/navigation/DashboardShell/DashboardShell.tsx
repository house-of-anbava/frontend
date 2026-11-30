import { PRODUCT_NAME } from "@/config/constants";
import Link from "next/link";

interface DashboardShellProps {
  children: React.ReactNode;
}

export function DashboardShell({ children }: DashboardShellProps) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-border bg-background sticky top-0 z-40 border-b">
        <div className="container mx-auto flex h-14 items-center gap-6 px-4">
          <Link href="/admin" className="font-semibold">
            {PRODUCT_NAME} Admin
          </Link>
          <nav className="flex gap-4 text-sm">
            <Link
              href="/admin/items"
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              Items
            </Link>
          </nav>
        </div>
      </header>
      <main className="container mx-auto flex-1 px-4 py-8">{children}</main>
    </div>
  );
}
