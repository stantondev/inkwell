/**
 * The Sun, Moon and planets as small paintings, so each one can be told from
 * the others without reading its label.
 *
 * Each body is painted once per size onto its own little canvas and the sky
 * stamps that picture every frame, which costs one drawImage instead of the
 * gradients a painted ball needs. Where there is no canvas to paint on (tests,
 * the server) `planetSprite` answers null and the sky falls back to a plain ball.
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

/** The picture of a body for a radius of `pixels` canvas pixels, or null where nothing can be painted. */
export function planetSprite(key: Planet, pixels: number): Sprite | null {
  const size = SIZES.find((s) => s >= pixels * 0.85) ?? SIZES[SIZES.length - 1];
  const id = `${key}:${size}`;
  const made = sprites.get(id);
  if (made !== undefined) return made;
  const reach = REACH[key];
  const side = Math.ceil(size * reach * 2);
  const sheet = blank(side);
  let sprite: Sprite | null = null;
  if (sheet) {
    sheet.ctx.translate(side / 2, side / 2);
    PAINT[key](sheet.ctx, size);
    sprite = { image: sheet.canvas, reach };
  }
  sprites.set(id, sprite);
  return sprite;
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

/** A crater lit from the upper left: dark floor, shadow under the near wall, light on the far one. */
function crater(ctx: Ctx, R: number, x: number, y: number, r: number, floor: string, light: string) {
  blob(ctx, R, x, y, r, r, floor, 0.55);
  ctx.lineWidth = Math.max(0.6, r * R * 0.34);
  ctx.globalAlpha = 0.75;
  ctx.strokeStyle = light;
  ctx.beginPath();
  ctx.arc(x * R, y * R, r * R, -0.25 * Math.PI, 0.75 * Math.PI);
  ctx.stroke();
  ctx.globalAlpha = 0.5;
  ctx.strokeStyle = "#1a1c28";
  ctx.beginPath();
  ctx.arc(x * R, y * R, r * R, 0.75 * Math.PI, 1.75 * Math.PI);
  ctx.stroke();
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
    blob(ctx, R, 0.34, 0.22, 0.09, 0.07, "#c9701a", 0.55);
    blob(ctx, R, -0.42, -0.3, 0.06, 0.05, "#c9701a", 0.45);
  });
}

