/**
 * Puts a stored chart into words, from Inkwell's written library (words.ts and
 * words/). Nothing here is generated: every sentence was written ahead of time
 * and is picked by where the planets are.
 *
 * `readChart` builds the whole reading in one pass so that it can promise one
 * thing: no text is ever shown twice on the page. Every piece goes through
 * `once`, and a piece that has already been used is left out.
 */
import {
  ELEMENTS, MODES, PLANETS, SIGNS, aspectsOf, balanceOf, cuspsOf, elementOf, formatDegree, houseOf, modeOf,
  signIndex,
  type Aspect, type AspectKey, type Element, type Mode, type Planet, type PointKey, type StoredChart,
} from "./chart";
import {
  chaptersOf, decanOf, decanSign, degreeNote, finalDispositor, houseRulers, mutualReceptions, sectOf, shapeOf,
  starsOf, strengthsOf, transitsAt,
  type ChapterKey, type Strength, type Transit,
} from "./deep";
import { dignityOf, hemispheres, moonPhaseOf, partOfFortune, patternsOf, type Dignity, type PatternKey } from "./insight";
import { CHAPTER_PLAIN, MOON_PLAIN, PATTERN_PLAIN, SECT_PLAIN, STANDS_FOR, TRANSIT_PLAIN, cap } from "./plain";
import { LIFE_PATH_WORDS, POINT_WORDS, SIGN_WORDS } from "./words";
import { ASPECTS_A } from "./words/aspects-a";
import { ASPECTS_B } from "./words/aspects-b";
import { ASPECT_KINDS, DEGREES, POINT_ASPECTS, POINT_PAIRS, STARS } from "./words/aspects-points";
import { SUN_MOON, SUN_RISING } from "./words/blends";
import { CHIRON_HOUSE, FORTUNE_HOUSE, HOUSES, IN_HOUSE, LILITH_HOUSE, NODE_HOUSE } from "./words/houses";
import {
  APEX, DOMINANT, ELEMENT_BALANCE, FINAL_DISPOSITOR, GRAND_TRINE_ELEMENT, HEMISPHERE, HOUSE_RULER, MODE_BALANCE,
  MOON_PHASE, MUTUAL_RECEPTION, PATTERNS, SECT, SHAPES, STELLIUM_HOUSE, STELLIUM_SIGN, T_SQUARE_MODE,
} from "./words/rulers";
import { CHIRON_SIGN, DECANS, LILITH_SIGN, NODE_SIGN, RETROGRADE, SIGN_OUTER } from "./words/signs-outer";
import { MIDHEAVEN, RISING, SIGN_PERSONAL } from "./words/signs-personal";
import { CHAPTERS, TRANSITS, TRANSIT_PLANETS } from "./words/transits";

export type ReadKey = PointKey | "asc" | "mc" | "fortune";

/** Every point the chart page lists, in reading order. */
export const READ_ORDER: ReadKey[] = [
  "sun", "moon", "asc", "mercury", "venus", "mars", "jupiter", "saturn",
  "uranus", "neptune", "pluto", "mc", "node", "chiron", "lilith", "fortune",
];

export const ORDINALS = ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th", "10th", "11th", "12th"];
const THIRDS = ["first", "middle", "last"];

const isPlanet = (k: string): k is Planet => (PLANETS as readonly string[]).includes(k);
const PERSONAL = ["sun", "moon", "mercury", "venus", "mars"] as const;
const isPersonal = (k: Planet): k is (typeof PERSONAL)[number] => (PERSONAL as readonly string[]).includes(k);
const nameOf = (k: ReadKey) => POINT_WORDS[k].name;
const signName = (i: number) => SIGN_WORDS[SIGNS[i]].name;

export function longitudeFor(chart: StoredChart, key: ReadKey): number | null {
  if (key === "asc") return chart.asc ?? null;
  if (key === "mc") return chart.mc ?? null;
  if (key === "fortune") return partOfFortune(chart);
  return chart.points[key]?.lon ?? null;
}

export type NoteKind =
  | "gift" | "watch" | "practice" | "house" | "from" | "medicine" | "retro" | "decan" | "degree" | "star" | "ruler";

export interface Note {
  kind: NoteKind;
  /** In plain words: "Where it shows up: home, family and roots". */
  label: string;
  /** The astrologer's name for it, shown small beside the label: "4th house". */
  term?: string;
  /** One line saying what this kind of note is, for a reader who has never met it. */
  hint?: string;
  text: string;
}

