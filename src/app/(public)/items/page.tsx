import { Suspense } from "react";
import { buildMetadata } from "@/lib/seo";
import { ItemsListServer } from "@/features/items/components/ItemsListServer";
import { Skeleton } from "@/ui/feedback/Skeleton";

export const metadata = buildMetadata({ title: "Items" });
export const revalidate = 60;

export default function ItemsPage() {
  return (
    <div className="container mx-auto px-4 py-12">
      <h1 className="text-h1 mb-8 font-bold">Items</h1>
      <Suspense fallback={<Skeleton className="h-64 w-full rounded-lg" />}>
        <ItemsListServer />
      </Suspense>
    </div>
  );
}
