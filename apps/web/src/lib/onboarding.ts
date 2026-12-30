/**
 * Setup for a new member (/welcome): the screens, what they can say they're
 * into and what they came for, the short house rules, and what those answers
 * turn into (a first-page prompt, a line for their page, things to try).
 *
 * **Interest and reason ids must match `apps/api/lib/inkwell/interests.ex`**
 * and are stored on accounts: never rename one.
 */

/** The screens, in order. The furthest one reached is saved as `settings.onboarding_step`. */
export const SETUP_STEPS = ["arrive", "name", "interests", "face", "walls", "rules", "page", "people", "lamps", "home"] as const;
export type SetupStep = (typeof SETUP_STEPS)[number];

export function isSetupStep(value: unknown): value is SetupStep {
  return typeof value === "string" && (SETUP_STEPS as readonly string[]).includes(value);
}

/** The screens this visit goes through. A self-hosted server has no membership to offer. */
export function stepsFor(opts: { selfHosted: boolean }): SetupStep[] {
  return SETUP_STEPS.filter((s) => !(opts.selfHosted && s === "lamps"));
}

export function stepAfter(steps: SetupStep[], step: SetupStep): SetupStep {
  const i = steps.indexOf(step);
  return steps[Math.min(steps.length - 1, i + 1)] ?? step;
}

export function stepBefore(steps: SetupStep[], step: SetupStep): SetupStep {
  const i = steps.indexOf(step);
  return steps[Math.max(0, i - 1)] ?? step;
}

/** Whichever of two screens comes later. */
export function furthest(a: SetupStep | null, b: SetupStep): SetupStep {
  if (!a) return b;
  return SETUP_STEPS.indexOf(a) >= SETUP_STEPS.indexOf(b) ? a : b;
}

/**
 * How full the progress line is, 0..1. It starts part-filled and moves
 * fastest early: a bar that crawls at the start loses people, and one that
 * slows near the end doesn't.
 */
export function progressOf(steps: SetupStep[], step: SetupStep): number {
  const asked: SetupStep[] = steps.filter((s) => s !== "arrive" && s !== "home");
  const i = asked.indexOf(step);
  if (step === "home") return 1;
  if (i < 0) return 0.08;
  const t = (i + 1) / (asked.length + 1);
  return Math.min(0.96, 0.14 + 0.82 * Math.sqrt(t));
}

export interface Interest {
  id: string;
  label: string;
  /** How it reads inside a sentence ("Into books, music and games"). */
  word: string;
}

export const INTERESTS: Interest[] = [
  { id: "diary", label: "Keeping a diary", word: "keeping a diary" },
  { id: "poetry", label: "Poetry", word: "poetry" },
  { id: "fiction", label: "Stories and fiction", word: "fiction" },
  { id: "books", label: "Books", word: "books" },
  { id: "music", label: "Music", word: "music" },
  { id: "film", label: "Film and TV", word: "film and TV" },
  { id: "photos", label: "Photography", word: "photography" },
  { id: "art", label: "Art and drawing", word: "drawing" },
  { id: "travel", label: "Travel", word: "travel" },
  { id: "food", label: "Food and cooking", word: "cooking" },
  { id: "games", label: "Games", word: "games" },
  { id: "tech", label: "Tech and the web", word: "tech" },
  { id: "nature", label: "Nature and gardening", word: "gardening" },
  { id: "ideas", label: "Big questions", word: "big questions" },
  { id: "stars", label: "Astrology", word: "astrology" },
  { id: "letters", label: "Letters and pen pals", word: "writing letters" },
  { id: "oldweb", label: "The old internet", word: "the old internet" },
  { id: "news", label: "News and ideas", word: "the news" },
  { id: "family", label: "Family and home", word: "family life" },
  { id: "wellbeing", label: "Health and wellbeing", word: "wellbeing" },
  { id: "humor", label: "Humor", word: "a good joke" },
];

export const MAX_INTERESTS = 12;

export interface Reason {
  id: string;
  label: string;
}

/** "I'm here to…" */
export const REASONS: Reason[] = [
  { id: "diary", label: "Keep a journal" },
  { id: "readers", label: "Write for readers" },
  { id: "penpals", label: "Meet people" },
  { id: "page", label: "Make a page that's mine" },
  { id: "moving", label: "Move my blog here" },
  { id: "looking", label: "Just look around" },
];

export function cleanInterests(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const known = new Set(INTERESTS.map((i) => i.id));
  return [...new Set(value.filter((v): v is string => typeof v === "string" && known.has(v)))].slice(0, MAX_INTERESTS);
}

export function cleanReasons(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const known = new Set(REASONS.map((r) => r.id));
  return [...new Set(value.filter((v): v is string => typeof v === "string" && known.has(v)))];
}

