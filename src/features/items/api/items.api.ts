import { apiClient } from "@/services/api/apiClient";
import type { ItemsListResponse, ItemResponse } from "../types/item.types";
import type { ItemFormValues } from "../schemas/item.schema";

export const itemsApi = {
  list(page = 1, limit = 20): Promise<ItemsListResponse> {
    return apiClient.get<ItemsListResponse>(`/web/items?page=${page}&limit=${limit}`);
  },

  getBySlug(slug: string): Promise<ItemResponse> {
    return apiClient.get<ItemResponse>(`/web/items/${slug}`);
  },

  create(data: ItemFormValues): Promise<ItemResponse> {
    return apiClient.post<ItemResponse>("/web/admin/items", data);
  },

  update(id: string, data: Partial<ItemFormValues>): Promise<ItemResponse> {
    return apiClient.patch<ItemResponse>(`/web/admin/items/${id}`, data);
  },

  remove(id: string): Promise<void> {
    return apiClient.delete<void>(`/web/admin/items/${id}`);
  },
};
