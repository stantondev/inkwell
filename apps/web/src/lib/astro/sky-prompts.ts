import type { ChapterKey } from "./deep";
import { CHAPTER_PLAIN, STANDS_FOR } from "./plain";
import type { ReadKey } from "./read";
import { POINT_WORDS } from "./words";

/**
 * Writing about your chart. Every chapter, planet and turning point on the chart page has a "Write about this"
 * that opens the editor with a prompt card above the page, the way a writing prompt does. The entry stores only
 * the prompt's id (`entries.writing_prompt`, e.g. "sky-mars"): a part of the sky, never a sign, a degree or a
 * date, so nothing about a birth can be read back out of it. The card's words are worked out again from the
 * member's own chart each time it is shown (`sky-prompt-text.ts`), and are never part of the entry.
 *
 * This file is the small half: ids, labels, and wording that needs no chart. The editor loads it for everyone,
 * so it must stay light (no reading library).
 *
 * **Never change or reuse an id**: entries point at them.
 */

export const SKY_PREFIX = "sky-";

/** The chapters of the chart page that can be written about. */
export const SKY_PARTS = ["chart", "portrait", "planets", "aspects", "houses", "patterns", "now", "years"] as const;
export type SkyPart = (typeof SKY_PARTS)[number];

export const SKY_POINTS: ReadKey[] = [
  "sun", "moon", "asc", "mercury", "venus", "mars", "jupiter", "saturn", "uranus", "neptune", "pluto",
  "mc", "node", "chiron", "lilith", "fortune",
];

export const SKY_YEARS: ChapterKey[] = [
  "jupiter_return", "saturn_square", "saturn_opposition", "saturn_return", "second_saturn_return",
  "uranus_square", "uranus_opposition", "uranus_return", "neptune_square", "pluto_square",
  "chiron_return", "nodal_return", "nodal_reversal", "progressed_lunar_return",
];

export interface SkyPrompt {
  id: string;
  /** What it is about, as a small label: "Mars", "The big picture", "Saturn comes back to where it started". */
  about: string;
  /** A title the writer can take for their entry. Plain words, in the first person, with no sign in it. */
  title: string;
  /** The card's words. */
  prompt: string;
}

export type SkySubject =
  | { kind: "part"; part: SkyPart }
  | { kind: "point"; key: ReadKey }
  | { kind: "year"; key: ChapterKey };

export const skyPartId = (part: SkyPart) => `${SKY_PREFIX}${part}`;
export const skyPointId = (key: ReadKey) => `${SKY_PREFIX}${key}`;
export const skyYearId = (key: ChapterKey) => `${SKY_PREFIX}years-${key.replace(/_/g, "-")}`;

/** What a chart prompt id is about, or null when it isn't one this copy of the site knows. */
export function parseSkyId(id: string | null | undefined): SkySubject | null {
  if (typeof id !== "string" || !id.startsWith(SKY_PREFIX)) return null;
  const rest = id.slice(SKY_PREFIX.length);
  if ((SKY_PARTS as readonly string[]).includes(rest)) return { kind: "part", part: rest as SkyPart };
  if ((SKY_POINTS as string[]).includes(rest)) return { kind: "point", key: rest as ReadKey };
  if (rest.startsWith("years-")) {
    const key = rest.slice(6).replace(/-/g, "_");
    if ((SKY_YEARS as string[]).includes(key)) return { kind: "year", key: key as ChapterKey };
  }
  return null;
}

export const isSkyPrompt = (id: string | null | undefined): id is string => parseSkyId(id) !== null;

/** Each point: a title to write under, and the question to write from. */
export const POINT_ASKS: Record<ReadKey, { title: string; ask: string }> = {
  sun: { title: "Who I am at heart", ask: "When do you feel most like yourself, and what are you doing when it happens?" },
  moon: { title: "How I feel safe", ask: "What settles you when a day has gone wrong, and where did you learn it?" },
  asc: { title: "How I meet the world", ask: "What do people get wrong about you at first, and what do they get right?" },
  mercury: { title: "How I think and speak", ask: "How does your mind work when it is working well? Write about a time you explained something and it landed." },
  venus: { title: "How I love and enjoy", ask: "What do you find beautiful that other people walk past, and who taught you how to love?" },
  mars: { title: "What I go after", ask: "When did you last want something enough to fight for it, and what did the wanting feel like?" },
  jupiter: { title: "Where I grow", ask: "Where has life been generous with you, and what did you do with it?" },
  saturn: { title: "What I take seriously", ask: "What have you earned slowly? What did it cost, and would you pay it again?" },
  uranus: { title: "Where I go my own way", ask: "Where do you refuse to do what is expected of you, and when did that start?" },
  neptune: { title: "What I dream about", ask: "What do you long for that you can't quite name? Try to name it." },
  pluto: { title: "What I can't do halfway", ask: "What have you torn down and built again, and what was left standing?" },
  mc: { title: "What I'd like to be known for", ask: "What would you like to be known for, and how close is it to what you do all day?" },
  node: { title: "Where I'm headed", ask: "What comes too easily to you, and what scares you that you keep moving toward anyway?" },
  chiron: { title: "An old tender spot", ask: "What old hurt has made you useful to other people?" },
  lilith: { title: "The part of me I won't tame", ask: "What part of you have you been told to tone down, and what happens when you don't?" },
  fortune: { title: "Where things come naturally", ask: "What goes well for you without much effort, and do you trust it?" },
};