function sentenceList(words: string[]): string {
  if (words.length <= 1) return words.join("");
  return `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;
}

/**
 * A line about the member made from what they picked, offered (never saved
 * unasked) as their "about" line. Empty when they picked nothing.
 */
export function suggestAbout(interestIds: string[]): string {
  const words = interestIds
    .map((id) => INTERESTS.find((i) => i.id === id)?.word)
    .filter((w): w is string => !!w)
    .slice(0, 4);
  if (words.length === 0) return "";
  return `Into ${sentenceList(words)}.`;
}

export const ABOUT_MAX = 160;
export const STATUS_MAX = 140;

/** The short version of the Community Guidelines, agreed to on one screen. */
export const HOUSE_RULES: { title: string; text: string }[] = [
  { title: "Be kind, be yourself", text: "Treat people the way you'd treat a pen pal. There is a person behind every page." },
  { title: "No hate, no harassment", text: "No slurs, threats, pile-ons or sharing anyone's private details." },
  { title: "No ads and no spam", text: "This is a place for people writing as themselves. Accounts made to promote a business or a website are caught and suspended." },
  { title: "Keep trust", text: "What someone shared only with friends stays with friends." },
  { title: "Warn before heavy things", text: "Put a content warning on mature or upsetting writing. Anything sexual involving minors means a permanent ban and a report." },
  { title: "Share what's yours", text: "Post your own work, and credit what you borrow." },
  { title: "You're on the open web", text: "Public entries can be read from Mastodon and other fediverse sites, and these rules go with them." },
];

export interface FirstPage {
  title: string;
  /** Asked as a question: questions are what people answer. */
  prompt: string;
  /** Sentence openers, tapped to start a line. */
  starters: string[];
}

const STARTERS: Record<string, string> = {
  diary: "Today, in a few lines: ",
  poetry: "A line I can't shake: ",
  fiction: "I'm writing a story about ",
  books: "Right now I'm reading ",
  music: "The song stuck in my head is ",
  film: "The last thing I watched was ",
  photos: "I take pictures of ",
  art: "Lately I've been drawing ",
  travel: "A place I keep thinking about is ",
  food: "The last good thing I cooked was ",
  games: "I've been playing ",
  tech: "I've been building ",
  nature: "Outside my window right now, ",
  ideas: "A question I keep coming back to: ",
  stars: "My sign is ",
  letters: "I'd love a pen pal who ",
  oldweb: "My first corner of the internet was ",
  news: "Something I read this week: ",
  family: "At home lately, ",
  wellbeing: "Something that's been good for me: ",
  humor: "The last thing that made me laugh was ",
};

/** The first page offered inside setup, shaped by what they picked. */
export function firstPage(interestIds: string[], reasonIds: string[]): FirstPage {
  const mine = interestIds.map((id) => STARTERS[id]).filter((s): s is string => !!s).slice(0, 2);
  const starters = ["I'm here because ", ...mine, "Lately I've been ", "Ask me about "];
  const diary = reasonIds.includes("diary") && !reasonIds.includes("readers") && !reasonIds.includes("penpals");
  return {
    title: diary ? "Day one" : "Hello, Inkwell",
    prompt: diary
      ? "What made you want to start a journal today?"
      : "Who are you, and what brought you here?",
    starters: [...new Set(starters)].slice(0, 4),
  };
}

/** Someone who came only to keep a diary starts with a page only they can read. */
export function firstPagePrivacy(reasonIds: string[]): "public" | "private" {
  const justDiary = reasonIds.includes("diary") && !reasonIds.some((r) => r === "readers" || r === "penpals");
  return justDiary ? "private" : "public";
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** Plain typed text as entry HTML: blank lines make paragraphs, single breaks stay breaks. */
export function textToHtml(text: string): string {
  return text
    .replace(/\r\n?/g, "\n")
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${escapeHtml(p).replace(/\n/g, "<br>")}</p>`)
    .join("");
}

export function aboutToHtml(line: string): string {
  const clean = line.replace(/\s+/g, " ").trim().slice(0, ABOUT_MAX);
  return clean ? `<p>${escapeHtml(clean)}</p>` : "";
}

