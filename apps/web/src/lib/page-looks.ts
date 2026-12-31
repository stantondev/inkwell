import type { ProfileBlock } from "./profile-home";
import type { ProfileStyles } from "./profile-styles";

/**
 * Looks: whole designs a writer can put on their profile page. Each has a
 * lit scene at the top and its own colours, type and cards, by day and in the
 * evening (the reader's dark mode or clock decides, app/[username]/looks/look-time.ts).
 *
 * How they work, and what keeps them simple:
 *
 * - `profile_home.look` names one, or the key is missing. Without a Look the
 *   page is drawn exactly as it always was, by the same code.
 * - Every Look draws **the same HTML**. Only `data-look` on the page's wrapper
 *   differs, and looks.css does the rest. That's what lets Decorate show the
 *   next Look under a finger mid-swipe with a plain copy of the page. A design
 *   that needs its own piece of markup adds it for all of them and hides it
 *   with CSS where it isn't used (the scissors, the inked lines, the taskbar).
 * - While a Look is on it stands in for the writer's theme, own colours, font,
 *   pattern, background picture and custom CSS. They stay saved, so taking the
 *   Look off gives back the page as it was.
 *
 * Ids are stored: never rename one. Must match `@looks` in
 * apps/api/lib/inkwell/profile_home.ex (a test reads this file).
 */
export const PAGE_LOOKS = [
  { id: "train", name: "Sleeper train", blurb: "A lamp, a cup of tea and a mountain lake going by.", scene: "a sleeper train compartment" },
  { id: "kitchen", name: "Kitchen table", blurb: "Red gingham, lemons in a bowl, the kettle just off.", scene: "a sunny kitchen" },
  { id: "green", name: "Greenhouse", blurb: "Monstera, a fern and a brass watering can.", scene: "a greenhouse" },
  { id: "bedroom", name: "Bedroom wall, 2004", blurb: "Lava lamp, burned CDs and heart lights.", scene: "a bedroom desk in 2004" },
  { id: "desktop", name: "Home computer, 1999", blurb: "Your page in windows, on a pixel lake.", scene: "a pixel landscape" },
  { id: "shore", name: "Wish you were here", blurb: "Beach huts, a lighthouse and airmail edges.", scene: "beach huts and a lighthouse" },
  { id: "record", name: "Record sleeve", blurb: "A spinning record and stripes down the page.", scene: "a record playing" },
  { id: "zine", name: "Photocopied zine", blurb: "Torn paper, hot pink and typewriter type.", scene: "a photocopied eye on torn paper" },
  { id: "atlas", name: "Star atlas", blurb: "An old star chart with its own constellation.", scene: "a chart of the stars" },
  { id: "catalog", name: "Card catalog", blurb: "Library drawers, ruled cards, date due.", scene: "a library card catalog" },
  { id: "roses", name: "Black roses", blurb: "Candles, dark roses and a stone window.", scene: "roses and candles by a stone window" },
  { id: "fresh", name: "Fresh page", blurb: "Clean paper and one line of blue ink.", scene: "a fountain pen on clean paper" },
] as const;

export type LookId = (typeof PAGE_LOOKS)[number]["id"];

/** The type each Look is set in, by the name its font files carry (the website download packs only these). */
export const LOOK_FAMILIES: Record<LookId, string[]> = {
  train: ["Jost"],
  kitchen: ["Karla", "Lobster Two"],
  green: ["Nunito", "Young Serif"],
  bedroom: ["Fredoka"],
  desktop: ["VT323"],
  shore: ["Nunito", "Oleo Script"],
  record: ["Work Sans", "Shrikhand"],
  zine: ["Special Elite", "Rubik Mono One"],
  atlas: ["IM Fell English", "IM Fell English SC"],
  catalog: ["Courier Prime"],
  roses: ["Cormorant Garamond", "Pirata One"],
  fresh: [],
};
/** Signatures, in every Look without a hand of its own. */
export const LOOK_HAND = "Caveat";

export function lookOf(home: { look?: string | null } | null | undefined): LookId | null {
  return PAGE_LOOKS.find((l) => l.id === home?.look)?.id ?? null;
}

