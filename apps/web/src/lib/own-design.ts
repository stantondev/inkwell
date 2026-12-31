import { PAGE_PATTERNS, homeBlocks, pagePattern, type ProfileHome } from "./profile-home";
import { LEGACY_THEME_MAP, PROFILE_FONTS, PROFILE_THEMES, type ProfileTheme } from "./profile-themes";

/**
 * A page wears one of two things: a Look (lib/page-looks.ts), or the writer's
 * own design (theme, colors, wallpaper, background picture, font, page effect,
 * custom CSS). A Look stands in for all of those, so a control for any of them
 * must never be shown as if it worked while a Look is on.
 */
export interface OwnDesign {
  profile_theme?: string | null;
  profile_background_color?: string | null;
  profile_accent_color?: string | null;
  profile_foreground_color?: string | null;
  profile_font?: string | null;
  profile_background_url?: string | null;
  profile_effect?: string | null;
  profile_css?: string | null;
  profile_home?: ProfileHome | null;
}

export function themeOf(id: string | null | undefined): ProfileTheme {
  const key = id ? LEGACY_THEME_MAP[id] ?? id : "default";
  return PROFILE_THEMES.find((t) => t.id === key) ?? PROFILE_THEMES[0];
}

const same = (a: string | null | undefined, b: string | undefined) => (a ?? "").toLowerCase() === (b ?? "").toLowerCase();

/** What's in a writer's own design, in words: what a Look is keeping safe underneath. */
export function ownDesignParts(d: OwnDesign, isPlus: boolean): string[] {
  const theme = themeOf(d.profile_theme);
  const parts = [`${theme.name} theme`];
  // Choosing a theme fills in its colors, so only different ones are the writer's own.
  const recolored =
    (d.profile_background_color && !same(d.profile_background_color, theme.vars["--profile-bg"])) ||
    (d.profile_accent_color && !same(d.profile_accent_color, theme.vars["--profile-accent"])) ||
    (d.profile_foreground_color && !same(d.profile_foreground_color, theme.vars["--profile-foreground"]));
  if (isPlus && recolored) parts.push("your own colors");
  const pattern = pagePattern(d.profile_home);
  if (pattern !== "none") parts.push(`${PAGE_PATTERNS.find((p) => p.id === pattern)!.label} wallpaper`);
  if (isPlus) {
    if (d.profile_background_url) parts.push("a background picture");
    const font = PROFILE_FONTS.find((f) => f.id === d.profile_font);
    if (font && font.id !== "default" && font.id !== theme.defaultFont) parts.push(`${font.name} font`);
    if (d.profile_effect) parts.push("a page effect");
    if (d.profile_css?.trim()) parts.push("custom CSS");
  }
  return parts;
}

/** What Arrange my page says about the entries on the page, which wins over the setting here. */
export function entriesSetInArrange(home: ProfileHome | null | undefined): { display: boolean; limit: number | null } {
  const config = home ? homeBlocks(home).find((b) => b.type === "entries")?.config : undefined;
  return { display: !!config?.display, limit: config?.limit ?? null };
}
