import { useQuery } from "@tanstack/react-query";
import { siteSettingsApi } from "./site-settings.api";
import { siteSettingsKeys } from "./site-settings.query-keys";

export function useSiteSettings() {
  return useQuery({
    queryKey: siteSettingsKeys.settings(),
    queryFn: () => siteSettingsApi.get(),
    staleTime: 60_000,
    retry: false,
  });
}
