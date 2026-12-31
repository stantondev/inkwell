/**
 * Keeping stickers off a card's words: when a sticker needs moving, and where
 * it goes. Pure, so it can be tested without a browser
 * (sticker-clear.test.ts); app/[username]/sticker-text-guard.tsx measures the
 * page and applies it.
 */

export interface Box {
  l: number;
  t: number;
  r: number;
  b: number;
}

export interface Obstacle extends Box {
  /** How much it matters not to cover this (the writer's picture and name most). */
  weight?: number;
}

const STEP = 6;

function overlap(a: Box, b: Box): number {
  const w = Math.min(a.r, b.r) - Math.max(a.l, b.l);
  const h = Math.min(a.b, b.b) - Math.max(a.t, b.t);
  return w > 0 && h > 0 ? w * h : 0;
}

interface Placed {
  /** Placed on a phone. */
  keep?: boolean;
  /** Placed with a Look on. */
  look?: boolean;
}
interface Shown {
  /** The page has a Look on. */
  look: boolean;
  /** The Look is laid out for a computer: its cards aren't the shape they are on a phone. */
  wide?: boolean;
}

/**
 * Was this sticker placed on another version of the page? A Look gives every
 * card a new shape, so a spot chosen without one (or with one, once it's off
 * again) means nothing there. Nor does one chosen on a phone, on a computer.
 */
export function placedElsewhere(st: Placed, page: Shown): boolean {
  return !!st.look !== page.look || (page.look && !!page.wide && !!st.keep);
}

/**
 * Should it be moved off the words? Always when it was placed on another
 * version of the page. Otherwise only on phones, where a card's text runs
 * under stickers placed on a wide screen, and never one placed on a phone.
 */
export function needsClearing(st: Placed, page: Shown & { phone: boolean }): boolean {
  return placedElsewhere(st, page) || (page.phone && !st.keep);
}

/**
 * The spot nearest `at` (a sticker's centre and size) where it covers
 * nothing, or the least it can. It may hang a little past the card's edge, as
 * writers often place them. Null if it can stay where it is. `others` are
 * stickers already down: worth avoiding, but less than the words are.
 */
export function clearSpot(
  at: { x: number; y: number; w: number; h: number },
  card: { w: number; h: number },
  words: Obstacle[],
  others: Box[] = [],
): { x: number; y: number } | null {
  const { x: cx, y: cy, w, h } = at;
  const covered = (x: number, y: number) => {
    const box = { l: x - w / 2, t: y - h / 2, r: x + w / 2, b: y + h / 2 };
    let sum = 0;
    for (const o of words) sum += overlap(box, o) * (o.weight ?? 1);
    return sum;
  };
  const crowded = (x: number, y: number) => {
    const box = { l: x - w / 2, t: y - h / 2, r: x + w / 2, b: y + h / 2 };
    let sum = 0;
    for (const o of others) sum += overlap(box, o) * 0.4;
    return sum;
  };
  const start = covered(cx, cy);
  if (start === 0) return null;

  let best = { x: cx, y: cy, c: start + crowded(cx, cy), d: 0 };
  const minX = w * 0.15, maxX = card.w - w * 0.15;
  const minY = Math.min(cy, h * 0.15), maxY = Math.max(cy, card.h - h * 0.15);
  for (let x = minX; x <= maxX; x += STEP) {
    for (let y = minY; y <= maxY; y += STEP) {
      const d = Math.hypot(x - cx, y - cy);
      if (best.c === 0 && d >= best.d) continue; // a clear spot nearer than this is already found
      const c = covered(x, y) + crowded(x, y);
      if (c < best.c || (c === best.c && d < best.d)) best = { x, y, c, d };
    }
  }
  return best.d === 0 ? null : { x: best.x, y: best.y };
}
