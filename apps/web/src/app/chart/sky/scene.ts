/**
 * The birth chart as a sky you can turn: drawn on a plain canvas with our own
 * perspective maths (no 3D library).
 *
 * The ground is the horizon at the moment of birth. The zodiac is a great ring
 * tilted through it, crossing the ground at the rising and setting points, so
 * whatever was above the horizon at birth hangs in the sky and whatever was
 * below it sits under the translucent ground. Each planet rides its own ring,
 * nearest the Earth first, which is what keeps crowded planets apart.
 *
 * The fourth dimension is time: give the scene another moment and it adds the
 * planets as they stand then, with beams where they touch the birth chart.
 */
import {
  PLANETS, SIGNS, aspectsOf, cuspsOf, elementOf, formatDegree, longitudeOf, norm360, signIndex,
  type Aspect, type Planet, type StoredChart,
} from "@/lib/astro/chart";
import { transitsAt, type Transit } from "@/lib/astro/deep";
import { GLYPH_SHAPES, type GlyphName } from "@/lib/astro/glyph-shapes";
import { partOfFortune } from "@/lib/astro/insight";
import { haloSprite, planetSprite, planetsWaiting } from "./planets";

export type BodyKey = Planet | "node" | "chiron" | "lilith" | "fortune";

export interface Camera {
  /** Turn around the vertical axis, radians. 0 looks from the south with the rising point on the left. */
  yaw: number;
  /** Height above the ground, radians. */
  pitch: number;
  dist: number;
  /** The point the camera looks at. The Earth, unless a film is moving in on something. */
  at?: [number, number, number];
}

export interface Frame {
  w: number;
  h: number;
  cam: Camera;
  /** Seconds, for twinkle and flowing light. Held still when motion is off. */
  clock: number;
  /** 0 → 1 as the scene assembles itself. */
  intro: number;
  selected: string | null;
  hover: string | null;
  /** Another moment to lay over the birth sky, in ms. Null shows the birth sky alone. */
  time: number | null;
  /** Time is racing: leave the Moon out, it only flickers. */
  fast: boolean;
  labels: boolean;
  /** For a picture other people will see: name a lit planet in larger type and leave its degree out. */
  plain?: boolean;
  /** For the film: name a lit planet with its sign and no numbers, "Moon in Virgo". */
  inSign?: boolean;
}

export interface Hit {
  key: BodyKey | "asc" | "mc";
  x: number;
  y: number;
  r: number;
}

type V3 = [number, number, number];

const RAD = Math.PI / 180;
const TILT = 54 * RAD;

const RING: Record<BodyKey, number> = {
  moon: 0.25, mercury: 0.33, venus: 0.41, sun: 0.5, mars: 0.59,
  jupiter: 0.69, saturn: 0.78, uranus: 0.86, neptune: 0.92, pluto: 0.98,
  node: 1.03, chiron: 1.03, lilith: 1.03, fortune: 1.03,
};
const SIZE: Record<BodyKey, number> = {
  sun: 0.056, moon: 0.04, mercury: 0.024, venus: 0.032, mars: 0.03,
  jupiter: 0.05, saturn: 0.042, uranus: 0.035, neptune: 0.035, pluto: 0.022,
  node: 0.014, chiron: 0.014, lilith: 0.014, fortune: 0.014,
};
export const BODY_COLOR: Record<BodyKey | "asc" | "mc", string> = {
  sun: "#ffcf5c", moon: "#e3e9f7", mercury: "#9fdccd", venus: "#f7a8c4", mars: "#ff6f5a",
  jupiter: "#f3ba82", saturn: "#dcc78f", uranus: "#7fe6ea", neptune: "#7aa2ff", pluto: "#b892ff",
  node: "#ffffff", chiron: "#cdd6a4", lilith: "#a99bc9", fortune: "#ffdc92", asc: "#ffffff", mc: "#ffffff",
};
const ELEMENT_COLOR = { fire: "#ff7d5c", earth: "#86c77f", air: "#ffd66b", water: "#62adff" } as const;
export const NATURE_COLOR = { blend: "#ffd98a", ease: "#5fd9c0", friction: "#ff6b6b", adjust: "#b9a0ff" } as const;

const Z_IN = 1.08;
const Z_OUT = 1.25;
const GROUND = 1.42;

const NAMES: Record<BodyKey | "asc" | "mc", string> = {
  sun: "Sun", moon: "Moon", mercury: "Mercury", venus: "Venus", mars: "Mars", jupiter: "Jupiter",
  saturn: "Saturn", uranus: "Uranus", neptune: "Neptune", pluto: "Pluto", node: "North Node",
  chiron: "Chiron", lilith: "Lilith", fortune: "Fortune", asc: "Rising", mc: "Midheaven",
};
const SIGN_NAMES = SIGNS.map((s) => s[0].toUpperCase() + s.slice(1));

function natureOf(type: Aspect["type"]): keyof typeof NATURE_COLOR {
  if (type === "conjunction") return "blend";
  if (type === "trine" || type === "sextile") return "ease";
  if (type === "quincunx") return "adjust";
  return "friction";
}

