import { SIGNS, type Planet } from "./chart";
import { whyLine } from "./deep";
import type { PatternKey } from "./insight";
import { STANDS_FOR } from "./plain";
import type { AspectReading, ChartReading, PatternReading } from "./read";
import { POINT_WORDS, SIGN_WORDS } from "./words";
import { HOUSES } from "./words/houses";

/**
 * "What stands out": the three or four biggest things about a chart, said in plain words for someone who has
 * never read one. The astrologer's own term for each is kept apart, as a small label that links to where the
 * page explains it, and never appears inside the sentence.
 */
export interface Standout {
  kind: "planet" | "link" | "pattern" | "shape";
  /** What it means, in plain words. */
  text: string;
  /** The astrologer's name for it: "Neptune quincunx Midheaven", "Stellium in Capricorn", "Bucket shape". */
  term: string;
  /** Where on the page it is explained. */
  href: "#portrait" | "#aspects" | "#patterns";
  /** For the planet line: the planet, so the page can open its reading. */
  planet?: Planet;
}

/** What it is like to have this planet lead. Short, and worded apart from the longer text in the portrait. */
export const LEADS: Record<Planet, string> = {
  sun: "Being yourself, and being seen as yourself, matters more to you than almost anything.",
  moon: "Moods, memories and the people you belong to steer your days more than plans do.",
  mercury: "You meet life through words: noticing, asking, explaining and passing things on.",
  venus: "Affection, beauty and keeping things pleasant sit close to the center of your life.",
  mars: "You go after what you want, compete hard and get restless when nothing is moving.",
  jupiter: "You reach for more: more room, more meaning, more confidence that things will work out.",
  saturn: "Responsibility comes first with you, and you trust what you have earned slowly.",
  uranus: "You need room to be different, and you change course fast when someone boxes you in.",
  neptune: "You are led by imagination and feeling, and you pick up other people's moods without trying.",
  pluto: "You live intensely and privately, and you are willing to tear something down to make it true.",
};

/** What the angle between two planets does, said of "they". */
export const LINKS: Record<AspectReading["type"], string> = {
  conjunction: "They sit in the same spot, so they act as one and you rarely get one without the other.",
  sextile: "They get along, and help each other whenever you make the effort to use them.",
  trine: "They flow together without effort, a gift so natural that you may not notice it.",
  square: "They pull against each other, and that friction keeps pushing you to act.",
  opposition: "They face each other from opposite sides, so you swing between them until you learn to hold both.",
  quincunx: "They have little in common, so you keep adjusting one to make room for the other.",
};

/** What a sign cares about. */
const SIGN_CARES: Record<(typeof SIGNS)[number], string> = {
  aries: "courage, speed and going first",
  taurus: "patience, comfort and holding on to what is yours",
  gemini: "curiosity, talk and variety",
  cancer: "home, family and protecting what you love",
  leo: "pride, warmth and wanting to shine",
  virgo: "detail, usefulness and getting it right",
  libra: "fairness, partnership and keeping the peace",
  scorpio: "depth, privacy and all-or-nothing commitment",
  sagittarius: "freedom, travel and the search for meaning",
  capricorn: "ambition, duty and the long climb",
  aquarius: "independence, ideas and the good of the group",
  pisces: "compassion, imagination and blurred edges",
};

/** The shapes several planets make together, each written to follow "Three of your planets (…) ". */
const FIGURES: Record<Exclude<PatternKey, "stellium">, string> = {
  grand_trine: "form an easy triangle, a natural talent that works without effort and that you could coast on.",
  t_square: "are locked in a tense triangle, a pressure point that keeps you working at one problem and makes you capable.",
  grand_cross: "pull in four directions at once, so you are stretched and rarely still, and stronger for it.",
  yod: "form a long, narrow arrow, and the planet at its tip marks a part of life that keeps asking you to adjust.",
  kite: "form an easy triangle with one planet pulling against it, which gives your talent something to aim at.",
  mystic_rectangle: "form a balanced box of tension and ease, which makes you steady and practical under pressure.",
};

