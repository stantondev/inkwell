/**
 * Puts a stored chart into words, from Inkwell's written library (words.ts).
 * Nothing here is generated: every sentence was written ahead of time and is
 * picked by where the planets are.
 */
import {
  PLANETS, aspectsOf, cuspsOf, formatDegree, houseOf, signIndex, SIGNS,
  type Aspect, type AspectKey, type Planet, type PointKey, type StoredChart,
} from "./chart";
import { dignityOf, partOfFortune, type Dignity } from "./insight";
import {
  ASPECT_WORDS, CHIRON_IN_SIGN, DIGNITY_WORDS, HOUSE_WORDS, LILITH_IN_SIGN, MIDHEAVEN_IN_SIGN,
  NODE_IN_SIGN, PAIR_WORDS, PLANET_IN_HOUSE, PLANET_IN_SIGN, POINT_WORDS, RETROGRADE_WORDS,
  RISING_IN_SIGN, SIGN_WORDS,
} from "./words";

export type ReadKey = PointKey | "asc" | "mc" | "fortune";

/** Every point the chart page lists, in reading order. */
export const READ_ORDER: ReadKey[] = [
  "sun", "moon", "asc", "mercury", "venus", "mars", "jupiter", "saturn",
  "uranus", "neptune", "pluto", "mc", "node", "chiron", "lilith", "fortune",
];

export const ORDINALS = ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th", "10th", "11th", "12th"];

const isPlanet = (k: string): k is Planet => (PLANETS as readonly string[]).includes(k);

export function longitudeFor(chart: StoredChart, key: ReadKey): number | null {
  if (key === "asc") return chart.asc ?? null;
  if (key === "mc") return chart.mc ?? null;
  if (key === "fortune") return partOfFortune(chart);
  return chart.points[key]?.lon ?? null;
}

export interface Reading {
  key: ReadKey;
  name: string;
  short: string;
  lon: number;
  sign: number;
  /** Two signs when a missing birth time leaves it open. */
  either?: [number, number];
  signName: string;
  degree: string;
  house: number | null;
  retro: boolean;
  dignity: Dignity | null;
  /** "Moon in Virgo" */
  title: string;
  paragraphs: string[];
}

/** One point of the chart in words, or null when the chart doesn't have it. */
export function readPoint(chart: StoredChart, key: ReadKey): Reading | null {
  const lon = longitudeFor(chart, key);
  if (lon == null) return null;
  const sign = signIndex(lon);
  const signKey = SIGNS[sign];
  const words = POINT_WORDS[key];
  const cusps = cuspsOf(chart);
  const house = cusps && key !== "asc" && key !== "mc" ? houseOf(lon, cusps) : null;
  const either = key === "sun" || key === "moon" ? chart.either?.[key] : undefined;
  const retroKey = isPlanet(key) && key !== "sun" && key !== "moon" && chart.points[key].retro ? key : null;
  const retro = retroKey !== null;
  const dignity = isPlanet(key) && !either ? dignityOf(key, sign) : null;

  const paragraphs: string[] = [];
  const inSign = (s: number): string => {
    const k = SIGNS[s];
    if (key === "asc") return RISING_IN_SIGN[k];
    if (key === "mc") return MIDHEAVEN_IN_SIGN[k];
    if (key === "node") return NODE_IN_SIGN[k];
    if (key === "chiron") return CHIRON_IN_SIGN[k];
    if (key === "lilith") return LILITH_IN_SIGN[k];
    if (key === "fortune") return `${SIGN_WORDS[k].style}`;
    return PLANET_IN_SIGN[key][k];
  };

  if (either) {
    const [a, b] = either;
    paragraphs.push(
      `The ${words.name} changed signs on the day you were born, so without a birth time it could be in ${SIGN_WORDS[SIGNS[a]].name} or ${SIGN_WORDS[SIGNS[b]].name}. Read both and see which one sounds like you.`
    );
    paragraphs.push(`In ${SIGN_WORDS[SIGNS[a]].name}: ${inSign(a)}`);
    paragraphs.push(`In ${SIGN_WORDS[SIGNS[b]].name}: ${inSign(b)}`);
  } else {
    paragraphs.push(inSign(sign));
  }
  if (house && isPlanet(key)) paragraphs.push(PLANET_IN_HOUSE[key][house - 1]);
  else if (house) paragraphs.push(`It falls in your ${ORDINALS[house - 1]} house, the part of life about ${HOUSE_WORDS[house - 1].area}.`);
  if (dignity) paragraphs.push(DIGNITY_WORDS[dignity].about);
  if (retroKey) paragraphs.push(RETROGRADE_WORDS[retroKey]);

  const signName = either
    ? `${SIGN_WORDS[SIGNS[either[0]]].name} or ${SIGN_WORDS[SIGNS[either[1]]].name}`
    : SIGN_WORDS[signKey].name;

  return {
    key, name: words.name, short: words.short, lon, sign, either, signName,
    degree: formatDegree(lon), house, retro, dignity,
    title: `${words.name} in ${signName}`,
    paragraphs,
  };
}

const NATURE: Record<AspectKey, "blend" | "ease" | "friction"> = {
  conjunction: "blend", sextile: "ease", trine: "ease", square: "friction", opposition: "friction", quincunx: "friction",
};

export interface AspectReading extends Aspect {
  nature: "blend" | "ease" | "friction";
  /** "Sun trine Mars" */
  title: string;
  sentence: string;
  detail: string | null;
}

export function readAspect(aspect: Aspect): AspectReading {
  const a = POINT_WORDS[aspect.a];
  const b = POINT_WORDS[aspect.b];
  const words = ASPECT_WORDS[aspect.type];
  const nature = NATURE[aspect.type];
  let detail: string | null = null;
  if (isPlanet(aspect.a) && isPlanet(aspect.b)) {
    const [first, second] = PLANETS.indexOf(aspect.a) < PLANETS.indexOf(aspect.b) ? [aspect.a, aspect.b] : [aspect.b, aspect.a];
    detail = PAIR_WORDS[`${first}-${second}`]?.[nature] ?? null;
  }
  return {
    ...aspect,
    nature,
    title: `${a.name} ${words.name.toLowerCase()} ${b.name}`,
    sentence: `Your ${a.name} ${words.join} your ${b.name}.`,
    detail,
  };
}

export function readAspects(chart: StoredChart): AspectReading[] {
  return aspectsOf(chart).map(readAspect);
}
