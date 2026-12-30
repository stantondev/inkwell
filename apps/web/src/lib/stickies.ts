/** Stickies: short posts (no title, up to 500 characters) drawn as sticky notes. */

export const STICKY_MAX_CHARS = 500;

export const STICKY_COLORS = [
  { id: "yellow", label: "Yellow" },
  { id: "pink", label: "Pink" },
  { id: "blue", label: "Blue" },
  { id: "green", label: "Green" },
  { id: "lilac", label: "Lilac" },
  { id: "peach", label: "Peach" },
] as const;

export type StickyColor = (typeof STICKY_COLORS)[number]["id"];

/**
 * A small, stable tilt for each sticky (-1.4° to 1.4°) so a board of them
 * looks hand-placed. Derived from the id so it's the same on every render.
 */
export function stickyTilt(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return ((Math.abs(h) % 29) - 14) / 10;
}

/** Window event that opens the Jot composer from anywhere (sidebar, menu, feed prompt). */
export const OPEN_JOT_EVENT = "inkwell-open-jot";

export function openJot() {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(OPEN_JOT_EVENT));
}

/** Opens the Jot composer with a new sticky starting from `text` (Share into Inkwell). */
export function openJotWithText(text: string) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(OPEN_JOT_EVENT, { detail: { text } }));
  }
}

/** What a sticky is being jotted about: shown above the note as a hint, never part of its text. */
export interface JotAbout {
  /** Kept on the sticky as its writing prompt, so its writer can find it again. */
  id: string;
  label: string;
  text: string;
}

/** Opens the Jot composer for a short thought about something (a part of your birth chart). */
export function openJotAbout(about: JotAbout) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(OPEN_JOT_EVENT, { detail: { about } }));
  }
}
