import { test } from "node:test";
import assert from "node:assert/strict";
import { batchImageBytes, entryImageSize } from "./image-utils";

test("ordinary pictures are limited by their longest side, as before", () => {
  assert.deepEqual(entryImageSize(4000, 3000), { width: 1200, height: 900 });
  assert.deepEqual(entryImageSize(3000, 4000), { width: 900, height: 1200 });
  assert.deepEqual(entryImageSize(3000, 3000), { width: 1200, height: 1200 });
  assert.deepEqual(entryImageSize(6000, 1000), { width: 1200, height: 200 });
});

test("a tall picture keeps enough width to be sharp", () => {
  // The collage from the bug report came out 109 pixels wide.
  assert.deepEqual(entryImageSize(1080, 11890), { width: 900, height: 9908 });
  // Phone screenshots came out 543 wide.
  assert.deepEqual(entryImageSize(1080, 2387), { width: 900, height: 1989 });
});

test("nothing is ever enlarged", () => {
  assert.deepEqual(entryImageSize(300, 200), { width: 300, height: 200 });
  assert.deepEqual(entryImageSize(400, 5000), { width: 400, height: 5000 });
  assert.deepEqual(entryImageSize(1, 1), { width: 1, height: 1 });
});

test("an extremely long picture stays under what an iPhone can draw", () => {
  for (const [w, h] of [[1080, 40000], [3000, 60000], [900, 30000], [20, 2_000_000]]) {
    const out = entryImageSize(w, h);
    assert.ok(out.width * out.height < 16_777_216, `${w}x${h} -> ${out.width}x${out.height}`);
    assert.ok(Math.abs(out.width / out.height - w / h) < 0.01 * Math.max(w / h, 1));
  }
});

test("a full batch fits in one request", () => {
  assert.equal(batchImageBytes(1), 4_000_000);
  for (const n of [1, 2, 6, 20]) {
    assert.ok((batchImageBytes(n) * n * 4) / 3 <= 24_000_000, `${n} pictures`);
  }
});