/** A small repeatable random source, so the stars are the same every visit. */
function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Star { v: V3; size: number; base: number; speed: number; phase: number; tint: string }

interface Body { key: BodyKey; lon: number; retro: boolean; pos: V3; index: number }

interface Item { depth: number; below: boolean; draw: () => void }

const paths = new Map<string, Path2D>();
function pathFor(d: string): Path2D {
  let p = paths.get(d);
  if (!p) { p = new Path2D(d); paths.set(d, p); }
  return p;
}

export function drawGlyph(
  ctx: CanvasRenderingContext2D, name: GlyphName, x: number, y: number, size: number, color: string, alpha = 1, weight = 1.7
) {
  ctx.save();
  ctx.translate(x - size / 2, y - size / 2);
  ctx.scale(size / 24, size / 24);
  ctx.globalAlpha *= alpha;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = weight;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const shape of GLYPH_SHAPES[name]) {
    if ("c" in shape) {
      ctx.beginPath();
      ctx.arc(shape.c[0], shape.c[1], shape.c[2], 0, Math.PI * 2);
      if (shape.fill) ctx.fill(); else ctx.stroke();
    } else if (shape.fill) ctx.fill(pathFor(shape.d));
    else ctx.stroke(pathFor(shape.d));
  }
  ctx.restore();
}

const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.pow(1 - t, 3));
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));

export class SkyScene {
  readonly chart: StoredChart;
  readonly hasHorizon: boolean;
  readonly bodies: Body[];
  private readonly base: number;
  private readonly tilt: number;
  private readonly aspects: Aspect[];
  private readonly cusps: number[] | null;
  private readonly stars: Star[];
  /** The contacts found on the last frame drawn with a time. */
  transits: Transit[] = [];

  // Set per frame.
  private ctx!: CanvasRenderingContext2D;
  private f!: Frame;
  private right: V3 = [1, 0, 0];
  private up: V3 = [0, 1, 0];
  private fwd: V3 = [0, 0, -1];
  private focal = 1;
  private px = 1;
  private grow = 1;
  private warmed = false;
  /** Some planets were drawn from a stand-in while their picture is still being painted: draw again soon. */
  pending = false;

  /** Where the centre of the view sits down the canvas (0 top, 1 bottom). */
  readonly horizonLine: number;

  /** What the spot in the middle is called: "you", or the place for a sample sky. */
  readonly here: string;

  constructor(chart: StoredChart, options: { horizonLine?: number; here?: string } = {}) {
    this.here = options.here ?? "you";
    this.chart = chart;
    this.horizonLine = options.horizonLine ?? 0.52;
    this.hasHorizon = chart.asc != null;
    this.base = chart.asc ?? 0;
    this.tilt = this.hasHorizon ? TILT : 0;
    this.cusps = cuspsOf(chart);
    this.aspects = aspectsOf(chart);

    const list: { key: BodyKey; lon: number; retro: boolean }[] = PLANETS.map((key) => ({
      key, lon: chart.points[key].lon, retro: chart.points[key].retro,
    }));
    for (const key of ["node", "chiron", "lilith"] as const) {
      const point = chart.points[key];
      if (point) list.push({ key, lon: point.lon, retro: false });
    }
    const fortune = partOfFortune(chart);
    if (fortune != null) list.push({ key: "fortune", lon: fortune, retro: false });
    this.bodies = list.map((b, index) => ({ ...b, index, pos: this.place(b.lon, RING[b.key]) }));

    const rand = seeded(20261229);
    const tints = ["#ffffff", "#ffffff", "#cfe0ff", "#ffe9c9", "#ffd7d0", "#d9d4ff"];
    this.stars = Array.from({ length: 520 }, () => {
      const u = rand() * 2 - 1;
      const t = rand() * Math.PI * 2;
      const s = Math.sqrt(1 - u * u);
      const mag = Math.pow(rand(), 3.2);
      return {
        v: [s * Math.cos(t) * 40, u * 40, s * Math.sin(t) * 40] as V3,
        size: 0.55 + mag * 1.9, base: 0.25 + mag * 0.75, speed: 0.6 + rand() * 2.2, phase: rand() * 6.28,
        tint: tints[Math.floor(rand() * tints.length)],
      };
    });
  }

  /** Where a zodiac longitude sits in the world, at a given distance from the Earth. */
  place(lon: number, r: number): V3 {
    const a = (lon - this.base + 180) * RAD;
    const x = r * Math.cos(a);
    const flat = r * Math.sin(a);
    return [x, flat * Math.sin(this.tilt), -flat * Math.cos(this.tilt)];
  }

  /** The camera turn that brings a body round to the front, a little off centre. */
  facing(key: string): number | null {
    const body = this.bodies.find((b) => b.key === key);
    const pos = body?.pos ?? (key === "asc" ? this.place(this.base, Z_IN) : key === "mc" && this.chart.mc != null ? this.place(this.chart.mc, Z_IN) : null);
    if (!pos) return null;
    return Math.atan2(pos[0], pos[2]) + 0.42;
  }

