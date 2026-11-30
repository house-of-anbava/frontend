import { describe, it, expect } from "vitest";
import { buildThemeCss } from "./theme";

const validLight = {
  background: "#EEE6D9",
  surface: "#F6F0E6",
  text: "#4E2418",
  muted: "#7A6558",
  border: "#DAD0C6",
  primary: "#8A5530",
  accent: "#98623A",
};

const validDark = {
  background: "#1E120C",
  surface: "#2B1A12",
  text: "#EEE6D9",
  muted: "#A8968A",
  border: "#4A3123",
  primary: "#C58B5C",
  accent: "#C58B5C",
};

describe("buildThemeCss", () => {
  it("emits :root and .dark blocks for valid palettes", () => {
    const css = buildThemeCss({ light: validLight, dark: validDark });
    expect(css).toContain(":root{");
    expect(css).toContain(".dark{");
    expect(css).toContain("--background:#EEE6D9");
    expect(css).toContain("--primary:#8A5530");
  });

  it("includes all derived CSS variables from the 7 tokens", () => {
    const css = buildThemeCss({ light: validLight, dark: validDark });
    for (const v of [
      "--surface",
      "--card",
      "--popover",
      "--foreground",
      "--muted-foreground",
      "--border",
      "--input",
      "--muted",
      "--secondary",
      "--primary",
      "--ring",
      "--accent",
    ]) {
      expect(css).toContain(v);
    }
  });

  it("rejects the entire light palette when any token is not a valid hex", () => {
    const badLight = { ...validLight, primary: "red" };
    const css = buildThemeCss({ light: badLight, dark: validDark });
    expect(css).not.toContain(":root{");
    // dark block should still be emitted
    expect(css).toContain(".dark{");
  });

  it("rejects the entire dark palette when any token is not a valid hex", () => {
    const badDark = { ...validDark, background: "#GGGGGG" };
    const css = buildThemeCss({ light: validLight, dark: badDark });
    expect(css).toContain(":root{");
    expect(css).not.toContain(".dark{");
  });

  it("returns an empty string when both palettes are invalid", () => {
    const bad = { ...validLight, primary: "not-hex" };
    const css = buildThemeCss({ light: bad, dark: bad });
    expect(css).toBe("");
  });

  it("accepts lowercase hex letters", () => {
    const lower = { ...validLight, primary: "#8a5530" };
    const css = buildThemeCss({ light: lower, dark: validDark });
    expect(css).toContain("--primary:#8a5530");
  });

  it("rejects 3-digit shorthand hex", () => {
    const short = { ...validLight, primary: "#ABC" };
    const css = buildThemeCss({ light: short, dark: validDark });
    expect(css).not.toContain(":root{");
  });
});
