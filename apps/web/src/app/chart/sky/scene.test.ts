import { test } from "node:test";
import assert from "node:assert/strict";
import { calcChart } from "@/lib/astro/chart";
import { SkyScene } from "./scene";

/** A canvas that accepts every call and draws nothing. */
function blankCanvas(): CanvasRenderingContext2D {
  const gradient = { addColorStop() {} };
  return new Proxy({}, {
    get(_t, prop) {
      if (prop === "createRadialGradient" || prop === "createLinearGradient") return () => gradient;
      if (prop === "measureText") return () => ({ width: 40 });
      return () => {};
    },
    set: () => true,
  }) as unknown as CanvasRenderingContext2D;
}
(globalThis as unknown as { Path2D: unknown }).Path2D = class {};

test("the sky draws every kind of chart, at birth and at other times, without a hitch", () => {
  const ctx = blankCanvas();
  for (const [year, hasTime] of [[1931, true], [1989, true], [1989, false], [2024, true], [1962, false]] as const) {
    const chart = calcChart({
      utc: new Date(Date.UTC(year, 7, 4, 14, 30)), hasTime, year, month: 8, day: 4,
      latitude: hasTime ? 39.77 : undefined, longitude: hasTime ? -86.16 : undefined,
    });
    const scene = new SkyScene(chart);
    assert.equal(scene.hasHorizon, hasTime);
    for (const intro of [0, 0.4, 1]) {
      for (const time of [null, Date.UTC(year + 30, 0, 1)]) {
        for (const selected of [null, "sun", "asc", "fortune"]) {
          const hits = scene.draw(ctx, {
            w: 800, h: 560, cam: { yaw: 0.6, pitch: 0.3, dist: 3.7 }, clock: 12.3, intro,
            selected, hover: null, time, fast: false, labels: true,
          });
          if (intro === 1) {
            assert.ok(hits.length >= (hasTime ? 15 : 12), `${hits.length} things to pick`);
            assert.ok(hits.every((h) => Number.isFinite(h.x) && Number.isFinite(h.y)));
          }
        }
      }
    }
    assert.ok(scene.positionOf("sun"));
    assert.equal(scene.facing("nothing"), null);
  }
});
