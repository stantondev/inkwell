/**
 * The New Year page (/new-year): look back, let things go, write what you
 * want from the year ahead. This file is the words and the working-out; the
 * night sky and the screens are in app/new-year/.
 *
 * What someone keeps is an ordinary private entry whose writing prompt is
 * `my-year-<year>`; what they share is a second entry, `new-year-<year>`
 * (Inkwell.YearPages on the API). What they let go of is never in a draft,
 * a request or an entry: nothing in this file may ever take it as input.
 */

export const STEPS = ["arrive", "keep", "letgo", "dark", "intend", "letter", "seal", "kept"] as const;
export type Step = (typeof STEPS)[number];

/** The year a page is for: from December 26 (UTC) it is the next one. */
export function yearFor(now: Date): number {
  const y = now.getUTCFullYear();
  return now.getUTCMonth() === 11 && now.getUTCDate() >= 26 ? y + 1 : y;
}

/** Whether menus should offer the page: December 26 to the end of January. */
export function newYearSeason(now: Date = new Date()): boolean {
  const m = now.getUTCMonth();
  return m === 0 || (m === 11 && now.getUTCDate() >= 26);
}

/**
 * The sealed letter that tells members the page is here
 * (components/new-year-envelope.tsx). It is signed by a person and written for
 * one year, so it stops by itself: next December needs a new letter, or none.
 */
export const ENVELOPE_YEAR = 2027;
/** Kept in `settings.new_year_envelope` once someone has had it. */
export const ENVELOPE_SETTING = "new_year_envelope";

/** The What's new item with the same news, so the two never say it at once. */
export const NEW_YEAR_NEWS_ID = "2026-12-31-new-year";

export function envelopeDue(
  user: { created_at?: string; self_hosted?: boolean; settings?: Record<string, unknown> },
  now: Date = new Date(),
): boolean {
  const settings = user.settings ?? {};
  if (user.self_hosted || !settings.onboarded || !newYearSeason(now) || yearFor(now) !== ENVELOPE_YEAR) return false;
  if (settings[ENVELOPE_SETTING] === ENVELOPE_YEAR) return false;
  // Someone who joined today has plenty in front of them already. It waits a day.
  const joined = Date.parse(user.created_at ?? "");
  return !(now.getTime() - joined < 24 * 60 * 60 * 1000);
}

/** What menus call it while it's on offer. */
export const newYearLabel = (now: Date = new Date()) => `Your ${yearFor(now)} page`;

export const keptPrompt = (year: number) => `my-year-${year}`;
export const sharedPrompt = (year: number) => `new-year-${year}`;

/* ── Limits ─────────────────────────────────────────────────────────────── */

export const MAX_SLIPS = 9;
export const SLIP_MAX = 120;
export const MAX_INTENTIONS = 9;
export const INTENTION_MAX = 200;
export const WORD_MAX = 40;
export const TEXT_MAX = 4000;
export const NAME_MAX = 80;

/** Ways to begin a slip. They go in the box for the writer to finish. */
export const SLIP_STARTS = ["Worrying about ", "Being angry at ", "Saying yes when ", "Waiting for ", "Feeling guilty about "];

/** Ways to begin an intention. */
export const INTENTION_STARTS = ["I make time for ", "I finish ", "I say yes to ", "I\u2019m kinder about ", "I ask for help with ", "I learn "];

/* ── The page being written ─────────────────────────────────────────────── */

export interface YearDraft {
  keep: string;
  word: string;
  intentions: string[];
  letter: string;
  name: string;
}

export const EMPTY_DRAFT: YearDraft = { keep: "", word: "", intentions: [], letter: "", name: "" };

export type Part = "word" | "keep" | "intentions" | "letter";
export const PARTS: Part[] = ["word", "keep", "intentions", "letter"];

export function filled(d: YearDraft, part: Part): boolean {
  return part === "intentions" ? d.intentions.some((i) => i.trim()) : !!d[part].trim();
}

export const written = (d: YearDraft) => PARTS.some((p) => filled(d, p));

export function partHeading(part: Part, year: number): string {
  switch (part) {
    case "word": return `My word for ${year}`;
    case "keep": return `What I\u2019m keeping from ${year - 1}`;
    case "intentions": return `What I want from ${year}`;
    case "letter": return "A note for next December";
  }
}

const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");

