import Link from "next/link";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({ title: "Admin Dashboard" });

export default function AdminDashboardPage() {
  return (
    <div className="p-6">
      <h1 className="text-h1 mb-6 font-bold">Dashboard</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Link
          href="/admin/items"
          className="border-border hover:border-primary rounded-lg border p-6 transition-colors"
        >
          <h2 className="font-semibold">Items</h2>
          <p className="text-muted-foreground mt-1 text-sm">Manage your items</p>
        </Link>
      </div>
    </div>
  );
}
