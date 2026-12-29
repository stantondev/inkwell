import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  POINTS, arc, ascendant, aspectsOf, balanceOf, calcChart, cuspsOf, formatDegree, hasPlacidus, houseOf, lifePath,
  longitudeOf, midheaven, obliquity, placidusCusps, ramcOf, signOf, wholeSignCusps,
} from "./chart";

// Twenty-four charts worked out by Swiss Ephemeris 2.10 (scripts not kept: the
// numbers are the reference). Places from Reykjavik to Cape Town, 1930–2024.
const reference = JSON.parse(readFileSync(new URL("./chart-reference.json", import.meta.url), "utf8")) as {
  place: string; utc: string; lat: number; lon: number;
  points: Record<string, { lon: number; retro: boolean }>;
  asc: number; mc: number; placidus: number[];
}[];

const ARC_MINUTE = 1 / 60;

test("planets match the reference within one arc minute", () => {
  let worst = 0;
  for (const ref of reference) {
    const date = new Date(ref.utc);
    for (const key of POINTS) {
      const off = Math.abs(arc(longitudeOf(key, date), ref.points[key].lon));
      if (key === "lilith") {
        // The mean apogee is a smoothed point; references differ by a few arc minutes.
        assert.ok(off < 0.1, `lilith at ${ref.utc}: off by ${(off * 60).toFixed(2)}′`);
        continue;
      }
      worst = Math.max(worst, off);
      assert.ok(off < ARC_MINUTE, `${key} at ${ref.utc}: off by ${(off * 60).toFixed(2)}′`);
    }
  }
  console.log(`  worst planet difference: ${(worst * 3600).toFixed(1)}″`);
});

test("rising sign, midheaven and Placidus cusps match the reference", () => {
  let worst = 0;
  for (const ref of reference) {
    const date = new Date(ref.utc);
    const eps = obliquity(date);
    const ramc = ramcOf(date, ref.lon);
    const pairs: [string, number, number][] = [
      ["asc", ascendant(ramc, eps, ref.lat), ref.asc],
      ["mc", midheaven(ramc, eps), ref.mc],
    ];
    const cusps = placidusCusps(ramc, eps, ref.lat);
    assert.ok(cusps, `Placidus should work at ${ref.place}`);
    cusps!.forEach((c, i) => pairs.push([`house ${i + 1}`, c, ref.placidus[i]]));
    for (const [name, got, want] of pairs) {
      const off = Math.abs(arc(got, want));
      worst = Math.max(worst, off);
      assert.ok(off < ARC_MINUTE, `${name} at ${ref.place} ${ref.utc}: off by ${(off * 60).toFixed(2)}′`);
    }
  }
  console.log(`  worst angle difference: ${(worst * 3600).toFixed(1)}″`);
});

test("retrograde flags match the reference", () => {
  for (const ref of reference) {
    const chart = calcChart({ utc: new Date(ref.utc), hasTime: true, latitude: ref.lat, longitude: ref.lon, year: 2000, month: 1, day: 1 });
    for (const key of POINTS) {
      if (key === "node" || key === "lilith") continue;
      assert.equal(chart.points[key]!.retro, ref.points[key].retro, `${key} at ${ref.utc}`);
    }
  }
});

test("Placidus gives way to whole signs inside the polar circle", () => {
  const date = new Date("1990-06-21T12:00:00Z");
  const chart = calcChart({ utc: date, hasTime: true, latitude: 78.2, longitude: 15.6, houseSystem: "placidus", year: 1990, month: 6, day: 21 });
  assert.equal(chart.house_system, "whole");
  assert.equal(hasPlacidus(chart), false);
  assert.equal(chart.cusps!.length, 12);
  assert.equal(chart.cusps![0] % 30, 0);
});

