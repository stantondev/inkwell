import { test } from "node:test";
import assert from "node:assert/strict";
import { polar, spread } from "./wheel";
import { arc } from "./chart";

test("crowded glyphs are moved apart, in order, and stay near their places", () => {
  const out = spread([{ angle: 100 }, { angle: 101 }, { angle: 102 }, { angle: 250 }], 8);
  const cluster = out.filter((o) => o.angle < 200);
  assert.ok(arc(cluster[0].shown, cluster[1].shown) >= 7.99);
  assert.ok(arc(cluster[1].shown, cluster[2].shown) >= 7.99);
  assert.equal(out.find((o) => o.angle === 250)!.shown, 250);
  for (const o of out) assert.ok(Math.abs(arc(o.angle, o.shown)) <= 9);
});

test("a cluster across 0° Aries", () => {
  const out = spread([{ angle: 358 }, { angle: 1 }, { angle: 3 }], 8);
  const by = (a: number) => out.find((o) => o.angle === a)!.shown;
  assert.ok(arc(by(358), by(1)) >= 7.99);
  assert.ok(arc(by(1), by(3)) >= 7.99);
});

test("the rising degree sits at the left of the wheel, the zodiac runs counterclockwise", () => {
  const [x, y] = polar(100, 100, 50, 40, 40);
  assert.ok(Math.abs(x - 50) < 1e-9 && Math.abs(y - 100) < 1e-9);
  const [, y2] = polar(100, 100, 50, 130, 40); // 90° further on: the bottom of the wheel
  assert.ok(Math.abs(y2 - 150) < 1e-9);
});
