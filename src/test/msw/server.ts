import { setupServer } from "msw/node";
import { itemHandlers } from "./handlers/items";
import { siteSettingsHandlers } from "./handlers/site-settings";

export const server = setupServer(...itemHandlers, ...siteSettingsHandlers);
