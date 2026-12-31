/**
 * The Sun, Moon and planets as small paintings, so each one can be told from
 * the others without reading its label.
 *
 * Each body is painted once per size onto its own little canvas and the sky
 * stamps that picture every frame, which costs one drawImage instead of the
 * gradients a painted ball needs. The Sun, Saturn and Uranus are drawn with
 * strokes and fills; the other seven are globes worked out point by point,
 * in the background. Where there is no canvas to paint on (tests, the server)
 * `planetSprite` answers null and the sky falls back to a plain ball.
 *
 * Bodies are 7 to 25 pixels across on the page, so every mark here is bigger
 * and bolder than the real thing: the Great Red Spot is a third of Jupiter.
 */
import type { Planet } from "@/lib/astro/chart";

type Ctx = CanvasRenderingContext2D;

export interface Sprite {
  image: CanvasImageSource;
  /** Half the picture's width, in body radii: rings and the corona reach past the disc. */
  reach: number;
}

const TAU = Math.PI * 2;
/** Body radius in canvas pixels. A body is stamped from the first size that is big enough. */
const SIZES = [8, 16, 32, 64, 128];
const REACH: Record<Planet, number> = {
  sun: 2.7, moon: 1.1, mercury: 1.1, venus: 1.1, mars: 1.1,
  jupiter: 1.1, saturn: 2.5, uranus: 1.9, neptune: 1.1, pluto: 1.1,
};

const sprites = new Map<string, Sprite | null>();
const halos = new Map<string, CanvasImageSource | null>();

function blank(size: number): { canvas: HTMLCanvasElement; ctx: Ctx } | null {
  if (typeof document === "undefined") return null;
  try {
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    return ctx ? { canvas, ctx } : null;
  } catch {
    return null;
  }
}

/** Sizes on their way: painted a few milliseconds at a time between frames, so no frame waits for one. */
interface Job { key: Planet; size: number; side: number; row: number; image: ImageData; sheet: { canvas: HTMLCanvasElement; ctx: Ctx } }
const jobs: Job[] = [];
let working = false;

/** True while a picture is still being painted: whoever draws only on demand should draw again soon. */
export function planetsWaiting(): boolean {
  return jobs.length > 0;
}

/**
 * The picture of a body for a radius of `pixels` canvas pixels, or null where nothing can be painted (or nothing is
 * ready yet). The globes take real work, so a size asked for the first time is painted in the background and the
 * nearest finished size is handed back until it is ready.
 */
export function planetSprite(key: Planet, pixels: number): Sprite | null {
  if (typeof document === "undefined") return null;
  const size = SIZES.find((s) => s >= pixels * 0.85) ?? SIZES[SIZES.length - 1];
  const id = `${key}:${size}`;
  const made = sprites.get(id);
  if (made) return made;
  const drawn = DRAWN[key];
  if (drawn) {
    if (made === null) return null;
    const sprite = finish(key, size, (ctx) => drawn(ctx, size));
    sprites.set(id, sprite);
    return sprite;
  }
  if (made === undefined) {
    sprites.set(id, null);
    const side = size * 2 + 2;
    const sheet = blank(side);
    if (sheet) {
      jobs.push({ key, size, side, row: 0, image: sheet.ctx.createImageData(side, side), sheet });
      if (!working) { working = true; setTimeout(work, 0); }
    }
  }
  // Meanwhile the next size up if there is one (shrinking a picture keeps it sharp), else the largest smaller one.
  let near: Sprite | null = null;
  for (const other of SIZES) {
    const ready = sprites.get(`${key}:${other}`);
    if (!ready) continue;
    near = ready;
    if (other > size) break;
  }
  return near;
}

/** A finished picture: the body on a canvas of its own, with room for whatever reaches past the disc. */
function finish(key: Planet, size: number, paint: (ctx: Ctx) => void): Sprite | null {
  const reach = REACH[key];
  const side = Math.ceil(size * reach * 2);
  const sheet = blank(side);
  if (!sheet) return null;
  sheet.ctx.translate(side / 2, side / 2);
  paint(sheet.ctx);
  return { image: sheet.canvas, reach };
}

function work() {
  const until = performance.now() + 5;
  while (jobs.length && performance.now() < until) {
    const job = jobs[0];
    const globe = GLOBES[job.key]!;
    while (job.row < job.side && performance.now() < until) paintRow(job, globe.surface);
    if (job.row < job.side) break;
    jobs.shift();
    job.sheet.ctx.putImageData(job.image, 0, 0);
    sprites.set(`${job.key}:${job.size}`, finish(job.key, job.size, (ctx) => {
      ctx.drawImage(job.sheet.canvas, -job.side / 2, -job.side / 2);
      shade(ctx, job.size, globe.depth);
    }));
  }
  if (jobs.length) setTimeout(work, 0); else working = false;
}

