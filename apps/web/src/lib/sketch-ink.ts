// The ink for drawings made in the editor (components/sketch-pad.tsx).
//
// A drawing is a list of strokes kept as plain numbers, so it can be replayed
// for Undo, kept in the browser as a safety copy, and drawn at any size for
// the saved picture. Everything that decides how a line looks lives here and
// touches no DOM except a canvas context handed in.

export type SketchTool = "pen" | "pencil" | "marker" | "eraser";

export interface SketchStroke {
  tool: SketchTool;
  color: string;
  /** Nib size in drawing units (the drawing is SKETCH_LONG units on its long side). */
  size: number;
  /** True when the points carry real pressure from a stylus. */
  pressure: boolean;
  /** Flat list: x, y, pressure (0–1), time in ms since the stroke began. */
  pts: number[];
}

export const SKETCH_LONG = 1200;

export type SketchShape = "wide" | "square" | "tall";

export const SKETCH_SHAPES: { id: SketchShape; label: string; w: number; h: number }[] = [
  { id: "wide", label: "Wide", w: 1200, h: 900 },
  { id: "square", label: "Square", w: 1000, h: 1000 },
  { id: "tall", label: "Tall", w: 900, h: 1200 },
];

export function shapeSize(shape: SketchShape): { w: number; h: number } {
  const s = SKETCH_SHAPES.find((x) => x.id === shape) ?? SKETCH_SHAPES[0];
  return { w: s.w, h: s.h };
}

export type SketchPaper = "cream" | "white" | "kraft" | "night";
export type SketchRuling = "plain" | "dots" | "lines" | "grid";

export const SKETCH_PAPERS: { id: SketchPaper; label: string; color: string; mark: string }[] = [
  { id: "cream", label: "Cream", color: "#fbf6ea", mark: "rgba(60, 70, 110, 0.20)" },
  { id: "white", label: "White", color: "#ffffff", mark: "rgba(60, 70, 110, 0.18)" },
  { id: "kraft", label: "Kraft", color: "#d8c3a0", mark: "rgba(80, 55, 25, 0.24)" },
  { id: "night", label: "Night", color: "#1b2033", mark: "rgba(200, 210, 255, 0.20)" },
];

export const SKETCH_RULINGS: { id: SketchRuling; label: string }[] = [
  { id: "plain", label: "Plain" },
  { id: "dots", label: "Dots" },
  { id: "lines", label: "Lines" },
  { id: "grid", label: "Grid" },
];

export const SKETCH_INKS: { id: string; label: string; color: string }[] = [
  { id: "midnight", label: "Midnight", color: "#1a2744" },
  { id: "blue", label: "Ink blue", color: "#2d4a8a" },
  { id: "sky", label: "Sky", color: "#4a86d8" },
  { id: "teal", label: "Teal", color: "#2f8f8a" },
  { id: "green", label: "Forest", color: "#2f6b4a" },
  { id: "leaf", label: "Leaf", color: "#7ab648" },
  { id: "gold", label: "Gold", color: "#e0aa1e" },
  { id: "orange", label: "Pumpkin", color: "#d96a1e" },
  { id: "red", label: "Red", color: "#c8323c" },
  { id: "oxblood", label: "Oxblood", color: "#8a2434" },
  { id: "rose", label: "Rose", color: "#e07aa0" },
  { id: "violet", label: "Violet", color: "#6a48a8" },
  { id: "sepia", label: "Sepia", color: "#6b4a2b" },
  { id: "grey", label: "Grey", color: "#8a8f98" },
  { id: "black", label: "Black", color: "#111111" },
  { id: "white", label: "White", color: "#fdfcf8" },
];

export const SKETCH_SIZES: { id: string; label: string; size: number }[] = [
  { id: "fine", label: "Fine", size: 4 },
  { id: "medium", label: "Medium", size: 8 },
  { id: "bold", label: "Bold", size: 16 },
  { id: "broad", label: "Broad", size: 30 },
];