/** Each chapter: its label, a title, and the wording used when there's no chart to draw on. */
export const PART_ASKS: Record<SkyPart, { about: string; title: string; prompt: string; ask: string }> = {
  chart: {
    about: "Your chart",
    title: "My sky",
    prompt: "A birth chart is a map of the sky at the minute you were born.",
    ask: "Which part of yours sounded most like you, and which part didn't sound like you at all?",
  },
  portrait: {
    about: "The big picture",
    title: "The thread through everything",
    prompt: "Your chart as a whole, before any single planet.",
    ask: "What runs through everything you do? Write about where you see it in an ordinary week.",
  },
  planets: {
    about: "Your planets",
    title: "The parts of me",
    prompt: "Each planet is read as a part of you.",
    ask: "Which description felt most like you, and which felt like a stranger? Write about the gap between them.",
  },
  aspects: {
    about: "How your planets get along",
    title: "Two parts of me",
    prompt: "Some parts of you get along, and some pull against each other.",
    ask: "Where do those two meet in real life? Write about a time you felt both at once.",
  },
  houses: {
    about: "Areas of your life",
    title: "Where my attention goes",
    prompt: "Money, home, love, work, friends, rest.",
    ask: "Which area of your life gets most of you right now, and which gets what is left?",
  },
  patterns: {
    about: "Shapes in your chart",
    title: "A shape in my sky",
    prompt: "Some of your planets work as a team.",
    ask: "What does that feel like from the inside? Write about a time it showed.",
  },
  now: {
    about: "The sky now",
    title: "What is moving",
    prompt: "The slow planets take months to cross one spot in a chart, so what they stir up arrives slowly.",
    ask: "What has been shifting for you lately? Write about what feels different from a year ago.",
  },
  years: {
    about: "Your years",
    title: "A turning point",
    prompt: "Everyone meets the same turning points at about the same ages.",
    ask: "Which age changed you most? Write about who you were just before it.",
  },
};

/** "your Mars", "your rising sign", "the top of your chart". */
export function pointPhrase(key: ReadKey): string {
  if (key === "asc") return "your rising sign";
  if (key === "mc") return "the top of your chart";
  return `your ${POINT_WORDS[key].name}`;
}

const cap = (text: string) => text[0].toUpperCase() + text.slice(1);

/**
 * The prompt as it reads with no chart to hand: while the member's own is loading, or if they have since
 * deleted it. Null for an id this copy doesn't know.
 */
export function skyPromptBase(id: string | null | undefined): SkyPrompt | null {
  const subject = parseSkyId(id);
  if (!subject || !id) return null;
  if (subject.kind === "part") {
    const words = PART_ASKS[subject.part];
    return { id, about: words.about, title: words.title, prompt: `${words.prompt} ${words.ask}` };
  }
  if (subject.kind === "point") {
    const words = POINT_ASKS[subject.key];
    return {
      id,
      about: POINT_WORDS[subject.key].name,
      title: words.title,
      prompt: `In a birth chart, ${pointPhrase(subject.key)} stands for ${STANDS_FOR[subject.key]}. ${words.ask}`,
    };
  }
  const plain = CHAPTER_PLAIN[subject.key] ?? "A turning point";
  return {
    id,
    about: plain,
    title: plain,
    prompt: `${cap(plain)}: one of the turning points everyone meets at about the same age. What was happening in your life around then, and what did it ask of you?`,
  };
}

/** The small label for something written from the chart: "Mars", "The big picture". */
export function skyAbout(id: string | null | undefined): string | null {
  return skyPromptBase(id)?.about ?? null;
}