/** A soft glow in one colour, fading to nothing at the picture's edge. Stamped at any size. */
export function haloSprite(color: string): CanvasImageSource | null {
  const made = halos.get(color);
  if (made !== undefined) return made;
  const R = 64;
  const sheet = blank(R * 2);
  if (sheet) {
    const g = sheet.ctx.createRadialGradient(R, R, R * (0.4 / 4.2), R, R, R);
    g.addColorStop(0, color);
    g.addColorStop(1, "rgba(0,0,0,0)");
    sheet.ctx.fillStyle = g;
    sheet.ctx.fillRect(0, 0, R * 2, R * 2);
  }
  const image = sheet ? sheet.canvas : null;
  halos.set(color, image);
  return image;
}

/* ───────────── Brushes ───────────── */

/** The same specks every time, so a planet looks the same on every visit. */
function dice(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Paint inside the disc only. */
function onDisc(ctx: Ctx, R: number, base: string | CanvasGradient, paint: () => void) {
  ctx.fillStyle = base;
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, TAU);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, TAU);
  ctx.clip();
  paint();
  ctx.restore();
}

function blob(ctx: Ctx, R: number, x: number, y: number, rx: number, ry: number, color: string, alpha = 1, turn = 0) {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x * R, y * R, rx * R, ry * R, turn, 0, TAU);
  ctx.fill();
  ctx.globalAlpha = 1;
}

/** A band right across the disc, from `top` to `bottom` in radii. */
function band(ctx: Ctx, R: number, top: number, bottom: number, color: string, alpha = 1) {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.fillRect(-R * 1.1, top * R, R * 2.2, (bottom - top) * R);
  ctx.globalAlpha = 1;
}

/** Light from the upper left, night creeping in from the lower right: what makes a disc a ball. */
function shade(ctx: Ctx, R: number, depth = 1) {
  const g = ctx.createRadialGradient(-R * 0.36, -R * 0.4, R * 0.05, -R * 0.36, -R * 0.4, R * 1.62);
  g.addColorStop(0, `rgba(255, 255, 255, ${0.26 * depth})`);
  g.addColorStop(0.3, "rgba(255, 255, 255, 0)");
  g.addColorStop(0.58, `rgba(6, 8, 30, ${0.1 * depth})`);
  g.addColorStop(0.82, `rgba(6, 8, 30, ${0.5 * depth})`);
  g.addColorStop(1, `rgba(6, 8, 30, ${0.8 * depth})`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, TAU);
  ctx.fill();
}

/** A flat ring seen at a slant, from radius `inner` to `outer`. */
function ringBand(ctx: Ctx, R: number, inner: number, outer: number, flat: number, color: string, alpha: number) {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, outer * R, outer * R * flat, 0, 0, TAU);
  ctx.ellipse(0, 0, inner * R, inner * R * flat, 0, 0, TAU, true);
  ctx.fill("evenodd");
  ctx.globalAlpha = 1;
}

/** Rings go round the back of a planet and across its front: paint all of it, the ball, then the near half again. */
function ringed(ctx: Ctx, R: number, tilt: number, rings: () => void, ball: () => void) {
  ctx.save();
  ctx.rotate(tilt);
  rings();
  ctx.restore();
  ball();
  ctx.save();
  ctx.rotate(tilt);
  ctx.beginPath();
  ctx.rect(-R * 3, 0, R * 6, R * 3);
  ctx.clip();
  rings();
  ctx.restore();
}

/* ───────────── Globes painted point by point ─────────────
 *
 * Flat ovals on a disc read as stickers. The rocky worlds, and Neptune, are worked out one
 * point at a time instead: each point of the picture is a place on a ball, and what colour
 * that place is comes from soft, uneven fields, so markings have ragged edges and squeeze
 * together toward the rim the way they do on a real globe. It runs once per picture.
 */

const DEG = 180 / Math.PI;
const sq = (v: number) => v * v;
const unit = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** 0 at `from`, 1 at `to`, eased. `from` may be the larger of the two. */
const ease = (from: number, to: number, v: number) => {
  const t = unit((v - from) / (to - from));
  return t * t * (3 - 2 * t);
};