/** How wide each tool draws for a given nib size. */
export function toolWidth(tool: SketchTool, size: number): number {
  switch (tool) {
    case "pencil": return Math.max(1.4, size * 0.42);
    case "marker": return size * 3.2;
    case "eraser": return size * 3;
    default: return size;
  }
}

const MIN_STEP = 1.1;

/** Adds a point to a stroke, unless it hasn't moved far enough to matter.
 *  Returns true when the point was kept. */
export function addPoint(stroke: SketchStroke, x: number, y: number, pressure: number, t: number): boolean {
  const n = stroke.pts.length;
  if (n >= 4) {
    const dx = x - stroke.pts[n - 4];
    const dy = y - stroke.pts[n - 3];
    if (dx * dx + dy * dy < MIN_STEP * MIN_STEP) return false;
  }
  stroke.pts.push(round1(x), round1(y), Math.round(clamp(pressure, 0, 1) * 100) / 100, Math.round(t));
  return true;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function clamp(n: number, lo: number, hi: number): number {
  return n < lo ? lo : n > hi ? hi : n;
}

export interface InkPoint {
  x: number;
  y: number;
  /** Full width of the line here. */
  w: number;
}

/** The fountain pen's line: the stroke's path, smoothed, with a width at every
 *  point. A stylus sets the width by pressure; a finger or mouse by speed
 *  (a quick line is thin, a slow one is full), and both ends taper. */
export function penLine(stroke: SketchStroke): InkPoint[] {
  const p = stroke.pts;
  const count = Math.floor(p.length / 4);
  if (count === 0) return [];
  const size = stroke.size;
  if (count === 1) return [{ x: p[0], y: p[1], w: size * (stroke.pressure ? 0.5 + p[2] : 1) }];

  // Raw widths.
  const raw: InkPoint[] = [];
  let w = size * 0.8;
  for (let i = 0; i < count; i++) {
    const x = p[i * 4];
    const y = p[i * 4 + 1];
    let target: number;
    if (stroke.pressure) {
      target = size * (0.3 + 1.35 * p[i * 4 + 2]);
    } else if (i === 0) {
      target = size * 0.8;
    } else {
      const dx = x - p[(i - 1) * 4];
      const dy = y - p[(i - 1) * 4 + 1];
      const dt = Math.max(1, p[i * 4 + 3] - p[(i - 1) * 4 + 3]);
      const speed = Math.sqrt(dx * dx + dy * dy) / dt; // units per ms
      target = size * clamp(1.3 - speed * 0.42, 0.38, 1.3);
    }
    w = i === 0 ? target : w * 0.72 + target * 0.28;
    raw.push({ x, y, w });
  }

  // Soften the path: each inner point moves a little toward its neighbours.
  const soft: InkPoint[] = raw.map((pt, i) => {
    if (i === 0 || i === raw.length - 1) return pt;
    const a = raw[i - 1];
    const b = raw[i + 1];
    return { x: (a.x + 2 * pt.x + b.x) / 4, y: (a.y + 2 * pt.y + b.y) / 4, w: (a.w + 2 * pt.w + b.w) / 4 };
  });

  // Fill long gaps with a curve through the points, so fast lines stay round.
  const out: InkPoint[] = [];
  for (let i = 0; i < soft.length - 1; i++) {
    const p0 = soft[Math.max(0, i - 1)];
    const p1 = soft[i];
    const p2 = soft[i + 1];
    const p3 = soft[Math.min(soft.length - 1, i + 2)];
    const gap = Math.hypot(p2.x - p1.x, p2.y - p1.y);
    const steps = clamp(Math.ceil(gap / 3), 1, 24);
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      out.push({
        x: catmull(p0.x, p1.x, p2.x, p3.x, t),
        y: catmull(p0.y, p1.y, p2.y, p3.y, t),
        w: p1.w + (p2.w - p1.w) * t,
      });
    }
  }
  out.push(soft[soft.length - 1]);

  // Taper both ends over a short run.
  const run = Math.min(10, Math.floor(out.length / 2));
  for (let i = 0; i < run; i++) {
    const k = 0.42 + 0.58 * ease((i + 1) / (run + 1));
    out[i] = { ...out[i], w: out[i].w * k };
    const j = out.length - 1 - i;
    if (j > i) out[j] = { ...out[j], w: out[j].w * k };
  }
  return out;
}

