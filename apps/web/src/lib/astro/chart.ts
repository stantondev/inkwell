/**
 * Birth chart maths. Everything here runs in the reader's browser: the birth
 * date, time and place go in, and only the finished chart (positions in
 * degrees) comes out. Nothing in this file talks to a server.
 *
 * Tropical zodiac, geocentric apparent positions (astronomy-engine, MIT).
 * Checked against Swiss Ephemeris in chart.test.ts.
 */
import {
  Body,
  GeoMoonState,
  GeoVector,
  MakeTime,
  RotateVector,
  Rotation_ECT_EQD,
  Rotation_EQJ_ECT,
  SiderealTime,
  SphereFromVector,
  Vector,
} from "astronomy-engine";
import { CHIRON_START_JD, CHIRON_STEP_DAYS, CHIRON_TABLE } from "./chiron-table";

export const SIGNS = [
  "aries", "taurus", "gemini", "cancer", "leo", "virgo",
  "libra", "scorpio", "sagittarius", "capricorn", "aquarius", "pisces",
] as const;
export type Sign = (typeof SIGNS)[number];

export const POINTS = [
  "sun", "moon", "mercury", "venus", "mars", "jupiter",
  "saturn", "uranus", "neptune", "pluto", "node", "chiron", "lilith",
] as const;
/** The ten planets (the Sun and Moon included, as astrology counts them). */
export const PLANETS = POINTS.slice(0, 10) as readonly Planet[];
export type Planet = Exclude<PointKey, "node" | "chiron" | "lilith">;
export type PointKey = (typeof POINTS)[number];

export type HouseSystem = "whole" | "placidus";

export interface ChartPoint {
  /** Ecliptic longitude, 0–360, 0 = 0° Aries. */
  lon: number;
  retro: boolean;
}

/** What Inkwell keeps. No birth date, time or place is in here. */
export interface StoredChart {
  v: 1;
  has_time: boolean;
  house_system: HouseSystem;
  /** Chiron is missing for births outside 1900–2100. */
  points: Record<Exclude<PointKey, "chiron">, ChartPoint> & { chiron?: ChartPoint };
  /** Only with a birth time and place. */
  asc?: number;
  mc?: number;
  /** Twelve house cusps, house 1 first. Only with a birth time and place. */
  cusps?: number[];
  /** Without a birth time: signs the Sun or Moon could be in on that day. */
  either?: { sun?: [number, number]; moon?: [number, number] };
  life_path: number;
}

export interface BirthInput {
  /** The moment of birth in UTC. Without a birth time: noon on that day. */
  utc: Date;
  /** Without a birth time: the start and end of that day in UTC. */
  dayStartUtc?: Date;
  dayEndUtc?: Date;
  hasTime: boolean;
  /** Degrees, north and east positive. Needed for the rising sign and houses. */
  latitude?: number;
  longitude?: number;
  houseSystem?: HouseSystem;
  /** The calendar date as written on the birth certificate. */
  year: number;
  month: number;
  day: number;
}

const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;

export function norm360(x: number): number {
  const r = x % 360;
  return r < 0 ? r + 360 : r;
}

/** Smallest signed distance from a to b, in −180..180. */
export function arc(a: number, b: number): number {
  return ((b - a + 540) % 360) - 180;
}

export function signIndex(lon: number): number {
  return Math.floor(norm360(lon) / 30) % 12;
}

export function signOf(lon: number): Sign {
  return SIGNS[signIndex(lon)];
}

const BODIES: Record<Planet, Body> = {
  sun: Body.Sun,
  moon: Body.Moon,
  mercury: Body.Mercury,
  venus: Body.Venus,
  mars: Body.Mars,
  jupiter: Body.Jupiter,
  saturn: Body.Saturn,
  uranus: Body.Uranus,
  neptune: Body.Neptune,
  pluto: Body.Pluto,
};

/** Apparent geocentric ecliptic longitude of date. NaN for Chiron outside 1900–2100. */
export function longitudeOf(point: PointKey, date: Date): number {
  if (point === "node") return trueNode(date);
  if (point === "lilith") return meanLilith(date);
  if (point === "chiron") return chironLongitude(date);
  const time = MakeTime(date);
  const eqj = GeoVector(BODIES[point], time, true);
  const ect = RotateVector(Rotation_EQJ_ECT(time), eqj);
  return norm360(SphereFromVector(ect).lon);
}

function centuries(date: Date): number {
  return (date.getTime() / 86400000 + 2440587.5 - 2451545.0) / 36525;
}

/** The Moon's mean ascending node. Meeus, ch. 47. */
export function meanNode(date: Date): number {
  const t = centuries(date);
  return norm360(
    125.0445479 - 1934.1362891 * t + 0.0020754 * t * t + (t * t * t) / 467441 - (t * t * t * t) / 60616000
  );
}

