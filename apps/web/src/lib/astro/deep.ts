/**
 * The older techniques of chart reading, worked out from a stored chart: day or
 * night chart (sect), the shape the planets make, the strongest planet, house
 * rulers, dispositors and mutual reception, decans, fixed stars, the sky at any
 * other moment (transits) and the cycles everyone meets at about the same age.
 *
 * A chart is a moment: the positions themselves say when it was, so the birth
 * moment is worked back out here, on the reader's own device, for the cycles.
 */
import {
  PLANETS, POINTS, arc, aspectsOf, chironLongitude, cuspsOf, houseOf, longitudeOf, meanNode,
  norm360, signIndex,
  type Planet, type PointKey, type StoredChart,
} from "./chart";
import { SiderealTime } from "astronomy-engine";
import { dignityOf } from "./insight";

/* ───────────── Sect ───────────── */

export type Sect = "day" | "night";

/** A day chart has the Sun above the horizon. Needs a birth time. */
export function sectOf(chart: StoredChart): Sect | null {
  if (chart.asc == null) return null;
  return norm360(chart.points.sun.lon - chart.asc) >= 180 ? "day" : "night";
}

/* ───────────── Chart shape (Marc Edmund Jones) ───────────── */

export type Shape = "bundle" | "bowl" | "bucket" | "locomotive" | "seesaw" | "splay" | "splash";

export interface ShapeResult {
  shape: Shape;
  /** Bucket: the planet standing alone. Bowl and locomotive: the planet leading the group clockwise. */
  lead?: Planet;
}

export function shapeOf(chart: StoredChart): ShapeResult {
  const sorted = PLANETS.map((p) => ({ p, lon: chart.points[p].lon })).sort((a, b) => a.lon - b.lon);
  const n = sorted.length;
  // gap[i]: the empty stretch after planet i, going on round the zodiac.
  const gap = sorted.map((s, i) => norm360(sorted[(i + 1) % n].lon - s.lon));
  const biggest = Math.max(...gap);
  const at = gap.indexOf(biggest);
  const leader = sorted[(at + 1) % n].p;

  if (biggest >= 240) return { shape: "bundle" };
  if (biggest >= 170) return { shape: "bowl", lead: leader };

  // Bucket: nine planets within half the sky, and one alone on the far side, a clear sixth of the circle
  // from either end of them. A loner nearer than that is only the front of a locomotive.
  for (let i = 0; i < n; i++) {
    const before = gap[(i - 1 + n) % n];
    const after = gap[i];
    if (before < 60 || after < 60) continue;
    const rest = sorted.filter((_, j) => j !== i).map((s) => s.lon);
    const restGap = Math.max(...rest.map((lon, j) => norm360(rest[(j + 1) % rest.length] - lon)));
    if (restGap >= 175) return { shape: "bucket", lead: sorted[i].p };
  }

  // Locomotive: about a third of the sky empty and the planets strung round the rest without another
  // wide break. Checked before the seesaw, which needs two real gaps.
  const second = [...gap].sort((a, b) => b - a)[1];
  if (biggest >= 105 && second <= 75) return { shape: "locomotive", lead: leader };

  const wide = gap.map((g, i) => ({ g, i })).filter((x) => x.g >= 60).sort((a, b) => b.g - a.g);
  if (wide.length >= 2) {
    const [a, b] = wide;
    const between = Math.min((b.i - a.i + n) % n, (a.i - b.i + n) % n);
    if (between >= 2) return { shape: "seesaw" };
  }
  if (biggest >= 105) return { shape: "locomotive", lead: leader };
  if (biggest < 65 && gap.filter((g) => g >= 20).length >= 7) return { shape: "splash" };
  return { shape: "splay" };
}

/* ───────────── Rulers, dispositors, reception ───────────── */

/** Traditional rulers, Aries first: the seven visible planets. */
export const TRADITIONAL_RULERS: Planet[] = [
  "mars", "venus", "mercury", "moon", "sun", "mercury",
  "venus", "mars", "jupiter", "saturn", "saturn", "jupiter",
];