function ease(t: number): number {
  return t * t * (3 - 2 * t);
}

function catmull(a: number, b: number, c: number, d: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (3 * b - a - 3 * c + d) * t3);
}

/** The smallest canvas API this file draws with, so it can be tested without a browser. */
export interface InkContext {
  globalAlpha: number;
  globalCompositeOperation: string;
  fillStyle: unknown;
  strokeStyle: unknown;
  lineWidth: number;
  lineCap: string;
  lineJoin: string;
  save(): void;
  restore(): void;
  beginPath(): void;
  closePath(): void;
  moveTo(x: number, y: number): void;
  lineTo(x: number, y: number): void;
  quadraticCurveTo(cx: number, cy: number, x: number, y: number): void;
  arc(x: number, y: number, r: number, a0: number, a1: number): void;
  fill(): void;
  stroke(): void;
  fillRect(x: number, y: number, w: number, h: number): void;
}

/** Draws one stroke. The context is already scaled to drawing units. */
export function drawStroke(ctx: InkContext, stroke: SketchStroke): void {
  if (stroke.pts.length < 4) return;
  ctx.save();
  if (stroke.tool === "pen") drawPen(ctx, stroke);
  else drawEven(ctx, stroke);
  ctx.restore();
}

function drawPen(ctx: InkContext, stroke: SketchStroke): void {
  const line = penLine(stroke);
  ctx.fillStyle = stroke.color;
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";

  // The body: one four-sided piece between each pair of points…
  ctx.beginPath();
  for (let i = 0; i < line.length - 1; i++) {
    const a = line[i];
    const b = line[i + 1];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    if (len < 0.01) continue;
    const nx = -dy / len;
    const ny = dx / len;
    ctx.moveTo(a.x + (nx * a.w) / 2, a.y + (ny * a.w) / 2);
    ctx.lineTo(b.x + (nx * b.w) / 2, b.y + (ny * b.w) / 2);
    ctx.lineTo(b.x - (nx * b.w) / 2, b.y - (ny * b.w) / 2);
    ctx.lineTo(a.x - (nx * a.w) / 2, a.y - (ny * a.w) / 2);
    ctx.closePath();
  }
  ctx.fill();

  // …and a round joint at every point, which also makes the round ends.
  ctx.beginPath();
  for (const pt of line) {
    ctx.moveTo(pt.x + pt.w / 2, pt.y);
    ctx.arc(pt.x, pt.y, Math.max(0.3, pt.w / 2), 0, Math.PI * 2);
  }
  ctx.fill();
}