function moon(ctx: Ctx, R: number) {
  onDisc(ctx, R, "#d9dce4", () => {
    const sea = "#7f8594";
    blob(ctx, R, -0.3, -0.38, 0.3, 0.28, sea, 0.82);      // Sea of Showers
    blob(ctx, R, 0.14, -0.36, 0.2, 0.19, sea, 0.8);       // Sea of Serenity
    blob(ctx, R, 0.36, -0.12, 0.24, 0.2, sea, 0.82);      // Sea of Tranquillity
    blob(ctx, R, -0.56, 0, 0.25, 0.42, sea, 0.72);        // Ocean of Storms
    blob(ctx, R, -0.28, 0.33, 0.2, 0.17, sea, 0.7);       // Sea of Clouds
    blob(ctx, R, 0.56, 0.1, 0.13, 0.15, sea, 0.75);       // Sea of Fertility
    blob(ctx, R, 0.66, -0.36, 0.1, 0.09, sea, 0.8);       // Sea of Crises
    // Tycho and its rays, and Copernicus: the two bright craters you can see by eye.
    ctx.strokeStyle = "#f6f7fb";
    ctx.lineWidth = Math.max(0.5, R * 0.03);
    ctx.globalAlpha = 0.32;
    for (const a of [-2.5, -1.9, -1.2, -0.5, 0.3, 2.8]) {
      ctx.beginPath();
      ctx.moveTo(0.08 * R, 0.64 * R);
      ctx.lineTo((0.08 + Math.cos(a) * 0.55) * R, (0.64 + Math.sin(a) * 0.55) * R);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    blob(ctx, R, 0.08, 0.64, 0.085, 0.085, "#fbfcff", 0.95);
    blob(ctx, R, -0.36, -0.02, 0.06, 0.06, "#f3f5fa", 0.9);
    crater(ctx, R, 0.42, 0.46, 0.1, "#8b909d", "#f4f5f9");
    crater(ctx, R, -0.08, 0.5, 0.07, "#8b909d", "#f4f5f9");
    crater(ctx, R, 0.28, 0.74, 0.07, "#8b909d", "#f4f5f9");
    crater(ctx, R, -0.5, 0.56, 0.07, "#8b909d", "#f4f5f9");
  });
  shade(ctx, R, 0.7);
}

function mercury(ctx: Ctx, R: number) {
  onDisc(ctx, R, "#948b84", () => {
    const roll = dice(5);
    for (let k = 0; k < 9; k++) {
      blob(ctx, R, roll() * 1.6 - 0.8, roll() * 1.6 - 0.8, 0.2 + roll() * 0.2, 0.16 + roll() * 0.16,
        k % 2 ? "#b3aaa1" : "#6f6862", 0.4);
    }
    for (const [x, y, r] of [[-0.3, -0.25, 0.2], [0.35, -0.38, 0.13], [0.3, 0.2, 0.24], [-0.42, 0.4, 0.15],
      [0, 0.62, 0.12], [-0.68, 0, 0.1], [0.66, -0.05, 0.1], [0.02, -0.66, 0.1]] as const) {
      crater(ctx, R, x, y, r, "#57514c", "#d2cac1");
    }
    blob(ctx, R, 0.3, 0.2, 0.07, 0.07, "#e8e2da", 0.85);
  });
  shade(ctx, R);
}

function venus(ctx: Ctx, R: number) {
  const base = ctx.createRadialGradient(-R * 0.2, -R * 0.2, 0, 0, 0, R);
  base.addColorStop(0, "#fff6dc");
  base.addColorStop(0.7, "#f3dfae");
  base.addColorStop(1, "#dfc184");
  onDisc(ctx, R, base, () => {
    // Cloud bands swept back into a sideways V, the shape Venus shows from space.
    ctx.lineCap = "round";
    const swirls: [number, number, string, number][] = [
      [-0.85, 0.2, "#d6b06c", 0.6], [-0.45, 0.17, "#fffaea", 0.7], [-0.05, 0.2, "#d2aa64", 0.55],
      [0.38, 0.16, "#fff8e2", 0.65], [0.8, 0.18, "#d6b06c", 0.5],
    ];
    for (const [apex, wide, color, alpha] of swirls) {
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = color;
      ctx.lineWidth = wide * R;
      ctx.beginPath();
      ctx.moveTo((apex + 1.5) * R, -1.05 * R);
      ctx.quadraticCurveTo((apex - 0.55) * R, 0, (apex + 1.5) * R, 1.05 * R);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  });
  shade(ctx, R, 0.85);
}

function mars(ctx: Ctx, R: number) {
  onDisc(ctx, R, "#c4552f", () => {
    blob(ctx, R, 0.32, -0.22, 0.44, 0.36, "#e39a5e", 0.5);
    blob(ctx, R, -0.45, 0.2, 0.32, 0.3, "#dd8a52", 0.45);
    const dark = "#6a2718";
    blob(ctx, R, 0.12, 0.02, 0.15, 0.34, dark, 0.7, 0.25);      // Syrtis Major
    blob(ctx, R, -0.28, -0.46, 0.26, 0.13, dark, 0.6, -0.2);    // Acidalia
    blob(ctx, R, -0.12, 0.5, 0.56, 0.13, dark, 0.6, -0.12);     // the dark southern lands
    blob(ctx, R, 0.55, 0.32, 0.2, 0.1, dark, 0.5, 0.4);
    // The ice cap, big enough to see from across the room.
    blob(ctx, R, 0.02, -0.95, 0.5, 0.24, "#fdfaf5", 1);
    blob(ctx, R, 0.05, 0.99, 0.28, 0.09, "#f6efe6", 0.9);
  });
  shade(ctx, R);
}

function jupiter(ctx: Ctx, R: number) {
  onDisc(ctx, R, "#eadcbe", () => {
    ctx.rotate(-0.1);
    band(ctx, R, -1.1, -0.74, "#9c8a78");
    band(ctx, R, -0.74, -0.5, "#ecdfc3");
    band(ctx, R, -0.5, -0.2, "#a3643a");
    band(ctx, R, -0.2, 0.12, "#f5ebd3");
    band(ctx, R, 0.12, 0.4, "#ad6e42");
    band(ctx, R, 0.4, 0.6, "#ecdcbc");
    band(ctx, R, 0.6, 0.76, "#c09670");
    band(ctx, R, 0.76, 1.1, "#9f8c7a");
    // Streaks inside the belts and zones, so they read as weather and not paint.
    band(ctx, R, -0.4, -0.34, "#7d4a2a", 0.5);
    band(ctx, R, -0.08, -0.04, "#d9c39c", 0.6);
    band(ctx, R, 0.2, 0.25, "#8a5330", 0.5);
    band(ctx, R, 0.47, 0.5, "#d4bd95", 0.6);
    // The Great Red Spot, on the southern belt.
    blob(ctx, R, 0.3, 0.32, 0.3, 0.19, "#f3e3c2", 0.95);
    blob(ctx, R, 0.3, 0.32, 0.24, 0.14, "#c5412a", 1);
    blob(ctx, R, 0.27, 0.3, 0.12, 0.06, "#e06a4a", 0.7);
  });
  shade(ctx, R);
}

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

function neptune(ctx: Ctx, R: number) {
  const base = ctx.createRadialGradient(-R * 0.2, -R * 0.25, 0, 0, 0, R);
  base.addColorStop(0, "#5b8cff");
  base.addColorStop(0.6, "#3560e6");
  base.addColorStop(1, "#2143b8");
  onDisc(ctx, R, base, () => {
    ctx.rotate(-0.12);
    band(ctx, R, -0.62, -0.42, "#1c3aa8", 0.4);
    band(ctx, R, 0.42, 0.66, "#1c3aa8", 0.45);
    blob(ctx, R, 0.26, 0.1, 0.24, 0.14, "#132a86", 0.8);          // the Great Dark Spot
    blob(ctx, R, -0.18, -0.2, 0.42, 0.065, "#f4f8ff", 0.95);      // the pale streak of high cloud
    blob(ctx, R, 0.3, 0.3, 0.2, 0.045, "#eaf1ff", 0.9);
    blob(ctx, R, -0.4, 0.55, 0.16, 0.035, "#dfe9ff", 0.7);
  });
  shade(ctx, R, 0.9);
}

function pluto(ctx: Ctx, R: number) {
  onDisc(ctx, R, "#c8a47d", () => {
    blob(ctx, R, 0, -0.72, 0.7, 0.34, "#dfc49c", 0.7);
    blob(ctx, R, -0.55, 0.32, 0.52, 0.3, "#663f2b", 0.8, 0.35);   // the dark whale along the equator
    blob(ctx, R, 0.7, 0.55, 0.3, 0.2, "#7a5036", 0.6, -0.5);
    // The heart.
    ctx.save();
    ctx.translate(0.2 * R, 0.14 * R);
    ctx.rotate(-0.22);
    const s = 0.4 * R;
    ctx.fillStyle = "#fbf1e0";
    ctx.beginPath();
    ctx.moveTo(0, s * 0.95);
    ctx.bezierCurveTo(-s * 1.4, s * 0.05, -s * 0.8, -s * 1.05, 0, -s * 0.38);
    ctx.bezierCurveTo(s * 0.8, -s * 1.05, s * 1.4, s * 0.05, 0, s * 0.95);
    ctx.fill();
    ctx.restore();
  });
  shade(ctx, R);
}

const PAINT: Record<Planet, (ctx: Ctx, R: number) => void> = {
  sun, moon, mercury, venus, mars, jupiter, saturn, uranus, neptune, pluto,
};