export interface HouseRuler {
  house: number;
  sign: number;
  ruler: Planet;
  /** The house the ruler sits in. */
  inHouse: number;
}

/** For each house: the sign on its cusp, that sign's ruler, and where the ruler is. Needs a birth time. */
export function houseRulers(chart: StoredChart): HouseRuler[] | null {
  const cusps = cuspsOf(chart);
  if (!cusps) return null;
  return cusps.map((cusp, i) => {
    const sign = signIndex(cusp);
    const ruler = TRADITIONAL_RULERS[sign];
    return { house: i + 1, sign, ruler, inHouse: houseOf(chart.points[ruler].lon, cusps) };
  });
}

const signOfPlanet = (chart: StoredChart, p: Planet) => signIndex(chart.points[p].lon);

/** Pairs of planets each in a sign the other rules. */
export function mutualReceptions(chart: StoredChart): [Planet, Planet][] {
  const seven = PLANETS.slice(0, 7);
  const found: [Planet, Planet][] = [];
  for (let i = 0; i < seven.length; i++) {
    for (let j = i + 1; j < seven.length; j++) {
      const a = seven[i];
      const b = seven[j];
      if (TRADITIONAL_RULERS[signOfPlanet(chart, a)] === b && TRADITIONAL_RULERS[signOfPlanet(chart, b)] === a) {
        found.push([a, b]);
      }
    }
  }
  return found;
}

/** The one planet in its own sign that every other planet's chain of rulers ends at, if there is one. */
export function finalDispositor(chart: StoredChart): Planet | null {
  const end = (p: Planet): Planet | null => {
    const seen = new Set<Planet>();
    let at = p;
    for (;;) {
      const ruler = TRADITIONAL_RULERS[signOfPlanet(chart, at)];
      if (ruler === at) return at;
      if (seen.has(at)) return null;
      seen.add(at);
      at = ruler;
    }
  };
  const ends = PLANETS.map(end);
  return ends[0] && ends.every((e) => e === ends[0]) ? ends[0] : null;
}

/* ───────────── The strongest planet ───────────── */

export interface Strength {
  planet: Planet;
  score: number;
  /** Plain reasons, each written to follow "It": "sits in one of the four strongest places in a chart". */
  reasons: string[];
}

/** The reasons as one sentence: "It sits in one of the four strongest places in a chart and …". */
export function whyLine(reasons: string[], most = reasons.length): string {
  const use = reasons.slice(0, most);
  if (!use.length) return "";
  const list = use.length === 1 ? use[0] : `${use.slice(0, -1).join(", ")} and ${use[use.length - 1]}`;
  return `It ${list}.`;
}

