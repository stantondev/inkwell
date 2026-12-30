/**
 * The film's script: which shots a chart gets, what each says, and how long it
 * stays up. Pure, so it can be tested without a browser.
 */
import type { StoredChart } from "@/lib/astro/chart";
import { birthDayText, sectOf, whyLine } from "@/lib/astro/deep";
import type { ChartReading, ReadKey } from "@/lib/astro/read";
import { ASPECT_PLAIN } from "@/lib/astro/plain";
import { LEADS, patternLine, spreadOf } from "@/lib/astro/standouts";
import { POINT_WORDS } from "@/lib/astro/words";
import type { Named } from "@/lib/astro/words/trios/types";

export interface Shot {
  id: string;
  seconds: number;
  /** What the camera moves in on, and what lights up. Null is the whole sky. */
  focus: ReadKey | null;
  kicker: string;
  title: string;
  text: string;
  /** The astrologer's name for what the card shows, set small under the words: "Astrologers call this a Grand Trine." */
  term?: string;
  /** The name card: set large, in the middle. */
  big?: boolean;
}

/** Sentences `from` to `from + count - 1` of a text, counting from 1. */
const sentences = (text: string, from: number, count: number) =>
  text.split(/(?<=[.!?])\s+/).slice(from - 1, from - 1 + count).join(" ");
const firstSentence = (text: string) => {
  const cut = text.search(/[.!?](\s|$)/);
  return cut < 0 ? text : text.slice(0, cut + 1);
};

/** The shots, in order, from what this chart actually has. */
export function scriptFor(chart: StoredChart, reading: ChartReading, trio: Named | null, born: Date | null): Shot[] {
  const { byKey, portrait, aspects, patterns } = reading;
  const shots: Shot[] = [];
  const sun = byKey.get("sun")!;
  const moon = byKey.get("moon")!;
  const rising = byKey.get("asc");
  const gift = (key: ReadKey) => {
    const r = byKey.get(key)!;
    return r.notes.find((n) => n.kind === "gift")?.text ?? firstSentence(r.lead);
  };
  // The day at the birthplace, not the day in UTC: an evening birth in the Americas is already tomorrow there.
  const date = born ? birthDayText(chart) : null;

  shots.push({
    id: "open", seconds: 5.5, focus: null,
    kicker: date ?? "The moment you were born",
    title: "This was the sky.",
    text: chart.has_time ? "Every planet where it stood, the ground beneath you, the stars turning overhead." : "Every planet where it stood that day.",
  });
  shots.push({ id: "sun", seconds: 7, focus: "sun", kicker: "Your Sun: who you are at heart", title: `Sun in ${sun.signName}`, text: gift("sun") });
  shots.push({ id: "moon", seconds: 7, focus: "moon", kicker: "Your Moon: what you need to feel safe", title: `Moon in ${moon.signName}`, text: gift("moon") });
  if (rising) {
    shots.push({ id: "rising", seconds: 7, focus: "asc", kicker: "Your rising sign: how you meet the world", title: `${rising.signName} rising`, text: gift("asc") });
  }
  shots.push({
    id: "name", seconds: 9, focus: null, big: true,
    kicker: rising ? "Sun, Moon and rising, together" : "Sun and Moon, together",
    title: trio?.name ?? "A sky of your own",
    text: trio?.line ?? portrait.blend ?? "",
  });
  if (portrait.strongest) {
    const s = portrait.strongest;
    shots.push({
      id: "loud", seconds: 7.5, focus: s.planet,
      kicker: "The planet that shapes you most",
      title: POINT_WORDS[s.planet].name,
      text: `${LEADS[s.planet]} ${whyLine(s.reasons, 2)}`.trim(),
    });
  }
  if (aspects[0]) {
    const a = aspects[0];
    shots.push({
      id: "tight", seconds: 8, focus: a.a as ReadKey,
      kicker: "The strongest link between two parts of you",
      title: ASPECT_PLAIN[a.type].name,
      text: `${a.plain} ${firstSentence(a.text)}`,
      term: `Astrologers call this ${a.title}.`,
    });
  }
  const shape = patterns.find((p) => p.type !== "stellium" && p.texts.length) ?? patterns.find((p) => p.texts.length);
  if (shape) {
    shots.push({
      id: "pattern", seconds: 7.5, focus: shape.planets[0],
      kicker: shape.type === "stellium" ? "Where your planets crowd together" : "A shape your planets make",
      title: shape.type === "stellium" && shape.sign == null ? "A crowd in one area of life" : shape.plain,
      text: `${patternLine(shape)}${shape.type !== "stellium" && shape.texts[1] ? ` ${firstSentence(shape.texts[1])}` : ""}`,
      term: `Astrologers call this a ${shape.name}.`,
    });
  } else if (portrait.stars[0]) {
    const star = portrait.stars[0];
    const note = [...byKey.values()].flatMap((r) => r.notes).find((n) => n.kind === "star");
    shots.push({
      id: "star", seconds: 7.5, focus: null,
      kicker: "A bright star beside one of your planets",
      title: star.name,
      text: `Your ${star.with} stood within a degree of this star when you were born. ${note ? sentences(note.text, 1, 2) : "People have read meaning into it for thousands of years."}`.trim(),
      term: "Astrologers call these the fixed stars.",
    });
  } else {
    const spread = spreadOf(portrait.shape);
    shots.push({
      id: "shape", seconds: 7, focus: null,
      kicker: "How your planets are spread across the sky",
      title: spread?.title ?? portrait.shape.name,
      text: spread?.text ?? firstSentence(portrait.shape.about),
      term: `Astrologers call this a ${portrait.shape.name.toLowerCase()} shape.`,
    });
  }
  const sect = sectOf(chart);
  if (sect && portrait.sect) {
    const above = [...byKey.values()].filter((r) => r.house != null && r.house >= 7 && r.key !== "fortune" && r.key !== "node" && r.key !== "chiron" && r.key !== "lilith").length;
    shots.push({
      id: "sect", seconds: 7, focus: null,
      kicker: `${above} of your ten planets were above the horizon`,
      title: sect === "day" ? "Born by day" : "Born by night",
      // The first sentence only says which it is, and the title has said that; the next two say what it means.
      text: sentences(portrait.sect.about, 2, 2) || firstSentence(portrait.sect.about),
      term: `Astrologers call this a ${sect} chart, and read day and night births differently.`,
    });
  }
  shots.push({
    id: "close", seconds: 6.5, focus: null,
    kicker: "One sky",
    title: "No one else has this one.",
    text: "The same three signs come round again. Every planet where yours stood does not.",
  });
  // Each shot stays up long enough to read without hurry: about three words every two seconds, after the words
  // have faded in. Anyone who reads faster taps to go on.
  const count = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;
  return shots.map((shot) => ({
    ...shot,
    seconds: Math.min(50, Math.max(10, (shot.big ? 7.5 : 5) + 0.7 * (count(shot.kicker) + count(shot.title) + count(shot.text) + count(shot.term ?? "")))),
  }));
}

