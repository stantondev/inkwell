/**
 * The night behind the New Year page: a moon over still water, on a plain 2D
 * canvas. The moon is the ceremony. It starts full, goes dark while the page
 * lets things go (and the stars come out, as they really do when the moon is
 * dark), and gets its light back as the year ahead is written down.
 *
 * The moon's face is the birth chart's painted one (the near side's real
 * seas), and the shadow across it is worked out point by point, so every
 * phase in between is a real one.
 */
import { moonSurface } from "@/app/chart/sky/planets";

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

/** The moon's turn round its month, in degrees: 180 full, 360 dark, 540 full again. */
export const FULL = 180;
export const DARK = 360;
export const FULL_AGAIN = 540;

export const litOf = (turn: number) => (1 - Math.cos((turn * Math.PI) / 180)) / 2;

export interface Mood {
  turn: number;
  /** Where the moon hangs and how big it is, as parts of the window. */
  moonY: number;
  moonSize: number;
  /** Small lights set on the water. */
  lights: number;
  fireworks: boolean;
}

interface Star { x: number; y: number; r: number; a: number; speed: number; phase: number; warm: boolean }
/** A fleck of moonlight on the water: `t` is how near, `off` how far from the middle of the road. */
interface Glint { t: number; off: number; len: number; speed: number; phase: number }
interface Ember { x: number; y: number; vx: number; vy: number; age: number; life: number; r: number; sway: number }
interface Light { x: number; y: number; size: number; phase: number; born: number }
interface Spark { x: number; y: number; vx: number; vy: number; age: number; life: number; hue: number }
interface Burn { left: number; right: number; top: number; bottom: number; start: number; ms: number }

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

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

/** Where the lights float: near and far, never in a row. */
const BERTHS: [number, number][] = [[0.36, 0.42], [0.62, 0.55], [0.5, 0.24], [0.2, 0.62], [0.78, 0.36], [0.3, 0.2], [0.68, 0.8], [0.86, 0.66], [0.1, 0.34], [0.44, 0.82]];

const FACE = 224; // the moon's painted radius, in pixels
const SHADE = 72; // the shadow's own radius; it is soft, so it can be small
const GHOST = 0.045; // how much of the unlit face shows: earthshine, just enough to know it's there

export class NightScene {
  private ctx: Ctx;
  private w = 0;
  private h = 0;
  private dpr = 1;
  private horizon = 0;
  private backdrop: HTMLCanvasElement | null = null;
  private haze: HTMLCanvasElement | null = null;
  private stars: Star[] = [];
  private glints: Glint[] = [];
  private embers: Ember[] = [];
  private lamps: Light[] = [];
  private sparks: Spark[] = [];
  private burns: Burn[] = [];
  private face: HTMLCanvasElement | null = null;
  private faceIn = 0;
  private light: HTMLCanvasElement | null = null;
  private moon: HTMLCanvasElement | null = null;
  private shadowTurn = NaN;
  private now: Mood;
  private want: Mood;
  private time = 0;
  private nextBurst = 0.4;
  private roll = dice(77);
  private stopped = false;
  /** How far the page has scrolled: the moon goes up with the words, so they never slide across it. */
  private scrolled = 0;
  /** Asks whoever draws on demand (reduced motion) for another frame. */
  onChange: () => void = () => {};

  constructor(private canvas: HTMLCanvasElement, mood: Mood, private still: boolean) {
    this.ctx = canvas.getContext("2d")!;
    this.now = { ...mood };
    this.want = { ...mood };
    this.resize();
    this.paintFace();
  }

  destroy() {
    this.stopped = true;
  }

  resize() {
    const box = this.canvas.getBoundingClientRect();
    this.w = Math.max(1, box.width);
    this.h = Math.max(1, box.height);
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    this.horizon = this.h * 0.8;
    this.makeStars();
    this.paintBackdrop();
  }