/**
 * The true (osculating) North Node: where the Moon's orbit, as it is moving
 * at that instant, crosses the ecliptic going north.
 */
export function trueNode(date: Date): number {
  const time = MakeTime(date);
  const state = GeoMoonState(time);
  const rot = Rotation_EQJ_ECT(time);
  const r = RotateVector(rot, new Vector(state.x, state.y, state.z, time));
  const v = RotateVector(rot, new Vector(state.vx, state.vy, state.vz, time));
  const hx = r.y * v.z - r.z * v.y;
  const hy = r.z * v.x - r.x * v.z;
  return norm360(Math.atan2(hx, -hy) * DEG);
}

/**
 * Black Moon Lilith: the mean apogee of the Moon's orbit, measured along the
 * orbit and brought down onto the ecliptic.
 */
export function meanLilith(date: Date): number {
  const t = centuries(date);
  const perigee =
    83.3532465 + 4069.0137287 * t - 0.01032 * t * t - (t * t * t) / 80053 + (t * t * t * t) / 18999000;
  const node = meanNode(date);
  const along = (perigee + 180 - node) * RAD;
  const tilt = 5.1453964 * RAD;
  return norm360(node + Math.atan2(Math.sin(along) * Math.cos(tilt), Math.cos(along)) * DEG);
}

/** Chiron, read from a table (Swiss Ephemeris) with four-point interpolation. */
export function chironLongitude(date: Date): number {
  const jd = date.getTime() / 86400000 + 2440587.5;
  const x = (jd - CHIRON_START_JD) / CHIRON_STEP_DAYS;
  const i = Math.floor(x);
  if (i < 1 || i + 2 >= CHIRON_TABLE.length) return NaN;
  const base = CHIRON_TABLE[i];
  const y = [-1, 0, 1, 2].map((k) => arc(base, CHIRON_TABLE[i + k]));
  const u = x - i;
  // Lagrange through the four nearest table entries.
  const value =
    (-u * (u - 1) * (u - 2) * y[0]) / 6 +
    ((u + 1) * (u - 1) * (u - 2) * y[1]) / 2 -
    ((u + 1) * u * (u - 2) * y[2]) / 2 +
    ((u + 1) * u * (u - 1) * y[3]) / 6;
  return norm360(base + value);
}

/** True obliquity of the ecliptic, in degrees. */
export function obliquity(date: Date): number {
  const pole = RotateVector(Rotation_ECT_EQD(date), new Vector(0, 0, 1, MakeTime(date)));
  return Math.atan2(Math.abs(pole.y), pole.z) * DEG;
}

/** Right ascension of the midheaven (local apparent sidereal time), degrees. */
export function ramcOf(date: Date, longitude: number): number {
  return norm360(SiderealTime(date) * 15 + longitude);
}

export function midheaven(ramc: number, eps: number): number {
  return norm360(Math.atan2(Math.sin(ramc * RAD), Math.cos(ramc * RAD) * Math.cos(eps * RAD)) * DEG);
}

export function ascendant(ramc: number, eps: number, latitude: number): number {
  const y = Math.cos(ramc * RAD);
  const x = -(Math.sin(ramc * RAD) * Math.cos(eps * RAD) + Math.tan(latitude * RAD) * Math.sin(eps * RAD));
  return norm360(Math.atan2(y, x) * DEG);
}

/** Whole-sign houses: house 1 is the whole of the rising sign. */
export function wholeSignCusps(asc: number): number[] {
  const first = signIndex(asc) * 30;
  return Array.from({ length: 12 }, (_, i) => norm360(first + i * 30));
}

/**
 * Placidus cusps. Returns null where the system breaks down (inside the polar
 * circles some degrees never rise), so the caller can fall back to whole signs.
 */
export function placidusCusps(ramc: number, eps: number, latitude: number): number[] | null {
  if (Math.abs(latitude) >= 90 - eps - 0.5) return null;
  const asc = ascendant(ramc, eps, latitude);
  const mc = midheaven(ramc, eps);
  const tanPhi = Math.tan(latitude * RAD);

  const cusp = (fraction: number, above: boolean): number | null => {
    let ra = above ? ramc + fraction * 90 : ramc + 180 - fraction * 90;
    let lon = 0;
    for (let i = 0; i < 40; i++) {
      lon = Math.atan2(Math.sin(ra * RAD), Math.cos(ra * RAD) * Math.cos(eps * RAD));
      const decl = Math.asin(Math.sin(eps * RAD) * Math.sin(lon));
      const s = tanPhi * Math.tan(decl);
      if (Math.abs(s) > 1) return null;
      const ad = Math.asin(s) * DEG;
      const next = above ? ramc + fraction * (90 + ad) : ramc + 180 - fraction * (90 - ad);
      if (Math.abs(next - ra) < 1e-9) {
        ra = next;
        break;
      }
      ra = next;
    }
    lon = Math.atan2(Math.sin(ra * RAD), Math.cos(ra * RAD) * Math.cos(eps * RAD));
    return norm360(lon * DEG);
  };

  const c11 = cusp(1 / 3, true);
  const c12 = cusp(2 / 3, true);
  const c2 = cusp(2 / 3, false);
  const c3 = cusp(1 / 3, false);
  if (c11 === null || c12 === null || c2 === null || c3 === null) return null;

  const cusps = new Array<number>(12);
  cusps[0] = asc;
  cusps[1] = c2;
  cusps[2] = c3;
  cusps[3] = norm360(mc + 180);
  cusps[4] = norm360(c11 + 180);
  cusps[5] = norm360(c12 + 180);
  cusps[6] = norm360(asc + 180);
  cusps[7] = norm360(c2 + 180);
  cusps[8] = norm360(c3 + 180);
  cusps[9] = mc;
  cusps[10] = c11;
  cusps[11] = c12;
  return cusps;
}

