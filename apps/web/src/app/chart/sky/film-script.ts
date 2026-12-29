/**
 * The film's script: which shots a chart gets, what each says, and how long it
 * stays up. Pure, so it can be tested without a browser.
 */
import type { StoredChart } from "@/lib/astro/chart";
import { sectOf } from "@/lib/astro/deep";
import type { ChartReading, ReadKey } from "@/lib/astro/read";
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
  /** The name card: set large, in the middle. */
  big?: boolean;
}

const firstSentence = (text: string) => {
  const cut = text.search(/[.!?](\s|$)/);
  return cut < 0 ? text : text.slice(0, cut + 1);
};
const sentence = (words: string[]) => {
  const joined = words.join(", ");
  return joined ? `${joined[0].toUpperCase()}${joined.slice(1)}.` : "";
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
  const date = born
    ? new Intl.DateTimeFormat(undefined, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(born)
    : null;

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
      kicker: "The loudest voice in your chart",
      title: POINT_WORDS[s.planet].name,
      text: `${sentence(s.reasons.slice(0, 3))} ${firstSentence(s.text)}`.trim(),
    });
  }
  if (aspects[0]) {
    const a = aspects[0];
    shots.push({
      id: "tight", seconds: 8, focus: a.a as ReadKey,
      kicker: `Your tightest aspect, ${a.orb < 0.1 ? "exact" : `${a.orb.toFixed(1)}° from exact`}`,
      title: a.title,
      text: `${a.plain} ${firstSentence(a.text)}`,
    });
  }
  const shape = patterns.find((p) => p.type !== "stellium" && p.texts.length) ?? patterns.find((p) => p.texts.length);
  if (shape) {
    shots.push({
      id: "pattern", seconds: 7.5, focus: shape.planets[0],
      kicker: shape.type === "stellium" ? "Where your planets crowd together" : "A shape your planets make",
      title: shape.name,
      text: `${shape.planets.map((p) => POINT_WORDS[p].name).join(", ")}. ${firstSentence(shape.texts[0])}`,
    });
  } else if (portrait.stars[0]) {
    const star = portrait.stars[0];
    const note = [...byKey.values()].flatMap((r) => r.notes).find((n) => n.kind === "star");
    shots.push({
      id: "star", seconds: 7.5, focus: null,
      kicker: "A star you were born with",
      title: star.name,
      text: `${star.with} stood within a degree of it. ${note ? firstSentence(note.text) : ""}`.trim(),
    });
  } else {
    shots.push({
      id: "shape", seconds: 7, focus: null,
      kicker: "The shape of the whole chart",
      title: portrait.shape.name,
      text: firstSentence(portrait.shape.about),
    });
  }
  const sect = sectOf(chart);
  if (sect && portrait.sect) {
    const above = [...byKey.values()].filter((r) => r.house != null && r.house >= 7 && r.key !== "fortune" && r.key !== "node" && r.key !== "chiron" && r.key !== "lilith").length;
    shots.push({
      id: "sect", seconds: 7, focus: null,
      kicker: `${above} of your ten planets were above the horizon`,
      title: sect === "day" ? "Born by day" : "Born by night",
      text: firstSentence(portrait.sect.about),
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
    seconds: Math.min(50, Math.max(10, (shot.big ? 7.5 : 5) + 0.7 * (count(shot.kicker) + count(shot.title) + count(shot.text)))),
  }));
}