export interface Reading {
  key: ReadKey;
  name: string;
  short: string;
  about: string;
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
  /** The main paragraph. */
  lead: string;
  /** Both possibilities, when the sign is open. */
  alt?: { sign: string; text: string }[];
  notes: Note[];
}

export type Nature = "blend" | "ease" | "friction";
const NATURE: Record<AspectKey, Nature> = {
  conjunction: "blend", sextile: "ease", trine: "ease", square: "friction", opposition: "friction", quincunx: "friction",
};
export type OrbBand = "exact" | "close" | "moderate" | "wide";
const bandOf = (orb: number): OrbBand => (orb < 1 ? "exact" : orb < 3 ? "close" : orb < 6 ? "moderate" : "wide");

export interface AspectReading extends Aspect {
  nature: Nature;
  band: OrbBand;
  /** The astrologer's name for it: "Sun square Pluto". A label, never the headline. */
  title: string;
  /** "Your sense of who you are (Sun) is at odds with your intensity (Pluto)." */
  plain: string;
  /** What that means in a life. */
  text: string;
}

const POINT_ORDER = ["asc", "mc", "node", "chiron", "lilith"] as const;
type PointName = (typeof POINT_ORDER)[number];
const isPoint = (k: string): k is PointName => (POINT_ORDER as readonly string[]).includes(k);

function aspectText(aspect: Aspect): string | null {
  const { a, b, type } = aspect;
  const trio = NATURE[type];
  if (isPlanet(a) && isPlanet(b)) {
    const [first, second] = PLANETS.indexOf(a) < PLANETS.indexOf(b) ? [a, b] : [b, a];
    const pair = `${first}-${second}`;
    return (ASPECTS_A[pair] ?? ASPECTS_B[pair])?.[type] ?? null;
  }
  if (isPoint(a) && isPlanet(b)) return POINT_ASPECTS[a][b][trio];
  if (isPoint(b) && isPlanet(a)) return POINT_ASPECTS[b][a][trio];
  if (isPoint(a) && isPoint(b)) {
    const [first, second] = POINT_ORDER.indexOf(a) < POINT_ORDER.indexOf(b) ? [a, b] : [b, a];
    return (POINT_PAIRS as Record<string, { blend: string; ease: string; friction: string }>)[`${first}-${second}`]?.[trio] ?? null;
  }
  return null;
}

export interface HouseReading {
  house: number;
  sign: number;
  signName: string;
  name: string;
  area: string;
  about: string;
  angular: string;
  inside: ReadKey[];
  ruler: Planet;
  rulerHouse: number;
  rulerText: string;
}

export interface PatternReading {
  type: PatternKey;
  /** The astrologer's name for it: "Grand Trine", "Stellium in Capricorn". A label, never the headline. */
  name: string;
  /** What the page calls it: "An easy triangle", "A crowd of planets in Capricorn". */
  plain: string;
  planets: Planet[];
  /** For a stellium: the sign (0 to 11) or the house (1 to 12) the planets crowd into. */
  sign?: number;
  house?: number;
  /** The pieces of text for this shape, already free of anything said earlier. */
  texts: string[];
}

export interface BalanceRow<K extends string> {
  key: K;
  name: string;
  weight: number;
  share: number;
  verdict: "strong" | "missing" | null;
  text: string | null;
}

export interface Portrait {
  blend: string | null;
  sunRising: string | null;
  strongest: (Strength & { text: string }) | null;
  runnersUp: Strength[];
  shape: { name: string; about: string; lead: Planet | null };
  /** `name` is the astrologer's term ("Night chart"); `plain` is what the page calls it ("Born at night"). */
  sect: { name: string; plain: string; about: string } | null;
  elements: BalanceRow<Element>[];
  modes: BalanceRow<Mode>[];
  hemispheres: string[];
  moonPhase: { name: string; about: string } | null;
  lifePath: { number: number; title: string; about: string } | null;
  receptions: { pair: [Planet, Planet]; text: string | null }[];
  dispositor: { planet: Planet; text: string } | null;
  stars: { name: string; with: string; key: ReadKey; text: string | null }[];
}

export interface ChartReading {
  points: Reading[];
  byKey: Map<ReadKey, Reading>;
  aspects: AspectReading[];
  portrait: Portrait;
  houses: HouseReading[] | null;
  patterns: PatternReading[];
}

