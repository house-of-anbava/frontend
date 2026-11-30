import { serverFetch } from "@/services/api/server";
import type { Item, ItemsListResponse, ItemResponse } from "../types/item.types";

export async function getItemsServer(page = 1, limit = 20): Promise<ItemsListResponse> {
  return serverFetch<ItemsListResponse>(`/web/items?page=${page}&limit=${limit}`, {
    revalidate: 60,
    tags: ["items"],
  });
}

export async function getItemBySlugServer(slug: string): Promise<Item | null> {
  try {
    const res = await serverFetch<ItemResponse>(`/web/items/${slug}`, {
      tags: [`item-${slug}`],
    });
    return res.data;
  } catch {
    return null;
  }
}