  set(mood: Mood) {
    this.want = { ...mood };
    if (this.still) this.now = { ...mood };
    while (this.lamps.length < Math.min(mood.lights, BERTHS.length)) {
      const [x, y] = BERTHS[this.lamps.length];
      this.lamps.push({ x, y, size: 0.7 + y * 0.8, phase: this.roll() * TAU, born: this.time });
    }
    if (this.lamps.length > mood.lights) this.lamps.length = Math.max(0, mood.lights);
    this.onChange();
  }

  scroll(top: number) {
    this.scrolled = Math.max(0, top);
    this.onChange();
  }

  /** A slip on the page is burning, from its bottom edge up: send its sparks into the sky. */
  burn(rect: { left: number; right: number; top: number; bottom: number }, ms: number) {
    if (this.still) return;
    this.burns.push({ ...rect, start: this.time, ms });
  }

  /* ── What only needs painting once ─────────────────────────────────── */

  private makeStars() {
    const r = dice(2027);
    const n = Math.round(clamp((this.w * this.h) / 3600, 130, 420));
    this.stars = Array.from({ length: n }, () => {
      const big = r();
      return {
        x: r() * this.w,
        y: Math.pow(r(), 1.25) * this.horizon * 0.98,
        r: big > 0.965 ? 1.7 : big > 0.8 ? 1.1 : 0.7,
        a: 0.35 + r() * 0.65,
        speed: 0.5 + r() * 1.8,
        phase: r() * TAU,
        warm: r() > 0.8,
      };
    });
    this.glints = Array.from({ length: 170 }, () => ({
      t: Math.pow(r(), 0.8), off: r() + r() + r() - 1.5, len: 0.35 + r() * 0.9, speed: 0.6 + r() * 1.3, phase: r() * TAU,
    }));
  }

  private sheet(): { canvas: HTMLCanvasElement; ctx: Ctx } {
    const canvas = document.createElement("canvas");
    canvas.width = this.canvas.width;
    canvas.height = this.canvas.height;
    const ctx = canvas.getContext("2d")!;
    ctx.scale(this.dpr, this.dpr);
    return { canvas, ctx };
  }

