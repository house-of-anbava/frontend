import { buildMetadata } from "@/lib/seo";
import { ItemsAdminList } from "@/features/items/components/ItemsAdminList";

export const metadata = buildMetadata({ title: "Items — Admin" });

export default function AdminItemsPage() {
  return (
    <div className="p-6">
      <h1 className="text-h1 mb-6 font-bold">Items</h1>
      <ItemsAdminList />
    </div>
  );
}
