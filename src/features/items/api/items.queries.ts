import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { itemsApi } from "./items.api";
import { itemsKeys } from "./items.query-keys";
import type { ItemFormValues } from "../schemas/item.schema";

export function useItemsList(page = 1, limit = 20) {
  return useQuery({
    queryKey: itemsKeys.list(page, limit),
    queryFn: () => itemsApi.list(page, limit),
  });
}

export function useItemBySlug(slug: string) {
  return useQuery({
    queryKey: itemsKeys.detail(slug),
    queryFn: () => itemsApi.getBySlug(slug),
    enabled: !!slug,
  });
}

export function useCreateItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: ItemFormValues) => itemsApi.create(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: itemsKeys.lists() }),
  });
}

export function useUpdateItem(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<ItemFormValues>) => itemsApi.update(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: itemsKeys.all }),
  });
}

export function useDeleteItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => itemsApi.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: itemsKeys.lists() }),
  });
}