test("whole-sign houses start at the rising sign", () => {
  const cusps = wholeSignCusps(134.5);
  assert.equal(cusps[0], 120);
  assert.equal(cusps[11], 90);
  assert.equal(houseOf(125, cusps), 1);
  assert.equal(houseOf(119.9, cusps), 12);
  assert.equal(houseOf(0.5, cusps), 9);
});

test("houses that cross 0° Aries", () => {
  const cusps = [350, 20, 50, 80, 110, 140, 170, 200, 230, 260, 290, 320];
  assert.equal(houseOf(355, cusps), 1);
  assert.equal(houseOf(5, cusps), 1);
  assert.equal(houseOf(20, cusps), 2);
  assert.equal(houseOf(349.9, cusps), 12);
});

test("without a birth time: no angles, and a Moon that changes sign is flagged", () => {
  // 15 March 2000: the Moon moved from Cancer into Leo during the day (UTC).
  const chart = calcChart({
    utc: new Date("2000-03-15T12:00:00Z"),
    dayStartUtc: new Date("2000-03-15T00:00:00Z"),
    dayEndUtc: new Date("2000-03-16T00:00:00Z"),
    hasTime: false, year: 2000, month: 3, day: 15,
  });
  assert.equal(chart.asc, undefined);
  assert.equal(chart.cusps, undefined);
  assert.deepEqual(chart.either?.moon, [3, 4]);
  assert.equal(chart.either?.sun, undefined);
  assert.ok(aspectsOf(chart).every((a) => a.a !== "moon" && a.b !== "moon"));
});

test("the stored chart holds no birth details", () => {
  const chart = calcChart({ utc: new Date("1989-08-04T09:30:00Z"), hasTime: true, latitude: 39.77, longitude: -86.16, year: 1989, month: 8, day: 4 });
  const text = JSON.stringify(chart);
  assert.ok(!text.includes("1989"));
  assert.ok(!text.includes("39.77") && !text.includes("86.16"));
  assert.deepEqual(Object.keys(chart).sort(), ["asc", "cusps", "has_time", "house_system", "life_path", "mc", "points", "v"]);
});

test("Chiron is left out for births the table doesn't cover", () => {
  const chart = calcChart({ utc: new Date("1850-05-01T12:00:00Z"), hasTime: false, year: 1850, month: 5, day: 1 });
  assert.equal(chart.points.chiron, undefined);
  assert.ok(chart.points.sun);
});

test("life path numbers", () => {
  assert.equal(lifePath(1989, 8, 4), 3);   // 8 + 4 + (1+9+8+9=27→9) = 21 → 3
  assert.equal(lifePath(1990, 11, 29), 5); // 11 + 11 + 1 = 23 → 5
  assert.equal(lifePath(2000, 1, 9), 3);   // 1 + 9 + 2 = 12 → 3
  assert.equal(lifePath(1975, 2, 9), 33);  // 2 + 9 + 22: master numbers are kept
});

test("aspects, balance and formatting", () => {
  const chart = calcChart({ utc: new Date("1989-08-04T09:30:00Z"), hasTime: true, latitude: 39.77, longitude: -86.16, year: 1989, month: 8, day: 4 });
  assert.equal(signOf(chart.points.sun.lon), "leo");
  assert.equal(chart.house_system, "placidus");
  assert.ok(hasPlacidus(chart));
  assert.notDeepEqual(cuspsOf(chart), cuspsOf({ ...chart, house_system: "whole" }));
  assert.equal(cuspsOf({ ...chart, house_system: "whole" })![0] % 30, 0);
  const aspects = aspectsOf(chart);
  assert.ok(aspects.length > 3);
  assert.ok(aspects.every((a, i) => i === 0 || aspects[i - 1].orb <= a.orb));
  const balance = balanceOf(chart);
  assert.equal(Object.values(balance.elements).reduce((a, b) => a + b, 0), 14);
  assert.ok(chart.points.chiron);
  assert.equal(formatDegree(134.999999), "15° 00′");
  assert.equal(formatDegree(29.9999), "29° 59′");
});
