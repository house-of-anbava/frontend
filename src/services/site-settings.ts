import { siteSettings } from "@/content/site";
import type { SiteSettings } from "@/content/site";

export type { SiteSettings };

// TODO(api): fetch from backend with siteSettings as fallback
export async function getSiteSettings(): Promise<SiteSettings> {
  return siteSettings;
}
