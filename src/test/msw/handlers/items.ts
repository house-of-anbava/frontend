import { http, HttpResponse } from "msw";
import type { Item } from "@/features/items/types/item.types";

const BASE_URL = "http://localhost:8787";

export const mockItems: Item[] = [
  {
    id: "1",
    slug: "first-item",
    title: "First Item",
    description: "A test item",
    createdAt: "2024-01-01T00:00:00Z",
    updatedAt: "2024-01-01T00:00:00Z",
  },
  {
    id: "2",
    slug: "second-item",
    title: "Second Item",
    description: "Another test item",
    createdAt: "2024-01-02T00:00:00Z",
    updatedAt: "2024-01-02T00:00:00Z",
  },
];

export const itemHandlers = [
  http.get(`${BASE_URL}/web/items`, () =>
    HttpResponse.json({
      success: true,
      data: mockItems,
      total: mockItems.length,
      page: 1,
      limit: 20,
    }),
  ),

  http.get(`${BASE_URL}/web/items/:slug`, ({ params }) => {
    const item = mockItems.find((i) => i.slug === params.slug);
    if (!item) {
      return HttpResponse.json(
        { success: false, error: "Not found", code: "NOT_FOUND" },
        { status: 404 },
      );
    }
    return HttpResponse.json({ success: true, data: item });
  }),

  http.post(`${BASE_URL}/web/admin/items`, async ({ request }) => {
    const body = (await request.json()) as Partial<Item>;
    const newItem: Item = {
      id: "3",
      slug: "new-item",
      title: body.title ?? "New",
      description: body.description ?? "",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    return HttpResponse.json({ success: true, data: newItem }, { status: 201 });
  }),

  http.patch(`${BASE_URL}/web/admin/items/:id`, async ({ params, request }) => {
    const item = mockItems.find((i) => i.id === params.id);
    if (!item) {
      return HttpResponse.json(
        { success: false, error: "Not found", code: "NOT_FOUND" },
        { status: 404 },
      );
    }
    const body = (await request.json()) as Partial<Item>;
    return HttpResponse.json({ success: true, data: { ...item, ...body } });
  }),

  http.delete(`${BASE_URL}/web/admin/items/:id`, () => new HttpResponse(null, { status: 204 })),
];