/** Pencil, marker and eraser: one even line through the points. */
function drawEven(ctx: InkContext, stroke: SketchStroke): void {
  const p = stroke.pts;
  const count = Math.floor(p.length / 4);
  const width = toolWidth(stroke.tool, stroke.size);

  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.lineWidth = width;
  ctx.strokeStyle = stroke.color;
  ctx.fillStyle = stroke.color;
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;

  if (stroke.tool === "eraser") {
    ctx.globalCompositeOperation = "destination-out";
    ctx.strokeStyle = "#000";
    ctx.fillStyle = "#000";
  } else if (stroke.tool === "marker") {
    ctx.globalAlpha = MARKER_ALPHA;
  } else if (stroke.tool === "pencil") {
    ctx.globalAlpha = 0.78;
  }

  const trace = (ox: number, oy: number) => {
    ctx.beginPath();
    if (count === 1) {
      ctx.arc(p[0] + ox, p[1] + oy, width / 2, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    ctx.moveTo(p[0] + ox, p[1] + oy);
    for (let i = 1; i < count - 1; i++) {
      const x = p[i * 4] + ox;
      const y = p[i * 4 + 1] + oy;
      const nx = p[(i + 1) * 4] + ox;
      const ny = p[(i + 1) * 4 + 1] + oy;
      ctx.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2);
    }
    ctx.lineTo(p[(count - 1) * 4] + ox, p[(count - 1) * 4 + 1] + oy);
    ctx.stroke();
  };

  trace(0, 0);
  if (stroke.tool === "pencil") {
    // A second, fainter pass a hair to one side gives the line a graphite edge.
    ctx.globalAlpha = 0.32;
    ctx.lineWidth = width * 0.7;
    trace(width * 0.28, -width * 0.2);
  }
}

export const MARKER_ALPHA = 0.4;

/** Paints the paper and its ruling. The context is in drawing units. */
export function drawPaper(ctx: InkContext, paper: SketchPaper, ruling: SketchRuling, w: number, h: number): void {
  const sheet = SKETCH_PAPERS.find((x) => x.id === paper) ?? SKETCH_PAPERS[0];
  ctx.save();
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = sheet.color;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = sheet.mark;
  const gap = 50;
  if (ruling === "dots") {
    ctx.beginPath();
    for (let y = gap; y < h; y += gap) {
      for (let x = gap; x < w; x += gap) {
        ctx.moveTo(x + 2.4, y);
        ctx.arc(x, y, 2.4, 0, Math.PI * 2);
      }
    }
    ctx.fill();
  } else if (ruling === "lines" || ruling === "grid") {
    for (let y = gap; y < h; y += gap) ctx.fillRect(0, y - 0.75, w, 1.5);
    if (ruling === "grid") for (let x = gap; x < w; x += gap) ctx.fillRect(x - 0.75, 0, 1.5, h);
  }
  ctx.restore();
}

/** Everything needed to draw a sketch again. */
export interface SketchDoc {
  v: 1;
  shape: SketchShape;
  paper: SketchPaper;
  ruling: SketchRuling;
  strokes: SketchStroke[];
}

const TOOLS: SketchTool[] = ["pen", "pencil", "marker", "eraser"];

/** Reads a saved sketch back, dropping anything that isn't one. Never throws. */
export function parseSketch(text: string | null | undefined): SketchDoc | null {
  if (!text) return null;
  try {
    const d = JSON.parse(text) as Partial<SketchDoc>;
    if (!d || d.v !== 1 || !Array.isArray(d.strokes)) return null;
    const strokes: SketchStroke[] = [];
    for (const s of d.strokes) {
      if (!s || !TOOLS.includes(s.tool) || !Array.isArray(s.pts) || s.pts.length < 4 || s.pts.length % 4 !== 0) continue;
      if (typeof s.color !== "string" || !/^#[0-9a-f]{3,8}$/i.test(s.color)) continue;
      if (!s.pts.every((n) => typeof n === "number" && Number.isFinite(n))) continue;
      const size = typeof s.size === "number" && s.size > 0 && s.size <= 80 ? s.size : 8;
      strokes.push({ tool: s.tool, color: s.color, size, pressure: !!s.pressure, pts: s.pts });
    }
    return {
      v: 1,
      shape: SKETCH_SHAPES.some((x) => x.id === d.shape) ? (d.shape as SketchShape) : "wide",
      paper: SKETCH_PAPERS.some((x) => x.id === d.paper) ? (d.paper as SketchPaper) : "cream",
      ruling: SKETCH_RULINGS.some((x) => x.id === d.ruling) ? (d.ruling as SketchRuling) : "plain",
      strokes,
    };
  } catch {
    return null;
  }
}

/** True when a sketch has something a reader would see (erasing alone isn't a drawing). */
export function hasInk(strokes: SketchStroke[]): boolean {
  return strokes.some((s) => s.tool !== "eraser");
}
