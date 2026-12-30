import type { AspectKey } from "./chart";
import type { PatternKey } from "./insight";

/**
 * Plain words for the astrologer's vocabulary. The rule on the chart page, the film and the video: a reader
 * who has never seen a chart must be able to understand every line, so the plain words always lead, and the
 * astrologer's own term rides along as a small label ("term") for people who know it or want to look it up.
 * Nothing here changes what is worked out, only what it is called.
 */

/** What each planet or point stands for, as a thing you have: "your drive", "the way you love". */
export const STANDS_FOR: Record<string, string> = {
  sun: "your sense of who you are",
  moon: "your feelings and what makes you feel safe",
  mercury: "the way you think and talk",
  venus: "the way you love",
  mars: "your drive",
  jupiter: "your hope and appetite for more",
  saturn: "your sense of duty",
  uranus: "your need to break free",
  neptune: "your imagination",
  pluto: "your intensity",
  asc: "the way you come across",
  mc: "your work and public life",
  node: "the direction you are growing in",
  chiron: "an old tender spot",
  lilith: "the part of you that won't be tamed",
  fortune: "where things come naturally",
};

/** The six angles two planets can stand at. `name` is what the page calls it; the astrologer's word is the label. */
export const ASPECT_PLAIN: Record<AspectKey, { name: string; term: string; gist: string }> = {
  conjunction: { name: "Side by side", term: "conjunction", gist: "The two stand in the same part of the sky and act as one." },
  sextile: { name: "Helping each other", term: "sextile", gist: "The two stand a sixth of the circle apart and help each other when you make use of them." },
  square: { name: "At odds", term: "square", gist: "The two stand a quarter of the circle apart and pull against each other, which pushes you to act." },
  trine: { name: "In flow", term: "trine", gist: "The two stand a third of the circle apart and work together without effort." },
  opposition: { name: "Pulling opposite ways", term: "opposition", gist: "The two face each other from opposite sides of the sky, and you swing between them." },
  quincunx: { name: "Out of step", term: "quincunx", gist: "The two stand at an awkward angle with nothing in common, so one keeps adjusting to the other." },
};

/** How strongly a link is felt, from how close it is to the exact angle. */
export const STRENGTH = { exact: "Very strong", close: "Strong", moderate: "Moderate", wide: "Faint" } as const;

/** The shapes several planets make together: what the page calls each one. */
export const PATTERN_PLAIN: Record<Exclude<PatternKey, "stellium">, string> = {
  grand_trine: "An easy triangle",
  t_square: "A tense triangle",
  grand_cross: "A four-way pull",
  yod: "A pointing finger",
  kite: "A kite",
  mystic_rectangle: "A balanced box",
};

/** The dated turning points in "Your years": what each one is, in words that need no glossary. */
export const CHAPTER_PLAIN: Record<string, string> = {
  jupiter_return: "Jupiter comes back to where it started",
  saturn_square: "Saturn's quarter marks",
  saturn_opposition: "Saturn's halfway marks",
  saturn_return: "Saturn comes back to where it started",
  second_saturn_return: "Saturn comes back a second time",
  uranus_square: "Uranus at its first quarter",
  uranus_opposition: "Uranus at its halfway mark",
  uranus_return: "Uranus comes back to where it started",
  neptune_square: "Neptune at its first quarter",
  pluto_square: "Pluto at its first quarter",
  chiron_return: "Chiron comes back to where it started",
  nodal_return: "The Moon's path comes full circle",
  nodal_reversal: "The Moon's path at its halfway mark",
  progressed_lunar_return: "Your inner Moon comes full circle",
};

/** What a slow planet is doing to one of yours right now. Fits "Uranus ___ your Mars". */
export const TRANSIT_PLAIN: Record<"conjunction" | "sextile" | "square" | "trine" | "opposition", string> = {
  conjunction: "is passing over",
  sextile: "is lending a hand to",
  square: "is pushing against",
  trine: "is flowing with",
  opposition: "is facing",
};

/** The three ways a sign behaves: starts things, holds them, or adapts. */
export const MODE_PLAIN: Record<string, { name: string; term: string }> = {
  cardinal: { name: "Starting", term: "cardinal signs" },
  fixed: { name: "Holding", term: "fixed signs" },
  mutable: { name: "Adapting", term: "mutable signs" },
};

/** Born with the Sun up, or down. */
export const SECT_PLAIN: Record<string, string> = { "Day chart": "Born by day", "Night chart": "Born at night" };

/** The eight Moon phases, by the names people know. */
export const MOON_PLAIN: Record<string, string> = {
  "New Moon": "New Moon",
  "Waxing Crescent": "Waxing Crescent Moon",
  "First Quarter": "First Quarter Moon",
  "Waxing Gibbous": "Waxing Gibbous Moon",
  "Full Moon": "Full Moon",
  Disseminating: "Waning Gibbous Moon",
  "Last Quarter": "Last Quarter Moon",
  Balsamic: "Waning Crescent Moon",
};

export const cap = (text: string) => (text ? text[0].toUpperCase() + text.slice(1) : text);

/**
 * Words an astrologer uses that a newcomer wouldn't know. They belong in a `term` label or in a sentence that
 * is busy explaining them, never in a headline, a label or a film card. The tests hold every generated title
 * to this.
 */
export const JARGON =
  /\b(aspects?|angular|cadent|succedent|quincunx|sextile|trine|conjunct\w*|opposition|stellium|orb|cusp|rul(es|er|ers|ership)|dignit\w+|exalt\w+|domicile|detriment|retrograde|houses?|ascendant|descendant|natal|transit\w*|decan|nodal|progressed|dispositor|sect)\b|°/i;

/** The same idea for running text, which may use everyday words like "rules", "dignity" or "house" in their everyday sense. */
export const JARGON_IN_TEXT =
  /\b(angular|cadent|succedent|quincunx|sextile|trine|conjunct\w*|stellium|orb|cusp|ruler(s|ship)?|exalt\w+|domicile|detriment|retrograde|ascendant|descendant|natal|decan|nodal|progressed|dispositor|\d+(st|nd|rd|th) house)\b|°/i;
