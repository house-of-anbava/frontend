import { http, HttpResponse } from "msw";
import type { SiteSettings } from "@/services/site-settings";

const BASE_URL = "http://localhost:8787";

export const mockSiteSettings: SiteSettings = {
  brand: {
    name: "HOA Test Studio",
    tagline: "Test tagline.",
  },
  contact: {
    phone: "+1 555 000 0000",
    whatsapp: "15550000000",
    email: "test@example.com",
    instagram: "hoatest",
    address: null,
    mapUrl: null,
  },
  social: {
    youtube: null,
    facebook: null,
  },
  theme: {
    light: {
      background: "#FFFFFF",
      surface: "#F5F5F5",
      text: "#111111",
      muted: "#666666",
      border: "#DDDDDD",
      primary: "#AA3300",
      accent: "#CC4400",
    },
    dark: {
      background: "#111111",
      surface: "#1A1A1A",
      text: "#EEEEEE",
      muted: "#999999",
      border: "#333333",
      primary: "#FF6633",
      accent: "#FF7744",
    },
  },
  updated_at: "2026-01-01T00:00:00.000Z",
};

export const siteSettingsHandlers = [
  http.get(`${BASE_URL}/web/site-settings`, () =>
    HttpResponse.json({ success: true, settings: mockSiteSettings }),
  ),
];