/** Planets ranked by how much weight they carry in the chart, with plain reasons. */
export function strengthsOf(chart: StoredChart): Strength[] {
  const cusps = cuspsOf(chart);
  const aspects = aspectsOf(chart);
  const ascRuler = chart.asc != null ? TRADITIONAL_RULERS[signIndex(chart.asc)] : null;
  const sunRuler = TRADITIONAL_RULERS[signOfPlanet(chart, "sun")];
  const moonRuler = chart.has_time ? TRADITIONAL_RULERS[signOfPlanet(chart, "moon")] : null;

  const out = PLANETS.map((planet): Strength => {
    let score = 0;
    const reasons: string[] = [];
    const lon = chart.points[planet].lon;
    const dignity = dignityOf(planet, signIndex(lon));
    if (dignity === "domicile") { score += 5; reasons.push("is in the sign where it is most itself"); }
    if (dignity === "exaltation") { score += 4; reasons.push("is in a sign that brings out its best"); }

    if (chart.asc != null && chart.mc != null) {
      const angles: [string, number][] = [
        ["was rising on the horizon when you were born", chart.asc], ["was at the top of the sky when you were born", chart.mc],
        ["was setting on the horizon when you were born", chart.asc + 180], ["was at the lowest point of the sky when you were born", chart.mc + 180],
      ];
      const hit = angles.find(([, a]) => Math.abs(arc(lon, a)) <= 8);
      if (hit) { score += hit[1] === chart.asc || hit[1] === chart.mc ? 7 : 5; reasons.push(hit[0]); }
      else if (cusps && [1, 4, 7, 10].includes(houseOf(lon, cusps))) { score += 2; reasons.push("sits in one of the four strongest places in a chart"); }
    }
    // Each sign has a planet said to be in charge of it; one planet can be in charge of several of yours.
    const charges: string[] = [];
    if (planet === ascRuler) { score += 5; charges.push("your rising sign"); }
    if (planet === sunRuler && planet !== "sun") { score += 3; charges.push("your Sun sign"); }
    if (planet === moonRuler && planet !== "moon") { score += 2; charges.push("your Moon sign"); }
    if (charges.length) {
      const signs = charges.length === 1 ? charges[0] : `${charges.slice(0, -1).join(", ")} and ${charges[charges.length - 1]}`;
      reasons.push(`is the planet in charge of ${charges.length > 1 ? "both " : ""}${signs}`.replace("both your rising sign, ", "your rising sign, "));
    }
    if (planet === "sun" || planet === "moon") score += 2;

    const mine = aspects.filter((a) => a.a === planet || a.b === planet);
    const weight = mine.reduce((sum, a) => sum + (a.orb <= 1 ? 2 : a.orb <= 3 ? 1.25 : 0.75), 0);
    score += weight;
    if (mine.length >= 6) reasons.push(`is linked to ${mine.length} other planets and points`);
    const tight = mine.filter((a) => a.orb <= 1 && (a.a === "sun" || a.b === "sun" || a.a === "moon" || a.b === "moon") && planet !== "sun" && planet !== "moon");
    if (tight.length) { score += 2; reasons.push("is closely tied to your Sun or Moon"); }
    return { planet, score: Math.round(score * 10) / 10, reasons };
  });
  return out.sort((a, b) => b.score - a.score);
}

/* ───────────── Decans and degrees ───────────── */

/** Which third of its sign a longitude is in: 0, 1 or 2. */
export function decanOf(lon: number): 0 | 1 | 2 {
  return Math.min(2, Math.floor((norm360(lon) % 30) / 10)) as 0 | 1 | 2;
}

/** The sign a decan borrows its flavor from (the same element, counted on from the sign itself). */
export function decanSign(lon: number): number {
  return (signIndex(lon) + decanOf(lon) * 4) % 12;
}

export function degreeNote(lon: number): "first" | "last" | null {
  const d = norm360(lon) % 30;
  return d < 1 ? "first" : d >= 29 ? "last" : null;
}

/* ───────────── The birth moment, worked back out ───────────── */

const DAY = 86400000;

function bisect(f: (t: number) => number, lo: number, hi: number): number {
  let a = f(lo);
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    const m = f(mid);
    if ((a <= 0) === (m <= 0)) { lo = mid; a = m; } else hi = mid;
  }
  return (lo + hi) / 2;
}

/**
 * The moment the chart was cast for, from the positions alone: Neptune gives
 * the year, the Sun the day, the Moon the hour. Good to a few minutes with a
 * birth time, to the day without. Null if the positions fit no date 1900–2064.
 */
export function birthMoment(chart: StoredChart): Date | null {
  const sun = chart.points.sun.lon;
  const neptune = chart.points.neptune.lon;
  let best: { t: number; miss: number } | null = null;
  for (let year = 1900; year <= 2064; year++) {
    // The Sun is at 0° Aries near 20 March; walk on from there.
    const guess = Date.UTC(year, 2, 20) + (sun / 360) * 365.2422 * DAY;
    const miss = Math.abs(arc(longitudeOf("neptune", new Date(guess)), neptune));
    if (!best || miss < best.miss) best = { t: guess, miss };
  }
  if (!best || best.miss > 2) return null;
  let t = bisect((x) => arc(sun, longitudeOf("sun", new Date(x))), best.t - 4 * DAY, best.t + 4 * DAY);
  if (chart.has_time) {
    const moon = chart.points.moon.lon;
    const f = (x: number) => arc(moon, longitudeOf("moon", new Date(x)));
    if (Math.abs(f(t)) < 12) t = bisect(f, t - DAY, t + DAY);
  }
  return new Date(t);
}

