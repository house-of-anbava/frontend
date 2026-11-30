import { apiClient } from "@/services/api/apiClient";
import type { SiteSettings } from "@/services/site-settings";

interface SiteSettingsResponse {
  success: true;
  settings: SiteSettings;
}

export const siteSettingsApi = {
  get(): Promise<SiteSettings> {
    return apiClient.get<SiteSettingsResponse>("/web/site-settings").then((r) => r.settings);
  },
};