function grid(ix: number, iy: number, iz: number, seed: number): number {
  let h = Math.imul(ix, 0x27d4eb2d) ^ Math.imul(iy, 0x165667b1) ^ Math.imul(iz, 0x9e3779b1) ^ Math.imul(seed, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

/** Smooth random field through space, 0 to 1. */
function field(x: number, y: number, z: number, seed: number): number {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  let fx = x - ix, fy = y - iy, fz = z - iz;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  const a = grid(ix, iy, iz, seed), b = grid(ix + 1, iy, iz, seed);
  const c = grid(ix, iy + 1, iz, seed), d = grid(ix + 1, iy + 1, iz, seed);
  const e = grid(ix, iy, iz + 1, seed), f = grid(ix + 1, iy, iz + 1, seed);
  const g = grid(ix, iy + 1, iz + 1, seed), h = grid(ix + 1, iy + 1, iz + 1, seed);
  const near = mix(mix(a, b, fx), mix(c, d, fx), fy);
  const far = mix(mix(e, f, fx), mix(g, h, fx), fy);
  return mix(near, far, fz);
}

/** The same field with finer and finer detail laid over it: clouds, coastlines, dust. Averages 0.5. */
function rough(x: number, y: number, z: number, layers: number, seed: number): number {
  let sum = 0, weight = 0.5, total = 0;
  for (let k = 0; k < layers; k++) {
    sum += weight * field(x, y, z, seed + k);
    total += weight;
    x *= 2.03; y *= 2.03; z *= 2.03;
    weight *= 0.5;
  }
  return sum / total;
}

/** What colour one point of a globe is. x runs right, y down, z toward us; the three are a point on a ball of radius 1. */
export type Surface = (x: number, y: number, z: number, rgb: number[]) => void;

const rgb = [0, 0, 0];

/** Works out one row of a globe's picture. */
function paintRow(job: Job, surface: Surface) {
  const { size: R, side, image } = job;
  const data = image.data, j = job.row++;
  // Small pictures take several readings per pixel, or fine markings would flicker in and out.
  const fine = R <= 16 ? 3 : R <= 32 ? 2 : 1;
  const cy = j + 0.5 - side / 2;
  for (let i = 0; i < side; i++) {
    const cx = i + 0.5 - side / 2;
    const inside = R - Math.hypot(cx, cy) + 0.5;
    if (inside <= 0) continue;
    let r = 0, g = 0, b = 0;
    for (let sj = 0; sj < fine; sj++) {
      for (let si = 0; si < fine; si++) {
        let x = (cx + (si + 0.5) / fine - 0.5) / R, y = (cy + (sj + 0.5) / fine - 0.5) / R;
        let d = x * x + y * y;
        if (d > 0.998) { const k = Math.sqrt(0.998 / d); x *= k; y *= k; d = 0.998; }
        surface(x, y, Math.sqrt(1 - d), rgb);
        r += rgb[0]; g += rgb[1]; b += rgb[2];
      }
    }
    const at = (j * side + i) * 4, n = fine * fine;
    data[at] = r / n; data[at + 1] = g / n; data[at + 2] = b / n;
    data[at + 3] = 255 * Math.min(1, inside);
  }
}

/** A planet tipped toward us by `tilt` and leaning by `roll`: returns the turn that finds a point's own north, east and depth. */
function tipped(tilt: number, roll: number): (x: number, y: number, z: number, own: number[]) => void {
  const ct = Math.cos(tilt), st = Math.sin(tilt), cr = Math.cos(roll), sr = Math.sin(roll);
  return (x, y, z, own) => {
    const rx = x * cr - y * sr, ry = -x * sr - y * cr;
    own[0] = rx;
    own[1] = ry * ct + z * st;
    own[2] = -ry * st + z * ct;
  };
}

/** Bright streaks fanning out from a young crater at (cx, cy). */
function rays(x: number, y: number, cx: number, cy: number, angles: readonly number[], width: number, reach: number): number {
  const dx = x - cx, dy = y - cy, far = Math.hypot(dx, dy);
  if (far < 0.02 || far > reach) return 0;
  const a = Math.atan2(dy, dx);
  let sum = 0;
  for (let k = 0; k < angles.length; k++) {
    let off = a - angles[k];
    if (off > Math.PI) off -= TAU; else if (off < -Math.PI) off += TAU;
    // No two rays the same: each has its own strength and its own length.
    const own = grid(k, Math.round(cx * 97), Math.round(cy * 89), 7);
    sum += Math.exp(-sq(off / (width * (0.6 + own * 0.8)))) * (0.35 + own * 0.65) * ease(reach * (0.45 + own * 0.55), 0, far);
  }
  return Math.min(1, sum);
}

/* ───────────── The ten of them ───────────── */

function sun(ctx: Ctx, R: number) {
  const corona = ctx.createRadialGradient(0, 0, R * 0.9, 0, 0, R * 2.7);
  corona.addColorStop(0, "rgba(255, 200, 96, 0.62)");
  corona.addColorStop(0.22, "rgba(255, 172, 66, 0.28)");
  corona.addColorStop(0.6, "rgba(255, 150, 54, 0.08)");
  corona.addColorStop(1, "rgba(255, 150, 54, 0)");
  ctx.fillStyle = corona;
  ctx.beginPath();
  ctx.arc(0, 0, R * 2.7, 0, TAU);
  ctx.fill();
  // Streamers, the long soft points of the corona you see in an eclipse.
  const roll = dice(11);
  for (let k = 0; k < 14; k++) {
    const a = (k / 14) * TAU + (roll() - 0.5) * 0.3;
    const len = R * (1.55 + roll() * 0.95);
    const wide = R * (0.16 + roll() * 0.12);
    ctx.save();
    ctx.rotate(a);
    const ray = ctx.createLinearGradient(R * 0.9, 0, len, 0);
    ray.addColorStop(0, "rgba(255, 222, 140, 0.4)");
    ray.addColorStop(1, "rgba(255, 190, 90, 0)");
    ctx.fillStyle = ray;
    ctx.beginPath();
    ctx.moveTo(R * 0.9, -wide);
    ctx.lineTo(len, 0);
    ctx.lineTo(R * 0.9, wide);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  const face = ctx.createRadialGradient(-R * 0.15, -R * 0.15, 0, 0, 0, R);
  face.addColorStop(0, "#fffdf0");
  face.addColorStop(0.4, "#ffe88c");
  face.addColorStop(0.8, "#ffc043");
  face.addColorStop(1, "#f7931e");
  onDisc(ctx, R, face, () => {
    // Sunspots: a dark heart in a soft brown surround.
    for (const [x, y, r] of [[0.34, 0.22, 0.13], [-0.42, -0.3, 0.09], [0.44, 0.3, 0.06]] as const) {
      const spot = ctx.createRadialGradient(x * R, y * R, 0, x * R, y * R, r * R);
      spot.addColorStop(0, "rgba(96, 44, 8, 0.85)");
      spot.addColorStop(0.35, "rgba(150, 76, 16, 0.55)");
      spot.addColorStop(1, "rgba(200, 110, 26, 0)");
      ctx.fillStyle = spot;
      ctx.beginPath();
      ctx.arc(x * R, y * R, r * R, 0, TAU);
      ctx.fill();
    }
  });
}

/* The Moon as it faces us, north up. Each sea: where it is on the disc and how far it spreads. */
const SEAS: readonly (readonly [number, number, number, number])[] = [
  [-0.3, -0.42, 0.3, 0.28],      // Sea of Showers, the big round one
  [-0.66, -0.2, 0.2, 0.3],       // Ocean of Storms, down the western edge
  [-0.6, 0.1, 0.2, 0.2],
  [-0.4, 0.12, 0.15, 0.13],      // Sea of Islands
  [-0.52, 0.38, 0.105, 0.1],     // Sea of Moisture
  [-0.2, 0.36, 0.19, 0.14],      // Sea of Clouds
  [0.22, -0.4, 0.19, 0.18],      // Sea of Serenity
  [0.42, -0.13, 0.22, 0.17],     // Sea of Tranquillity
  [0.64, 0.07, 0.12, 0.17],      // Sea of Fertility
  [0.47, 0.25, 0.09, 0.085],     // Sea of Nectar
  [0.77, -0.27, 0.085, 0.11],    // Sea of Crises, on its own near the eastern edge
  [-0.08, -0.8, 0.42, 0.05],     // Sea of Cold, the thin one across the north
  [0.04, -0.16, 0.075, 0.07],    // Sea of Vapours
];
const TYCHO_RAYS = [-2.95, -2.5, -2.05, -1.7, -1.42, -1.1, -0.72, -0.35, 0.5, 2.4] as const;

export const moonSurface: Surface = (x, y, z, rgb) => {
  // The seas' shores wander, so no sea is an oval.
  const px = x + (rough(x * 3 + 11, y * 3, z * 3, 4, 21) - 0.5) * 0.2;
  const py = y + (rough(x * 3, y * 3 + 17, z * 3, 4, 22) - 0.5) * 0.2;
  const shore = (rough(x * 13, y * 13, z * 13, 2, 26) - 0.5) * 0.5;
  // Seas that overlap run together; the rest keep their own ragged shores.
  let sea = 0;
  for (const [cx, cy, rx, ry] of SEAS) {
    const d = sq((px - cx) / rx) + sq((py - cy) / ry) + shore;
    if (d < 1.5) sea += ease(1.4, 0.7, d);
  }
  sea = unit(sea);
  const grain = rough(x * 8, y * 8, z * 8, 3, 23) - 0.5;
  const patch = rough(x * 4 + 5, y * 4, z * 4, 3, 25) - 0.5;
  const pits = Math.max(0, field(x * 24, y * 24, z * 24, 24) - 0.68);
  // Tycho in the south with its rays, then Copernicus, Kepler and Aristarchus: the bright points you can find by eye.
  const ray = rays(x, y, -0.12, 0.7, TYCHO_RAYS, 0.05, 1.35);
  let shine = ray * 20 + Math.exp(-sq(Math.hypot(x + 0.12, y - 0.7) / 0.05)) * 40;
  const cop = Math.hypot(x + 0.33, y + 0.12);
  shine += Math.exp(-sq(cop / 0.1)) * 22 + Math.exp(-sq(cop / 0.03)) * 26;
  shine += Math.exp(-sq(Math.hypot(x + 0.6, y + 0.1) / 0.045)) * 24;
  shine += Math.exp(-sq(Math.hypot(x + 0.68, y + 0.37) / 0.035)) * 44;
  sea *= 1 - ray * 0.35;
  const land = 212 + grain * 30 - pits * 120;
  const mare = 122 + grain * 22 + patch * 46;
  const v = mix(land, mare, sea) + shine;
  rgb[0] = v; rgb[1] = v * 0.992; rgb[2] = v * (0.965 + 0.05 * sea);
};


/* Mercury has no seas: it is brown-grey and pocked all over, with a few young craters that splash bright rays. */
const POCKS: readonly (readonly [number, number, number, number])[] = (() => {
  const roll = dice(77);
  const list: [number, number, number, number][] = [];
  for (let k = 0; k < 26; k++) {
    const a = roll() * TAU, far = Math.sqrt(roll()) * 0.94;
    const x = Math.cos(a) * far, y = Math.sin(a) * far;
    list.push([x, y, Math.sqrt(1 - x * x - y * y), 0.05 + roll() * roll() * 0.15]);
  }
  return list;
})();
const SPLASHES: readonly (readonly [number, number, readonly number[]])[] = [
  [0.36, -0.3, [-2.9, -2.1, -1.3, -0.5, 0.4, 1.2, 2.2]],
  [-0.42, 0.26, [-2.6, -1.7, -0.9, 0.1, 0.9, 1.8, 2.7]],
  [0.12, 0.58, [-3, -2.2, -1.5, -0.6, 0.3, 1.4, 2.4]],
];

const mercurySurface: Surface = (x, y, z, rgb) => {
  const tone = rough(x * 2.4 + 3, y * 2.4, z * 2.4, 4, 51) - 0.5;
  const grain = rough(x * 11, y * 11, z * 11, 2, 52) - 0.5;
  let v = 124 + tone * 110 + grain * 24;
  for (const [cx, cy, cz, r] of POCKS) {
    const dx = x - cx, dy = y - cy, dz = z - cz;
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz) / r;
    if (d > 1.3) continue;
    // Light comes from the upper left: the wall nearest it is in shadow, the far wall catches it.
    const toward = d > 0.01 ? (dx * -0.67 + dy * -0.74) / (d * r) : 0;
    v += -16 * ease(0.95, 0.5, d) - toward * 34 * Math.exp(-sq((d - 0.78) / 0.2)) + 9 * Math.exp(-sq((d - 1.02) / 0.12));
  }
  for (const [cx, cy, angles] of SPLASHES) {
    v += rays(x, y, cx, cy, angles, 0.075, 0.46) * 52 + Math.exp(-sq(Math.hypot(x - cx, y - cy) / 0.035)) * 70;
  }
  rgb[0] = v * 1.05; rgb[1] = v * 0.955; rgb[2] = v * 0.85;
};


/* Venus: cream cloud from pole to pole, swept back into a sideways V by the wind. */
const venusTurn = tipped(0.05, -0.18);
const venusOwn = [0, 0, 0];

const venusSurface: Surface = (x, y, z, rgb) => {
  venusTurn(x, y, z, venusOwn);
  const [px, py, pz] = venusOwn;
  const lat = Math.asin(unit(py * 0.5 + 0.5) * 2 - 1) * DEG, lon = Math.atan2(px, pz) * DEG;
  const drift = rough(px * 1.8 + 2, py * 1.8, pz * 1.8, 3, 71) - 0.5;
  const wind = rough(px * 2 + 6, py * 8, pz * 2, 3, 72) - 0.5;
  // Bands that trail off toward both poles as they go round: the V.
  const sweep = Math.sin((lon + Math.abs(lat) * 1.25 + drift * 90) * (TAU / 78));
  const calm = ease(48, 78, Math.abs(lat));
  const v = unit(0.56 + sweep * 0.34 * (1 - calm) + wind * 0.5 + calm * 0.22);
  rgb[0] = mix(222, 255, v); rgb[1] = mix(190, 249, v); rgb[2] = mix(124, 226, v);
};


/* Mars tipped a little toward us, so the north ice cap shows as a cap and not a stripe. */
const marsTurn = tipped(0.32, -0.12);
const marsOwn = [0, 0, 0];

const marsSurface: Surface = (x, y, z, rgb) => {
  marsTurn(x, y, z, marsOwn);
  const [px, py, pz] = marsOwn;
  const lat = Math.asin(unit(py * 0.5 + 0.5) * 2 - 1) * DEG, lon = Math.atan2(px, pz) * DEG;
  const drift = rough(px * 2.2 + 5, py * 2.2, pz * 2.2, 4, 31) - 0.5;
  const fine = rough(px * 7, py * 7, pz * 7, 3, 32) - 0.5;
  // The dark lands: a broken belt south of the equator, the wedge of Syrtis Major pushing north from it, Acidalia in the north.
  const belt = Math.exp(-sq((lat + 20 + drift * 40) / 13)) * (0.72 + 0.6 * Math.sin(lon * 0.045 + 0.8 + drift * 5));
  const wedge = lat > -30 && lat < 32
    ? Math.exp(-sq((lon - 12 - drift * 24) / Math.max(4, 13 - (lat + 30) * 0.15))) * ease(32, 14, lat)
    : 0;
  const north = Math.exp(-(sq((lat - 46) / 15) + sq((lon + 52 + drift * 30) / 24))) * 0.95;
  let dark = ease(0.3, 0.78, Math.max(belt, wedge, north) + fine * 0.8);
  // Hellas, the pale basin in the south.
  const basin = Math.exp(-(sq((lat + 47) / 11) + sq((lon - 34) / 15)));
  dark *= 1 - basin;
  const pale = unit(0.5 + drift * 2.2 + basin * 0.6);
  let r = mix(204, 232, pale), g = mix(114, 156, pale), b = mix(64, 104, pale);
  r = mix(r, 112, dark * 0.9); g = mix(g, 60, dark * 0.9); b = mix(b, 46, dark * 0.9);
  const ice = ease(69, 76, lat + drift * 14 + fine * 6);
  r = mix(r, 252, ice); g = mix(g, 250, ice); b = mix(b, 247, ice);
  // Thin air: the edge of the disc is a little paler.
  const haze = Math.pow(1 - z, 3) * 0.3;
  rgb[0] = mix(r, 244, haze); rgb[1] = mix(g, 196, haze); rgb[2] = mix(b, 160, haze);
};


/* Jupiter: belts and zones from pole to pole. Each entry is where a band ends (as the sine of its latitude) and its colour. */
const jupiterTurn = tipped(0.07, -0.1);
const jupiterOwn = [0, 0, 0];
const BELTS: readonly (readonly [number, number, number, number])[] = [
  [-0.76, 158, 140, 122],   // the grey south
  [-0.6, 194, 152, 114],    // South Temperate Belt
  [-0.4, 236, 221, 190],
  [-0.12, 172, 108, 64],    // South Equatorial Belt
  [0.2, 246, 236, 212],     // the bright Equatorial Zone
  [0.5, 164, 100, 58],      // North Equatorial Belt
  [0.74, 236, 223, 196],
  [2, 156, 138, 120],       // the grey north
];

const jupiterSurface: Surface = (x, y, z, rgb) => {
  jupiterTurn(x, y, z, jupiterOwn);
  const [px, py, pz] = jupiterOwn;
  const lon = Math.atan2(px, pz) * DEG;
  // The edges of the belts ripple, and streaks run along inside them.
  const ripple = rough(px * 3.2 + 4, py * 3.2, pz * 3.2, 3, 81) - 0.5;
  const streak = rough(px * 2.2 + 8, py * 16, pz * 2.2, 3, 82) - 0.5;
  const s = py + ripple * 0.05;
  let r = BELTS[0][1], g = BELTS[0][2], b = BELTS[0][3];
  for (let k = 0; k < BELTS.length - 1; k++) {
    const t = ease(BELTS[k][0] - 0.025, BELTS[k][0] + 0.025, s);
    if (t <= 0) break;
    r = mix(r, BELTS[k + 1][1], t); g = mix(g, BELTS[k + 1][2], t); b = mix(b, BELTS[k + 1][3], t);
  }
  const tone = 1 + streak * 0.34;
  r *= tone; g *= tone; b *= tone;
  // The Great Red Spot on the southern edge of its belt, in a pale collar.
  const oval = sq((py + 0.34) / 0.14) + sq((lon - 18) / 17);
  const collar = ease(2.1, 1.3, oval) * 0.85;
  r = mix(r, 244, collar); g = mix(g, 228, collar); b = mix(b, 196, collar);
  const red = ease(1.15, 0.7, oval);
  const core = ease(0.6, 0, oval);
  r = mix(r, mix(196, 226, core), red); g = mix(g, mix(64, 108, core), red); b = mix(b, mix(42, 74, core), red);
  const depth = 0.72 + 0.28 * Math.pow(z, 0.6);
  rgb[0] = r * depth; rgb[1] = g * depth; rgb[2] = b * depth;
};


function saturn(ctx: Ctx, R: number) {
  const flat = 0.34;
  const rings = () => {
    ringBand(ctx, R, 1.26, 1.5, flat, "#a8976f", 0.55);
    ringBand(ctx, R, 1.5, 1.93, flat, "#f3e4b8", 0.96);
    ringBand(ctx, R, 2.02, 2.32, flat, "#d8c492", 0.9);
  };
  ringed(ctx, R, -0.3, rings, () => {
    onDisc(ctx, R, "#e8d39c", () => {
      ctx.rotate(-0.3);
      band(ctx, R, -1.1, -0.7, "#bfa672");
      band(ctx, R, -0.7, -0.38, "#eedcab");
      band(ctx, R, -0.38, -0.12, "#d3b87e");
      band(ctx, R, -0.12, 0.24, "#f3e3b6");
      band(ctx, R, 0.24, 0.56, "#d8bf88");
      band(ctx, R, 0.56, 1.1, "#bda470");
      // The rings' shadow, a dark line across the ball just above where they cross it.
      ctx.globalAlpha = 0.4;
      ctx.strokeStyle = "#3a2f1a";
      ctx.lineWidth = R * 0.09;
      ctx.beginPath();
      ctx.ellipse(0, -R * 0.1, R * 1.5, R * 1.5 * flat, 0, 0.12 * Math.PI, 0.88 * Math.PI);
      ctx.stroke();
      ctx.globalAlpha = 1;
    });
    shade(ctx, R);
  });
}

function uranus(ctx: Ctx, R: number) {
  const rings = () => {
    ctx.strokeStyle = "#e3f7f8";
    ctx.lineWidth = Math.max(1, R * 0.07);
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.ellipse(0, 0, R * 1.62, R * 0.46, 0, 0, TAU);
    ctx.stroke();
    ctx.lineWidth = Math.max(0.6, R * 0.035);
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.ellipse(0, 0, R * 1.4, R * 0.4, 0, 0, TAU);
    ctx.stroke();
    ctx.globalAlpha = 1;
  };
  // Uranus lies on its side, so its rings stand nearly upright.
  ringed(ctx, R, -1.2, rings, () => {
    const base = ctx.createRadialGradient(-R * 0.2, -R * 0.25, 0, 0, 0, R);
    base.addColorStop(0, "#dbf7f4");
    base.addColorStop(0.6, "#a6e2e4");
    base.addColorStop(1, "#73c3ce");
    onDisc(ctx, R, base, () => {
      blob(ctx, R, -0.45, -0.1, 0.5, 0.7, "#e6fbf8", 0.3);
    });
    shade(ctx, R, 0.8);
  });
}

/* Neptune as Voyager saw it: deep blue, the Great Dark Spot, and thin bright cloud drawn out along the winds. */
const neptuneTurn = tipped(-0.26, -0.3);
const neptuneOwn = [0, 0, 0];
/** Each wisp of cloud: latitude, longitude of its middle, half its length, its thickness (all degrees). */
const WISPS: readonly (readonly [number, number, number, number])[] = [
  [-32, -14, 30, 3.6], [-47, 28, 12, 3.2], [26, -22, 28, 2.8], [8, 40, 14, 2.4],
];

const neptuneSurface: Surface = (x, y, z, rgb) => {
  neptuneTurn(x, y, z, neptuneOwn);
  const [px, py, pz] = neptuneOwn;
  const lat = Math.asin(unit(py * 0.5 + 0.5) * 2 - 1) * DEG, lon = Math.atan2(px, pz) * DEG;
  // Weather stretched out along the lines of latitude.
  const wind = rough(px * 1.6 + 9, py * 9, pz * 1.6, 3, 41) - 0.5;
  let v = 0.52 + 0.2 * Math.sin(lat * 0.07 + 0.5) + wind * 0.5;
  v -= Math.exp(-sq((lat + 64) / 11)) * 0.22;
  let r = mix(30, 84, v), g = mix(62, 142, v), b = mix(178, 250, v);
  const spot = ease(0.2, 0.7, Math.exp(-Math.pow(sq((lat + 21) / 9.5) + sq((lon + 14) / 19), 1.4))) * 0.9;
  r = mix(r, 18, spot); g = mix(g, 36, spot); b = mix(b, 124, spot);
  let cloud = 0;
  for (const [at, mid, half, thick] of WISPS) {
    const t = (lon - mid) / half;
    if (t <= -1.4 || t >= 1.4) continue;
    // Thickest in the middle, thinning to nothing at both ends, and broken up by the wind.
    cloud = Math.max(cloud, Math.exp(-sq((lat - at - t * t * 2.5) / thick)) * Math.exp(-2.2 * t * t * t * t));
  }
  cloud = unit(cloud * (0.86 + wind * 1.6));
  r = mix(r, 244, cloud); g = mix(g, 248, cloud); b = mix(b, 255, cloud);
  // Deep air: it darkens toward the edge all the way round.
  const depth = 0.6 + 0.4 * Math.pow(z, 0.55);
  rgb[0] = r * depth; rgb[1] = g * depth; rgb[2] = b * depth;
};


/* Pluto as New Horizons photographed it in 2015. The pale heart is real (Tombaugh Regio, about a thousand miles
 * across), but it is a soft, lopsided patch of ice: the left lobe smooth and bright, the right one thin and patchy. */
const plutoSurface: Surface = (x, y, z, rgb) => {
  const wx = rough(x * 3 + 4, y * 3, z * 3, 3, 61) - 0.5, wy = rough(x * 3, y * 3 + 8, z * 3, 3, 62) - 0.5;
  const fine = rough(x * 9, y * 9, z * 9, 3, 63) - 0.5;
  const qx = x + wx * 0.24, qy = y + wy * 0.24;
  // Tan all over, paler and yellower toward the north.
  const north = ease(0.15, -0.8, qy);
  let r = mix(194, 224, north) + fine * 30, g = mix(158, 198, north) + fine * 28, b = mix(124, 162, north) + fine * 24;
  // The dark red-brown country along the equator, left of the heart, and smaller dark patches round to the right.
  const dx = qx + 0.5, dy = qy - 0.38;
  const whale = ease(1.25, 0.55, sq((dx * 0.94 + dy * 0.34) / 0.52) + sq((-dx * 0.34 + dy * 0.94) / 0.2));
  const patches = Math.max(
    ease(1.2, 0.5, sq((qx - 0.62) / 0.2) + sq((qy - 0.64) / 0.17)) * 0.75,
    ease(1.2, 0.5, sq((qx - 0.88) / 0.14) + sq((qy - 0.22) / 0.16)) * 0.6,
  );
  const dark = Math.max(whale, patches) * (0.82 + fine * 0.9);
  r = mix(r, 84, dark); g = mix(g, 54, dark); b = mix(b, 42, dark);
  // The heart, lying a little askew, its edge wandering.
  const ux = (x + wx * 0.12 - 0.15) / 0.42, uy = -(y + wy * 0.12 - 0.2) / 0.42;
  const hx = ux * 0.985 + uy * 0.17, hy = -ux * 0.17 + uy * 0.985;
  const edge = hx * hx + hy * hy - 1 - hy * Math.cbrt(hx * hx);
  let heart = ease(0.1, -0.2, edge);
  heart *= hx > 0 ? 1 - 0.5 * ease(0, 0.85, hx) + fine * 1.1 : 1;
  heart = unit(heart) * 0.97;
  rgb[0] = mix(r, 247, heart); rgb[1] = mix(g, 239, heart); rgb[2] = mix(b, 224, heart);
};


/** Drawn with strokes and fills: quick enough to paint the moment they are needed. */
const DRAWN: Partial<Record<Planet, (ctx: Ctx, R: number) => void>> = { sun, saturn, uranus };

/** Worked out point by point: the surface, and how deep the night lies on its far side. */
const GLOBES: Partial<Record<Planet, { surface: Surface; depth: number }>> = {
  moon: { surface: moonSurface, depth: 0.6 },
  mercury: { surface: mercurySurface, depth: 1 },
  venus: { surface: venusSurface, depth: 0.85 },
  mars: { surface: marsSurface, depth: 1 },
  jupiter: { surface: jupiterSurface, depth: 0.9 },
  neptune: { surface: neptuneSurface, depth: 0.85 },
  pluto: { surface: plutoSurface, depth: 1 },
};
