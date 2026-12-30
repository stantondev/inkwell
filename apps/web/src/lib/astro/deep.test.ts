import { test } from "node:test";
import assert from "node:assert/strict";
import { calcChart, PLANETS, type StoredChart } from "./chart";
import {
  birthDay, birthDayText, birthMoment, chaptersOf, decanOf, decanSign, finalDispositor, houseRulers, mutualReceptions,
  sectOf, shapeOf, starsOf, strengthsOf, transitsAt,
} from "./deep";

const born = new Date(Date.UTC(1989, 7, 4, 14, 30));
const chart = calcChart({ utc: born, hasTime: true, latitude: 39.77, longitude: -86.16, year: 1989, month: 8, day: 4 });

function parked(lons: number[]): StoredChart {
  const points = {} as StoredChart["points"];
  PLANETS.forEach((p, i) => { points[p] = { lon: lons[i], retro: false }; });
  points.node = { lon: 0, retro: false };
  points.lilith = { lon: 0, retro: false };
  return { v: 1, has_time: false, house_system: "whole", points, life_path: 1 };
}

test("the birth moment comes back out of the positions", () => {
  const back = birthMoment(chart)!;
  assert.ok(Math.abs(back.getTime() - born.getTime()) < 10 * 60000, back.toISOString());
  for (const [y, m, d] of [[1931, 0, 9], [1962, 11, 30], [2001, 5, 21], [2024, 1, 29]]) {
    const when = new Date(Date.UTC(y, m, d, 3, 15));
    const c = calcChart({ utc: when, hasTime: true, latitude: -33.9, longitude: 18.4, year: y, month: m + 1, day: d });
    assert.ok(Math.abs(birthMoment(c)!.getTime() - when.getTime()) < 10 * 60000, `${y}`);
  }
});

test("sect, shape and rulers", () => {
  assert.equal(sectOf(chart), "day");
  assert.equal(shapeOf(parked([0, 10, 20, 30, 40, 50, 60, 70, 80, 90])).shape, "bundle");
  assert.equal(shapeOf(parked([0, 20, 40, 60, 80, 100, 120, 140, 160, 175])).shape, "bowl");
  const bucket = shapeOf(parked([0, 20, 40, 60, 80, 100, 120, 140, 160, 260]));
  assert.equal(bucket.shape, "bucket");
  assert.equal(bucket.lead, "pluto");
  assert.equal(shapeOf(parked([0, 10, 20, 30, 40, 180, 190, 200, 210, 220])).shape, "seesaw");
  assert.equal(shapeOf(parked([0, 36, 72, 108, 144, 180, 216, 252, 288, 324])).shape, "splash");
  assert.equal(shapeOf(parked([0, 25, 50, 75, 100, 125, 150, 175, 200, 230])).shape, "locomotive");
  // One planet out in front, 50° from the rest, with a third of the sky empty behind it: a locomotive, not a bucket.
  assert.equal(shapeOf(parked([0, 2, 45, 165, 215, 222, 223, 278, 290, 295])).shape, "locomotive");
  // A third of the sky empty, to within a degree, still counts.
  assert.equal(shapeOf(parked([0, 30, 60, 90, 120, 150, 180, 200, 220, 240.5])).shape, "locomotive");
  const rulers = houseRulers(chart)!;
  assert.equal(rulers.length, 12);
  assert.equal(rulers[0].ruler, "mercury"); // Virgo rising
  assert.ok(rulers.every((r) => r.inHouse >= 1 && r.inHouse <= 12));
});

test("mutual reception and the final dispositor", () => {
  // Sun in Cancer, Moon in Leo; everything else in Leo answers to the Sun, which answers to the Moon.
  const c = parked([100, 130, 131, 132, 133, 134, 135, 136, 137, 138]);
  assert.deepEqual(mutualReceptions(c), [["sun", "moon"]]);
  assert.equal(finalDispositor(c), null);
  const d = parked([130, 131, 132, 133, 134, 135, 136, 137, 138, 139]);
  assert.equal(finalDispositor(d), "sun");
});

