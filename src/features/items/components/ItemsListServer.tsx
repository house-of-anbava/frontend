import { getItemsServer } from "../api/items.server";
import { EmptyState } from "@/ui/data-display/EmptyState";
import type { Item } from "../types/item.types";
import Link from "next/link";

export async function ItemsListServer() {
  let items: Item[] = [];
  try {
    const res = await getItemsServer();
    items = res.data;
  } catch {
    items = [];
  }

  if (items.length === 0) {
    return <EmptyState title="No items yet" description="Check back later." />;
  }

  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <li key={item.id}>
          <Link
            href={`/items/${item.slug}`}
            className="border-border bg-card hover:border-primary block rounded-lg border p-5 transition-colors"
          >
            <h2 className="font-semibold">{item.title}</h2>
            <p className="text-muted-foreground mt-1 line-clamp-2 text-sm">{item.description}</p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