/** Life Path number: month, day and year each reduced, then added and reduced. 11, 22 and 33 are kept. */
export function lifePath(year: number, month: number, day: number): number {
  const reduce = (n: number): number => {
    while (n > 9 && n !== 11 && n !== 22 && n !== 33) {
      n = String(n).split("").reduce((sum, d) => sum + Number(d), 0);
    }
    return n;
  };
  return reduce(reduce(month) + reduce(day) + reduce(year));
}

export function calcChart(input: BirthInput): StoredChart {
  const points = {} as StoredChart["points"];
  const later = new Date(input.utc.getTime() + 3600_000);
  for (const key of POINTS) {
    const lon = longitudeOf(key, input.utc);
    if (Number.isNaN(lon)) continue;
    // The node and Lilith run backwards as a rule, so "retrograde" says nothing about them.
    const retro = key === "node" || key === "lilith" ? false : arc(lon, longitudeOf(key, later)) < 0;
    points[key] = { lon: round(lon), retro };
  }

  const chart: StoredChart = {
    v: 1,
    has_time: input.hasTime,
    house_system: "whole",
    points,
    life_path: lifePath(input.year, input.month, input.day),
  };

  const placed = input.hasTime && input.latitude != null && input.longitude != null;
  if (placed) {
    const eps = obliquity(input.utc);
    const ramc = ramcOf(input.utc, input.longitude!);
    const asc = ascendant(ramc, eps, input.latitude!);
    chart.asc = round(asc);
    chart.mc = round(midheaven(ramc, eps));
    // Placidus cusps are always kept when they can be worked out, so the member
    // can switch between the two house systems later without their birth details.
    const placidus = placidusCusps(ramc, eps, input.latitude!);
    chart.house_system = placidus && input.houseSystem !== "whole" ? "placidus" : "whole";
    chart.cusps = (placidus ?? wholeSignCusps(asc)).map(round);
  }

  if (!input.hasTime && input.dayStartUtc && input.dayEndUtc) {
    const either: NonNullable<StoredChart["either"]> = {};
    for (const key of ["sun", "moon"] as const) {
      const a = signIndex(longitudeOf(key, input.dayStartUtc));
      const b = signIndex(longitudeOf(key, input.dayEndUtc));
      if (a !== b) either[key] = [a, b];
    }
    if (either.sun || either.moon) chart.either = either;
  }

  return chart;
}

function round(x: number): number {
  return Math.round(norm360(x) * 10000) / 10000;
}

/* ───────────── Reading a stored chart ───────────── */

export const ELEMENTS = ["fire", "earth", "air", "water"] as const;
export type Element = (typeof ELEMENTS)[number];
export const MODES = ["cardinal", "fixed", "mutable"] as const;
export type Mode = (typeof MODES)[number];

export function elementOf(sign: number): Element {
  return ELEMENTS[sign % 4];
}

export function modeOf(sign: number): Mode {
  return MODES[sign % 3];
}

/** True when the stored cusps are Placidus ones (so either system can be shown). */
export function hasPlacidus(chart: StoredChart): boolean {
  return !!chart.cusps && chart.asc != null && Math.abs(arc(chart.cusps[0], chart.asc)) < 0.001 && chart.cusps[0] % 30 !== 0;
}

/** The cusps to draw: the member's chosen house system. Null without a birth time. */
export function cuspsOf(chart: StoredChart): number[] | null {
  if (!chart.cusps || chart.asc == null) return null;
  return chart.house_system === "placidus" && hasPlacidus(chart) ? chart.cusps : wholeSignCusps(chart.asc);
}

/** Which house (1–12) a longitude falls in. */
export function houseOf(lon: number, cusps: number[]): number {
  for (let i = 0; i < 12; i++) {
    const start = cusps[i];
    const size = norm360(cusps[(i + 1) % 12] - start) || 360;
    if (norm360(lon - start) < size) return i + 1;
  }
  return 1;
}

