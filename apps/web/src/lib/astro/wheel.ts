/** Geometry for the chart wheel: where things sit, and keeping glyphs from piling up. */
import { norm360 } from "./chart";

/**
 * Moves crowded angles apart until neighbours are at least `gap` degrees from
 * each other, keeping their order. Each crowd is centred on where it really is.
 */
export function spread<T extends { angle: number }>(items: T[], gap: number): (T & { shown: number })[] {
  const n = items.length;
  if (n === 0) return [];
  const sorted = items.map((item) => ({ ...item, angle: norm360(item.angle) })).sort((a, b) => a.angle - b.angle);
  const room = Math.min(gap, 360 / n);

  // Cut the circle at its widest empty stretch, so no crowd straddles the cut.
  let cut = 0;
  let widest = -1;
  for (let i = 0; i < n; i++) {
    const space = norm360(sorted[(i + 1) % n].angle - sorted[i].angle) || 360;
    if (space > widest) {
      widest = space;
      cut = (i + 1) % n;
    }
  }
  const line = Array.from({ length: n }, (_, k) => sorted[(cut + k) % n]);
  const start = line[0].angle;
  const at = line.map((item) => norm360(item.angle - start));

  // Crowds: runs of items, each laid out `room` apart around the run's middle.
  const crowds = at.map((x, i) => ({ from: i, to: i, centre: x }));
  for (let merged = true; merged; ) {
    merged = false;
    for (let i = 0; i + 1 < crowds.length; i++) {
      const a = crowds[i];
      const b = crowds[i + 1];
      const aEnd = a.centre + ((a.to - a.from) * room) / 2;
      const bStart = b.centre - ((b.to - b.from) * room) / 2;
      if (bStart - aEnd < room - 1e-9) {
        const from = a.from;
        const to = b.to;
        let sum = 0;
        for (let k = from; k <= to; k++) sum += at[k];
        crowds.splice(i, 2, { from, to, centre: sum / (to - from + 1) });
        merged = true;
        break;
      }
    }
  }

  const out: (T & { shown: number })[] = [];
  for (const crowd of crowds) {
    const size = crowd.to - crowd.from;
    for (let k = crowd.from; k <= crowd.to; k++) {
      const x = crowd.centre + (k - crowd.from - size / 2) * room;
      out.push({ ...line[k], shown: norm360(start + x) });
    }
  }
  return out;
}

/** A point on the wheel. `turn` is the longitude at the left-hand (rising) side. */
export function polar(cx: number, cy: number, r: number, lon: number, turn: number): [number, number] {
  const theta = ((180 + (lon - turn)) * Math.PI) / 180;
  // Rounded so the server's drawing and the browser's agree to the last digit.
  const round = (v: number) => Math.round(v * 100) / 100;
  return [round(cx + r * Math.cos(theta)), round(cy - r * Math.sin(theta))];
}

/** An SVG path for a ring segment from lon a to lon b (counterclockwise on the wheel). */
export function ringSegment(cx: number, cy: number, rOuter: number, rInner: number, a: number, b: number, turn: number): string {
  const [x1, y1] = polar(cx, cy, rOuter, a, turn);
  const [x2, y2] = polar(cx, cy, rOuter, b, turn);
  const [x3, y3] = polar(cx, cy, rInner, b, turn);
  const [x4, y4] = polar(cx, cy, rInner, a, turn);
  const f = (v: number) => v.toFixed(2);
  return `M${f(x1)} ${f(y1)}A${rOuter} ${rOuter} 0 0 0 ${f(x2)} ${f(y2)}L${f(x3)} ${f(y3)}A${rInner} ${rInner} 0 0 1 ${f(x4)} ${f(y4)}Z`;
}
