import { describe, it, expect } from "vitest";
import { env } from "./env";

describe("env", () => {
  it("has NEXT_PUBLIC_API_URL set to test value", () => {
    expect(env.NEXT_PUBLIC_API_URL).toBe("http://localhost:8787");
  });

  it("has NEXT_PUBLIC_SITE_NAME with a default", () => {
    expect(typeof env.NEXT_PUBLIC_SITE_NAME).toBe("string");
    expect(env.NEXT_PUBLIC_SITE_NAME.length).toBeGreaterThan(0);
  });
});
