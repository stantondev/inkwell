import { test } from "node:test";
import assert from "node:assert/strict";
import { calcChart, type StoredChart } from "./chart";
import { readChapters, readChart, readTransits, type ChartReading } from "./read";

/** A repeatable spread of charts: 1930 to 2024, pole to pole, some without a birth time. */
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

/** Every piece of text the page shows for a chart. */
function everyText(r: ChartReading): string[] {
  const p = r.portrait;
  return [
    ...r.points.flatMap((point) => [point.lead, ...(point.alt ?? []).map((a) => a.text), ...point.notes.map((n) => n.text)]),
    ...r.aspects.map((a) => a.text),
    p.blend, p.sunRising, p.strongest?.text, p.shape.about, p.sect?.about,
    ...p.elements.map((e) => e.text), ...p.modes.map((m) => m.text), ...p.hemispheres,
    p.moonPhase?.about, p.lifePath?.about, ...p.receptions.map((x) => x.text), p.dispositor?.text,
    ...(r.houses ?? []).map((h) => h.rulerText),
    ...r.patterns.flatMap((x) => x.texts),
  ].filter((t): t is string => !!t);
}

const sentences = (text: string) => text.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter((s) => s.split(/\s+/).length >= 6);

test("no text and no sentence is shown twice in one reading", () => {
  for (const chart of charts(80)) {
    const texts = everyText(readChart(chart));
    assert.equal(new Set(texts).size, texts.length, "a text appears twice");
    const all = texts.flatMap(sentences);
    const seen = new Set<string>();
    for (const s of all) {
      assert.ok(!seen.has(s), `sentence repeated: ${s}`);
      seen.add(s);
    }
  }
});

test("every point and every aspect says what it means", () => {
  for (const chart of charts(80)) {
    const r = readChart(chart);
    for (const point of r.points) {
      assert.ok(point.lead.split(/\s+/).length >= 20, `${point.title} has a thin lead: ${point.lead}`);
    }
    for (const a of r.aspects) {
      assert.ok(a.text.split(/\s+/).length >= 12, `${a.title} has no meaning: ${a.text}`);
      // Plain words first, with each planet's name in brackets: "Your drive (Mars) is at odds with your sense of duty (Saturn)."
      assert.ok(/^[A-Z][^()]+ \([A-Z][^()]+\) [^()]+ \([A-Z][^()]+\)\.$/.test(a.plain), a.plain);
    }
    if (r.houses) for (const h of r.houses) assert.ok(h.house === 1 || h.rulerText.length > 40, `house ${h.house} ruler in ${h.rulerHouse} has no text: "${h.rulerText}"`);
    for (const pattern of r.patterns) assert.ok(pattern.name.length >= 3 && pattern.texts.length >= 1, pattern.name);
  }
});

test("nothing has a dash, a blank or a stray template mark", () => {
  for (const chart of charts(40)) {
    for (const text of everyText(readChart(chart))) {
      assert.ok(!/[—–]/.test(text), `dash in: ${text}`);
      assert.ok(!/undefined|\$\{|\bnull\b/.test(text), `template leak in: ${text}`);
    }
  }
});

test("a chart with no birth time still reads, and says so where it must", () => {
  const noTime = charts(40).filter((c) => !c.has_time);
  assert.ok(noTime.length > 4);
  for (const chart of noTime) {
    const r = readChart(chart);
    assert.equal(r.houses, null);
    assert.ok(!r.byKey.has("asc"));
    assert.ok(r.aspects.every((a) => a.a !== "moon" && a.b !== "moon"));
    if (chart.either?.sun) assert.equal(r.byKey.get("sun")!.alt?.length, 2);
  }
});

test("the sky now and the years", () => {
  const [chart] = charts(2).filter((c) => c.has_time);
  const now = new Date(Date.UTC(2026, 11, 29));
  for (const t of readTransits(chart, now)) {
    assert.ok(t.text.length > 60, t.title);
    assert.ok(t.mover !== t.target);
  }
  const chapters = readChapters(chart, now)!;
  assert.ok(chapters.length >= 10);
  assert.ok(chapters.every((c) => c.about.length > 100 && c.times.length >= 1));
  assert.equal(chapters.flatMap((c) => c.times).filter((t) => t.when === "next").length <= 1, true);
});