/**
 * The calendar day at the birthplace. `birthMoment` is in UTC, and an evening birth in the Americas is already
 * "tomorrow" in UTC, so the film once showed the day after the real one, which reads as a wrong chart.
 * The birthplace's longitude falls out of the chart itself (the Midheaven gives the local star time;
 * compare it with Greenwich's), and the longitude gives local time. `sureOfDay` is false within 90 minutes of
 * local midnight, where clock time and sun time can disagree about the day.
 */
export function birthDay(chart: StoredChart): { at: Date; sureOfDay: boolean } | null {
  const born = birthMoment(chart);
  if (!born) return null;
  // Without a birth time the chart was worked out for midday, so the day is already right.
  if (!chart.has_time || chart.mc == null) return { at: born, sureOfDay: true };
  const rad = Math.PI / 180;
  const tilt = 23.44 * rad;
  const mc = chart.mc * rad;
  const localStarTime = Math.atan2(Math.sin(mc) * Math.cos(tilt), Math.cos(mc)) / rad;
  const east = ((((localStarTime - SiderealTime(born) * 15) % 360) + 540) % 360) - 180;
  const at = new Date(born.getTime() + (east / 15) * 3600_000);
  const hour = at.getUTCHours() + at.getUTCMinutes() / 60;
  return { at, sureOfDay: hour > 1.5 && hour < 22.5 };
}

/** "July 4, 1975", or "July 1975" when the day can't be told for sure. */
export function birthDayText(chart: StoredChart): string | null {
  const day = birthDay(chart);
  if (!day) return null;
  return new Intl.DateTimeFormat("en-US", {
    ...(day.sureOfDay ? { day: "numeric" as const } : {}), month: "long", year: "numeric", timeZone: "UTC",
  }).format(day.at);
}

/* ───────────── Fixed stars ───────────── */

/** Ecliptic longitude at the start of 2000. The whole sky slides about 1° every 72 years. */
export const STAR_LONGITUDES: Record<string, number> = {
  alpheratz: 14.3, mirach: 30.4, hamal: 37.67, algol: 56.17, alcyone: 60.0, aldebaran: 69.78,
  rigel: 76.83, bellatrix: 80.95, capella: 81.85, alnilam: 83.47, betelgeuse: 88.75, sirius: 104.08,
  canopus: 104.97, castor: 110.23, pollux: 113.22, procyon: 115.78, alphard: 147.28, regulus: 149.83,
  denebola: 171.62, vindemiatrix: 189.93, spica: 203.83, arcturus: 204.23, acrux: 221.87, alphecca: 222.3,
  zubenelgenubi: 225.08, zubeneschamali: 229.37, toliman: 239.48, antares: 249.77, rasalhague: 262.45,
  vega: 285.32, altair: 301.78, fomalhaut: 333.87, deneb: 335.33, achernar: 345.32, markab: 353.48, scheat: 359.37,
};

export interface StarContact {
  star: string;
  point: Planet | "asc" | "mc";
  orb: number;
}

/** Bright stars standing within a degree of a planet or angle. */
export function starsOf(chart: StoredChart): StarContact[] {
  const born = birthMoment(chart);
  const years = born ? (born.getTime() - Date.UTC(2000, 0, 1)) / (365.25 * DAY) : -15;
  const drift = years * (50.29 / 3600);
  // The visible planets only: a slow outer planet sits on a star for a whole generation.
  const bodies: { key: StarContact["point"]; lon: number }[] = PLANETS.slice(0, 7)
    .filter((p) => chart.has_time || p !== "moon")
    .map((p) => ({ key: p, lon: chart.points[p].lon }));
  if (chart.asc != null) bodies.push({ key: "asc", lon: chart.asc });
  if (chart.mc != null) bodies.push({ key: "mc", lon: chart.mc });
  const found: StarContact[] = [];
  for (const [star, lon2000] of Object.entries(STAR_LONGITUDES)) {
    for (const body of bodies) {
      const orb = Math.abs(arc(body.lon, lon2000 + drift));
      if (orb <= 1) found.push({ star, point: body.key, orb: Math.round(orb * 100) / 100 });
    }
  }
  return found.sort((a, b) => a.orb - b.orb);
}

