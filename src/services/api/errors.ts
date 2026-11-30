export type ApiErrorCode =
  | "UNAUTHENTICATED"
  | "TOKEN_EXPIRED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "VALIDATION_ERROR"
  | "RATE_LIMITED"
  | "SERVER_ERROR"
  | "TIMEOUT_ERROR"
  | "NETWORK_ERROR"
  | "UNKNOWN_ERROR";

export class ApiError extends Error {
  readonly code: ApiErrorCode;
  readonly statusCode: number;
  readonly details: unknown;

  constructor(code: ApiErrorCode, message: string, statusCode: number, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export function extractBackendMessage(body: unknown, fallback = "An error occurred"): string {
  if (body == null || typeof body !== "object") return fallback;
  const b = body as Record<string, unknown>;
  for (const key of ["error", "message", "msg"] as const) {
    const val = b[key];
    if (typeof val === "string" && val) return val;
  }
  return fallback;
}

export function fromHttpStatus(statusCode: number, body?: unknown): ApiError {
  switch (statusCode) {
    case 401:
      return new ApiError(
        "UNAUTHENTICATED",
        extractBackendMessage(body, "Authentication required"),
        statusCode,
        body,
      );
    case 403:
      return new ApiError(
        "FORBIDDEN",
        extractBackendMessage(body, "You do not have permission to perform this action"),
        statusCode,
        body,
      );
    case 404:
      return new ApiError(
        "NOT_FOUND",
        extractBackendMessage(body, "The requested resource was not found"),
        statusCode,
        body,
      );
    case 409:
      return new ApiError(
        "CONFLICT",
        extractBackendMessage(body, "A conflict occurred"),
        statusCode,
        body,
      );
    case 429:
      return new ApiError("RATE_LIMITED", "Too many requests — please slow down", statusCode, body);
    case 400:
    case 422:
      return new ApiError(
        "VALIDATION_ERROR",
        extractBackendMessage(body, "The request data is invalid"),
        statusCode,
        body,
      );
    default:
      if (statusCode >= 500)
        return new ApiError(
          "SERVER_ERROR",
          extractBackendMessage(body, `Server error (${statusCode})`),
          statusCode,
          body,
        );
      return new ApiError(
        "UNKNOWN_ERROR",
        extractBackendMessage(body, `Unexpected error (${statusCode})`),
        statusCode,
        body,
      );
  }
}
