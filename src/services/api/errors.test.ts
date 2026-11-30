import { describe, it, expect } from "vitest";
import { ApiError, fromHttpStatus } from "./errors";
import type { ApiErrorCode } from "./errors";

describe("ApiError", () => {
  it("constructs with code, message, statusCode", () => {
    const err = new ApiError("NOT_FOUND", "Not found", 404);
    expect(err.message).toBe("Not found");
    expect(err.code).toBe("NOT_FOUND" satisfies ApiErrorCode);
    expect(err.statusCode).toBe(404);
    expect(err).toBeInstanceOf(Error);
  });

  it("is instanceof ApiError", () => {
    const err = new ApiError("SERVER_ERROR", "oops", 500);
    expect(err instanceof ApiError).toBe(true);
  });
});

describe("fromHttpStatus", () => {
  it.each([
    [400, "VALIDATION_ERROR"],
    [401, "UNAUTHENTICATED"],
    [403, "FORBIDDEN"],
    [404, "NOT_FOUND"],
    [409, "CONFLICT"],
    [429, "RATE_LIMITED"],
    [500, "SERVER_ERROR"],
    [503, "SERVER_ERROR"],
  ] as const)("maps %i → %s", (status, code) => {
    expect(fromHttpStatus(status).code).toBe(code);
  });
});