const MOON_PHASE_KEYS = ["new", "crescent", "first_quarter", "gibbous", "full", "disseminating", "last_quarter", "balsamic"] as const;

/** The whole chart in words. */
export function readChart(chart: StoredChart): ChartReading {
  const seen = new Set<string>();
  /** A text, the first time it is asked for; null after that. */
  const once = (text: string | undefined | null): string | null => {
    if (!text) return null;
    const key = text.trim();
    if (!key || seen.has(key)) return null;
    seen.add(key);
    return key;
  };

  const cusps = cuspsOf(chart);
  const stars = starsOf(chart);
  const rulers = houseRulers(chart);

  /* ── Each point ── */
  const points: Reading[] = [];
  for (const key of READ_ORDER) {
    const lon = longitudeFor(chart, key);
    if (lon == null) continue;
    const sign = signIndex(lon);
    const words = POINT_WORDS[key];
    const house = cusps && key !== "asc" && key !== "mc" ? houseOf(lon, cusps) : null;
    const either = key === "sun" || key === "moon" ? chart.either?.[key] : undefined;
    const retro = isPlanet(key) && key !== "sun" && key !== "moon" && chart.points[key].retro;
    const dignity = isPlanet(key) && !either ? dignityOf(key, sign) : null;
    const notes: Note[] = [];
    const note = (kind: NoteKind, label: string, text: string | undefined | null, more: { term?: string; hint?: string } = {}) => {
      const fresh = once(text);
      if (fresh) notes.push({ kind, label, ...more, text: fresh });
    };

    const placement = (s: number) => {
      const k = SIGNS[s];
      if (key === "asc") return RISING[k];
      if (key === "mc") return MIDHEAVEN[k];
      if (isPlanet(key)) return isPersonal(key) ? SIGN_PERSONAL[key][k] : SIGN_OUTER[key as Exclude<Planet, (typeof PERSONAL)[number]>][k];
      return null;
    };

    let lead = "";
    let alt: Reading["alt"];
    if (either) {
      lead = `The ${words.name} changed signs on the day you were born, so without a birth time it could be in ${signName(either[0])} or ${signName(either[1])}. ${
        key === "sun" ? "Read both and see which one sounds like you." : "Both are set out here, and one of them will ring truer than the other."
      }`;
      alt = either.map((s) => ({ sign: signName(s), text: once(placement(s)?.core) ?? "" }));
    } else if (key === "node") {
      lead = once(NODE_SIGN[SIGNS[sign]].toward) ?? "";
      note("from", "What you already lean on", NODE_SIGN[SIGNS[sign]].from, {
        term: `South Node in ${signName((sign + 6) % 12)}`,
        hint: "The South Node sits exactly opposite the North Node. It stands for what comes easily because it is familiar.",
      });
    } else if (key === "chiron") {
      lead = once(CHIRON_SIGN[SIGNS[sign]].wound) ?? "";
      note("medicine", "What it lets you give", CHIRON_SIGN[SIGNS[sign]].medicine);
    } else if (key === "lilith") {
      lead = once(LILITH_SIGN[SIGNS[sign]]) ?? "";
    } else if (key === "fortune") {
      lead = once(house ? FORTUNE_HOUSE[house - 1] : null) ?? "";
    } else {
      const p = placement(sign)!;
      lead = once(p.core) ?? "";
      note("gift", "Its gift", p.gift);
      note("watch", "Watch for", p.watch);
      note("practice", "Try this", p.practice);
    }

    if (house && key !== "fortune") {
      const label = `Where in life it shows up: ${HOUSES[house - 1].area}`;
      const more = {
        term: `${ORDINALS[house - 1]} house`,
        hint: "The sky around your birthplace is divided into twelve parts, called houses, each tied to one area of life. This is the one it was in.",
      };
      if (isPlanet(key)) note("house", label, IN_HOUSE[key][house - 1], more);
      else if (key === "node") note("house", label, NODE_HOUSE[house - 1], more);
      else if (key === "chiron") note("house", label, CHIRON_HOUSE[house - 1], more);
      else if (key === "lilith") note("house", label, LILITH_HOUSE[house - 1], more);
    }
    if (retro) {
      note("retro", "It seemed to be moving backward when you were born", RETROGRADE[key as keyof typeof RETROGRADE], {
        term: "retrograde",
        hint: "A few times a year the Earth overtakes a planet, and for some weeks the planet appears to drift backward across the sky. Astrologers read a planet caught doing this as turned inward.",
      });
    }

    if (key === "asc" && rulers) {
      const r = rulers[0];
      note(
        "ruler",
        `The planet in charge of your whole chart: ${nameOf(r.ruler)}`,
        HOUSE_RULER[0][r.inHouse - 1],
        {
          term: `chart ruler, in your ${ORDINALS[r.inHouse - 1]} house`,
          hint: `Every sign has a planet in charge of it. The one in charge of your rising sign speaks for the whole chart, and the area of life it sits in (${HOUSES[r.inHouse - 1].area}) shows where your life tends to point.`,
        }
      );
    }
    // The finer grain, for the three that carry the most: which third of the sign, and the first or last degree.
    if (!either && (key === "sun" || key === "moon" || key === "asc")) {
      const third = decanOf(lon);
      const borrowed = decanSign(lon);
      note(
        "decan",
        `The ${THIRDS[third]} third of ${signName(sign)}${borrowed !== sign ? `, with a tint of ${signName(borrowed)}` : ""}`,
        DECANS[SIGNS[sign]][third],
        {
          term: "decan",
          hint: "Each sign is split into three equal parts, and each part takes a second flavor from another sign and its planet. This is the part yours fell in.",
        }
      );
    }
    if (!either && isPlanet(key)) {
      const edge = degreeNote(lon);
      if (edge) {
        note("degree", edge === "first" ? "Right at the start of its sign" : "Right at the end of its sign", DEGREES[edge], {
          term: edge === "first" ? "first degree" : "last degree",
        });
      }
    }
    for (const contact of stars.filter((s) => s.point === key)) {
      const star = STARS[contact.star];
      if (star) {
        note("star", `Beside the bright star ${star.name}`, star.about, {
          term: "fixed star",
          hint: "A few of the brightest stars have carried meanings since Babylon. This one stood within a degree of this point when you were born, so astrologers read its story into it.",
        });
      }
    }

    const signLabel = either ? `${signName(either[0])} or ${signName(either[1])}` : signName(sign);
    points.push({
      key, name: words.name, short: words.short, about: words.about, lon, sign, either,
      signName: signLabel, degree: formatDegree(lon), house, retro, dignity,
      title: `${words.name} in ${signLabel}`,
      lead, alt, notes,
    });
  }
  const byKey = new Map(points.map((p) => [p.key, p]));

  /* ── Aspects ── */
  const aspects: AspectReading[] = [];
  for (const aspect of aspectsOf(chart)) {
    const text = once(aspectText(aspect));
    if (!text) continue;
    const kind = ASPECT_KINDS[aspect.type];
    aspects.push({
      ...aspect,
      nature: NATURE[aspect.type],
      band: bandOf(aspect.orb),
      title: `${nameOf(aspect.a)} ${kind.name.toLowerCase()} ${nameOf(aspect.b)}`,
      plain: `${cap(STANDS_FOR[aspect.a] ?? `your ${nameOf(aspect.a)}`)} (${nameOf(aspect.a)}) ${kind.plain} ${STANDS_FOR[aspect.b] ?? `your ${nameOf(aspect.b)}`} (${nameOf(aspect.b)}).`,
      text,
    });
  }

  /* ── The portrait ── */
  const sun = byKey.get("sun")!;
  const moon = byKey.get("moon")!;
  const rising = byKey.get("asc");
  const blend = !sun.either && !moon.either && (chart.has_time || !chart.either?.moon)
    ? once(SUN_MOON[SIGNS[sun.sign]][SIGNS[moon.sign]])
    : null;

  let sunRising: string | null = null;
  if (rising && !sun.either) {
    const gap = (rising.sign - sun.sign + 12) % 12;
    const relation =
      gap === 0 ? "same" : gap === 4 || gap === 8 ? "same_element" : gap === 2 || gap === 10 ? "compatible"
      : gap === 3 || gap === 9 ? "square" : gap === 6 ? "opposite" : gap === 1 || gap === 11 ? "adjacent" : "quincunx";
    sunRising = once(SUN_RISING[relation]);
  }

  const ranked = strengthsOf(chart);
  const top = ranked[0];
  const strongest = top ? { ...top, text: once(DOMINANT[top.planet]) ?? "" } : null;

  const shape = shapeOf(chart);
  const sect = sectOf(chart);
  const balance = balanceOf(chart);
  const row = <K extends string>(
    keys: readonly K[], weights: Record<K, number>, words: Record<K, { strong: string; missing: string }>, name: (k: K) => string
  ): BalanceRow<K>[] => {
    const total = keys.reduce((sum, k) => sum + weights[k], 0) || 1;
    const max = Math.max(...keys.map((k) => weights[k]));
    return keys.map((key) => {
      const weight = weights[key];
      const share = weight / total;
      const verdict = weight === 0 ? "missing" : weight === max && share >= 0.36 ? "strong" : null;
      return { key, name: name(key), weight, share, verdict, text: verdict ? once(words[key][verdict]) : null };
    });
  };
  const elements = row(ELEMENTS, balance.elements, ELEMENT_BALANCE, cap);
  const modes = row(MODES, balance.modes, MODE_BALANCE, cap);

  const halves = hemispheres(chart);
  const hemisphereTexts: string[] = [];
  if (halves) {
    for (const side of ["above", "below", "east", "west"] as const) {
      if (halves[side] >= 7) {
        const text = once(HEMISPHERE[side]);
        if (text) hemisphereTexts.push(text);
      }
    }
  }

  const phase = moonPhaseOf(chart);
  const phaseWords = phase ? MOON_PHASE[MOON_PHASE_KEYS[Math.floor(((phase.cycle * 360 + 22.5) % 360) / 45)]] : null;
  const life = LIFE_PATH_WORDS[chart.life_path];

  const receptions = (chart.has_time || !chart.either?.moon ? mutualReceptions(chart) : []).map((pair) => ({
    pair, text: once(MUTUAL_RECEPTION),
  }));
  const final = finalDispositor(chart);
  const dispositor = final && !(sun.either || moon.either) ? { planet: final, text: once(FINAL_DISPOSITOR[final]) ?? "" } : null;

  const portrait: Portrait = {
    blend, sunRising, strongest, runnersUp: ranked.slice(1, 3),
    shape: { ...SHAPES[shape.shape], about: once(SHAPES[shape.shape].about) ?? "", lead: shape.lead ?? null },
    sect: sect ? { name: SECT[sect].name, plain: SECT_PLAIN[SECT[sect].name] ?? SECT[sect].name, about: once(SECT[sect].about) ?? "" } : null,
    elements, modes, hemispheres: hemisphereTexts,
    moonPhase: phaseWords ? { name: MOON_PLAIN[phaseWords.name] ?? phaseWords.name, about: once(phaseWords.about) ?? "" } : null,
    lifePath: life ? { number: chart.life_path, title: life.title, about: once(life.about) ?? "" } : null,
    receptions, dispositor,
    stars: stars.map((s) => ({ name: STARS[s.star]?.name ?? s.star, with: nameOf(s.point), key: s.point as ReadKey, text: null })),
  };

  /* ── Houses ── */
  const houses: HouseReading[] | null = rulers && cusps
    ? rulers.map((r) => ({
        house: r.house, sign: r.sign, signName: signName(r.sign),
        name: HOUSES[r.house - 1].name, area: HOUSES[r.house - 1].area,
        about: HOUSES[r.house - 1].about, angular: HOUSES[r.house - 1].angular,
        inside: points.filter((p) => p.house === r.house).map((p) => p.key),
        ruler: r.ruler, rulerHouse: r.inHouse,
        // The first house's ruler is the chart ruler, read with the rising sign.
        rulerText: once(HOUSE_RULER[r.house - 1][r.inHouse - 1]) ?? "",
      }))
    : null;

  /* ── Patterns ── */
  const patterns: PatternReading[] = patternsOf(chart).map((pattern) => {
    const texts: string[] = [];
    const add = (text: string | undefined | null) => {
      const fresh = once(text);
      if (fresh) texts.push(fresh);
    };
    let name: string;
    let plain: string;
    if (pattern.type === "stellium") {
      if (pattern.sign != null) {
        name = `Stellium in ${signName(pattern.sign)}`;
        plain = `A crowd of planets in ${signName(pattern.sign)}`;
        add(STELLIUM_SIGN[SIGNS[pattern.sign]]);
      } else {
        name = `Stellium in your ${ORDINALS[(pattern.house ?? 1) - 1]} house`;
        plain = `A crowd of planets in one area of life: ${HOUSES[(pattern.house ?? 1) - 1].area}`;
        add(STELLIUM_HOUSE[(pattern.house ?? 1) - 1]);
      }
    } else {
      const words = PATTERNS[pattern.type];
      name = words.name;
      plain = PATTERN_PLAIN[pattern.type];
      add(words.about);
      add(words.live);
      const first = signIndex(chart.points[pattern.planets[0]].lon);
      if (pattern.type === "grand_trine" || pattern.type === "kite") add(GRAND_TRINE_ELEMENT[elementOf(first)]);
      if (pattern.type === "t_square" && pattern.apex) add(T_SQUARE_MODE[modeOf(signIndex(chart.points[pattern.apex].lon))]);
      if (pattern.apex) add(APEX[pattern.apex]);
    }
    // A second shape of the same kind, at the same pressure point, has nothing new to say but itself.
    if (!texts.length) {
      const names = pattern.planets.map((p) => nameOf(p));
      texts.push(`The same shape again, this time drawn through ${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}.`);
    }
    return { type: pattern.type, name, plain, planets: pattern.planets, sign: pattern.sign, house: pattern.house, texts };
  });

  return { points, byKey, aspects, portrait, houses, patterns };
}