/* ───────────── The sky at another moment ───────────── */

export type SkyKey = Planet | "node" | "chiron";

/** Where everything is at a given moment. */
export function skyAt(date: Date): Record<SkyKey, number> {
  const out = {} as Record<SkyKey, number>;
  for (const p of PLANETS) out[p] = longitudeOf(p, date);
  out.node = longitudeOf("node", date);
  const year = date.getUTCFullYear();
  out.chiron = year >= 1900 && year < 2100 ? chironLongitude(date) : NaN;
  return out;
}

export const TRANSITERS = ["jupiter", "saturn", "uranus", "neptune", "pluto"] as const;
export type Transiter = (typeof TRANSITERS)[number];

export interface Transit {
  mover: Transiter;
  target: Planet | "asc" | "mc";
  type: "conjunction" | "sextile" | "square" | "trine" | "opposition";
  nature: "blend" | "ease" | "friction";
  orb: number;
  /** Closing in (true) or moving off (false), judged a week either side. */
  building: boolean;
}

const TRANSIT_ANGLES: { type: Transit["type"]; angle: number; nature: Transit["nature"] }[] = [
  { type: "conjunction", angle: 0, nature: "blend" },
  { type: "sextile", angle: 60, nature: "ease" },
  { type: "square", angle: 90, nature: "friction" },
  { type: "trine", angle: 120, nature: "ease" },
  { type: "opposition", angle: 180, nature: "friction" },
];

/** The slow planets' contacts with the birth chart at a given moment, tightest first. */
export function transitsAt(chart: StoredChart, date: Date, maxOrb = 2): Transit[] {
  const targets: { key: Transit["target"]; lon: number }[] = PLANETS
    .filter((p) => chart.has_time || p !== "moon")
    .map((p) => ({ key: p, lon: chart.points[p].lon }));
  if (chart.asc != null) targets.push({ key: "asc", lon: chart.asc });
  if (chart.mc != null) targets.push({ key: "mc", lon: chart.mc });
  const later = new Date(date.getTime() + 7 * DAY);
  const found: Transit[] = [];
  for (const mover of TRANSITERS) {
    const now = longitudeOf(mover, date);
    const soon = longitudeOf(mover, later);
    for (const target of targets) {
      // A slow planet's aspect to itself is one of the life cycles, listed apart.
      if (target.key === mover) continue;
      const sep = Math.abs(arc(now, target.lon));
      for (const asp of TRANSIT_ANGLES) {
        const orb = Math.abs(sep - asp.angle);
        if (orb <= maxOrb) {
          const orbSoon = Math.abs(Math.abs(arc(soon, target.lon)) - asp.angle);
          found.push({
            mover, target: target.key, type: asp.type, nature: asp.nature,
            orb: Math.round(orb * 100) / 100, building: orbSoon < orb,
          });
          break;
        }
      }
    }
  }
  return found.sort((a, b) => a.orb - b.orb);
}

/* ───────────── The cycles of a life ───────────── */

export type ChapterKey =
  | "jupiter_return" | "saturn_square" | "saturn_opposition" | "saturn_return" | "second_saturn_return"
  | "uranus_square" | "uranus_opposition" | "uranus_return" | "neptune_square" | "pluto_square"
  | "chiron_return" | "nodal_return" | "nodal_reversal" | "progressed_lunar_return";

export interface Chapter {
  key: ChapterKey;
  /** First and last exact pass (a planet often crosses the spot three times). */
  from: Date;
  to: Date;
  /** Age at the first pass. */
  age: number;
}

type Body = "jupiter" | "saturn" | "uranus" | "neptune" | "pluto" | "chiron" | "node";

function positionOf(body: Body, t: number): number {
  const date = new Date(t);
  if (body === "node") return meanNode(date);
  if (body === "chiron") return chironLongitude(date);
  return longitudeOf(body, date);
}