/** The plain line inside a saved bio, when it is short enough to be one. */
export function htmlToAbout(html: string | null | undefined): string {
  if (!html) return "";
  const text = html
    .replace(/<\/(p|div|li|h[1-6]|blockquote)>|<br\s*\/?>/gi, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return text.length <= ABOUT_MAX ? text : "";
}

export interface Pointer {
  id: string;
  title: string;
  text: string;
  href: string;
}

const POINTERS: Record<string, Pointer> = {
  arrange: { id: "arrange", title: "Arrange your page", text: "Move things around, add notes and photos, stick stickers on it.", href: "/arrange" },
  chart: { id: "chart", title: "Make your birth chart", text: "A full chart, a sky you can turn, and a short film of it.", href: "/chart" },
  classic: { id: "classic", title: "Try the 2004 look", text: "See the whole site the way journals looked back then.", href: "/settings/look" },
  listening: { id: "listening", title: "Show what you're listening to", text: "Put the song you're playing on your page and your entries.", href: "/settings/listening" },
  exchange: { id: "exchange", title: "Ask for a pen pal", text: "Inkwell will introduce you to one other person who asked too.", href: "/letters" },
  import: { id: "import", title: "Bring your old posts with you", text: "From WordPress, Substack, Medium, LiveJournal or Dreamwidth.", href: "/settings/import" },
  newsletter: { id: "newsletter", title: "Let readers get you by email", text: "Turn on a newsletter and send entries to subscribers.", href: "/settings/newsletter" },
  gazette: { id: "gazette", title: "Read the Gazette", text: "A twice-daily paper of what people are sharing, to write back to.", href: "/gazette" },
  prompts: { id: "prompts", title: "This week's writing prompt", text: "One prompt everyone here shares each week.", href: "/prompts" },
  circles: { id: "circles", title: "Join a circle", text: "Small groups that write around a shared interest.", href: "/circles" },
  avatar: { id: "avatar", title: "Dress up your picture", text: "Frames, and an alien you can draw feature by feature.", href: "/settings/avatar" },
  developers: { id: "developers", title: "Post from your own tools", text: "Inkwell has an API, RSS, and an address on the fediverse.", href: "/developers" },
  explore: { id: "explore", title: "Read what people are writing", text: "Explore is every public entry, newest first. No algorithm.", href: "/explore" },
  stamps: { id: "stamps", title: "Send someone a stamp", text: "Postage you leave on an entry you liked, with a line to the writer.", href: "/explore" },
};

/**
 * Up to four things for this member to try first, chosen from what they
 * picked. Arranging the page always leads; someone who came for a birth
 * chart gets that first.
 */
export function thingsToTry(
  interestIds: string[],
  reasonIds: string[],
  opts: { cameForChart?: boolean; selfHosted?: boolean } = {}
): Pointer[] {
  const picks: string[] = [];
  const has = (id: string) => interestIds.includes(id);
  const here = (id: string) => reasonIds.includes(id);

  if (opts.cameForChart || has("stars")) picks.push("chart");
  picks.push("arrange");
  if (here("moving")) picks.push("import");
  if (here("penpals") || has("letters")) picks.push("exchange");
  if (has("oldweb")) picks.push("classic");
  if (has("music")) picks.push("listening");
  if (here("readers")) picks.push("newsletter");
  if (has("news") || has("ideas")) picks.push("gazette");
  if (has("poetry") || has("fiction") || has("diary")) picks.push("prompts");
  if (has("books") || has("games") || has("film")) picks.push("circles");
  if (has("art") || has("photos")) picks.push("avatar");
  if (has("tech")) picks.push("developers");
  picks.push("explore", "prompts", "circles");

  return [...new Set(picks)].slice(0, 4).map((id) => POINTERS[id]);
}

/** A handle someone could keep, made from the name they typed. */
export function handleFrom(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 30);
}

export function validHandle(handle: string): boolean {
  return /^[a-zA-Z0-9_]{3,30}$/.test(handle);
}

// ---- The opening ----------------------------------------------------------

/**
 * How long a line of the opening stays up, from its length: time to notice
 * it has appeared, then a comfortable reading pace. The first version showed
 * its first line for under a second.
 */
export function readingMs(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.min(8000, Math.max(3200, 1700 + 280 * words));
}

/** The lines the opening says before "It's yours", in order. */
export function openingLines(opts: { selfHosted: boolean }): string[] {
  return [
    opts.selfHosted
      ? "Somewhere on the internet, there\u2019s a quiet street."
      : "Somewhere on the internet, there\u2019s a street with no ads on it.",
    "People keep journals here, write each other letters, and leave the porch light on.",
  ];
}

// ---- The camera -----------------------------------------------------------

/** A framing of the street: the point to centre on and how much of it to fit. */
export interface Shot {
  cx: number;
  cy: number;
  w: number;
  h: number;
}

/** Where in the window the scene is free of the card, in pixels. */
export interface FreeArea {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** The translate and scale that put a shot in the free part of the window. */
export function cameraFor(shot: Shot, free: FreeArea): { x: number; y: number; z: number } {
  const w = Math.max(1, free.w);
  const h = Math.max(1, free.h);
  const z = Math.min(w / shot.w, h / shot.h);
  const r = (n: number) => Math.round(n * 100) / 100;
  // With room to spare above and below, the street sits a little low, so
  // the spare room is sky and not road.
  const spare = Math.max(0, h - shot.h * z);
  return {
    x: r(free.x + w / 2 - shot.cx * z),
    y: r(free.y + h / 2 + spare * 0.16 - shot.cy * z),
    z: Math.round(z * 10000) / 10000,
  };
}
