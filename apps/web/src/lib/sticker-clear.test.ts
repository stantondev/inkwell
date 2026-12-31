import { test } from "node:test";
import assert from "node:assert/strict";

import { clearSpot, needsClearing, type Box, type Obstacle } from "./sticker-clear";

const covers = (at: { x: number; y: number }, size: { w: number; h: number }, o: Box) =>
  Math.min(at.x + size.w / 2, o.r) > Math.max(at.x - size.w / 2, o.l) && Math.min(at.y + size.h / 2, o.b) > Math.max(at.y - size.h / 2, o.t);

test("a sticker is moved only on the version of the page it wasn't placed on, or off the words on phones", () => {
  const wide = { look: false, phone: false };
  const look = { look: true, phone: false };
  // Pages without a Look on a wide screen: nothing ever moves, as before.
  assert.equal(needsClearing({}, wide), false);
  assert.equal(needsClearing({ keep: true }, wide), false);
  // A Look goes on: everything placed before it, by phone or computer.
  assert.equal(needsClearing({}, look), true);
  assert.equal(needsClearing({ keep: true }, look), true);
  // Placed with a Look on: stays there, and gives way once the Look is off.
  assert.equal(needsClearing({ look: true }, look), false);
  assert.equal(needsClearing({ look: true }, wide), true);
  // Phones, as before: off the words unless it was placed on a phone.
  assert.equal(needsClearing({}, { look: false, phone: true }), true);
  assert.equal(needsClearing({ keep: true }, { look: false, phone: true }), false);
  assert.equal(needsClearing({ look: true }, { look: true, phone: true }), true);
  assert.equal(needsClearing({ look: true, keep: true }, { look: true, phone: true }), false);
  // Placed on a phone with a Look on, seen on a computer: the card is another shape there.
  const computer = { look: true, wide: true, phone: false };
  assert.equal(needsClearing({ look: true, keep: true }, computer), true);
  assert.equal(needsClearing({ look: true }, computer), false, "one placed on a computer stays there");
  assert.equal(needsClearing({ look: true, keep: true }, { look: true, wide: false, phone: false }), false, "nor in Arrange's phone preview");
});

test("a sticker on the picture and name goes to the nearest clear spot", () => {
  const card = { w: 330, h: 200 };
  const picture = { l: 16, t: 16, r: 72, b: 72, weight: 3 };
  const name = { l: 84, t: 20, r: 230, b: 46, weight: 3 };
  const bio = { l: 16, t: 90, r: 200, b: 130 };
  const words: Obstacle[] = [picture, name, bio];
  const size = { w: 60, h: 60 };
  const to = clearSpot({ x: 60, y: 50, ...size }, card, words)!;
  for (const o of words) assert.ok(!covers(to, size, o), JSON.stringify(to));
  assert.equal(clearSpot({ x: 280, y: 100, ...size }, card, words), null, "one that covers nothing stays");
});

test("two stickers moved off the same words don't land on each other", () => {
  const card = { w: 400, h: 260 };
  const words: Obstacle[] = [{ l: 16, t: 16, r: 220, b: 200 }];
  const size = { w: 50, h: 50 };
  const first = clearSpot({ x: 150, y: 100, ...size }, card, words)!;
  const box = { l: first.x - 25, t: first.y - 25, r: first.x + 25, b: first.y + 25 };
  const second = clearSpot({ x: 152, y: 104, ...size }, card, words, [box])!;
  assert.ok(!covers(second, size, words[0]) && !covers(second, size, box), JSON.stringify([first, second]));
});

test("with no clear spot, it covers other words before the picture or name", () => {
  const words: Obstacle[] = [
    { l: 0, t: 0, r: 100, b: 100, weight: 3 },
    { l: 100, t: 0, r: 200, b: 100 },
  ];
  const to = clearSpot({ x: 50, y: 50, w: 80, h: 80 }, { w: 200, h: 100 }, words)!;
  assert.ok(to.x > 130, JSON.stringify(to));
});