/** Every moment in [from, to] when the body stands at `target`, by stepping and then closing in. */
function crossings(body: Body, target: number, from: number, to: number, step: number): number[] {
  const f = (t: number) => arc(target, positionOf(body, t));
  const out: number[] = [];
  let prev = f(from);
  for (let t = from + step; t <= to; t += step) {
    const now = f(t);
    if ((prev <= 0) !== (now <= 0) && Math.abs(prev) < 90 && Math.abs(now) < 90) {
      out.push(bisect(f, t - step, t));
    }
    prev = now;
  }
  return out;
}

const YEAR = 365.2422 * DAY;

/**
 * The dated cycles of this life, from birth to about ninety: each planet's
 * returns and turning points. Null when the birth moment can't be worked out.
 */
export function chaptersOf(chart: StoredChart): Chapter[] | null {
  const born = birthMoment(chart);
  if (!born) return null;
  const t0 = born.getTime();
  const limit = Math.min(t0 + 92 * YEAR, Date.UTC(2099, 0, 1));
  const out: Chapter[] = [];

  const add = (key: ChapterKey, body: Body, offset: number, age: number, window: number, step = 6 * DAY) => {
    const natal = body === "node" ? meanNode(born) : body === "chiron" ? chart.points.chiron?.lon : chart.points[body as Planet].lon;
    if (natal == null) return;
    const from = t0 + (age - window) * YEAR;
    const to = Math.min(t0 + (age + window) * YEAR, limit);
    if (from >= to || from < Date.UTC(1900, 0, 2)) return;
    const hits = crossings(body, norm360(natal + offset), Math.max(from, t0 + 0.5 * YEAR), to, step);
    if (!hits.length) return;
    // Passes within a year and a half of each other are one visit.
    const first = hits[0];
    const group = hits.filter((h) => h - first < 1.6 * YEAR);
    out.push({ key, from: new Date(first), to: new Date(group[group.length - 1]), age: Math.round(((first - t0) / YEAR) * 10) / 10 });
  };

  for (const n of [1, 2, 3, 4, 5, 6, 7]) add("jupiter_return", "jupiter", 0, 11.862 * n, 1.2, 4 * DAY);
  for (const [offset, age] of [[90, 7.4], [270, 22.1], [90, 36.8], [270, 51.5]] as const) add("saturn_square", "saturn", offset, age, 2);
  for (const age of [14.7, 44.2, 73.6]) add("saturn_opposition", "saturn", 180, age, 2);
  add("saturn_return", "saturn", 0, 29.46, 2);
  add("second_saturn_return", "saturn", 0, 58.9, 2.2);
  add("uranus_square", "uranus", 90, 21, 2.5, 8 * DAY);
  add("uranus_opposition", "uranus", 180, 41.5, 4, 8 * DAY);
  add("uranus_return", "uranus", 0, 84, 2.5, 8 * DAY);
  add("neptune_square", "neptune", 90, 41.2, 3.5, 10 * DAY);
  add("pluto_square", "pluto", 90, 55, 28, 12 * DAY);
  add("chiron_return", "chiron", 0, 50.4, 2.5, 8 * DAY);
  for (const n of [1, 2, 3, 4]) add("nodal_return", "node", 0, 18.6 * n, 1, 5 * DAY);
  for (const n of [0, 1, 2, 3]) add("nodal_reversal", "node", 180, 9.3 + 18.6 * n, 1, 5 * DAY);
  // The progressed Moon comes home after one lunar month of days, lived as years.
  for (const age of [27.32, 54.64, 81.96]) {
    const at = t0 + age * YEAR;
    if (at < limit) out.push({ key: "progressed_lunar_return", from: new Date(at), to: new Date(at), age: Math.round(age * 10) / 10 });
  }
  return out.sort((a, b) => a.from.getTime() - b.from.getTime());
}

/** Points worth drawing or listing, for callers that want every key in order. */
export const ALL_POINTS: readonly PointKey[] = POINTS;
