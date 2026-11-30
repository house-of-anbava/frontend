import { setupServer } from "msw/node";
import { itemHandlers } from "./handlers/items";

export const server = setupServer(...itemHandlers);