test("decans", () => {
  assert.equal(decanOf(125), 0);
  assert.equal(decanOf(135), 1);
  assert.equal(decanSign(135), 8); // Leo's second decan is Sagittarius
  assert.equal(decanSign(359), 7); // Pisces' third is Scorpio
});

test("strengths give every planet a place", () => {
  const s = strengthsOf(chart);
  assert.equal(s.length, 10);
  assert.ok(s[0].score >= s[9].score);
  console.log(s.slice(0, 3).map((x) => `${x.planet} ${x.score} (${x.reasons.join(", ")})`).join(" | "));
});

test("stars near the chart's planets", () => {
  // Regulus was at 29°41' Leo in 1989.
  const c = parked([149.7, 10, 20, 30, 40, 50, 60, 70, chart.points.neptune.lon, 80]);
  c.points.sun.lon = chart.points.sun.lon;
  c.points.mercury.lon = 149.7;
  assert.ok(starsOf(c).some((s) => s.star === "regulus" && s.point === "mercury"));
  console.log("stars:", JSON.stringify(starsOf(chart)));
});

test("transits and chapters", () => {
  const t = transitsAt(chart, new Date(Date.UTC(2026, 11, 29)));
  assert.ok(t.every((x) => x.orb <= 2));
  console.log("now:", t.map((x) => `${x.mover} ${x.type} ${x.target} ${x.orb}${x.building ? "↑" : "↓"}`).join(", "));
  const started = Date.now();
  const ch = chaptersOf(chart)!;
  console.log(`chapters: ${ch.length} in ${Date.now() - started}ms`);
  const saturn = ch.find((c) => c.key === "saturn_return")!;
  assert.ok(saturn.age > 28 && saturn.age < 31, String(saturn.age));
  assert.equal(saturn.from.getUTCFullYear(), 2018);
  const uranus = ch.find((c) => c.key === "uranus_opposition")!;
  assert.ok(uranus.age > 38 && uranus.age < 44, String(uranus.age));
  assert.equal(ch.filter((c) => c.key === "jupiter_return").length, 7);
  console.log(ch.map((c) => `${c.key} ${c.age} ${c.from.toISOString().slice(0, 7)}→${c.to.toISOString().slice(0, 7)}`).join("\n"));
});

test("the birth date shown is the day at the birthplace, not the day in UTC", () => {
  // A made-up evening birth: 9:10 PM on July 4, 1975 in Chicago is already July 5 in UTC.
  const evening = calcChart({ utc: new Date(Date.UTC(1975, 6, 5, 2, 10)), hasTime: true, year: 1975, month: 7, day: 4, latitude: 41.88, longitude: -87.63 });
  assert.equal(birthMoment(evening)!.toISOString().slice(0, 10), "1975-07-05");
  assert.equal(birthDayText(evening), "July 4, 1975");
  // 5 in the morning of January 2, 1990 in Tokyo is still January 1 in UTC.
  const morning = calcChart({ utc: new Date(Date.UTC(1990, 0, 1, 20, 0)), hasTime: true, year: 1990, month: 1, day: 2, latitude: 35.68, longitude: 139.69 });
  assert.equal(birthDayText(morning), "January 2, 1990");
  // Ten minutes before midnight the day can't be told for sure, so only the month and year are claimed.
  const late = calcChart({ utc: new Date(Date.UTC(1962, 5, 10, 23, 50)), hasTime: true, year: 1962, month: 6, day: 10, latitude: 51.5, longitude: -0.12 });
  assert.equal(birthDay(late)!.sureOfDay, false);
  assert.equal(birthDayText(late), "June 1962");
  // No birth time: worked out for midday, so the day is the day.
  const noTime = calcChart({ utc: new Date(Date.UTC(2001, 8, 9, 17, 0)), hasTime: false, year: 2001, month: 9, day: 9, dayStartUtc: new Date(Date.UTC(2001, 8, 9, 5)), dayEndUtc: new Date(Date.UTC(2001, 8, 10, 5)) });
  assert.equal(birthDayText(noTime), "September 9, 2001");
});
