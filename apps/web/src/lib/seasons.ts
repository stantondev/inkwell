/**
 * Seasonal decorations: the site dresses up for a holiday, by itself, for a
 * few days around it. Halloween is the first; the rest go in SEASONS.
 *
 * How a season shows:
 *  - the root layout puts `data-season="<id>"` on <body> (colours, glows,
 *    cobwebs: CSS under `body[data-season="…"]` in globals.css)
 *  - `SeasonProvider` hands the id to client components (the logo's
 *    decorations, the drifting bats, the trick-or-treat pumpkin)
 *  - the favicon swaps to the season's own (public/favicon-<id>.svg)
 *
 * Off for a reader who turned decorations off: every holiday
 * (`settings.seasonal_decorations === false`) or just this one
 * (`settings.seasonal_hidden === "christmas-2026"`), with the
 * `inkwell-seasonal` cookie ("off" or that key) for signed-out visitors.
 * Never on a writer's custom domain or a downloaded site (their page is theirs). `INKWELL_SEASON=halloween|off` on the web server forces it, for
 * trying a season out of its dates.
 */

export type SeasonId = "halloween" | "christmas";

export interface Season {
  id: SeasonId;
  name: string;
  /** Inclusive start and exclusive end, as UTC month/day/hour. */
  from: { month: number; day: number; hour?: number };
  to: { month: number; day: number; hour?: number };
}

export const SEASONS: Season[] = [
  // A week of build-up, through the evening of the 31st everywhere (Hawaii's
  // Halloween night ends around 10:00 UTC on November 1).
  { id: "halloween", name: "Hallowe'en", from: { month: 10, day: 24 }, to: { month: 11, day: 1, hour: 12 } },
  // December 1 (the advent calendar's first door) through Boxing Day. The id
  // is "christmas"; everything readers see says "the holidays".
  { id: "christmas", name: "The holidays", from: { month: 12, day: 1 }, to: { month: 12, day: 27 } },
];

export const SEASON_COOKIE = "inkwell-seasonal";

function at(year: number, p: { month: number; day: number; hour?: number }): number {
  return Date.UTC(year, p.month - 1, p.day, p.hour ?? 0);
}

/** A stretch of the year, the same every year: UTC month/day/hour, start inclusive, end exclusive. */
export interface YearlyWindow {
  from: { month: number; day: number; hour?: number };
  to: { month: number; day: number; hour?: number };
}

/** Whether a yearly window is open at this moment. It may cross New Year. */
export function yearlyWindowOpen(date: Date, w: YearlyWindow): boolean {
  const t = date.getTime();
  const y = date.getUTCFullYear();
  // Try the window as starting this year and last year.
  for (const year of [y, y - 1]) {
    const from = at(year, w.from);
    let to = at(year, w.to);
    if (to <= from) to = at(year + 1, w.to);
    if (t >= from && t < to) return true;
  }
  return false;
}

/** The season running at this moment, if any (by date alone). */
export function seasonAt(date: Date = new Date()): SeasonId | null {
  return SEASONS.find((s) => yearlyWindowOpen(date, s))?.id ?? null;
}

function forced(): SeasonId | null | undefined {
  const v = typeof process !== "undefined" ? process.env.INKWELL_SEASON : undefined;
  if (!v) return undefined;
  if (v === "off") return null;
  return SEASONS.some((s) => s.id === v) ? (v as SeasonId) : undefined;
}

/** The season the site shows right now, by date (and the server override). */
export function siteSeason(date: Date = new Date()): SeasonId | null {
  const f = forced();
  return f === undefined ? seasonAt(date) : f;
}

/** One year's run of a season, e.g. "christmas-2026": the year it starts in. */
export function seasonKey(id: SeasonId, date: Date = new Date()): string {
  const s = SEASONS.find((x) => x.id === id);
  const y = date.getUTCFullYear();
  // Past New Year in a window that began in December, it's still last year's.
  const crosses = s && at(y, s.to) <= at(y, s.from);
  return `${id}-${crosses && date.getTime() < at(y, s.to) ? y - 1 : y}`;
}

/**
 * Whether this reader turned decorations off, for `season` or for good. The
 * account's answer comes first: someone who turned them back on in Settings
 * gets them everywhere, whatever an old cookie in another browser says.
 */
export function decorationsOff(
  settings: Record<string, unknown> | null | undefined,
  cookie: string | undefined,
  season: SeasonId | null,
  date: Date = new Date(),
): boolean {
  const key = season ? seasonKey(season, date) : null;
  if (settings?.seasonal_decorations === false) return true;
  if (key && settings?.seasonal_hidden === key) return true;
  if (settings?.seasonal_decorations === true) return false;
  return cookie === "off" || (key !== null && cookie === key);
}

export function seasonName(id: SeasonId | null): string | null {
  return SEASONS.find((s) => s.id === id)?.name ?? null;
}
