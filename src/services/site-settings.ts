import { cache } from "react";
import { z } from "zod";
import { env } from "@/config/env";
import { logger } from "@/lib/logger";
import { fallbackSiteSettings } from "@/content/site";

// ─── Schema ──────────────────────────────────────────────────────────────────

const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Must be a valid 6-digit hex color");

const themeTokensSchema = z.object({
  background: hexColor,
  surface: hexColor,
  text: hexColor,
  muted: hexColor,
  border: hexColor,
  primary: hexColor,
  accent: hexColor,
});

export const siteSettingsSchema = z.object({
  brand: z.object({
    name: z.string().min(1),
    tagline: z.string(),
  }),
  contact: z.object({
    phone: z.string().nullish(),
    whatsapp: z.string().nullish(),
    email: z.string().email().nullish(),
    instagram: z.string().nullish(),
    address: z.string().nullish(),
    mapUrl: z.string().url().nullish(),
  }),
  social: z
    .object({
      youtube: z.string().url().nullish(),
      facebook: z.string().url().nullish(),
    })
    .optional(),
  theme: z.object({
    light: themeTokensSchema,
    dark: themeTokensSchema,
  }),
  updated_at: z.string().nullish(),
});

const apiResponseSchema = z.object({
  success: z.literal(true),
  settings: siteSettingsSchema,
});

export type SiteSettings = z.infer<typeof siteSettingsSchema>;

// ─── Service ──────────────────────────────────────────────────────────────────

/**
 * Exported without React.cache so tests can call it directly and bypass
 * per-request memoisation. Production code should use `getSiteSettings`.
 */
export async function fetchSiteSettings(): Promise<SiteSettings> {
  const url = `${env.NEXT_PUBLIC_API_URL}/web/site-settings`;
  try {
    const response = await fetch(url, {
      // ISR: revalidate once per minute; tagged for on-demand revalidation
      next: { revalidate: 60, tags: ["site-settings"] },
      signal: AbortSignal.timeout(3000),
    });

    if (!response.ok) {
      logger.warn("[site-settings] non-2xx response — using fallback", {
        status: response.status,
      });
      return fallbackSiteSettings;
    }

    let json: unknown;
    try {
      json = await response.json();
    } catch {
      logger.warn("[site-settings] could not parse response body — using fallback");
      return fallbackSiteSettings;
    }

    const result = apiResponseSchema.safeParse(json);
    if (!result.success) {
      logger.warn("[site-settings] schema validation failed — using fallback", {
        issues: result.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`),
      });
      return fallbackSiteSettings;
    }

    return result.data.settings;
  } catch (error) {
    // Covers network errors, timeouts, and AbortSignal.timeout() throws
    logger.error("[site-settings] fetch failed — using fallback", {
      error: String(error),
    });
    return fallbackSiteSettings;
  }
}

/**
 * Fetches site settings from the backend and falls back to local defaults on
 * any failure. Wrapped in React.cache so only one network request is made per
 * React render tree even when multiple server components call this function.
 */
export const getSiteSettings = cache(fetchSiteSettings);
