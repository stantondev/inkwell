/**
 * What can be read out of a stored chart beyond positions: dignities, chart
 * patterns, the Part of Fortune, the Moon's phase at birth and the chart ruler.
 * Pure functions of the stored chart; no birth details needed.
 */
import {
  PLANETS, aspectsOf, arc, houseOf, norm360, signIndex,
  type AspectKey, type Planet, type StoredChart,
} from "./chart";

/** Modern rulers, sign 0 (Aries) first. */
export const RULERS: Planet[] = [
  "mars", "venus", "mercury", "moon", "sun", "mercury",
  "venus", "pluto", "jupiter", "saturn", "uranus", "neptune",
];

export type Dignity = "domicile" | "exaltation" | "detriment" | "fall";

const DOMICILE: Partial<Record<Planet, number[]>> = {
  sun: [4], moon: [3], mercury: [2, 5], venus: [1, 6], mars: [0, 7], jupiter: [8, 11], saturn: [9, 10],
};
const EXALTATION: Partial<Record<Planet, number>> = {
  sun: 0, moon: 1, mercury: 5, venus: 11, mars: 9, jupiter: 3, saturn: 6,
};

/** The traditional dignity of one of the seven classical planets in a sign, if any. */
export function dignityOf(planet: Planet, sign: number): Dignity | null {
  const home = DOMICILE[planet];
  if (!home) return null;
  if (home.includes(sign)) return "domicile";
  if (EXALTATION[planet] === sign) return "exaltation";
  if (home.some((s) => (s + 6) % 12 === sign)) return "detriment";
  if (((EXALTATION[planet] ?? -1) + 6) % 12 === sign) return "fall";
  return null;
}

export type PatternKey =
  | "stellium" | "grand_trine" | "t_square" | "grand_cross" | "yod" | "kite" | "mystic_rectangle";

export interface Pattern {
  type: PatternKey;
  planets: Planet[];
  /** For a stellium: the sign (0–11) or house (1–12) it sits in. */
  sign?: number;
  house?: number;
  /** For a T-square or yod: the planet at the point. */
  apex?: Planet;
}

const isPlanet = (k: string): k is Planet => (PLANETS as readonly string[]).includes(k);