  private paintBackdrop() {
    const { w, h, horizon } = this;
    const r = dice(5);
    const { canvas, ctx } = this.sheet();
    const sky = ctx.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, "#040714");
    sky.addColorStop(0.45, "#0a1130");
    sky.addColorStop(0.85, "#17224f");
    sky.addColorStop(1, "#24305f");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, horizon + 1);

    // The far shore: two folds of hills.
    for (const [base, tall, colour, seed] of [[0, 0.06, "#101a3e", 3], [0, 0.034, "#0a112c", 9]] as const) {
      const wave = dice(seed);
      const a = wave() * TAU, b = wave() * TAU, c = wave() * TAU;
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.moveTo(0, horizon + 1);
      for (let x = 0; x <= w + 6; x += 6) {
        const t = x / Math.max(w, 640);
        const up = 0.5 + 0.28 * Math.sin(t * 5.2 + a) + 0.16 * Math.sin(t * 11 + b) + 0.06 * Math.sin(t * 27 + c);
        ctx.lineTo(x, horizon - base - up * tall * h);
      }
      ctx.lineTo(w + 6, horizon + 1);
      ctx.fill();
    }

    const water = ctx.createLinearGradient(0, horizon, 0, h);
    water.addColorStop(0, "#1a2653");
    water.addColorStop(0.16, "#0e1739");
    water.addColorStop(1, "#050919");
    ctx.fillStyle = water;
    ctx.fillRect(0, horizon, w, h - horizon);
    ctx.fillStyle = "rgba(190, 205, 255, 0.16)";
    ctx.fillRect(0, horizon - 0.5, w, 1);

    // A few windows are still lit over there.
    const homes = Math.round(clamp(w / 90, 5, 16));
    for (let i = 0; i < homes; i++) {
      const x = ((i + 0.2 + r() * 0.6) / homes) * w, y = horizon - 3 - r() * h * 0.012;
      ctx.fillStyle = `rgba(255, 205, 130, ${0.45 + r() * 0.45})`;
      ctx.fillRect(x, y, 1.6, 1.8);
      const g = ctx.createLinearGradient(0, horizon, 0, horizon + h * 0.05);
      g.addColorStop(0, "rgba(255, 195, 110, 0.28)");
      g.addColorStop(1, "rgba(255, 195, 110, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - 0.3, horizon + 1, 2.2, h * 0.05);
    }
    this.backdrop = canvas;

    // The Milky Way, seen only once the moon is out of the way.
    const far = this.sheet();
    far.ctx.translate(w * 0.5, horizon * 0.42);
    far.ctx.rotate(-0.62);
    const long = Math.hypot(w, horizon) * 0.62, wide = Math.min(w, horizon) * 0.17;
    for (let i = 0; i < 46; i++) {
      const x = (r() * 2 - 1) * long, y = (r() + r() + r() - 1.5) * wide * 0.8, size = wide * (0.5 + r() * 0.9);
      const g = far.ctx.createRadialGradient(x, y, 0, x, y, size);
      g.addColorStop(0, r() > 0.6 ? "rgba(214, 196, 226, 0.05)" : "rgba(168, 188, 246, 0.055)");
      g.addColorStop(1, "rgba(150, 170, 240, 0)");
      far.ctx.fillStyle = g;
      far.ctx.fillRect(x - size, y - size, size * 2, size * 2);
    }
    for (let i = 0; i < 700; i++) {
      const x = (r() * 2 - 1) * long, y = (r() + r() + r() - 1.5) * wide * 1.1;
      far.ctx.fillStyle = `rgba(226, 232, 255, ${0.12 + r() * 0.4})`;
      far.ctx.fillRect(x, y, 0.8, 0.8);
    }
    // Nothing below the hills.
    far.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    far.ctx.globalCompositeOperation = "destination-out";
    const cut = far.ctx.createLinearGradient(0, horizon * 0.72, 0, horizon * 0.94);
    cut.addColorStop(0, "rgba(0,0,0,0)");
    cut.addColorStop(1, "rgba(0,0,0,1)");
    far.ctx.fillStyle = cut;
    far.ctx.fillRect(0, horizon * 0.72, w, h);
    this.haze = far.canvas;
  }

  /** The moon's face takes about half a second to work out, so it is done a little at a time. */
  private paintFace() {
    const side = FACE * 2 + 2;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = side;
    const ctx = canvas.getContext("2d")!;
    const image = ctx.createImageData(side, side);
    const rgb = [0, 0, 0];
    let row = 0;
    const work = () => {
      if (this.stopped) return;
      const until = performance.now() + 7;
      while (row < side && performance.now() < until) {
        const cy = row + 0.5 - side / 2;
        for (let i = 0; i < side; i++) {
          const cx = i + 0.5 - side / 2;
          const inside = FACE - Math.hypot(cx, cy) + 0.5;
          if (inside <= 0) continue;
          let x = cx / FACE, y = cy / FACE, d = x * x + y * y;
          if (d > 0.998) { const k = Math.sqrt(0.998 / d); x *= k; y *= k; d = 0.998; }
          moonSurface(x, y, Math.sqrt(1 - d), rgb);
          const at = (row * side + i) * 4;
          // The chart's moon is painted to be told apart at ten pixels across. Hung this big it needs
          // gentler seas, and a warmer light: here it is the only lamp there is.
          image.data[at] = Math.min(255, lerp(rgb[0], 255, 0.4) * 1.1);
          image.data[at + 1] = Math.min(255, lerp(rgb[1], 247, 0.4) * 1.075);
          image.data[at + 2] = Math.min(255, lerp(rgb[2], 222, 0.4) * 1.0);
          image.data[at + 3] = 255 * Math.min(1, inside);
        }
        row++;
      }
      if (row < side) { setTimeout(work, 0); return; }
      ctx.putImageData(image, 0, 0);
      // Soften it: a small copy laid back over it, as if seen through air.
      const small = document.createElement("canvas");
      small.width = small.height = 74;
      const s = small.getContext("2d")!;
      s.imageSmoothingQuality = "high";
      s.drawImage(canvas, 0, 0, 74, 74);
      ctx.globalCompositeOperation = "source-atop";
      ctx.globalAlpha = 0.62;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(small, 0, 0, side, side);
      ctx.globalAlpha = 1;
      this.face = canvas;
      if (this.still) this.faceIn = 1;
      this.onChange();
    };
    setTimeout(work, 0);
  }

  /**
   * The moon for wherever it is in its month. The unlit side is not painted dark: it isn't painted at
   * all, beyond a ghost of the face (earthshine), so the night shows where the moon is dark. (A dark
   * disc laid over a bright one read as something blocking it, and let light leak round its rim.)
   */
  private paintMoon(turn: number) {
    if (Math.abs(turn - this.shadowTurn) < 0.02) return;
    this.shadowTurn = turn;
    const side = SHADE * 2;
    if (!this.light) {
      this.light = document.createElement("canvas");
      this.light.width = this.light.height = side;
      this.moon = document.createElement("canvas");
      this.moon.width = this.moon.height = this.face!.width;
    }
    const ctx = this.light.getContext("2d")!;
    const image = ctx.createImageData(side, side);
    const a = (turn * Math.PI) / 180, sx = Math.sin(a), sz = -Math.cos(a);
    // A full moon is bright right to its edge, so the shadow draws back from the rim as it fills.
    const lit = litOf(turn), rim = -0.02 + 0.31 * lit * lit;
    for (let j = 0; j < side; j++) {
      for (let i = 0; i < side; i++) {
        let x = (i + 0.5 - SHADE) / SHADE, y = (j + 0.5 - SHADE) / SHADE;
        const far = Math.hypot(x, y);
        // Past the edge, whatever the edge itself has: the rim's own softness comes from the face alone.
        if (far > 1) { x /= far; y /= far; }
        const z = Math.sqrt(Math.max(0, 1 - x * x - y * y));
        const t = clamp((x * sx + z * sz + rim) / 0.26);
        image.data[(j * side + i) * 4 + 3] = 255 * lerp(GHOST, 1, t * t * (3 - 2 * t));
      }
    }
    ctx.putImageData(image, 0, 0);
    const moon = this.moon!.getContext("2d")!;
    moon.globalCompositeOperation = "copy";
    moon.drawImage(this.face!, 0, 0);
    moon.globalCompositeOperation = "destination-in";
    moon.imageSmoothingQuality = "high";
    moon.drawImage(this.light, 0, 0, this.moon!.width, this.moon!.height);
  }

  /* ── Every frame ───────────────────────────────────────────────────── */

  /** Moves everything on by `dt` seconds. */
  step(dt: number) {
    this.time += dt;
    const { now, want } = this;
    const ease = 1 - Math.exp(-dt * 1.5);
    now.turn = Math.abs(want.turn - now.turn) < 0.05 ? want.turn : lerp(now.turn, want.turn, ease * 0.8);
    now.moonY = lerp(now.moonY, want.moonY, ease);
    now.moonSize = lerp(now.moonSize, want.moonSize, ease);
    if (this.face) this.faceIn = Math.min(1, this.faceIn + dt * 0.9);

    for (const b of this.burns) {
      const t = ((this.time - b.start) * 1000) / b.ms;
      if (t > 1) continue;
      const y = lerp(b.bottom, b.top, t);
      const n = Math.random() < dt * 130 ? 3 : 1;
      for (let i = 0; i < n; i++) {
        this.embers.push({
          x: lerp(b.left, b.right, Math.random()), y: y + (Math.random() - 0.5) * 6,
          vx: (Math.random() - 0.5) * 26, vy: -50 - Math.random() * 110,
          age: 0, life: 2.2 + Math.random() * 3.2, r: 0.7 + Math.random() * 1.5, sway: Math.random() * TAU,
        });
      }
    }
    this.burns = this.burns.filter((b) => (this.time - b.start) * 1000 <= b.ms);
    for (const e of this.embers) {
      e.age += dt;
      e.vy *= 1 - dt * 0.16;
      e.x += (e.vx + Math.sin(this.time * 2.2 + e.sway) * 16) * dt;
      e.y += e.vy * dt;
    }
    this.embers = this.embers.filter((e) => e.age < e.life && e.y > -20).slice(-520);

    if (want.fireworks) {
      this.nextBurst -= dt;
      if (this.nextBurst <= 0) {
        this.nextBurst = 1.1 + Math.random() * 2.4;
        this.burst();
      }
    }
    for (const s of this.sparks) {
      s.age += dt;
      s.vx *= 1 - dt * 1.3;
      s.vy = s.vy * (1 - dt * 1.3) + 15 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
    }
    this.sparks = this.sparks.filter((s) => s.age < s.life);
  }

  /** Far off across the water, and gold: this is somebody else's town. */
  private burst() {
    // On a wide window they go up to either side of the words; on a phone there is only behind them.
    const side = this.w > 900 ? (Math.random() < 0.5 ? 0.05 + Math.random() * 0.2 : 0.75 + Math.random() * 0.2) : 0.1 + Math.random() * 0.8;
    const x = this.w * side, y = this.horizon - this.h * (0.13 + Math.random() * 0.24);
    const reach = clamp(this.h / 800, 0.7, 1.2) * (62 + Math.random() * 62), n = 46 + Math.round(Math.random() * 26);
    const hue = Math.random() > 0.7 ? 222 : 42;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + Math.random() * 0.16, v = reach * (i % 3 === 0 ? 0.35 + Math.random() * 0.3 : 0.8 + Math.random() * 0.3);
      this.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, life: 1.7 + Math.random() * 1.1, hue });
    }
  }

  draw() {
    const { ctx, w, h, horizon, now, time } = this;
    const lit = litOf(now.turn);
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    if (this.backdrop) ctx.drawImage(this.backdrop, 0, 0, w, h);

    const night = 1 - lit;
    if (this.haze) {
      ctx.globalAlpha = Math.pow(night, 1.5) * 0.95;
      ctx.drawImage(this.haze, 0, 0, w, h);
    }

    const R = now.moonSize, mx = w / 2, my = now.moonY * h - this.scrolled;

    for (const s of this.stars) {
      const away = Math.hypot(s.x - mx, s.y - my), dim = clamp(away / (R * 5.5));
      // None shine through the moon, and they fade towards it rather than blink out at its edge.
      const clear = clamp((away - R) / (R * 0.35));
      if (!clear) continue;
      const twinkle = this.still ? 1 : 0.72 + 0.28 * Math.sin(time * s.speed + s.phase);
      const a = s.a * twinkle * clear * lerp(1, 0.46 * dim, lit);
      if (a < 0.03) continue;
      ctx.globalAlpha = a;
      ctx.fillStyle = s.warm ? "#ffe9c9" : "#e6ecff";
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r * (0.85 + 0.3 * night), 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // The moon, its light in the air, and its shadow.
    const glow = ctx.createRadialGradient(mx, my, R * 0.9, mx, my, R * 6);
    glow.addColorStop(0, `rgba(226, 226, 255, ${0.3 * lit})`);
    glow.addColorStop(0.18, `rgba(190, 200, 255, ${0.13 * lit})`);
    glow.addColorStop(1, "rgba(150, 170, 255, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(mx - R * 6, my - R * 6, R * 12, R * 12);
    if (this.face) {
      this.paintMoon(now.turn);
      ctx.globalAlpha = this.faceIn;
      const size = R * (FACE + 1) / FACE;
      ctx.drawImage(this.moon!, mx - size, my - size, size * 2, size * 2);
      ctx.globalAlpha = 1;
    }

    // Its road across the water.
    const deep = h - horizon;
    ctx.fillStyle = "#e4e7ff";
    for (const g of this.glints) {
      const wide = R * (0.42 + g.t * 1.9);
      const drift = this.still ? 0 : Math.sin(time * g.speed + g.phase);
      const wink = this.still ? 0.75 : 0.5 + 0.5 * Math.sin(time * g.speed * 1.7 + g.phase * 2.3);
      const a = lit * (0.62 - g.t * 0.4) * (1 - Math.abs(g.off) * 0.75) * wink;
      if (a < 0.015) continue;
      ctx.globalAlpha = a;
      const x = mx + g.off * wide + drift * (3 + g.t * 9), y = horizon + 2 + g.t * g.t * deep;
      ctx.beginPath();
      ctx.ellipse(x, y, g.len * (0.35 + g.t) * R * 0.3, 0.55 + g.t * 1.5, 0, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.lineCap = "round";
    for (const s of this.sparks) {
      const t = s.age / s.life, a = Math.pow(1 - t, 1.2);
      ctx.strokeStyle = `hsla(${s.hue}, 92%, ${78 - t * 18}%, ${a})`;
      ctx.lineWidth = 1.9 - t * 0.8;
      ctx.beginPath();
      ctx.moveTo(s.x - s.vx * 0.13, s.y - s.vy * 0.13);
      ctx.lineTo(s.x, s.y);
      ctx.stroke();
      ctx.fillStyle = `hsla(${s.hue}, 90%, 72%, ${a * 0.22})`;
      ctx.fillRect(s.x - 2, horizon + 2 + (horizon - s.y) * 0.36, 4, 1.3);
    }

    for (const l of this.lamps) this.drawLamp(l);

    ctx.globalCompositeOperation = "lighter";
    for (const e of this.embers) {
      const t = e.age / e.life;
      // Orange where it leaves the paper, white by the time it is up among the stars.
      const a = Math.min(1, e.age * 6) * (1 - t * t);
      ctx.fillStyle = `hsla(${lerp(24, 44, t)}, ${lerp(100, 40, t)}%, ${lerp(60, 88, t)}%, ${a})`;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r * (1 - t * 0.35), 0, TAU);
      ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
  }

  /** A paper lantern on the water. */
  private drawLamp(l: Light) {
    const { ctx, w, h, horizon, time } = this;
    const age = this.still ? 9 : time - l.born, up = clamp(age / 1.6);
    const deep = h - horizon;
    const bob = this.still ? 0 : Math.sin(time * 0.9 + l.phase);
    const x = l.x * w + (this.still ? 0 : Math.sin(time * 0.12 + l.phase) * 10);
    const y = horizon + deep * (0.12 + l.y * 0.8) + bob * 1.3;
    const s = l.size * clamp(w / 900, 0.72, 1.1) * 13;
    const flick = this.still ? 1 : 0.88 + 0.12 * Math.sin(time * 5.1 + l.phase * 3);
    const g = ctx.createRadialGradient(x, y - s * 0.6, 0, x, y - s * 0.6, s * 4.4);
    g.addColorStop(0, `rgba(255, 196, 104, ${0.42 * up * flick})`);
    g.addColorStop(1, "rgba(255, 170, 80, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - s * 4.4, y - s * 5, s * 8.8, s * 8.8);
    ctx.globalAlpha = up;
    // Its light lying on the water.
    for (let i = 0; i < 6; i++) {
      const half = s * (0.62 - i * 0.07) * (0.8 + 0.2 * Math.sin(time * 2 + i * 1.7 + l.phase));
      ctx.fillStyle = `rgba(255, 190, 100, ${0.42 - i * 0.065})`;
      ctx.fillRect(x - half, y + s * 0.24 + i * s * 0.26, half * 2, Math.max(1, s * 0.1));
    }
    ctx.fillStyle = "#6a3d1c";
    ctx.fillRect(x - s * 0.72, y, s * 1.44, s * 0.17);
    const body = ctx.createLinearGradient(0, y - s * 1.35, 0, y);
    body.addColorStop(0, "#f6c07a");
    body.addColorStop(0.62, "#ffe3a8");
    body.addColorStop(1, "#ffb65c");
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(x - s * 0.5, y);
    ctx.lineTo(x - s * 0.58, y - s * 1.3);
    ctx.lineTo(x + s * 0.58, y - s * 1.3);
    ctx.lineTo(x + s * 0.5, y);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  /** Whether anything is still on its way somewhere. */
  get settled(): boolean {
    return !!this.face && this.now.turn === this.want.turn;
  }
}