/** One point of the chart in words, or null when the chart doesn't have it. */
export function readPoint(chart: StoredChart, key: ReadKey): Reading | null {
  return readChart(chart).byKey.get(key) ?? null;
}

/* ───────────── The moving sky ───────────── */

export interface TransitReading extends Transit {
  /** "Saturn is pushing against your Moon" */
  title: string;
  /** The astrologer's name for it: "Saturn square Moon". */
  term: string;
  text: string;
  pace: string;
}

const TRANSIT_TERM: Record<Transit["type"], string> = {
  conjunction: "conjunct", sextile: "sextile", square: "square", trine: "trine", opposition: "opposite",
};

/** What the slow planets are doing to this chart at a given moment. */
export function readTransits(chart: StoredChart, date: Date): TransitReading[] {
  const seen = new Set<string>();
  return transitsAt(chart, date).flatMap((transit) => {
    const text = TRANSITS[transit.mover][transit.target][transit.nature];
    if (seen.has(text)) return [];
    seen.add(text);
    return [{
      ...transit,
      title: `${nameOf(transit.mover)} ${TRANSIT_PLAIN[transit.type]} your ${nameOf(transit.target)}`,
      term: `${nameOf(transit.mover)} ${TRANSIT_TERM[transit.type]} ${nameOf(transit.target)}`,
      text,
      pace: TRANSIT_PLANETS[transit.mover].pace,
    }];
  });
}

