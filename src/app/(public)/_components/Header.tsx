import { getSiteSettings } from "@/services/site-settings";
import { NavClient } from "./NavClient";

export async function Header() {
  const settings = await getSiteSettings();
  return <NavClient settings={settings} />;
}
