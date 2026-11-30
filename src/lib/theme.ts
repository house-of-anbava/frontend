const HEX_RE = /^#[0-9a-fA-F]{6}$/;

/** Returns the value unchanged if it is a valid 6-digit hex color; else null. */
function safeHex(value: string): string | null {
  return HEX_RE.test(value) ? value : null;
}

export interface ThemePalette {
  background: string;
  surface: string;
  text: string;
  muted: string;
  border: string;
  primary: string;
  accent: string;
}

/**
 * Maps the 7 theme tokens to all CSS custom properties that derive from them.
 * Returns null if ANY token fails hex validation — the whole palette is rejected
 * rather than emitting a partial override.
 */
function buildVars(p: ThemePalette): string | null {
  const bg = safeHex(p.background);
  const surface = safeHex(p.surface);
  const text = safeHex(p.text);
  const muted = safeHex(p.muted);
  const border = safeHex(p.border);
  const primary = safeHex(p.primary);
  const accent = safeHex(p.accent);

  if (!bg || !surface || !text || !muted || !border || !primary || !accent) return null;

  return [
    `--background:${bg}`,
    `--surface:${surface}`,
    // card and popover share the surface colour
    `--card:${surface}`,
    `--popover:${surface}`,
    `--foreground:${text}`,
    `--card-foreground:${text}`,
    `--popover-foreground:${text}`,
    `--secondary-foreground:${text}`,
    `--muted-foreground:${muted}`,
    // border drives the border, input, muted background, and secondary tokens
    `--border:${border}`,
    `--input:${border}`,
    `--muted:${border}`,
    `--secondary:${border}`,
    // primary drives the ring and sidebar accent
    `--primary:${primary}`,
    `--ring:${primary}`,
    `--accent:${accent}`,
  ].join(";");
}

/**
 * Generates a `<style>` body that overrides CSS custom properties for `:root`
 * (light theme) and `.dark` (dark theme).  Returns an empty string when both
 * palettes fail validation — the caller should not render the style tag.
 */
export function buildThemeCss(theme: { light: ThemePalette; dark: ThemePalette }): string {
  const lightVars = buildVars(theme.light);
  const darkVars = buildVars(theme.dark);
  const parts: string[] = [];
  if (lightVars) parts.push(`:root{${lightVars}}`);
  if (darkVars) parts.push(`.dark{${darkVars}}`);
  return parts.join("");
}
