export const itemsKeys = {
  all: ["items"] as const,
  lists: () => [...itemsKeys.all, "list"] as const,
  list: (page: number, limit: number) => [...itemsKeys.lists(), { page, limit }] as const,
  details: () => [...itemsKeys.all, "detail"] as const,
  detail: (slug: string) => [...itemsKeys.details(), slug] as const,
};
