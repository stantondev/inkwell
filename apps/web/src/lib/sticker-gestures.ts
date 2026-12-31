/**
 * The arithmetic behind moving a sticker with your fingers in Decorate: one
 * finger carries it, two pinch and twist it. Pure, so it can be tested
 * without a browser (sticker-gestures.test.ts).
 */

export interface Point {
  x: number;
  y: number;
}

/** A held sticker: its centre on screen, how it's turned (degrees) and its size. */
export interface Held extends Point {
  rotate: number;
  scale: number;
}

export const MIN_SCALE = 0.4;
export const MAX_SCALE = 2.5;

const mid = (p: Point[]): Point => (p.length > 1 ? { x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2 } : p[0]);

/** Brings any angle into -180..180. */
export function wrapAngle(deg: number): number {
  return ((((deg + 180) % 360) + 360) % 360) - 180;
}

/**
 * Where a sticker is now, given where it was when these fingers took hold.
 * `from` and `now` are the same one or two fingers, in the same order. Start
 * again from the result whenever a finger lands or lifts, and nothing jumps.
 */
export function carry(start: Held, from: Point[], now: Point[]): Held {
  const a = mid(from);
  const b = mid(now);
  const moved = { x: start.x + b.x - a.x, y: start.y + b.y - a.y };
  if (from.length < 2 || now.length < 2) return { ...start, ...moved };
  const d0 = Math.max(12, Math.hypot(from[1].x - from[0].x, from[1].y - from[0].y));
  const d1 = Math.hypot(now[1].x - now[0].x, now[1].y - now[0].y);
  const a0 = Math.atan2(from[1].y - from[0].y, from[1].x - from[0].x);
  const a1 = Math.atan2(now[1].y - now[0].y, now[1].x - now[0].x);
  return {
    ...moved,
    // The short way round, so passing 180° doesn't spin it.
    rotate: wrapAngle(start.rotate + wrapAngle(((a1 - a0) * 180) / Math.PI)),
    scale: Math.min(MAX_SCALE, Math.max(MIN_SCALE, start.scale * (d1 / d0))),
  };
}

/** Settles a nearly straight sticker straight (0, ±90 or 180). */
export function settleAngle(deg: number, within = 4): number {
  const straight = Math.round(deg / 90) * 90;
  return Math.abs(deg - straight) <= within ? wrapAngle(straight) : deg;
}

/** How fast to scroll while something is held near the top or bottom of the page (px a frame). */
export function edgeScroll(y: number, top: number, bottom: number, zone = 64): number {
  if (y < top + zone) return -Math.min(11, Math.ceil((top + zone - y) / 6));
  if (y > bottom - zone) return Math.min(11, Math.ceil((y - (bottom - zone)) / 6));
  return 0;
}

/** The nearest of these boxes to a point. Inside several, the last one wins: the one on top. */
export function nearest<T extends { rect: { left: number; top: number; width: number; height: number } }>(boxes: T[], p: Point): T | null {
  let best: T | null = null;
  let least = Infinity;
  for (const b of boxes) {
    const { left, top, width, height } = b.rect;
    const dx = Math.max(left - p.x, 0, p.x - (left + width));
    const dy = Math.max(top - p.y, 0, p.y - (top + height));
    const d = Math.hypot(dx, dy);
    if (d < least || d === 0) {
      least = d;
      best = b;
    }
  }
  return best;
}

/** What a sideways swipe on the page came to: the next Look, the one before, or a change of mind. */
export function swipeOutcome(dx: number, width: number, velocity: number): -1 | 0 | 1 {
  const far = Math.abs(dx) > width * 0.3;
  // A flick counts too, unless the finger was already on its way back.
  const flick = Math.abs(velocity) > 0.45 && Math.sign(velocity) === Math.sign(dx) && Math.abs(dx) > 24;
  const back = Math.abs(velocity) > 0.45 && Math.sign(velocity) !== Math.sign(dx);
  if (back || (!far && !flick)) return 0;
  return dx < 0 ? 1 : -1;
}