export const ASPECTS = [
  { key: "conjunction", angle: 0, orb: 8 },
  { key: "sextile", angle: 60, orb: 5 },
  { key: "square", angle: 90, orb: 7 },
  { key: "trine", angle: 120, orb: 7 },
  { key: "opposition", angle: 180, orb: 8 },
  { key: "quincunx", angle: 150, orb: 3 },
] as const;
export type AspectKey = (typeof ASPECTS)[number]["key"];

export interface Aspect {
  a: PointKey | "asc" | "mc";
  b: PointKey | "asc" | "mc";
  type: AspectKey;
  /** How far from exact, in degrees. */
  orb: number;
}

/** Aspects between the planets (and the angles, when known), tightest first. */
export function aspectsOf(chart: StoredChart): Aspect[] {
  const bodies: { key: Aspect["a"]; lon: number }[] = PLANETS.map((key) => ({ key, lon: chart.points[key].lon }));
  for (const key of ["node", "chiron", "lilith"] as const) {
    const point = chart.points[key];
    if (point) bodies.push({ key, lon: point.lon });
  }
  if (chart.asc != null) bodies.push({ key: "asc", lon: chart.asc });
  if (chart.mc != null) bodies.push({ key: "mc", lon: chart.mc });

  const found: Aspect[] = [];
  for (let i = 0; i < bodies.length; i++) {
    for (let j = i + 1; j < bodies.length; j++) {
      const a = bodies[i];
      const b = bodies[j];
      // Without a birth time the Moon can be 7° either way: leave its aspects out.
      if (!chart.has_time && (a.key === "moon" || b.key === "moon")) continue;
      const sep = Math.abs(arc(a.lon, b.lon));
      const luminary = [a.key, b.key].some((k) => k === "sun" || k === "moon");
      const minor = (k: Aspect["a"]) => k === "asc" || k === "mc" || k === "node" || k === "chiron" || k === "lilith";
      // Two points (not planets) count only when close and in a strong aspect; the two angles never.
      const both = minor(a.key) && minor(b.key);
      const isAngle = (k: Aspect["a"]) => k === "asc" || k === "mc";
      if (both && isAngle(a.key) && isAngle(b.key)) continue;
      const angle = minor(a.key) || minor(b.key);
      for (const asp of ASPECTS) {
        if (both && asp.key !== "conjunction" && asp.key !== "square" && asp.key !== "opposition") continue;
        const orb = Math.abs(sep - asp.angle);
        const allowed = both ? 2 : angle ? Math.min(asp.orb, 4) : luminary ? asp.orb + 1 : asp.orb;
        if (orb <= allowed) {
          found.push({ a: a.key, b: b.key, type: asp.key, orb: Math.round(orb * 100) / 100 });
          break;
        }
      }
    }
  }
  return found.sort((x, y) => x.orb - y.orb);
}

export interface Balance {
  elements: Record<Element, number>;
  modes: Record<Mode, number>;
  /** The element with the most weight, or null when two tie. */
  dominant: Element | null;
}

/**
 * Element and mode balance of the ten planets, plus the rising sign when known.
 * The Sun, Moon and rising sign count double.
 */
export function balanceOf(chart: StoredChart): Balance {
  const elements: Record<Element, number> = { fire: 0, earth: 0, air: 0, water: 0 };
  const modes: Record<Mode, number> = { cardinal: 0, fixed: 0, mutable: 0 };
  const add = (lon: number, weight: number) => {
    const s = signIndex(lon);
    elements[elementOf(s)] += weight;
    modes[modeOf(s)] += weight;
  };
  for (const key of PLANETS) {
    if (key === "moon" && chart.either?.moon) continue;
    if (key === "sun" && chart.either?.sun) continue;
    add(chart.points[key].lon, key === "sun" || key === "moon" ? 2 : 1);
  }
  if (chart.asc != null) add(chart.asc, 2);
  // The Midheaven counts too, as most chart services count it: a chart whose only fire is a Leo
  // Midheaven is not a chart with no fire.
  if (chart.mc != null) add(chart.mc, 1);
  const ranked = [...ELEMENTS].sort((a, b) => elements[b] - elements[a]);
  const dominant = elements[ranked[0]] > elements[ranked[1]] ? ranked[0] : null;
  return { elements, modes, dominant };
}

/** 14° 22′ style position inside a sign. */
export function formatDegree(lon: number): string {
  const within = norm360(lon) % 30;
  let deg = Math.floor(within);
  let min = Math.round((within - deg) * 60);
  if (min === 60) {
    deg += 1;
    min = 0;
  }
  if (deg === 30) {
    deg = 29;
    min = 59;
  }
  return `${deg}° ${String(min).padStart(2, "0")}′`;
}
