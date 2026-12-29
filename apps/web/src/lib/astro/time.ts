/**
 * Turning the clock time on a birth certificate into a moment in UTC, using
 * the browser's own time zone history (so a 1989 birth gets 1989's daylight
 * saving rules). No library and no server.
 */

/** Minutes the zone was ahead of UTC at that moment. */
export function offsetMinutes(utcMs: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    era: "short",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
  }).formatToParts(new Date(utcMs));
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  const era = parts.find((p) => p.type === "era")?.value;
  const year = era === "BC" ? 1 - get("year") : get("year");
  const wall = Date.UTC(2000, get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  const wallMs = new Date(wall).setUTCFullYear(year);
  return Math.round((wallMs - Math.floor(utcMs / 1000) * 1000) / 60000);
}

/**
 * The UTC moment for a local clock time in a zone. A time that happened twice
 * (clocks going back) gives the first one; a time that never happened (clocks
 * going forward) is read with the offset from before the change.
 */
export function wallTimeToUtc(
  year: number, month: number, day: number, hour: number, minute: number, timeZone: string
): Date {
  const wall = new Date(Date.UTC(2000, month - 1, day, hour, minute)).setUTCFullYear(year);
  const first = wall - offsetMinutes(wall, timeZone) * 60000;
  const second = wall - offsetMinutes(first, timeZone) * 60000;
  const reads = (ms: number) => ms + offsetMinutes(ms, timeZone) * 60000 === wall;
  const real = [first, second].filter(reads);
  const utc = real.length ? Math.min(...real) : Math.max(first, second);
  return new Date(utc);
}

export function validTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return true;
  } catch {
    return false;
  }
}

/** Zones newer than some browsers' time zone data, and the zone they were split from. */
const OLDER_ZONE: Record<string, string> = {
  "America/Coyhaique": "America/Santiago",
  "America/Ciudad_Juarez": "America/Ojinaga",
  "Europe/Kyiv": "Europe/Kiev",
  "America/Nuuk": "America/Godthab",
  "Asia/Kolkata": "Asia/Calcutta",
  "Asia/Ho_Chi_Minh": "Asia/Saigon",
  "Asia/Yangon": "Asia/Rangoon",
  "Asia/Kathmandu": "Asia/Katmandu",
};

/** A zone name this browser can use, or null. */
export function usableTimeZone(timeZone: string): string | null {
  if (validTimeZone(timeZone)) return timeZone;
  const older = OLDER_ZONE[timeZone];
  return older && validTimeZone(older) ? older : null;
}