export function lookInfo(id: LookId) {
  return PAGE_LOOKS.find((l) => l.id === id)!;
}

/** Bump when a picture in public/looks changes: browsers keep them. */
export const LOOKS_ART_VERSION = 2;

/** The scene at the top of a Look. Also what its button in Decorate shows. */
export function sceneUrl(id: LookId, time: "day" | "night", wide = false): string {
  return `/looks/${id}-${time}${wide ? "-wide" : ""}.webp?v=${LOOKS_ART_VERSION}`;
}

/**
 * On a computer the scene runs right across the page: the phone's picture with
 * this much more of the room on each side of it, in widths of the phone's
 * picture. looks.css says the same with --lk-xl and --lk-xr (a test compares
 * them). The middle is the phone's picture exactly, so everything placed on it
 * by % (stickers, the drawer labels, steam) stays put at every size.
 */
export const SCENE_SIDES: Record<LookId, [left: number, right: number]> = {
  train: [0.5, 0.5],
  kitchen: [0.5, 0.5],
  green: [0.5, 0.5],
  bedroom: [0.5, 0.5],
  desktop: [0.5, 0.5],
  shore: [0.5, 0.5],
  record: [0.5, 0.5],
  zine: [0.9, 0.1],
  atlas: [0.5, 0.5],
  catalog: [0.5, 0.5],
  roses: [0.5, 0.5],
  fresh: [0.62, 0.38],
};

/**
 * What the page's blocks are styled with while a Look is on. Every value is a
 * variable looks.css sets, never a colour, so blocks draw the same HTML in all
 * of them and change with the time of day on their own. Cards are marked by
 * their corner class (`lk-card`) and get everything else from there.
 */
export const LOOK_STYLES: ProfileStyles = {
  page: {},
  surface: {},
  accent: "var(--lk-acc)",
  onAccent: "var(--lk-on-acc)",
  muted: "var(--lk-mut)",
  foreground: "var(--lk-fg)",
  border: "var(--lk-line)",
  themeClass: "",
  borderRadius: "lk-card",
  look: true,
};

/** What a sticker on the scene is anchored to, in place of a block's id. */
export const SCENE_ANCHOR = "scene";

/** The colour of stickers that take the page's accent: the one its cards use. */
export const LOOK_STICKER_ACCENT = "var(--lk-sticker)";

// ── Cards side by side on phones ─────────────────────────────────────────

const words = (s: string | undefined) => (s ?? "").trim().length;

/**
 * Whether a card fits half a phone's width: the writer's own choice if they
 * made one, else what's in it. Two halves in a row sit side by side.
 */
export function fitsHalf(block: ProfileBlock): boolean {
  if (!canBeHalf(block)) return false;
  if (block.phone) return block.phone === "half";
  const c = block.config ?? {};
  switch (block.type) {
    case "photo":
    case "countdown":
    case "rss":
    case "tags":
    case "top_pals":
      return true;
    case "now":
      return (c.items ?? []).every((i) => words(i.label) + words(i.value) <= 26);
    case "links":
      return (c.items ?? []).every((i) => words(i.label) <= 18);
    case "quote":
      return words(c.text) + words(c.cite) <= 90;
    case "note":
      return words(c.title) <= 24 && words(c.body) <= 110;
    default:
      return false;
  }
}

/** Cards that can be made half a phone wide at all (a guestbook or a player can't). */
export function canBeHalf(block: ProfileBlock): boolean {
  return ["photo", "countdown", "rss", "tags", "top_pals", "now", "links", "quote", "note"].includes(block.type);
}

/**
 * The cards of one row of the page, in reading order, that really do sit side
 * by side: a half card with no half beside it takes the whole width, so a row
 * never has a hole in it. Returns their ids.
 */
export function pairedHalves(blocks: ProfileBlock[]): Set<string> {
  const paired = new Set<string>();
  for (let i = 0; i < blocks.length; i++) {
    if (fitsHalf(blocks[i]) && blocks[i + 1] && fitsHalf(blocks[i + 1])) {
      paired.add(blocks[i].id);
      paired.add(blocks[i + 1].id);
      i++;
    }
  }
  return paired;
}