/** How the whole chart is spread around the sky. */
const SPREADS: Record<string, (lead: string | null) => string> = {
  bundle: () => "All your planets sit close together in one part of the sky. You go deep into a few things and have little interest in the rest.",
  bowl: () => "Your planets fill one half of the sky and leave the other empty. You are self-contained, and aware of something you still have to go and find.",
  bucket: (lead) => `Nearly all your planets sit on one side of the sky, with ${lead ?? "one"} alone on the other. Much of what you do gets poured through that one planet.`,
  locomotive: () => "Your planets cover two thirds of the sky and leave one stretch empty. You have drive and stamina, and keep pushing toward what is missing.",
  seesaw: () => "Your planets sit in two groups that face each other. You see both sides of everything, and weigh before you choose.",
  splay: () => "Your planets stand in a few strong clumps. You go your own way and resist being organized by anyone else.",
  splash: () => "Your planets are scattered all around the sky. Your interests are wide, and you can turn your hand to almost anything.",
};

/** A short name for each spread, for the film's title card. */
const SPREAD_TITLES: Record<string, string> = {
  bundle: "All in one place",
  bowl: "Half the sky",
  bucket: "One planet stands alone",
  locomotive: "Two thirds of the sky",
  seesaw: "Two sides facing",
  splay: "A few strong clumps",
  splash: "All around the sky",
};

/** How the whole chart is spread, as a title, a plain sentence and the astrologer's name for it. */
export function spreadOf(shape: { name: string; lead: Planet | null }): { title: string; text: string; term: string } | null {
  const key = shape.name.toLowerCase();
  const line = SPREADS[key];
  if (!line) return null;
  return { title: SPREAD_TITLES[key], text: line(shape.lead ? nameOf(shape.lead) : null), term: `${shape.name} shape` };
}

const COUNTS = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const nameOf = (key: string) => POINT_WORDS[key as keyof typeof POINT_WORDS]?.name ?? key;
const list = (names: string[]) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`);

/** "your imagination (Neptune) and your work and public life (Midheaven)" */
export function linkBetween(aspect: AspectReading): string {
  const side = (key: string) => `${STANDS_FOR[key] ?? `your ${nameOf(key)}`} (${nameOf(key)})`;
  return `${side(aspect.a)} and ${side(aspect.b)}`;
}

const closeness = (orb: number) => (orb < 0.1 ? ", exact to the degree," : orb < 1 ? ", almost exact," : "");

export function patternLine(pattern: PatternReading): string {
  const who = `${COUNTS[pattern.planets.length] ?? "Several"} of your planets (${list(pattern.planets.map(nameOf))})`;
  if (pattern.type !== "stellium") return `${who} ${FIGURES[pattern.type]}`;
  if (pattern.sign != null) {
    const sign = SIGNS[pattern.sign];
    return `${who} sit together in ${SIGN_WORDS[sign].name}, so that sign's concerns weigh heavily in your life: ${SIGN_CARES[sign]}.`;
  }
  const house = HOUSES[(pattern.house ?? 1) - 1];
  return `${who} sit together in the part of your chart that covers ${house.area}, so a great deal of your attention goes there.`;
}

export function standoutsOf(reading: ChartReading): Standout[] {
  const { portrait, aspects, patterns } = reading;
  const out: Standout[] = [];

  if (portrait.strongest) {
    const { planet, reasons } = portrait.strongest;
    const why = whyLine(reasons, 2).replace(/^It /, "It stands out because it ");
    out.push({
      kind: "planet",
      planet,
      text: `${planet === "sun" || planet === "moon" ? "The " : ""}${nameOf(planet)} shapes you more than anything else in your chart. ${LEADS[planet]}${why ? ` ${why}` : ""}`,
      term: `Read ${nameOf(planet)}`,
      href: "#portrait",
    });
  }

  const tightest = aspects[0];
  if (tightest) {
    out.push({
      kind: "link",
      text: `The tightest link in your chart${closeness(tightest.orb)} is between ${linkBetween(tightest)}. ${LINKS[tightest.type]}`,
      term: tightest.title,
      href: "#aspects",
    });
  }

  if (patterns[0]) {
    out.push({ kind: "pattern", text: patternLine(patterns[0]), term: patterns[0].name, href: "#patterns" });
  }

  const spread = spreadOf(portrait.shape);
  if (spread) out.push({ kind: "shape", text: spread.text, term: spread.term, href: "#portrait" });
  return out;
}