/** The larger shapes the planets make together. */
export function patternsOf(chart: StoredChart): Pattern[] {
  const found: Pattern[] = [];
  const usable = PLANETS.filter((p) => chart.has_time || p !== "moon");

  // Stelliums: three or more planets in one sign, or in one house.
  for (let sign = 0; sign < 12; sign++) {
    const here = usable.filter((p) => signIndex(chart.points[p].lon) === sign);
    if (here.length >= 3) found.push({ type: "stellium", planets: here, sign });
  }
  if (chart.cusps) {
    for (let house = 1; house <= 12; house++) {
      const here = usable.filter((p) => houseOf(chart.points[p].lon, chart.cusps!) === house);
      const sameAsSign = found.some(
        (f) => f.type === "stellium" && f.sign != null && f.planets.join() === here.join()
      );
      if (here.length >= 3 && !sameAsSign) found.push({ type: "stellium", planets: here, house });
    }
  }

  const link = new Map<string, AspectKey>();
  for (const a of aspectsOf(chart)) {
    if (isPlanet(a.a) && isPlanet(a.b)) {
      link.set(`${a.a}|${a.b}`, a.type);
      link.set(`${a.b}|${a.a}`, a.type);
    }
  }
  const is = (a: Planet, b: Planet, type: AspectKey) => link.get(`${a}|${b}`) === type;
  const order = (list: Planet[]) => [...list].sort((a, b) => PLANETS.indexOf(a) - PLANETS.indexOf(b));
  const seen = new Set<string>();
  const add = (pattern: Pattern) => {
    const key = `${pattern.type}:${order(pattern.planets).join()}`;
    if (seen.has(key)) return;
    seen.add(key);
    found.push({ ...pattern, planets: order(pattern.planets) });
  };

  const n = usable.length;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const a = usable[i];
      const b = usable[j];
      for (const c of usable) {
        if (c === a || c === b) continue;
        if (is(a, b, "trine") && is(a, c, "trine") && is(b, c, "trine")) add({ type: "grand_trine", planets: [a, b, c] });
        if (is(a, b, "opposition") && is(a, c, "square") && is(b, c, "square")) add({ type: "t_square", planets: [a, b, c], apex: c });
        if (is(a, b, "sextile") && is(a, c, "quincunx") && is(b, c, "quincunx")) add({ type: "yod", planets: [a, b, c], apex: c });
        for (const d of usable) {
          if (d === a || d === b || d === c) continue;
          if (
            is(a, b, "opposition") && is(c, d, "opposition") &&
            is(a, c, "square") && is(a, d, "square") && is(b, c, "square") && is(b, d, "square")
          ) add({ type: "grand_cross", planets: [a, b, c, d] });
          if (
            is(a, b, "trine") && is(a, c, "trine") && is(b, c, "trine") &&
            is(d, c, "opposition") && is(d, a, "sextile") && is(d, b, "sextile")
          ) add({ type: "kite", planets: [a, b, c, d], apex: c });
          if (
            is(a, b, "opposition") && is(c, d, "opposition") &&
            ((is(a, c, "sextile") && is(a, d, "trine") && is(b, d, "sextile") && is(b, c, "trine")) ||
              (is(a, c, "trine") && is(a, d, "sextile") && is(b, d, "trine") && is(b, c, "sextile")))
          ) add({ type: "mystic_rectangle", planets: [a, b, c, d] });
        }
      }
    }
  }

  // A grand cross contains four T-squares and a kite contains a grand trine: keep the larger shape.
  const within = (small: Pattern, big: Pattern) => small.planets.every((p) => big.planets.includes(p));
  return found.filter((f) => {
    if (f.type === "t_square") return !found.some((g) => g.type === "grand_cross" && within(f, g));
    if (f.type === "grand_trine") return !found.some((g) => g.type === "kite" && within(f, g));
    return true;
  });
}

/** The Part of Fortune. Needs a birth time. By day: rising + Moon − Sun; by night the other way. */
export function partOfFortune(chart: StoredChart): number | null {
  if (chart.asc == null) return null;
  const sun = chart.points.sun.lon;
  const moon = chart.points.moon.lon;
  // The Sun is above the horizon when it is in the half of the sky from the descendant round to the rising degree.
  const day = norm360(sun - chart.asc) >= 180;
  return norm360(day ? chart.asc + moon - sun : chart.asc + sun - moon);
}

export const MOON_PHASES = [
  "new", "waxing_crescent", "first_quarter", "waxing_gibbous",
  "full", "waning_gibbous", "last_quarter", "waning_crescent",
] as const;
export type MoonPhase = (typeof MOON_PHASES)[number];

/** The Moon's phase at birth, and how far through the cycle (0 new, 0.5 full). Null when the Moon's sign is unsure. */
export function moonPhaseOf(chart: StoredChart): { phase: MoonPhase; cycle: number } | null {
  if (!chart.has_time && chart.either?.moon) return null;
  const angle = norm360(chart.points.moon.lon - chart.points.sun.lon);
  return { phase: MOON_PHASES[Math.floor(norm360(angle + 22.5) / 45) % 8], cycle: angle / 360 };
}

/** The planet that rules the rising sign. Needs a birth time. */
export function chartRuler(chart: StoredChart): Planet | null {
  return chart.asc == null ? null : RULERS[signIndex(chart.asc)];
}

/** How the planets are spread: above or below the horizon, east or west. Needs a birth time. */
export function hemispheres(chart: StoredChart): { above: number; below: number; east: number; west: number } | null {
  if (chart.asc == null || chart.mc == null) return null;
  const out = { above: 0, below: 0, east: 0, west: 0 };
  for (const p of PLANETS) {
    const lon = chart.points[p].lon;
    if (norm360(lon - chart.asc) >= 180) out.above++;
    else out.below++;
    if (Math.abs(arc(chart.asc, lon)) < 90) out.east++;
    else out.west++;
  }
  return out;
}
