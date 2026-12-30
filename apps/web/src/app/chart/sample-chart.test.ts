import { test } from "node:test";
import assert from "node:assert/strict";
import { loadTrio } from "@/lib/astro/trio";
import { bakeSample } from "./sample-bake";
import { SAMPLE_BORN_MS, SAMPLE_CHART, SAMPLE_NAME, SAMPLE_READING } from "./sample-chart";

const sign = (lon: number) => Math.floor((((lon % 360) + 360) % 360) / 30);

test("the welcome page's sample reading is what the library says today", async () => {
  // If this fails after a change to the library or to "What stands out", run:
  //   npx tsx scripts/bake-sample-chart.mts
  assert.deepEqual(SAMPLE_READING, bakeSample(SAMPLE_CHART), "sample-chart.ts is stale: run scripts/bake-sample-chart.mts");
  const named = await loadTrio(sign(SAMPLE_CHART.points.sun.lon), sign(SAMPLE_CHART.points.moon.lon), sign(SAMPLE_CHART.asc!));
  assert.deepEqual(SAMPLE_NAME, { name: named.name, line: named.line });
});

test("the sample is the first flight, with a rising sign and something to read for every planet", () => {
  assert.equal(new Date(SAMPLE_BORN_MS).toISOString(), "1903-12-17T15:35:00.000Z");
  assert.ok(SAMPLE_CHART.has_time && SAMPLE_CHART.asc != null);
  assert.ok(SAMPLE_READING.signs.rising);
  assert.ok(SAMPLE_READING.standouts.length >= 3);
  for (const key of ["sun", "moon", "mercury", "venus", "mars", "jupiter", "saturn", "uranus", "neptune", "pluto", "asc"]) {
    const point = SAMPLE_READING.points.find((p) => p.key === key);
    assert.ok(point && point.lead.split(/\s+/).length > 20, `nothing to read for ${key}`);
  }
});
