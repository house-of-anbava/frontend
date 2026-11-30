import { env } from "@/config/env";
import { getAuthToken } from "./auth-token";
import { createClient } from "./client";
import type { RequestOptions } from "./client";

const _client = createClient({
  getBaseUrl: () => env.NEXT_PUBLIC_API_URL,
  getExtraHeaders: (): Record<string, string> => {
    const token = getAuthToken();
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;
    return headers;
  },
});

export const apiClient = {
  get<T>(path: string, options?: RequestOptions): Promise<T> {
    return _client.get<T>(path, options);
  },
  post<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T> {
    return _client.post<T>(path, body, options);
  },
  put<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T> {
    return _client.put<T>(path, body, options);
  },
  patch<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T> {
    return _client.patch<T>(path, body, options);
  },
  delete<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T> {
    return _client.delete<T>(path, body, options);
  },
};
