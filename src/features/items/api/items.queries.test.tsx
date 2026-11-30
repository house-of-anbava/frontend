import { describe, it, expect } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useItemsList } from "./items.queries";
import { mockItems } from "@/test/msw/handlers/items";

function wrapper({ children }: { children: React.ReactNode }) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

describe("useItemsList", () => {
  it("fetches and returns items", async () => {
    const { result } = renderHook(() => useItemsList(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.data).toHaveLength(mockItems.length);
    expect(result.current.data?.data[0].title).toBe(mockItems[0].title);
  });
});