  private project(p: V3): { x: number; y: number; depth: number; scale: number } {
    const { cam } = this.f;
    const at = cam.at;
    const px = at ? p[0] - at[0] : p[0];
    const py = at ? p[1] - at[1] : p[1];
    const pz = at ? p[2] - at[2] : p[2];
    const xv = px * this.right[0] + py * this.right[1] + pz * this.right[2];
    const yv = px * this.up[0] + py * this.up[1] + pz * this.up[2];
    const depth = cam.dist + px * this.fwd[0] + py * this.fwd[1] + pz * this.fwd[2];
    const safe = Math.max(depth, 0.05);
    const scale = this.focal / safe;
    return { x: this.f.w / 2 + xv * scale, y: this.f.h * this.horizonLine - yv * scale, depth, scale };
  }


  /** Where a body is in the world, for a camera that wants to look at it. */
  positionOf(key: string): V3 | null {
    const body = this.bodies.find((b) => b.key === key);
    if (body) return body.pos;
    if (key === "asc") return this.place(this.base, Z_IN);
    if (key === "mc" && this.chart.mc != null) return this.place(this.chart.mc, Z_IN);
    return null;
  }

  draw(ctx: CanvasRenderingContext2D, frame: Frame): Hit[] {
    this.ctx = ctx;
    this.f = frame;
    const { w, h, cam } = frame;
    const sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw), sp = Math.sin(cam.pitch), cp = Math.cos(cam.pitch);
    this.right = [cy, 0, -sy];
    this.up = [-sy * sp, cp, -cy * sp];
    this.fwd = [-sy * cp, -sp, -cy * cp];
    this.focal = Math.min(w, h * 1.25) * 1.18;
    // How many canvas pixels one unit is here (2 on a sharp screen), so planets are stamped from a picture that is big enough.
    const matrix = ctx.getTransform?.();
    this.px = matrix && matrix.a > 0 ? Math.hypot(matrix.a, matrix.b) : 1;
    // On a phone the whole sky is small, so the planets are drawn up to a third larger there: big enough to tell apart.
    this.grow = clamp(190 / (this.focal / Math.max(cam.dist, 0.05)), 1, 1.35);
    if (!this.warmed) {
      // Ask for every planet's picture now, so they are painted before the planets appear.
      this.warmed = true;
      for (const key of PLANETS) planetSprite(key, SIZE[key] * (this.focal / Math.max(cam.dist, 0.05)) * this.grow * this.px);
    }

    this.background();
    this.starfield();

    const items: Item[] = [];
    const hits: Hit[] = [];
    const push = (at: V3, draw: () => void, bias = 0) => {
      items.push({ depth: this.project(at).depth + bias, below: this.hasHorizon && at[1] < -0.002, draw });
    };

    this.zodiac(push);
    this.orbits(push);
    this.houses(push);
    const groundExtras: (() => void)[] = [];
    this.natal(push, hits, groundExtras);
    this.beams(push);
    if (frame.time != null) this.moving(push, frame.time);
    else this.transits = [];

