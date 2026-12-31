// Carrying stickers with one finger and two. Run: npm run test:arrange -w apps/web
import { test } from "node:test";
import assert from "node:assert/strict";

import { MAX_SCALE, MIN_SCALE, carry, edgeScroll, nearest, settleAngle, swipeOutcome, wrapAngle } from "./sticker-gestures";

const start = { x: 100, y: 200, rotate: 10, scale: 1 };
const near = (a: number, b: number, by = 0.001) => assert.ok(Math.abs(a - b) <= by, `${a} is not ${b}`);

test("one finger carries it and changes nothing else", () => {
  const at = carry(start, [{ x: 5, y: 5 }], [{ x: 45, y: -15 }]);
  assert.deepEqual(at, { x: 140, y: 180, rotate: 10, scale: 1 });
});

test("two fingers pinch, twist and move at once, wherever they are", () => {
  const from = [{ x: 300, y: 400 }, { x: 340, y: 400 }];
  // Twice as far apart, a quarter turn, and the middle moved by (10, 30).
  const now = [{ x: 330, y: 390 }, { x: 330, y: 470 }];
  const at = carry(start, from, now);
  near(at.x, 110);
  near(at.y, 230);
  near(at.rotate, 100);
  near(at.scale, 2);
});

test("twisting past half a turn goes on turning, it doesn't jump back", () => {
  let held = { ...start, rotate: 0 };
  const finger = (deg: number) => {
    const r = (deg * Math.PI) / 180;
    return [{ x: Math.cos(r) * 50, y: Math.sin(r) * 50 }, { x: -Math.cos(r) * 50, y: -Math.sin(r) * 50 }];
  };
  let last = 0;
  for (let deg = 0; deg <= 720; deg += 10) {
    const at = carry(held, finger(deg - 10), finger(deg));
    if (deg > 0) near(Math.abs(wrapAngle(at.rotate - last)), 10, 0.01);
    last = at.rotate;
    held = at;
  }
});

test("size stays within what the page keeps", () => {
  const apart = (d: number) => [{ x: 0, y: 0 }, { x: d, y: 0 }];
  assert.equal(carry(start, apart(20), apart(2000)).scale, MAX_SCALE);
  assert.equal(carry(start, apart(200), apart(1)).scale, MIN_SCALE);
  // Two fingers landing on the same spot must not divide by nothing.
  assert.ok(Number.isFinite(carry(start, apart(0), apart(40)).scale));
});

test("a finger landing or lifting never makes it jump", () => {
  const one = [{ x: 10, y: 10 }];
  const moved = carry(start, one, [{ x: 60, y: 90 }]);
  // A second finger lands: go on from there with both.
  const both = [{ x: 60, y: 90 }, { x: 160, y: 90 }];
  assert.deepEqual(carry(moved, both, both), moved);
  // One lifts.
  assert.deepEqual(carry(moved, [both[1]], [both[1]]), moved);
});

test("nearly straight settles straight; anything else is left as it was turned", () => {
  assert.equal(settleAngle(3), 0);
  assert.equal(settleAngle(-87), -90);
  assert.equal(Math.abs(settleAngle(178)), 180);
  assert.equal(settleAngle(9), 9);
  assert.equal(settleAngle(-40), -40);
});

test("the page scrolls only near its edges, faster the closer", () => {
  assert.equal(edgeScroll(400, 60, 700), 0);
  assert.ok(edgeScroll(70, 60, 700) < edgeScroll(110, 60, 700));
  assert.ok(edgeScroll(695, 60, 700) > edgeScroll(650, 60, 700));
});

test("a sticker goes to the card it's over, the top one of two, else the closest", () => {
  const box = (id: string, left: number, top: number, width: number, height: number) => ({ id, rect: { left, top, width, height } });
  const boxes = [box("card", 0, 0, 300, 300), box("scene", 0, 0, 300, 100), box("below", 0, 330, 300, 100)];
  assert.equal(nearest(boxes, { x: 50, y: 50 })?.id, "scene");
  assert.equal(nearest(boxes, { x: 50, y: 200 })?.id, "card");
  assert.equal(nearest(boxes, { x: 50, y: 322 })?.id, "below");
  assert.equal(nearest([], { x: 0, y: 0 }), null);
});

test("a swipe turns to the next Look when it's far enough or quick enough, and can be taken back", () => {
  assert.equal(swipeOutcome(-160, 390, 0), 1);
  assert.equal(swipeOutcome(160, 390, 0), -1);
  assert.equal(swipeOutcome(-60, 390, 0), 0);
  assert.equal(swipeOutcome(-60, 390, -0.8), 1);
  assert.equal(swipeOutcome(-200, 390, 0.8), 0);
  assert.equal(swipeOutcome(-10, 390, -2), 0);
});
