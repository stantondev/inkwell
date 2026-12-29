import { test } from "node:test";
import assert from "node:assert/strict";
import { PLANETS, type StoredChart } from "./chart";
import { chartRuler, dignityOf, hemispheres, moonPhaseOf, partOfFortune, patternsOf } from "./insight";

/** A chart with the planets wherever the test wants them; the rest are parked where they make no aspects. */
function chartWith(lons: Partial<Record<(typeof PLANETS)[number], number>>, extra: Partial<StoredChart> = {}): StoredChart {
  const spare = [11, 23, 41, 53, 71, 83, 101, 113, 131, 143];
  const points = {} as StoredChart["points"];
  let i = 0;
  for (const p of PLANETS) points[p] = { lon: lons[p] ?? spare[i++], retro: false };
  points.node = { lon: 200, retro: false };
  points.lilith = { lon: 250, retro: false };
  return { v: 1, has_time: true, house_system: "whole", points, life_path: 1, ...extra };
}

test("dignities", () => {
  assert.equal(dignityOf("sun", 4), "domicile");
  assert.equal(dignityOf("sun", 0), "exaltation");
  assert.equal(dignityOf("sun", 10), "detriment");
  assert.equal(dignityOf("sun", 6), "fall");
  assert.equal(dignityOf("venus", 5), "fall");
  assert.equal(dignityOf("mars", 3), "fall");
  assert.equal(dignityOf("saturn", 2), null);
  assert.equal(dignityOf("pluto", 7), null);
});

test("a grand trine, and a kite takes its place when a fourth planet completes it", () => {
  const trine = patternsOf(chartWith({ sun: 195, mars: 315, jupiter: 75, moon: 160, mercury: 172, venus: 184, saturn: 220, uranus: 232, neptune: 244, pluto: 266 }));
  assert.deepEqual(trine.filter((p) => p.type === "grand_trine").map((p) => p.planets), [["sun", "mars", "jupiter"]]);
  const kite = patternsOf(chartWith({ sun: 195, mars: 315, jupiter: 75, saturn: 255, moon: 160, mercury: 172, venus: 184, uranus: 232, neptune: 290, pluto: 266 }));
  assert.ok(kite.some((p) => p.type === "kite" && p.apex === "jupiter"));
  assert.ok(!kite.some((p) => p.type === "grand_trine"));
});

test("a T-square names its apex, and a grand cross swallows its T-squares", () => {
  const t = patternsOf(chartWith({ mars: 10, saturn: 190, pluto: 100, sun: 40, moon: 52, mercury: 64, venus: 130, jupiter: 142, uranus: 154, neptune: 170 }));
  const ts = t.filter((p) => p.type === "t_square");
  assert.equal(ts.length, 1);
  assert.equal(ts[0].apex, "pluto");
  const cross = patternsOf(chartWith({ mars: 10, saturn: 190, pluto: 100, uranus: 280, sun: 40, moon: 52, mercury: 64, venus: 130, jupiter: 142, neptune: 170 }));
  assert.ok(cross.some((p) => p.type === "grand_cross"));
  assert.ok(!cross.some((p) => p.type === "t_square"));
});

test("a yod and a stellium", () => {
  const found = patternsOf(chartWith({ venus: 0, jupiter: 60, saturn: 210, sun: 92, moon: 100, mercury: 110, mars: 250, uranus: 262, neptune: 274, pluto: 286 }));
  assert.ok(found.some((p) => p.type === "yod" && p.apex === "saturn"));
  const stellium = found.find((p) => p.type === "stellium" && p.sign === 3);
  assert.deepEqual(stellium?.planets, ["sun", "moon", "mercury"]);
});

test("no patterns in a chart with none", () => {
  assert.deepEqual(patternsOf(chartWith({})).filter((p) => p.type !== "stellium"), []);
});

test("Part of Fortune by day and by night, chart ruler, hemispheres", () => {
  // Rising 0° Aries. Sun at 280° is in the tenth house: a day chart.
  const day = chartWith({ sun: 280, moon: 40 }, { asc: 0, mc: 270, cusps: Array.from({ length: 12 }, (_, i) => i * 30) });
  assert.equal(partOfFortune(day), 120);
  const night = chartWith({ sun: 100, moon: 40 }, { asc: 0, mc: 270, cusps: Array.from({ length: 12 }, (_, i) => i * 30) });
  assert.equal(partOfFortune(night), 60);
  assert.equal(chartRuler(day), "mars");
  assert.equal(chartRuler(chartWith({})), null);
  const h = hemispheres(day)!;
  assert.equal(h.above + h.below, 10);
  assert.equal(h.east + h.west, 10);
});

test("Moon phase at birth", () => {
  assert.equal(moonPhaseOf(chartWith({ sun: 100, moon: 105 }))?.phase, "new");
  assert.equal(moonPhaseOf(chartWith({ sun: 100, moon: 190 }))?.phase, "first_quarter");
  assert.equal(moonPhaseOf(chartWith({ sun: 100, moon: 280 }))?.phase, "full");
  assert.equal(moonPhaseOf(chartWith({ sun: 100, moon: 60 }))?.phase, "waning_crescent");
  assert.equal(moonPhaseOf(chartWith({}, { has_time: false, either: { moon: [1, 2] } })), null);
});