    items.sort((a, b) => b.depth - a.depth);
    for (const item of items) if (item.below) item.draw();
    if (this.hasHorizon) this.ground(groundExtras);
    for (const item of items) if (!item.below) item.draw();
    this.earth();
    this.pending = planetsWaiting();
    return hits;
  }

  /* ───────────── Backdrop ───────────── */

  private background() {
    const { ctx } = this;
    const { w, h, cam } = this.f;
    const g = ctx.createRadialGradient(w / 2, h * 0.6, 0, w / 2, h * 0.6, Math.max(w, h) * 0.85);
    g.addColorStop(0, "#1c2458");
    g.addColorStop(0.45, "#0d1232");
    g.addColorStop(1, "#04050d");
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Two drifts of colour far behind everything, sliding as you turn.
    const drift = (((cam.yaw / (Math.PI * 2)) % 1) + 1) % 1;
    const clouds: [number, number, number, string][] = [
      [((0.22 - drift * 1.6 + 3) % 1.4) - 0.2, 0.26, 0.55, "rgba(132, 88, 255, 0.16)"],
      [((0.9 - drift * 1.6 + 3) % 1.4) - 0.2, 0.42, 0.5, "rgba(48, 170, 190, 0.11)"],
      [((0.55 - drift * 1.6 + 3) % 1.4) - 0.2, 0.12, 0.42, "rgba(255, 120, 150, 0.07)"],
    ];
    ctx.globalCompositeOperation = "lighter";
    for (const [fx, fy, fr, color] of clouds) {
      const r = Math.max(w, h) * fr;
      const c = ctx.createRadialGradient(fx * w, fy * h, 0, fx * w, fy * h, r);
      c.addColorStop(0, color);
      c.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = c;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.globalCompositeOperation = "source-over";
  }

  private starfield() {
    const { ctx } = this;
    const { clock, w, h, intro } = this.f;
    const appear = ease(intro * 2.2);
    for (const star of this.stars) {
      const p = this.project(star.v);
      if (p.depth <= 1 || p.x < -4 || p.x > w + 4 || p.y < -4 || p.y > h + 4) continue;
      const twinkle = 0.72 + 0.28 * Math.sin(clock * star.speed + star.phase);
      ctx.globalAlpha = star.base * twinkle * appear;
      ctx.fillStyle = star.tint;
      if (star.size < 1.3) ctx.fillRect(p.x, p.y, star.size, star.size);
      else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, star.size * 0.62, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha *= 0.25;
        ctx.beginPath();
        ctx.arc(p.x, p.y, star.size * 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Now and then, a shooting star.
    const slot = Math.floor(clock / 9.5);
    const t = clock - slot * 9.5;
    if (t < 0.85 && clock > 3) {
      const r = seeded(slot + 7);
      const x0 = (0.1 + r() * 0.8) * w;
      const y0 = (0.04 + r() * 0.3) * h;
      const dir = r() < 0.5 ? -1 : 1;
      const len = 90 + r() * 120;
      const k = t / 0.85;
      const hx = x0 + dir * len * k * 1.6;
      const hy = y0 + len * k * 0.55;
      const tail = ctx.createLinearGradient(hx, hy, hx - dir * len * 0.7, hy - len * 0.24);
      tail.addColorStop(0, `rgba(255,255,255,${0.9 * (1 - k)})`);
      tail.addColorStop(1, "rgba(255,255,255,0)");
      ctx.globalAlpha = 1;
      ctx.strokeStyle = tail;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(hx, hy);
      ctx.lineTo(hx - dir * len * 0.7, hy - len * 0.24);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  /* ───────────── The zodiac ring ───────────── */

  private zodiac(push: (at: V3, draw: () => void, bias?: number) => void) {
    const { ctx } = this;
    const grown = ease(this.f.intro * 1.8);
    const step = 6;
    for (let i = 0; i < 360 / step; i++) {
      if (i / (360 / step) > grown) break;
      const lon0 = i * step;
      const lon1 = lon0 + step;
      const sign = Math.floor(lon0 / 30);
      const color = ELEMENT_COLOR[elementOf(sign)];
      const mid = this.place(lon0 + step / 2, (Z_IN + Z_OUT) / 2);
      push(mid, () => {
        const a = this.project(this.place(lon0, Z_IN));
        const b = this.project(this.place(lon1, Z_IN));
        const c = this.project(this.place(lon1, Z_OUT));
        const d = this.project(this.place(lon0, Z_OUT));
        ctx.beginPath();
        ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y);
        ctx.closePath();
        ctx.globalAlpha = sign % 2 ? 0.17 : 0.26;
        ctx.fillStyle = color;
        ctx.fill();
        ctx.globalAlpha = 0.55;
        ctx.strokeStyle = color;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
        ctx.moveTo(d.x, d.y); ctx.lineTo(c.x, c.y);
        if (lon0 % 30 === 0) { ctx.moveTo(a.x, a.y); ctx.lineTo(d.x, d.y); }
        ctx.stroke();
        ctx.globalAlpha = 1;
      }, 0.02);
    }
    for (let sign = 0; sign < 12; sign++) {
      if ((sign + 0.5) / 12 > grown) break;
      const at = this.place(sign * 30 + 15, (Z_IN + Z_OUT) / 2);
      push(at, () => {
        const p = this.project(at);
        const size = clamp(p.scale * 0.115, 10, 30);
        drawGlyph(ctx, SIGNS[sign], p.x, p.y, size, "#ffffff", 0.92, 1.9);
      });
    }
  }

  private orbits(push: (at: V3, draw: () => void, bias?: number) => void) {
    const { ctx } = this;
    const show = ease((this.f.intro - 0.1) * 2);
    if (show <= 0) return;
    for (const key of PLANETS) {
      const r = RING[key];
      // Two halves: the arc in the sky and the arc under the ground.
      for (const half of [0, 1]) {
        const from = this.base - 180 + half * 180;
        push(this.place(from + 90, r), () => {
          ctx.beginPath();
          for (let k = 0; k <= 36; k++) {
            const p = this.project(this.place(from + k * 5, r));
            if (k === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
          }
          const lit = this.f.selected === key || this.f.hover === key;
          ctx.globalAlpha = (lit ? 0.5 : 0.13) * show;
          ctx.strokeStyle = lit ? BODY_COLOR[key] : "#aab6ff";
          ctx.lineWidth = lit ? 1.3 : 0.8;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }, 0.05);
      }
    }
  }

  private houses(push: (at: V3, draw: () => void, bias?: number) => void) {
    const { cusps, ctx } = this;
    if (!cusps) return;
    const show = ease((this.f.intro - 0.25) * 2.2);
    if (show <= 0) return;
    const angleNames = ["RISING", "", "", "UNDERFOOT", "", "", "SETTING", "", "", "OVERHEAD", "", ""];
    cusps.forEach((cusp, i) => {
      const angular = i % 3 === 0;
      const mid = this.place(cusp, 0.6);
      push(mid, () => {
        const a = this.project(this.place(cusp, 0.13));
        const b = this.project(this.place(cusp, angular ? Z_OUT + 0.06 : Z_IN));
        ctx.globalAlpha = (angular ? 0.6 : 0.2) * show;
        ctx.strokeStyle = angular ? "#ffffff" : "#b9c2ff";
        ctx.lineWidth = angular ? 1.3 : 0.8;
        ctx.setLineDash(angular ? [] : [3, 5]);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
      }, 0.04);

      const next = cusps[(i + 1) % 12];
      const span = norm360(next - cusp);
      const label = this.place(cusp + span / 2, Z_OUT + 0.1);
      push(label, () => {
        const p = this.project(label);
        ctx.globalAlpha = 0.5 * show;
        ctx.fillStyle = "#c9d0ff";
        ctx.font = `600 ${clamp(p.scale * 0.05, 9, 13)}px ui-sans-serif, system-ui, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(i + 1), p.x, p.y);
        ctx.globalAlpha = 1;
      });
      if (angular && this.f.labels) {
        const at = this.place(cusp, Z_OUT + 0.2);
        push(at, () => {
          const p = this.project(at);
          ctx.globalAlpha = 0.78 * show;
          ctx.fillStyle = "#ffffff";
          ctx.font = `700 ${clamp(p.scale * 0.042, 9, 12)}px ui-sans-serif, system-ui, sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(angleNames[i], p.x, p.y);
          ctx.globalAlpha = 1;
        });
      }
    });
  }

  private ground(extras: (() => void)[]) {
    const { ctx } = this;
    const show = ease((this.f.intro - 0.05) * 2);
    ctx.beginPath();
    for (let k = 0; k <= 72; k++) {
      const a = k * 5 * RAD;
      const p = this.project([Math.cos(a) * GROUND, 0, Math.sin(a) * GROUND]);
      if (k === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
    }
    const c = this.project([0, 0, 0]);
    const edge = this.project([GROUND, 0, 0]);
    const reach = Math.max(40, Math.hypot(edge.x - c.x, edge.y - c.y) * 1.1, GROUND * c.scale);
    const g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, reach);
    g.addColorStop(0, "rgba(70, 92, 190, 0.34)");
    g.addColorStop(0.7, "rgba(24, 32, 84, 0.42)");
    g.addColorStop(1, "rgba(10, 14, 40, 0.5)");
    ctx.globalAlpha = show;
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = "rgba(170, 190, 255, 0.55)";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    // Faint rings on the ground, like a compass rose seen at a slant.
    ctx.strokeStyle = "rgba(170, 190, 255, 0.1)";
    ctx.lineWidth = 0.8;
    for (const r of [0.5, 1]) {
      ctx.beginPath();
      for (let k = 0; k <= 72; k++) {
        const a = k * 5 * RAD;
        const p = this.project([Math.cos(a) * r, 0, Math.sin(a) * r]);
        if (k === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    for (const extra of extras) extra();
  }

  private earth() {
    const { ctx } = this;
    const p = this.project([0, 0, 0]);
    const r = clamp(p.scale * 0.03, 3, 9);
    ctx.globalCompositeOperation = "lighter";
    const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 4.5);
    glow.addColorStop(0, "rgba(120, 190, 255, 0.55)");
    glow.addColorStop(1, "rgba(120, 190, 255, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = "source-over";
    const body = ctx.createRadialGradient(p.x - r * 0.4, p.y - r * 0.4, r * 0.1, p.x, p.y, r);
    body.addColorStop(0, "#e9fbff");
    body.addColorStop(0.5, "#58b6e8");
    body.addColorStop(1, "#1b4f9c");
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
    if (this.f.labels) {
      ctx.font = "600 10px ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillStyle = "rgba(220, 235, 255, 0.75)";
      ctx.fillText(this.here, p.x, p.y + r + 4);
    }
  }

  /* ───────────── The birth planets ───────────── */

  /** A planet as its own picture (see planets.ts), with its glow behind it. A plain ball where pictures can't be made. */
  private planet(key: Planet, x: number, y: number, r: number, alpha: number, glow = 1) {
    const { ctx } = this;
    const sprite = planetSprite(key, r * this.px);
    const halo = sprite && haloSprite(BODY_COLOR[key]);
    if (!sprite || !halo) return this.orb(x, y, r, BODY_COLOR[key], alpha, glow);
    const far = r * 4.2;
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = Math.min(1, 0.42 * alpha * glow);
    ctx.drawImage(halo, x - far, y - far, far * 2, far * 2);
    ctx.globalCompositeOperation = "source-over";
    const half = r * sprite.reach;
    ctx.globalAlpha = alpha;
    ctx.drawImage(sprite.image, x - half, y - half, half * 2, half * 2);
    ctx.globalAlpha = 1;
  }

  private orb(x: number, y: number, r: number, color: string, alpha: number, glow = 1) {
    const { ctx } = this;
    ctx.globalCompositeOperation = "lighter";
    const halo = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 4.2);
    halo.addColorStop(0, color);
    halo.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = 0.42 * alpha * glow;
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y, r * 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = "source-over";
    const body = ctx.createRadialGradient(x - r * 0.38, y - r * 0.42, r * 0.08, x, y, r);
    body.addColorStop(0, "#ffffff");
    body.addColorStop(0.32, color);
    body.addColorStop(1, "rgba(8, 10, 30, 0.92)");
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = body;
    ctx.globalAlpha = alpha * 0.9;
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  private natal(push: (at: V3, draw: () => void, bias?: number) => void, hits: Hit[], groundExtras: (() => void)[]) {
    const { ctx } = this;
    const { selected, hover, intro, clock, labels, time } = this.f;
    const count = this.bodies.length;

    // Glyph labels that would land on each other are stacked upward, nearest planet first.
    const lifts = new Map<BodyKey, number>();
    const taken: { x: number; y: number; g: number }[] = [];
    const nearestFirst = this.bodies
      .map((body) => ({ body, p: this.project(body.pos) }))
      .sort((a, b) => a.p.depth - b.p.depth);
    for (const { body, p } of nearestFirst) {
      const g = clamp(p.scale * 0.062, 12, 20);
      const r = Math.max(body.index < 10 ? 3.6 : 2.6, SIZE[body.key] * p.scale * (body.index < 10 ? this.grow : 1));
      let lift = 0;
      let y = p.y - r - g * 0.78 - 3;
      while (lift < 7 && taken.some((o) => Math.abs(o.x - p.x) < (o.g + g) * 0.72 && Math.abs(o.y - y) < (o.g + g) * 0.72)) {
        lift++;
        y -= g * 1.5;
      }
      taken.push({ x: p.x, y, g });
      lifts.set(body.key, lift);
    }

    for (const body of this.bodies) {
      const born = ease((intro - 0.28 - (body.index / count) * 0.42) * 4.5);
      if (born <= 0) continue;
      const color = BODY_COLOR[body.key];
      const isPlanet = body.index < 10;
      const lit = selected === body.key || hover === body.key;
      const dim = selected != null && !lit && !this.aspects.some(
        (a) => (a.a === selected && a.b === body.key) || (a.b === selected && a.a === body.key)
      );
      // While time is moving, the sky shows the planets of that date. A birth planet is then only a dotted
      // circle marking where it stood: two full Suns in one sky read as a mistake.
      const ghost = isPlanet && time != null && !lit;
      const alpha = (dim ? 0.38 : 1) * (ghost ? 0.7 : 1) * born;
      const p = this.project(body.pos);
      const pop = born < 1 ? 1 + (1 - born) * 1.6 : 1;
      const r = Math.max(isPlanet ? 3.6 : 2.6, SIZE[body.key] * p.scale * (isPlanet ? this.grow : 1)) * pop;
      hits.push({ key: body.key, x: p.x, y: p.y, r: Math.max(r + 8, 16) });

      // The plumb line to the ground and the mark where it lands.
      if (this.hasHorizon && Math.abs(body.pos[1]) > 0.02) {
        const foot: V3 = [body.pos[0], 0, body.pos[2]];
        push([body.pos[0], body.pos[1] / 2, body.pos[2]], () => {
          const a = this.project(body.pos);
          const b = this.project(foot);
          ctx.globalAlpha = (lit ? 0.75 : 0.26) * alpha;
          ctx.strokeStyle = color;
          ctx.lineWidth = lit ? 1.2 : 0.8;
          ctx.setLineDash([2, 4]);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.globalAlpha = 1;
        }, 0.01);
        groundExtras.push(() => {
          const b = this.project(foot);
          const rr = Math.max(2, SIZE[body.key] * b.scale * 0.9);
          ctx.globalAlpha = (lit ? 0.7 : 0.32) * alpha;
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.ellipse(b.x, b.y, rr, rr * Math.max(0.18, Math.sin(this.f.cam.pitch)), 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        });
      }

      // The line of sight from the Earth out to the zodiac: where in the sky it stands.
      const out = this.place(body.lon, Z_IN);
      push(this.place(body.lon, 0.6), () => {
        const a = this.project([0, 0, 0]);
        const b = this.project(out);
        ctx.globalAlpha = (lit ? 0.7 : 0.07) * alpha;
        ctx.strokeStyle = color;
        ctx.lineWidth = lit ? 1.4 : 0.8;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        if (lit) {
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(b.x, b.y, 3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }, 0.03);

      push(body.pos, () => {
        const q = this.project(body.pos);
        if (ghost) {
          const rr = Math.max(4, r * 0.85);
          ctx.globalAlpha = 0.1 * alpha;
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(q.x, q.y, rr, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 0.8 * alpha;
          ctx.strokeStyle = color;
          ctx.lineWidth = 1.2;
          ctx.setLineDash([2.5, 3]);
          ctx.beginPath();
          ctx.arc(q.x, q.y, rr, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        } else if (isPlanet) {
          this.planet(body.key as Planet, q.x, q.y, r, alpha, lit ? 1.7 : 1);
          if (body.key === "sun") {
            ctx.globalCompositeOperation = "lighter";
            ctx.globalAlpha = 0.16 * alpha;
            ctx.strokeStyle = color;
            ctx.lineWidth = 1;
            for (let k = 0; k < 12; k++) {
              const a = k * (Math.PI / 6) + clock * 0.12;
              const len = r * (2.1 + 0.5 * Math.sin(clock * 1.3 + k));
              ctx.beginPath();
              ctx.moveTo(q.x + Math.cos(a) * r * 1.25, q.y + Math.sin(a) * r * 1.25);
              ctx.lineTo(q.x + Math.cos(a) * len, q.y + Math.sin(a) * len);
              ctx.stroke();
            }
            ctx.globalCompositeOperation = "source-over";
          }
        } else {
          ctx.globalAlpha = alpha;
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.moveTo(q.x, q.y - r * 1.4); ctx.lineTo(q.x + r * 1.4, q.y); ctx.lineTo(q.x, q.y + r * 1.4); ctx.lineTo(q.x - r * 1.4, q.y);
          ctx.closePath();
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        if (lit) {
          const pulse = 0.5 + 0.5 * Math.sin(clock * 3.2);
          ctx.globalAlpha = 0.9 - pulse * 0.5;
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.arc(q.x, q.y, r + 6 + pulse * 5, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }

        // Its glyph, on a small dark plate so it reads over anything.
        const g = clamp(q.scale * 0.062, 12, 20) * (lit ? 1.15 : 1);
        const gx = q.x;
        const lift = lifts.get(body.key) ?? 0;
        const gy = q.y - r - g * 0.78 - 3 - lift * g * 1.5;
        if (lift > 0) {
          ctx.globalAlpha = 0.45 * alpha;
          ctx.strokeStyle = color;
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(q.x, q.y - r);
          ctx.lineTo(gx, gy + g * 0.7);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        ctx.globalAlpha = 0.62 * alpha;
        ctx.fillStyle = "#070a1e";
        ctx.beginPath();
        ctx.arc(gx, gy, g * 0.72, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        drawGlyph(ctx, body.key, gx, gy, g, lit ? "#ffffff" : color, alpha, 1.9);
        if (body.retro) {
          ctx.globalAlpha = alpha * 0.9;
          ctx.fillStyle = color;
          ctx.font = `700 ${Math.max(8, g * 0.5)}px ui-sans-serif, system-ui, sans-serif`;
          ctx.textAlign = "left";
          ctx.textBaseline = "middle";
          ctx.fillText("R", gx + g * 0.62, gy + g * 0.3);
          ctx.globalAlpha = 1;
        }
        if (lit || (labels && isPlanet && !dim && !ghost && this.f.w > 720)) {
          const plain = !!this.f.plain;
          const text = lit && !plain
            ? this.f.inSign
              ? `${NAMES[body.key]} in ${SIGN_NAMES[signIndex(body.lon)]}`
              : `${NAMES[body.key]}  ${formatDegree(body.lon)} ${SIGN_NAMES[signIndex(body.lon)]}`
            : NAMES[body.key];
          ctx.font = `${lit ? 700 : 600} ${lit ? (plain ? 22 : 13) : 10.5}px ui-sans-serif, system-ui, sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "bottom";
          const ty = gy - g * 0.8 - 2;
          if (lit) {
            const tw = ctx.measureText(text).width + (plain ? 28 : 16);
            const th = plain ? 34 : 22;
            ctx.globalAlpha = 0.82;
            ctx.fillStyle = "#070a1e";
            ctx.beginPath();
            ctx.roundRect(gx - tw / 2, ty - th + 4, tw, th, th / 2);
            ctx.fill();
            ctx.globalAlpha = 1;
            ctx.fillStyle = "#ffffff";
            ctx.fillText(text, gx, ty - 1);
          } else {
            ctx.globalAlpha = 0.72 * alpha;
            ctx.fillStyle = "#dfe5ff";
            ctx.fillText(text, gx, ty);
            ctx.globalAlpha = 1;
          }
        }
      }, -0.02);
    }

    // The rising point and midheaven can be picked too.
    for (const key of ["asc", "mc"] as const) {
      const lon = key === "asc" ? this.chart.asc : this.chart.mc;
      if (lon == null) continue;
      const at = this.place(lon, Z_OUT + 0.06);
      const p = this.project(at);
      hits.push({ key, x: p.x, y: p.y, r: 16 });
      const lit = selected === key || hover === key;
      push(at, () => {
        const q = this.project(at);
        ctx.globalAlpha = lit ? 1 : 0.75;
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(q.x, q.y, lit ? 5 : 3.2, 0, Math.PI * 2);
        ctx.fill();
        if (lit) {
          ctx.globalAlpha = 0.6;
          ctx.strokeStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(q.x, q.y, 10 + 3 * Math.sin(clock * 3.2), 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      });
    }
  }

  private anchor(key: Aspect["a"]): V3 | null {
    if (key === "asc") return this.place(this.base, Z_IN);
    if (key === "mc") return this.chart.mc == null ? null : this.place(this.chart.mc, Z_IN);
    return this.bodies.find((b) => b.key === key)?.pos ?? null;
  }

  private beams(push: (at: V3, draw: () => void, bias?: number) => void) {
    const { ctx } = this;
    const { selected, hover, intro, clock, time } = this.f;
    const show = ease((intro - 0.8) * 5);
    if (show <= 0) return;
    const focus = selected ?? hover;
    const list = focus
      ? this.aspects.filter((a) => a.a === focus || a.b === focus)
      : this.aspects.filter((a) => a.a !== "asc" && a.a !== "mc" && a.b !== "asc" && a.b !== "mc").slice(0, 12);
    for (const aspect of list) {
      const from = this.anchor(aspect.a);
      const to = this.anchor(aspect.b);
      if (!from || !to) continue;
      const color = NATURE_COLOR[natureOf(aspect.type)];
      const strength = clamp(1 - aspect.orb / 9, 0.25, 1);
      const mid: V3 = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2];
      push(mid, () => {
        const a = this.project(from);
        const b = this.project(to);
        const base = (focus ? 0.95 : 0.3) * strength * show * (time != null ? 0.45 : 1);
        ctx.globalCompositeOperation = "lighter";
        ctx.strokeStyle = color;
        ctx.globalAlpha = base * 0.28;
        ctx.lineWidth = focus ? 5 : 3;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.globalAlpha = base;
        ctx.lineWidth = focus ? 1.5 : 1;
        if (focus) {
          // Light running along the beam, quicker for the tighter aspects.
          ctx.setLineDash([10, 9]);
          ctx.lineDashOffset = -clock * (18 + strength * 26);
        }
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = 1;
      }, 0.015);
    }
  }

  /* ───────────── Another moment, laid over the birth sky ───────────── */

  private moving(push: (at: V3, draw: () => void, bias?: number) => void, time: number) {
    const { ctx } = this;
    const { clock, fast } = this.f;
    const date = new Date(time);
    const movers = PLANETS.filter((p) => !(fast && p === "moon"));
    const where = new Map<Planet, V3>();
    for (const key of movers) {
      const lon = longitudeOf(key, date);
      const pos = this.place(lon, RING[key]);
      where.set(key, pos);
      const slow = PLANETS.indexOf(key) >= 5;

      // A fading wake behind the slow planets: the last hundred-odd days of travel.
      if (slow) {
        const before = longitudeOf(key, new Date(time - 150 * 86400000));
        let sweep = norm360(lon - before);
        if (sweep > 180) sweep -= 360;
        push(pos, () => {
          const steps = 14;
          ctx.globalCompositeOperation = "lighter";
          ctx.strokeStyle = BODY_COLOR[key];
          ctx.lineWidth = 2;
          for (let k = 0; k < steps; k++) {
            const a = this.project(this.place(before + (sweep * k) / steps, RING[key]));
            const b = this.project(this.place(before + (sweep * (k + 1)) / steps, RING[key]));
            ctx.globalAlpha = 0.5 * ((k + 1) / steps);
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
          ctx.globalCompositeOperation = "source-over";
          ctx.globalAlpha = 1;
        }, 0.01);
      }

      push(pos, () => {
        const q = this.project(pos);
        const r = Math.max(3.6, SIZE[key] * q.scale * this.grow);
        // The planet where it stands on this date, drawn in full. The birth planets have stepped back to
        // dotted circles, so nothing needs a ring to tell the two apart.
        this.planet(key, q.x, q.y, r, 1, 1.2);
        if (slow || !fast) {
          const g = clamp(q.scale * 0.05, 10, 16);
          drawGlyph(ctx, key, q.x + r + g * 0.7, q.y - r - g * 0.3, g, "#ffffff", 0.95, 2);
        }
      }, -0.03);
    }

    this.transits = transitsAt(this.chart, date, 1.5);
    for (const transit of this.transits) {
      const from = where.get(transit.mover);
      const to = this.anchor(transit.target);
      if (!from || !to) continue;
      const mid: V3 = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2];
      const color = NATURE_COLOR[transit.nature];
      const strength = clamp(1 - transit.orb / 1.5, 0.12, 1);
      push(mid, () => {
        const a = this.project(from);
        const b = this.project(to);
        ctx.globalCompositeOperation = "lighter";
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.3 * strength;
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.globalAlpha = strength;
        ctx.lineWidth = 1.8;
        ctx.setLineDash([4, 6]);
        ctx.lineDashOffset = -clock * 40;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.setLineDash([]);
        // The birth planet flares as the contact comes exact.
        if (transit.orb < 0.5) {
          const flare = (1 - transit.orb / 0.5) * (0.7 + 0.3 * Math.sin(clock * 6));
          const halo = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, 46);
          halo.addColorStop(0, color);
          halo.addColorStop(1, "rgba(0,0,0,0)");
          ctx.globalAlpha = 0.75 * flare;
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(b.x, b.y, 46, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = 1;
      }, -0.01);
    }
  }
}
