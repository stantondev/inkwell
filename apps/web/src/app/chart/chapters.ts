/**
 * The chart page is read a chapter at a time. This is the list of chapters for one chart (a chart made without
 * a birth time has no "areas of life" and no dated years), and how an address like `/chart#planets` finds its
 * chapter. No React here, so it can be tested on its own.
 */

export type ChapterId = "overview" | "portrait" | "planets" | "aspects" | "houses" | "patterns" | "now" | "years";

export interface Chapter {
  id: ChapterId;
  /** The short name on the chapter bar. */
  tab: string;
  /** The chapter's own heading. */
  title: string;
  /** What is in it, in a line, for the overview's cards. */
  blurb: string;
}

const ALL: Chapter[] = [
  { id: "overview", tab: "Start here", title: "Your chart at a glance", blurb: "Its name, your three main signs and what stands out." },
  { id: "portrait", tab: "Big picture", title: "The big picture", blurb: "Your chart as a whole, before any single planet: what leads, how it is spread, what it is made of." },
  { id: "planets", tab: "Planets", title: "Your planets, one by one", blurb: "Each planet is a part of you. Open one to read its sign and where in your life it shows up." },
  { id: "aspects", tab: "How they get along", title: "How your planets get along", blurb: "Which parts of you help each other and which pull against each other, strongest first." },
  { id: "houses", tab: "Areas of life", title: "Twelve areas of your life", blurb: "Money, home, love, work: which planets sit in each, and which planet looks after it." },
  { id: "patterns", tab: "Shapes", title: "Shapes your planets make together", blurb: "Triangles, crosses and crowds: several planets read as one thing." },
  { id: "now", tab: "Sky now", title: "The sky now", blurb: "What the slow planets are doing to your chart today." },
  { id: "years", tab: "Years", title: "Your years", blurb: "The turning points everyone meets, dated for your life." },
];

/** The chapters this chart has, in reading order. */
export function chaptersFor(has: { houses: boolean; patterns: boolean; years: boolean }): Chapter[] {
  return ALL.filter((c) => (c.id === "houses" ? has.houses : c.id === "patterns" ? has.patterns : c.id === "years" ? has.years : true));
}

export type HashTarget =
  /** A chapter, and perhaps one thing in it to open: a planet's row, or the list of what you've written. */
  | { kind: "chapter"; chapter: ChapterId; open?: string; part?: "writing" }
  /** The "on your page" control at the top. */
  | { kind: "page" };

/**
 * Where an address points. `#planets` is a chapter; `#planet-mars` is the planets chapter with Mars open;
 * `#writing` is the list of what you've written; `#your-page` is the page control. A chapter this chart
 * doesn't have, or anything unknown, is null (stay where you are).
 */
export function parseHash(hash: string | null | undefined, chapters: Chapter[]): HashTarget | null {
  const id = (hash ?? "").replace(/^#/, "").trim().toLowerCase();
  if (!id) return null;
  if (id === "your-page") return { kind: "page" };
  if (id === "writing") return { kind: "chapter", chapter: "overview", part: "writing" };
  const planet = /^planet-([a-z]{2,10})$/.exec(id);
  if (planet) return { kind: "chapter", chapter: "planets", open: planet[1] };
  const found = chapters.find((c) => c.id === id);
  return found ? { kind: "chapter", chapter: found.id } : null;
}

/** The chapter before or after this one, or null at either end. */
export function neighbour(chapters: Chapter[], current: ChapterId, step: -1 | 1): Chapter | null {
  const at = chapters.findIndex((c) => c.id === current);
  return at < 0 ? null : chapters[at + step] ?? null;
}

/** Which chapter an arrow key on the chapter bar moves to. Home and End jump to the ends; the arrows wrap. */
export function keyTarget(chapters: Chapter[], current: ChapterId, key: string): ChapterId | null {
  const at = chapters.findIndex((c) => c.id === current);
  if (at < 0) return null;
  const n = chapters.length;
  switch (key) {
    case "ArrowRight": case "ArrowDown": return chapters[(at + 1) % n].id;
    case "ArrowLeft": case "ArrowUp": return chapters[(at - 1 + n) % n].id;
    case "Home": return chapters[0].id;
    case "End": return chapters[n - 1].id;
    default: return null;
  }
}

/** Where the chapter you were on is remembered, in this browser. */
export const CHAPTER_KEY = "inkwell-chart-chapter";
