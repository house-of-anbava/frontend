import { describe, it, expect } from "vitest";
import { http, HttpResponse } from "msw";
import { server } from "@/test/msw/server";
import { fetchSiteSettings } from "./site-settings";
import { fallbackSiteSettings } from "@/content/site";
import { mockSiteSettings } from "@/test/msw/handlers/site-settings";

// Use fetchSiteSettings (not getSiteSettings) to bypass React.cache so each
// test gets a fresh network call and results don't bleed between cases.

describe("fetchSiteSettings", () => {
  it("returns API data on success", async () => {
    const settings = await fetchSiteSettings();
    expect(settings.brand.name).toBe(mockSiteSettings.brand.name);
    expect(settings.contact.email).toBe(mockSiteSettings.contact.email);
    expect(settings.theme.light.primary).toBe(mockSiteSettings.theme.light.primary);
  });

  it("returns fallback when the API responds with 500", async () => {
    server.use(
      http.get("http://localhost:8787/web/site-settings", () =>
        HttpResponse.json({ success: false }, { status: 500 }),
      ),
    );
    const settings = await fetchSiteSettings();
    expect(settings.brand.name).toBe(fallbackSiteSettings.brand.name);
  });

  it("returns fallback when the response payload fails schema validation", async () => {
    server.use(
      http.get("http://localhost:8787/web/site-settings", () =>
        HttpResponse.json({
          success: true,
          settings: { brand: { name: "", tagline: "" }, theme: { light: {}, dark: {} } },
        }),
      ),
    );
    const settings = await fetchSiteSettings();
    expect(settings.brand.name).toBe(fallbackSiteSettings.brand.name);
  });

  it("returns fallback when the response contains invalid hex colours", async () => {
    server.use(
      http.get("http://localhost:8787/web/site-settings", () =>
        HttpResponse.json({
          success: true,
          settings: {
            ...mockSiteSettings,
            theme: {
              light: { ...mockSiteSettings.theme.light, primary: "not-a-hex" },
              dark: mockSiteSettings.theme.dark,
            },
          },
        }),
      ),
    );
    const settings = await fetchSiteSettings();
    expect(settings.brand.name).toBe(fallbackSiteSettings.brand.name);
  });

  it("returns fallback on network error", async () => {
    server.use(http.get("http://localhost:8787/web/site-settings", () => HttpResponse.error()));
    const settings = await fetchSiteSettings();
    expect(settings.brand.name).toBe(fallbackSiteSettings.brand.name);
  });
});
