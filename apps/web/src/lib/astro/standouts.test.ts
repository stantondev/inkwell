import { test } from "node:test";
import assert from "node:assert/strict";
import { calcChart, type StoredChart } from "./chart";
import { readChart } from "./read";
import { standoutsOf } from "./standouts";

/** A repeatable spread of charts, some without a birth time (the same spread read.test.ts uses). */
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

/** Words an astrologer uses that a newcomer wouldn't know. They belong in the label, never in the sentence. */
const JARGON = /\b(aspects?|angular|cadent|succedent|quincunx|sextile|trine|conjunct\w*|opposition|stellium|orb|cusp|rul(es|er|ership)|dignit\w+|exalt\w+|domicile|detriment|retrograde|houses?|ascendant|descendant|natal|transit\w*)\b|°/i;

test("what stands out is said in plain words, with the astrologer's term kept to the label", () => {
  const seen = new Set<string>();
  for (const chart of charts(120)) {
    const lines = standoutsOf(readChart(chart));
    assert.ok(lines.length >= 2 && lines.length <= 4, `a chart has ${lines.length} lines`);
    assert.equal(new Set(lines.map((l) => l.kind)).size, lines.length, "one line of each kind");
    for (const line of lines) {
      seen.add(line.kind + (line.kind === "pattern" ? `:${line.term.split(" ")[0]}` : ""));
      assert.doesNotMatch(line.text, JARGON, `jargon in: ${line.text}`);
      assert.doesNotMatch(line.text, /[—–;]|undefined|null|\(\)|  /, `untidy: ${line.text}`);
      assert.match(line.text, /^[A-Z].*\.$/, `not a sentence: ${line.text}`);
      const words = line.text.split(/\s+/).length;
      assert.ok(words >= 14 && words <= 60, `${words} words: ${line.text}`);
      assert.ok(line.term.length >= 3 && line.href.startsWith("#"), `label: ${JSON.stringify([line.term, line.href])}`);
      if (line.kind === "planet") assert.ok(line.planet, "the planet line names its planet");
    }
  }
  for (const kind of ["planet", "link", "shape"]) assert.ok(seen.has(kind), `no chart had a ${kind} line`);
  assert.ok([...seen].some((k) => k.startsWith("pattern:")), "no chart had a pattern line");
});

test("the same chart always gets the same lines", () => {
  const [chart] = charts(1);
  assert.deepEqual(standoutsOf(readChart(chart)), standoutsOf(readChart(chart)));
});
