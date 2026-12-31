import { PAGE_LOOKS, type LookId } from "./page-looks";
import type { PagePattern } from "./profile-home";

/**
 * Looks inside setup (/welcome): which to show first, and what each does to the
 * house, whose paint and wallpaper answer whatever is picked for the page.
 */

/** What someone into these things is likely to want on their page (interest ids, lib/onboarding.ts). */
export const LOOK_INTERESTS: Record<LookId, string[]> = {
  train: ["travel", "letters", "fiction"],
  kitchen: ["food", "family", "humor"],
  green: ["nature", "wellbeing"],
  bedroom: ["oldweb", "music", "humor"],
  desktop: ["oldweb", "tech", "games"],
  shore: ["travel", "photos", "letters"],
  record: ["music", "film"],
  zine: ["art", "news", "humor"],
  atlas: ["stars", "ideas"],
  catalog: ["books", "fiction", "news"],
  roses: ["poetry", "fiction", "film"],
  fresh: ["diary", "poetry", "wellbeing"],
};

/** All twelve, the ones that fit what they picked first. The usual order otherwise. */
export function looksFor(interestIds: string[]): LookId[] {
  const fit = (id: LookId) => LOOK_INTERESTS[id].reduce((n, i, at) => n + (interestIds.includes(i) ? 10 - at : 0), 0);
  return PAGE_LOOKS.map((l) => l.id).sort((a, b) => fit(b) - fit(a));
}

export interface HousePaint {
  wall: string;
  roof: string;
  door: string;
  trim: string;
}

/** The house in each Look's colors, and the paper seen through its windows. */
export const LOOK_HOUSE: Record<LookId, HousePaint & { paper: PagePattern }> = {
  train: { wall: "#8c3b2c", roof: "#35232c", door: "#d99a5b", trim: "#f0d3ae", paper: "stripes" },
  kitchen: { wall: "#fff4dc", roof: "#c62f22", door: "#c62f22", trim: "#f3c14e", paper: "gingham" },
  green: { wall: "#dcebcf", roof: "#28774a", door: "#b8863b", trim: "#fbfdf3", paper: "leaves" },
  bedroom: { wall: "#ff9fcd", roof: "#6d2fae", door: "#5fd3e6", trim: "#ffe3f4", paper: "confetti" },
  desktop: { wall: "#d9d6cd", roof: "#1b2c9e", door: "#37803d", trim: "#a9a69c", paper: "grid" },
  shore: { wall: "#bfe0ea", roof: "#b52c23", door: "#f0b429", trim: "#fffdf6", paper: "waves" },
  record: { wall: "#f0c27a", roof: "#8f4a12", door: "#a5321a", trim: "#fff3d6", paper: "stripes" },
  zine: { wall: "#efeee9", roof: "#121214", door: "#ff4a8d", trim: "#8b8b90", paper: "dots" },
  atlas: { wall: "#f1e4c4", roof: "#223064", door: "#b03a25", trim: "#c9ad6d", paper: "stars" },
  catalog: { wall: "#a7683a", roof: "#4b2712", door: "#9b2a22", trim: "#fcf3da", paper: "lines" },
  roses: { wall: "#5b2337", roof: "#1d0a13", door: "#c9405a", trim: "#8e6a72", paper: "leaves" },
  fresh: { wall: "#ffffff", roof: "#1f3fc0", door: "#1f3fc0", trim: "#c9d2ee", paper: "lines" },
};
