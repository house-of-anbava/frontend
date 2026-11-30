import { logger } from "@/lib/logger";
import { ApiError, fromHttpStatus } from "./errors";

const DEFAULT_TIMEOUT_MS = 30_000;

export interface RequestOptions {
  headers?: Record<string, string>;
  signal?: AbortSignal;
  timeout?: number;
  rawBody?: boolean;
}

export interface ClientConfig {
  getBaseUrl: () => string;
  getExtraHeaders?: () => Record<string, string>;
}

function resolveUrl(config: ClientConfig, path: string): string {
  return /^https?:\/\//i.test(path) ? path : `${config.getBaseUrl()}${path}`;
}

async function requestResponse(
  config: ClientConfig,
  method: string,
  path: string,
  options: RequestOptions & { body?: unknown } = {},
): Promise<Response> {
  const { headers: callHeaders, signal, body, rawBody, timeout = DEFAULT_TIMEOUT_MS } = options;
  const url = resolveUrl(config, path);
  const requestId = crypto.randomUUID();

  const headers: Record<string, string> = {
    ...(!rawBody && { "Content-Type": "application/json" }),
    ...config.getExtraHeaders?.(),
    "X-Request-Id": requestId,
    ...callHeaders,
  };

  const signals: AbortSignal[] = [];
  if (signal) signals.push(signal);
  if (timeout > 0) signals.push(AbortSignal.timeout(timeout));
  const combinedSignal = signals.length > 0 ? AbortSignal.any(signals) : undefined;

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: body == null ? undefined : rawBody ? (body as BodyInit) : JSON.stringify(body),
      signal: combinedSignal,
    });
  } catch (cause) {
    if (cause instanceof DOMException && cause.name === "TimeoutError") {
      logger.error("Request timed out", { url, method, requestId, timeout });
      throw new ApiError("TIMEOUT_ERROR", `Request timed out after ${timeout}ms`, 0, cause);
    }
    logger.error("Network request failed", { url, method, requestId, error: cause });
    throw new ApiError("NETWORK_ERROR", "Network request failed", 0, cause);
  }

  if (!response.ok) {
    let errorBody: unknown;
    try {
      errorBody = await response.json();
    } catch {
      /* non-JSON */
    }
    const error = fromHttpStatus(response.status, errorBody);
    logger.error("API request failed", {
      url,
      method,
      requestId,
      status: response.status,
      code: error.code,
    });
    throw error;
  }

  return response;
}

async function request<T>(
  config: ClientConfig,
  method: string,
  path: string,
  options: RequestOptions & { body?: unknown } = {},
): Promise<T> {
  const response = await requestResponse(config, method, path, options);
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export function createClient(config: ClientConfig) {
  return {
    get<T>(path: string, options?: RequestOptions): Promise<T> {
      return request<T>(config, "GET", path, options);
    },
    post<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T> {
      return request<T>(config, "POST", path, { ...options, body });
    },
    put<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T> {
      return request<T>(config, "PUT", path, { ...options, body });
    },
    patch<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T> {
      return request<T>(config, "PATCH", path, { ...options, body });
    },
    delete<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T> {
      return request<T>(config, "DELETE", path, { ...options, body });
    },
  };
}
