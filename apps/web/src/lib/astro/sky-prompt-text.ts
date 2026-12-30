import { STANDS_FOR } from "./plain";
import type { ChartReading, Reading } from "./read";
import {
  PART_ASKS, POINT_ASKS, SKY_PARTS, SKY_POINTS, SKY_YEARS, parseSkyId, pointPhrase, skyPartId, skyPointId,
  skyPromptBase, skyYearId, type SkyPrompt,
} from "./sky-prompts";
import { LEADS, patternLine } from "./standouts";
import { POINT_WORDS } from "./words";
import { CHAPTERS } from "./words/transits";
import type { Named } from "./words/trios/types";

/**
 * The words on a chart prompt card, drawn from the member's own chart. Everything here comes from texts the
 * chart page already shows, joined into a question to write from. Nothing is generated, and nothing here is
 * kept: the card is worked out again whenever it is shown, for the writer alone.
 *
 * A prompt names signs and parts of life, and stops there: no degrees, no dates, nothing that could be worked
 * back to a birthday. `sky-prompts.test.ts` holds every prompt to that.
 */

const cap = (text: string) => text[0].toUpperCase() + text.slice(1);
/** The ones English gives an article: "the Sun", "the North Node". */
const THE = ["sun", "moon", "node", "fortune"];

/** "Your Mars is in Capricorn, in the part of your chart about work and reputation." */
function placed(r: Reading, reading: ChartReading): string | null {
  // Without a birth time the Sun or Moon can sit on the line between two signs: say nothing we aren't sure of.
  if (r.either) return null;
  const area = r.house && reading.houses ? reading.houses[r.house - 1]?.area : null;
  const where = area && r.key !== "asc" && r.key !== "mc" ? `, in the part of your chart about ${area}` : "";
  if (r.key === "asc") return `Your rising sign is ${r.signName}.`;
  return `${cap(pointPhrase(r.key))} is in ${r.signName}${where}.`;
}

function pointPrompt(id: string, r: Reading, reading: ChartReading): SkyPrompt {
  const words = POINT_ASKS[r.key];
  const place = placed(r, reading);
  const named = r.key === "asc" || r.key === "mc" ? "it" : `${THE.includes(r.key) ? "the " : ""}${POINT_WORDS[r.key].name}`;
  const stands = `Astrologers read ${named} as ${STANDS_FOR[r.key]}.`;
  return {
    id,
    about: POINT_WORDS[r.key].name,
    title: words.title,
    prompt: place ? `${place} ${stands} ${words.ask}` : skyPromptBase(id)!.prompt,
  };
}

/** The area of life with the most planets in it, when one clearly leads. */
function busiestArea(reading: ChartReading): string | null {
  if (!reading.houses) return null;
  const ranked = [...reading.houses].sort((a, b) => b.inside.length - a.inside.length);
  return ranked[0].inside.length >= 3 && ranked[0].inside.length > ranked[1].inside.length ? ranked[0].area : null;
}

/** The prompt for `id`, from this chart. Null for an id this copy of the site doesn't know. */
export function skyPromptFor(id: string, reading: ChartReading, trio: Named | null = null): SkyPrompt | null {
  const subject = parseSkyId(id);
  const base = skyPromptBase(id);
  if (!subject || !base) return null;

  if (subject.kind === "point") {
    const r = reading.byKey.get(subject.key);
    return r ? pointPrompt(id, r, reading) : base;
  }

  if (subject.kind === "year") {
    const words = CHAPTERS[subject.key];
    // The ages are the same for everyone. One of them is given by birth year, and a card names no years.
    const ages = /\d{4}/.test(words.age) ? "" : ` (${words.age})`;
    return { ...base, prompt: `${base.about}${ages}. ${words.ask}` };
  }

  const words = PART_ASKS[subject.part];
  const { portrait, aspects, patterns, byKey } = reading;
  const sun = byKey.get("sun")!, moon = byKey.get("moon")!, rising = byKey.get("asc");
  const lead = (() => {
    switch (subject.part) {
      case "chart":
        if (trio) return `Your chart has a name: ${trio.name}. ${trio.line}`;
        if (sun.either || moon.either) return null;
        return `Your Sun is in ${sun.signName} and your Moon is in ${moon.signName}${rising ? `, with ${rising.signName} rising` : ""}.`;
      case "portrait": {
        const planet = portrait.strongest?.planet;
        if (!planet) return null;
        return `${planet === "sun" || planet === "moon" ? "The " : ""}${POINT_WORDS[planet].name} shapes you more than anything else in your chart. ${LEADS[planet]}`;
      }
      case "aspects":
        return aspects[0] ? `The strongest link in your chart: ${aspects[0].plain[0].toLowerCase()}${aspects[0].plain.slice(1)}` : null;
      case "houses": {
        const area = busiestArea(reading);
        return area ? `More of your chart sits in the part about ${area} than anywhere else.` : null;
      }
      case "patterns":
        return patterns[0] ? patternLine(patterns[0]) : null;
      default:
        return null;
    }
  })();

  const ask =
    subject.part === "chart" && lead ? "Does that sound like you? Write about where it fits and where it doesn't."
    : subject.part === "portrait" && lead ? "Where do you see that in an ordinary week?"
    : subject.part === "houses" && lead ? "How much of your attention really goes there, and what gets left out?"
    : words.ask;
  return { ...base, prompt: `${lead ?? words.prompt} ${ask}` };
}

/** Every prompt the chart page can hand out for this chart. */
export function allSkyPrompts(reading: ChartReading, trio: Named | null = null): SkyPrompt[] {
  const ids = [
    ...SKY_PARTS.map(skyPartId),
    ...SKY_POINTS.filter((key) => reading.byKey.has(key)).map(skyPointId),
    ...SKY_YEARS.map(skyYearId),
  ];
  return ids.map((id) => skyPromptFor(id, reading, trio)!).filter(Boolean);
}