/** A draft read back from this browser, with anything odd dropped. */
export function parseDraft(json: string | null): { draft: YearDraft; step: Step } | null {
  if (!json) return null;
  try {
    const v = JSON.parse(json) as Record<string, unknown>;
    const d = (v.draft ?? {}) as Record<string, unknown>;
    const draft: YearDraft = {
      keep: str(d.keep, TEXT_MAX),
      word: str(d.word, WORD_MAX),
      intentions: Array.isArray(d.intentions) ? d.intentions.slice(0, MAX_INTENTIONS).map((i) => str(i, INTENTION_MAX)) : [],
      letter: str(d.letter, TEXT_MAX),
      name: str(d.name, NAME_MAX),
    };
    if (!written(draft)) return null;
    const step = STEPS.includes(v.step as Step) && v.step !== "kept" ? (v.step as Step) : "keep";
    return { draft, step };
  } catch {
    return null;
  }
}

/* ── Turning it into an entry ───────────────────────────────────────────── */

type Node = { type: string; attrs?: Record<string, unknown>; content?: Node[]; text?: string; marks?: { type: string }[] };

const escape = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Blank lines part paragraphs; a single line break stays one. */
function paragraphs(text: string): string[][] {
  return text
    .replace(/\r\n?/g, "\n")
    .trim()
    .split(/\n\s*\n/)
    .map((p) => p.split("\n").map((l) => l.trim()).filter(Boolean))
    .filter((p) => p.length);
}

const spaced = { spacing: "normal" };

/**
 * The entry for a set of parts: the HTML readers see and the same page as the
 * editor keeps it (`body_raw`), so opening it later is ordinary editing.
 */
export function buildEntry(
  d: YearDraft,
  year: number,
  parts: Part[],
  signed?: { name: string; date: string },
): { body_html: string; body_raw: Node } {
  const html: string[] = [];
  const nodes: Node[] = [];
  const heading = (text: string) => {
    html.push(`<h2>${escape(text)}</h2>`);
    nodes.push({ type: "heading", attrs: { level: 2, ...spaced }, content: [{ type: "text", text }] });
  };
  const paragraph = (lines: string[], mark?: "em" | "strong") => {
    const inner = lines.map(escape).join("<br>");
    html.push(`<p>${mark ? `<${mark}>${inner}</${mark}>` : inner}</p>`);
    const marks = mark ? { marks: [{ type: mark === "em" ? "italic" : "bold" }] } : {};
    nodes.push({
      type: "paragraph",
      attrs: { ...spaced },
      content: lines.flatMap((text, i): Node[] => [...(i ? [{ type: "hardBreak" }] : []), { type: "text", text, ...marks }]),
    });
  };

  for (const part of PARTS) {
    if (!parts.includes(part) || !filled(d, part)) continue;
    heading(partHeading(part, year));
    if (part === "word") {
      paragraph([d.word.trim()], "strong");
    } else if (part === "intentions") {
      const items = d.intentions.map((i) => i.trim()).filter(Boolean);
      html.push(`<ul>${items.map((i) => `<li><p>${escape(i)}</p></li>`).join("")}</ul>`);
      nodes.push({
        type: "bulletList",
        attrs: { ...spaced },
        content: items.map((text) => ({
          type: "listItem",
          content: [{ type: "paragraph", attrs: { ...spaced }, content: [{ type: "text", text }] }],
        })),
      });
    } else {
      for (const p of paragraphs(d[part])) paragraph(p);
    }
  }
  if (signed) paragraph([signed.name.trim() ? `${signed.name.trim()}, ${signed.date}` : signed.date], "em");
  return { body_html: html.join(""), body_raw: { type: "doc", content: nodes } };
}

export const keptTitle = (year: number) => `My page for ${year}`;

export function sharedTitle(d: YearDraft, year: number, parts: Part[]): string {
  return parts.includes("word") && filled(d, "word") ? `My word for ${year}: ${d.word.trim()}` : `What I want from ${year}`;
}

/** The parts a shared entry sets out below its title, which already says the word when there is one. */
export function sharedParts(d: YearDraft, parts: Part[]): Part[] {
  const rest = parts.filter((p) => p !== "word" && filled(d, p));
  return rest.length ? rest : parts;
}

/** The page as plain text, for someone who'd rather copy it than join. */
export function asText(d: YearDraft, year: number): string {
  return PARTS.filter((p) => filled(d, p))
    .map((p) => {
      const body = p === "intentions" ? d.intentions.map((i) => i.trim()).filter(Boolean).map((i) => `- ${i}`).join("\n") : d[p].trim();
      return `${partHeading(p, year)}\n${body}`;
    })
    .join("\n\n");
}