export interface ChapterReading {
  key: ChapterKey;
  /** The astrologer's name for it: "Saturn return". A label, never the headline. */
  name: string;
  /** What the page calls it: "Saturn comes back to where it started". */
  plain: string;
  ageText: string;
  about: string;
  ask: string;
  /** Each time it comes round in this life. */
  times: { from: Date; to: Date; age: number; when: "past" | "now" | "next" | "later" }[];
}

/** The cycles everyone meets, dated for this life, in the order they first arrive. */
export function readChapters(chart: StoredChart, now: Date): ChapterReading[] | null {
  const all = chaptersOf(chart);
  if (!all) return null;
  const t = now.getTime();
  const halfYear = 183 * 86400000;
  const out = new Map<ChapterKey, ChapterReading>();
  for (const c of all) {
    const words = CHAPTERS[c.key];
    const active = t >= c.from.getTime() - halfYear && t <= c.to.getTime() + halfYear;
    const when = active ? "now" : c.to.getTime() < t ? "past" : "later";
    let entry = out.get(c.key);
    if (!entry) {
      entry = { key: c.key, name: words.name, plain: CHAPTER_PLAIN[c.key] ?? words.name, ageText: words.age, about: words.about, ask: words.ask, times: [] };
      out.set(c.key, entry);
    }
    entry.times.push({ from: c.from, to: c.to, age: c.age, when });
  }
  // The soonest one still ahead, across everything, is "next".
  let next: ChapterReading["times"][number] | null = null;
  for (const entry of out.values()) {
    for (const time of entry.times) {
      if (time.when === "later" && (!next || time.from < next.from)) next = time;
    }
  }
  if (next) next.when = "next";
  return [...out.values()];
}
