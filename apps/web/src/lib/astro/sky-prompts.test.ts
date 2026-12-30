import { test } from "node:test";
import assert from "node:assert/strict";
import { calcChart, type StoredChart } from "./chart";
import { JARGON, JARGON_IN_TEXT } from "./plain";
import { readChart } from "./read";
import { allSkyPrompts, skyPromptFor } from "./sky-prompt-text";
import {
  SKY_PARTS, SKY_POINTS, SKY_YEARS, isSkyPrompt, parseSkyId, skyAbout, skyPartId, skyPointId, skyPromptBase, skyYearId,
} from "./sky-prompts";
import { loadTrio } from "./trio";

/** The same repeatable spread of made-up charts the other tests use, some without a birth time. */
function charts(count: number): StoredChart[] {
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  return Array.from({ length: count }, (_, i) => {
    const year = 1930 + Math.floor(rand() * 95);
    const month = Math.floor(rand() * 12);
    const day = 1 + Math.floor(rand() * 28);
    const utc = new Date(Date.UTC(year, month, day, Math.floor(rand() * 24), Math.floor(rand() * 60)));
    const hasTime = i % 5 !== 0;
    return calcChart({
      utc, hasTime, year, month: month + 1, day,
      latitude: hasTime ? rand() * 120 - 60 : undefined,
      longitude: hasTime ? rand() * 360 - 180 : undefined,
      dayStartUtc: hasTime ? undefined : new Date(Date.UTC(year, month, day)),
      dayEndUtc: hasTime ? undefined : new Date(Date.UTC(year, month, day + 1)),
      houseSystem: i % 2 ? "whole" : "placidus",
    });
  });
}

const ALL_IDS = [...SKY_PARTS.map(skyPartId), ...SKY_POINTS.map(skyPointId), ...SKY_YEARS.map(skyYearId)];
// What the API will keep as `entries.writing_prompt` (Entry.writing_prompt_id?/1).
const STORABLE = /^[a-z0-9][a-z0-9-]{0,59}$/;
const SIGNS = /\b(aries|taurus|gemini|cancer|leo|virgo|libra|scorpio|sagittarius|capricorn|aquarius|pisces)\b/i;
// Anything that could be worked back to a birthday: a degree, a year, a month, a clock time.
const DATED = /°|′|\b(1[89]|20)\d\d\b|\b(january|february|march|april|june|july|august|september|october|november|december)\b|\d:\d\d/i;

test("every chart prompt id can be stored, reads back as what it was, and is told apart from ordinary prompts", () => {
  assert.equal(new Set(ALL_IDS).size, ALL_IDS.length);
  for (const id of ALL_IDS) {
    assert.match(id, STORABLE);
    assert.ok(isSkyPrompt(id), id);
    assert.doesNotMatch(id, SIGNS, "an id says which part of the sky, never which sign");
    assert.ok(skyAbout(id));
  }
  assert.deepEqual(parseSkyId("sky-mars"), { kind: "point", key: "mars" });
  assert.deepEqual(parseSkyId("sky-years"), { kind: "part", part: "years" });
  assert.deepEqual(parseSkyId("sky-years-saturn-return"), { kind: "year", key: "saturn_return" });
  for (const other of ["w-the-kitchen-table", "sky-", "sky-nonsense", "sky-years-nothing", "week", "", null, undefined]) {
    assert.equal(isSkyPrompt(other), false, String(other));
    assert.equal(skyPromptBase(other), null);
  }
});

function wellMade(what: string, title: string, prompt: string) {
  assert.doesNotMatch(title, JARGON, `${what}: the title uses a word a newcomer won't know: ${title}`);
  assert.doesNotMatch(title, SIGNS, `${what}: a title someone may publish under names no sign: ${title}`);
  assert.doesNotMatch(prompt, JARGON_IN_TEXT, `${what}: ${prompt}`);
  assert.doesNotMatch(`${title} ${prompt}`, DATED, `${what} could be worked back to a birthday: ${prompt}`);
  assert.doesNotMatch(`${title} ${prompt}`, /undefined|null|NaN|\(\)|—|\s{2,}/, `${what}: ${prompt}`);
  assert.match(prompt, /[.?]$/, `${what} ends as a sentence: ${prompt}`);
  assert.ok(prompt.includes("?") || /Write about|Try to/.test(prompt), `${what} asks something: ${prompt}`);
  assert.ok(prompt.length > 60 && prompt.length < 520, `${what} is a card's worth: ${prompt.length}`);
}

test("with no chart to hand, every prompt still reads as plain words and gives nothing away", () => {
  for (const id of ALL_IDS) {
    const p = skyPromptBase(id)!;
    wellMade(id, p.title, p.prompt);
    assert.doesNotMatch(p.prompt, SIGNS);
  }
});

test("from a chart, every prompt is plain words with no degree, date or anything else that pins down a birth", async () => {
  for (const chart of charts(120)) {
    const reading = readChart(chart);
    const sun = reading.byKey.get("sun")!, moon = reading.byKey.get("moon")!, rising = reading.byKey.get("asc");
    const trio = sun.either || moon.either ? null : await loadTrio(sun.sign, moon.sign, rising ? rising.sign : null);
    const prompts = allSkyPrompts(reading, trio);
    assert.ok(prompts.length >= ALL_IDS.length - 4, "everything on the page can be written about");
    for (const p of prompts) {
      wellMade(p.id, p.title, p.prompt);
      assert.equal(p.title, skyPromptBase(p.id)!.title, "the title never depends on the chart");
    }
    // The planets' own prompts say where the planet is; that is what makes them this member's.
    if (!sun.either) assert.match(skyPromptFor("sky-sun", reading, trio)!.prompt, new RegExp(sun.signName));
  }
});

test("an unsure Sun or Moon is never stated as fact", () => {
  const unsure = charts(200).filter((c) => c.either && (c.either.sun || c.either.moon));
  assert.ok(unsure.length > 0, "the made-up charts include one born as the Moon changed signs");
  for (const chart of unsure) {
    const reading = readChart(chart);
    for (const key of ["sun", "moon"] as const) {
      if (!reading.byKey.get(key)!.either) continue;
      assert.doesNotMatch(skyPromptFor(`sky-${key}`, reading)!.prompt, SIGNS);
    }
    assert.doesNotMatch(skyPromptFor("sky-chart", reading)!.prompt, SIGNS);
  }
});
