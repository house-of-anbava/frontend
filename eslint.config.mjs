import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import boundaries from "eslint-plugin-boundaries";

const ELEMENTS = [
  { type: "app", pattern: "src/app/**/*" },
  { type: "features", pattern: "src/features/*", capture: ["feature"] },
  { type: "ui", pattern: "src/ui/**/*" },
  { type: "services", pattern: "src/services/**/*" },
  { type: "store", pattern: "src/store/**/*" },
  { type: "hooks", pattern: "src/hooks/**/*" },
  { type: "lib", pattern: "src/lib/**/*" },
  { type: "config", pattern: "src/config/**/*" },
  { type: "providers", pattern: "src/providers/**/*" },
  { type: "types", pattern: "src/types/**/*" },
];

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
  {
    plugins: { boundaries },
    settings: {
      "boundaries/elements": ELEMENTS,
      "boundaries/ignore": ["**/*.test.*", "**/*.spec.*", "src/test/**/*"],
      "boundaries/legacy-templates": false,
    },
    rules: {
      "boundaries/dependencies": [
        "error",
        {
          default: "disallow",
          rules: [
            {
              from: { type: "app" },
              allow: { to: { type: ["features", "ui", "lib", "services", "config", "hooks", "store", "types", "providers"] } },
            },
            {
              from: { type: "features" },
              allow: [
                { to: { type: "features", internalPath: "index.ts" } },
                { to: { type: ["ui", "lib", "services", "config", "hooks", "types"] } },
              ],
            },
            { from: { type: "ui" }, allow: { to: { type: ["lib", "hooks", "ui"] } } },
            { from: { type: "services" }, allow: { to: { type: ["lib", "config", "types", "services"] } } },
            { from: { type: "store" }, allow: { to: { type: ["lib", "types"] } } },
            { from: { type: "hooks" }, allow: { to: { type: ["lib", "types"] } } },
            { from: { type: "providers" }, allow: { to: { type: ["lib", "types", "store", "hooks", "config"] } } },
            { from: { type: "config" }, allow: { to: { type: "types" } } },
            { from: { type: "lib" }, allow: [] },
            { from: { type: "types" }, allow: [] },
          ],
        },
      ],
    },
  },
]);