/* ── The number of the year ─────────────────────────────────────────────── */

const digits = (n: number) => String(n).split("").reduce((sum, d) => sum + Number(d), 0);

/** Only years someone has written words for; the card isn't shown for others. */
export const YEAR_NUMBERS: Record<number, { sum: string; text: string }> = {
  2027: {
    sum: "2 + 0 + 2 + 7 = 11",
    text:
      "People who read numbers add up a year to see what it\u2019s about. 2027 comes to 11, one of the few they like to leave whole: it stands for trusting what you already sense, and saying it out loud. Add it once more, 1 + 1, and it\u2019s 2: a year for doing things beside other people, without rushing. Either way it asks a fair question. What do you already know, and who do you want next to you?",
  },
};

export interface YourYear { number: number; through: number | null; title: string; text: string; ask: string }

const YOUR_YEARS: Record<number, Omit<YourYear, "number" | "through">> = {
  1: { title: "A year for starting", text: "Things begin with you this year. Small starts count, and nobody else has to go first.", ask: "What have you been waiting for permission to start?" },
  2: { title: "A year for two", text: "Slower and closer. What you do beside other people matters more than what you do alone.", ask: "Who do you want next to you?" },
  3: { title: "A year for saying it", text: "Writing, talking, making things, being seen. A good one if you\u2019ve been quiet.", ask: "What have you made that nobody has seen yet?" },
  4: { title: "A year for building", text: "Foundations, routines, and the plain work that holds everything else up.", ask: "What would you like to be solid by next December?" },
  5: { title: "A year for moving", text: "Plans change, and some of them should. Leave some room in the calendar.", ask: "Where would you go if nobody needed an explanation?" },
  6: { title: "A year for home", text: "Family, the people you look after, and the place you live. Looking after yourself counts too.", ask: "Who looks after you?" },
  7: { title: "A year for going quiet", text: "Reading, thinking, time alone that isn\u2019t lonely. Answers come slowly, and they stay.", ask: "What do you want to understand better?" },
  8: { title: "A year for harvest", text: "Work, money, being taken seriously. What you\u2019ve put in starts to come back.", ask: "What is your work worth, and have you said so?" },
  9: { title: "A year for finishing", text: "The last page of a nine-year chapter. Clear out, forgive, hand things on.", ask: "What is ready to be over?" },
};

/**
 * Someone's own number for a year: birth month and day added to the year,
 * folded down to one digit. Worked out on the page and kept nowhere.
 */
export function yourYear(month: number, day: number, year: number): YourYear | null {
  if (!Number.isInteger(month) || !Number.isInteger(day) || month < 1 || month > 12) return null;
  if (day < 1 || day > new Date(Date.UTC(2024, month, 0)).getUTCDate()) return null;
  let n = digits(month) + digits(day) + digits(year);
  let through: number | null = null;
  while (n > 9) {
    if (n === 11 || n === 22) through = n;
    n = digits(n);
  }
  return { number: n, through, ...YOUR_YEARS[n] };
}

/* ── The real moon ──────────────────────────────────────────────────────── */

/** New and full moons around New Year, checked against astronomy-engine. */
const MOONS: { at: number; full: boolean; day: string }[] = [
  { at: Date.UTC(2026, 11, 24, 1, 29), full: true, day: "December 23" },
  { at: Date.UTC(2027, 0, 7, 20, 25), full: false, day: "January 7" },
  { at: Date.UTC(2027, 0, 22, 12, 18), full: true, day: "January 22" },
  { at: Date.UTC(2027, 1, 6, 15, 57), full: false, day: "February 6" },
];

/** What the moon outside is doing, or null when we have no dates for it. */
export function moonNow(now: Date): string | null {
  const next = MOONS.findIndex((m) => m.at > now.getTime());
  if (next < 1) return null;
  const to = MOONS[next];
  return to.full
    ? `The real moon is growing right now, and it\u2019s full on ${to.day}. People who keep these rituals write down what they want while the moon grows, so you\u2019re right on time.`
    : `The real moon is shrinking right now, and it goes dark on ${to.day}. People who keep these rituals let things go while the moon shrinks, and write down what they want once it\u2019s new. So ${to.day} is a good night to come back and read your page.`;
}
