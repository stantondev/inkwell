import { test } from "node:test";
import assert from "node:assert/strict";
import { calcChart, type StoredChart } from "./chart";
import { JARGON, JARGON_IN_TEXT } from "./plain";
import { readChapters, readChart, readTransits } from "./read";
import { scriptFor } from "../../app/chart/sky/film-script";
import { loadTrio } from "./trio";
import { birthMoment } from "./deep";

/** The same repeatable spread of charts the other tests use, some without a birth time. */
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

const plainOnly = (what: string, text: string) => assert.doesNotMatch(text, JARGON, `${what} uses a word a newcomer won't know: ${text}`);

test("every title and label the reading makes is in plain words", () => {
  const now = new Date(Date.UTC(2026, 11, 30));
  for (const chart of charts(140)) {
    const r = readChart(chart);
    for (const point of r.points) {
      for (const note of point.notes) {
        plainOnly("a note's label", note.label);
        // A label that leans on an idea the reader hasn't met says what the idea is.
        if (["house", "retro", "decan", "star", "ruler", "from"].includes(note.kind)) assert.ok(note.hint && note.term, `${note.kind} note has no explanation`);
      }
    }
    for (const a of r.aspects) {
      plainOnly("a link between two planets", a.plain);
      assert.ok(a.title.length > 5, "the astrologer's name for a link is kept as its label");
    }
    for (const p of r.patterns) {
      plainOnly("a pattern's title", p.plain);
      assert.notEqual(p.plain, p.name);
    }
    if (r.portrait.sect) plainOnly("day or night", r.portrait.sect.plain);
    if (r.portrait.moonPhase) assert.match(r.portrait.moonPhase.name, /Moon$/);
    for (const t of readTransits(chart, now)) {
      plainOnly("what the sky is doing now", t.title);
      assert.ok(t.term);
    }
    for (const c of readChapters(chart, now) ?? []) {
      plainOnly("a turning point's title", c.plain);
      assert.notEqual(c.plain, c.name);
    }
  }
});

test("the film never puts an astrologer's term on a card without saying what it is", async () => {
  for (const chart of charts(60)) {
    const r = readChart(chart);
    const sun = r.byKey.get("sun")!, moon = r.byKey.get("moon")!, rising = r.byKey.get("asc");
    const trio = sun.either || moon.either ? null : await loadTrio(sun.sign, moon.sign, rising ? rising.sign : null);
    for (const shot of scriptFor(chart, r, trio, birthMoment(chart))) {
      plainOnly(`the film's "${shot.id}" card, small heading`, shot.kicker);
      plainOnly(`the film's "${shot.id}" card, title`, shot.title);
      assert.doesNotMatch(shot.text, JARGON_IN_TEXT, `the film's "${shot.id}" card uses a word a newcomer won't know: ${shot.text}`);
      assert.doesNotMatch(`${shot.title} ${shot.text}`, /undefined|null|\(\)/, shot.id);
    }
  }
});
