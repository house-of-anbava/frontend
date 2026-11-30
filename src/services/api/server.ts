import { env } from "@/config/env";
import { fromHttpStatus } from "./errors";

interface ServerFetchOptions {
  revalidate?: number | false;
  tags?: string[];
  headers?: Record<string, string>;
}

export async function serverFetch<T>(path: string, options: ServerFetchOptions = {}): Promise<T> {
  const { revalidate, tags, headers: extraHeaders } = options;
  const url = /^https?:\/\//i.test(path) ? path : `${env.NEXT_PUBLIC_API_URL}${path}`;

  const nextOptions: RequestInit["next"] = {};
  if (revalidate !== undefined) nextOptions.revalidate = revalidate;
  if (tags) nextOptions.tags = tags;

  const response = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      "X-Request-Id": crypto.randomUUID(),
      ...extraHeaders,
    },
    next: Object.keys(nextOptions).length > 0 ? nextOptions : undefined,
  });

  if (!response.ok) {
    let errorBody: unknown;
    try {
      errorBody = await response.json();
    } catch {
      /* non-JSON */
    }
    throw fromHttpStatus(response.status, errorBody);
  }

  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}
