import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addPoint, drawPaper, drawStroke, hasInk, parseSketch, penLine, toolWidth,
  type InkContext, type SketchStroke,
} from "./sketch-ink";

function stroke(tool: SketchStroke["tool"] = "pen", size = 8): SketchStroke {
  return { tool, color: "#1a2744", size, pressure: false, pts: [] };
}

/** A line of n points, `step` units apart, `ms` apart in time. */
function line(s: SketchStroke, n: number, step: number, ms: number) {
  for (let i = 0; i < n; i++) addPoint(s, 100 + i * step, 100, 0.5, i * ms);
  return s;
}

function recorder() {
  const calls: string[] = [];
  const ctx = new Proxy({} as Record<string, unknown>, {
    get(target, key: string) {
      if (key in target) return target[key];
      return (...args: unknown[]) => { calls.push(`${key}(${args.length})`); };
    },
    set(target, key: string, value) { target[key] = value; calls.push(`${key}=${String(value)}`); return true; },
  });
  return { ctx: ctx as unknown as InkContext, calls };
}

test("points that barely move are not kept", () => {
  const s = stroke();
  assert.equal(addPoint(s, 10, 10, 0.5, 0), true);
  assert.equal(addPoint(s, 10.3, 10.2, 0.5, 5), false);
  assert.equal(addPoint(s, 14, 10, 0.5, 10), true);
  assert.equal(s.pts.length, 8);
});

test("a quick line is thinner than a slow one", () => {
  const slow = penLine(line(stroke(), 40, 4, 16));
  const fast = penLine(line(stroke(), 40, 40, 16));
  const mid = (l: { w: number }[]) => l[Math.floor(l.length / 2)].w;
  assert.ok(mid(fast) < mid(slow) * 0.7, `${mid(fast)} vs ${mid(slow)}`);
});

test("the line stays within sensible widths and tapers at both ends", () => {
  const l = penLine(line(stroke("pen", 8), 60, 6, 12));
  for (const p of l) assert.ok(p.w > 0.5 && p.w <= 8 * 1.31, String(p.w));
  const middle = l[Math.floor(l.length / 2)].w;
  assert.ok(l[0].w < middle * 0.7);
  assert.ok(l[l.length - 1].w < middle * 0.7);
});

test("a stylus sets the width by pressure", () => {
  const soft: SketchStroke = { ...stroke(), pressure: true };
  const hard: SketchStroke = { ...stroke(), pressure: true };
  for (let i = 0; i < 40; i++) {
    addPoint(soft, 100 + i * 5, 100, 0.1, i * 10);
    addPoint(hard, 100 + i * 5, 100, 0.9, i * 10);
  }
  const mid = (l: { w: number }[]) => l[Math.floor(l.length / 2)].w;
  assert.ok(mid(penLine(hard)) > mid(penLine(soft)) * 2);
});

test("long gaps are filled in so fast lines stay round", () => {
  const l = penLine(line(stroke(), 5, 60, 8));
  assert.ok(l.length > 40);
  for (const p of l) assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.w));
});

test("a single tap makes a dot", () => {
  const s = stroke();
  addPoint(s, 50, 50, 0.5, 0);
  assert.equal(penLine(s).length, 1);
  for (const tool of ["pen", "pencil", "marker", "eraser"] as const) {
    const { ctx, calls } = recorder();
    drawStroke(ctx, { ...s, tool });
    assert.ok(calls.some((c) => c.startsWith("arc(")), tool);
    assert.ok(calls.some((c) => c.startsWith("fill(")), tool);
  }
});

test("the eraser removes ink and the marker is see-through", () => {
  const e = recorder();
  drawStroke(e.ctx, line(stroke("eraser"), 10, 5, 10));
  assert.ok(e.calls.includes("globalCompositeOperation=destination-out"));
  const m = recorder();
  drawStroke(m.ctx, line(stroke("marker"), 10, 5, 10));
  assert.ok(m.calls.includes("globalAlpha=0.4"));
  assert.ok(!m.calls.includes("globalCompositeOperation=destination-out"));
  assert.ok(toolWidth("marker", 8) > toolWidth("pen", 8));
  assert.ok(toolWidth("pencil", 8) < toolWidth("pen", 8));
});

test("an empty stroke draws nothing", () => {
  const { ctx, calls } = recorder();
  drawStroke(ctx, stroke());
  assert.equal(calls.length, 0);
});

test("paper is filled, and ruled when asked", () => {
  const plain = recorder();
  drawPaper(plain.ctx, "cream", "plain", 1200, 900);
  assert.equal(plain.calls.filter((c) => c.startsWith("fillRect")).length, 1);
  const grid = recorder();
  drawPaper(grid.ctx, "night", "grid", 1200, 900);
  assert.ok(grid.calls.filter((c) => c.startsWith("fillRect")).length > 30);
  assert.ok(grid.calls.includes("fillStyle=#1b2033"));
});

test("a saved drawing reads back, and anything else is refused", () => {
  const s = line(stroke(), 10, 5, 10);
  const text = JSON.stringify({ v: 1, shape: "tall", paper: "kraft", ruling: "dots", strokes: [s] });
  const doc = parseSketch(text);
  assert.ok(doc);
  assert.equal(doc.shape, "tall");
  assert.equal(doc.paper, "kraft");
  assert.deepEqual(doc.strokes[0].pts, s.pts);

  assert.equal(parseSketch(null), null);
  assert.equal(parseSketch("not json"), null);
  assert.equal(parseSketch(JSON.stringify({ v: 2, strokes: [] })), null);
  const messy = parseSketch(JSON.stringify({
    v: 1, shape: "hexagon", paper: "gold", ruling: "waves",
    strokes: [
      s,
      { tool: "spray", color: "#000", size: 8, pts: [1, 2, 3, 4] },
      { tool: "pen", color: "url(javascript:1)", size: 8, pts: [1, 2, 3, 4] },
      { tool: "pen", color: "#000", size: 8, pts: [1, 2, 3] },
      { tool: "pen", color: "#000", size: 8, pts: [1, 2, "x", 4] },
      { tool: "pen", color: "#000", size: 9999, pts: [1, 2, 0.5, 4] },
    ],
  }));
  assert.ok(messy);
  assert.equal(messy.shape, "wide");
  assert.equal(messy.paper, "cream");
  assert.equal(messy.ruling, "plain");
  assert.equal(messy.strokes.length, 2);
  assert.equal(messy.strokes[1].size, 8);
});

test("erasing alone is not a drawing", () => {
  assert.equal(hasInk([]), false);
  assert.equal(hasInk([line(stroke("eraser"), 5, 5, 5)]), false);
  assert.equal(hasInk([line(stroke("eraser"), 5, 5, 5), line(stroke("pencil"), 5, 5, 5)]), true);
});
