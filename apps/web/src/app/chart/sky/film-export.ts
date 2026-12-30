/**
 * The film as a video file to share: a short cut (about 35 seconds, upright,
 * the shape stories use) with its words drawn into the picture and the score
 * recorded with it. Made in the browser by recording a canvas as it plays; the
 * chart is never sent anywhere to make it.
 */
import type { StoredChart } from "@/lib/astro/chart";
import { longitudeFor, type ChartReading, type ReadKey } from "@/lib/astro/read";
import type { Named } from "@/lib/astro/words/trios/types";
import type { FilmSound } from "./film-sound";
import { SkyScene, type Camera } from "./scene";

export const VIDEO_WIDTH = 720;
export const VIDEO_HEIGHT = 1280;

export interface ShareShot {
  id: string;
  seconds: number;
  focus: ReadKey | null;
  kicker: string;
  title: string;
  text: string;
  /** The name card: large, centred, gold. */
  big?: boolean;
  /** The closing card with the address. */
  end?: boolean;
}

/** The cut made for sharing: the three signs, the name they make, and where to make your own. */
export function shareScript(reading: ChartReading, trio: Named | null, host: string): ShareShot[] {
  const { byKey, portrait } = reading;
  const gift = (key: ReadKey) => byKey.get(key)?.notes.find((n) => n.kind === "gift")?.text ?? "";
  const sun = byKey.get("sun")!;
  const moon = byKey.get("moon")!;
  const rising = byKey.get("asc");
  // Long enough to read at an easy pace: the words arrive a second or two in.
  const time = (text: string, lead: number) =>
    Math.round((lead + 0.27 * text.split(/\s+/).filter(Boolean).length) * 10) / 10;
  const sign = (id: string, focus: ReadKey, kicker: string, title: string): ShareShot => {
    const text = gift(focus);
    return { id, seconds: Math.min(10, Math.max(6, time(text, 2.4))), focus, kicker, title, text };
  };
  const shots: ShareShot[] = [
    { id: "open", seconds: 3.5, focus: null, kicker: "A birth chart", title: "The sky when I was born", text: "" },
    sign("sun", "sun", "The Sun: the self at heart", `Sun in ${sun.signName}`),
    sign("moon", "moon", "The Moon: the private need", `Moon in ${moon.signName}`),
  ];
  if (rising) shots.push(sign("rising", "asc", "Rising: the face the world sees", `${rising.signName} rising`));
  const line = trio?.line ?? portrait.blend ?? "";
  shots.push({
    id: "name", seconds: Math.min(13, Math.max(8, time(line, 3.6))), focus: null, big: true,
    kicker: "Together they make",
    title: trio?.name ?? "A sky of my own",
    text: line,
  });
  shots.push({ id: "end", seconds: 5, focus: null, end: true, kicker: "What does your sky say?", title: "Make your birth chart", text: `${host}/chart` });
  return shots;
}

export function videoLength(shots: ShareShot[]): number {
  return shots.reduce((sum, shot) => sum + shot.seconds, 0);
}

/** The best kind of video this browser can record: MP4 where it can (phones and most apps want it), else WebM. */
export function videoType(): { mime: string; ext: "mp4" | "webm" } | null {
  if (typeof MediaRecorder === "undefined") return null;
  const kinds = [
    "video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4;codecs=avc1", "video/mp4",
    "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm",
  ];
  const mime = kinds.find((kind) => MediaRecorder.isTypeSupported(kind));
  return mime ? { mime, ext: mime.startsWith("video/mp4") ? "mp4" : "webm" } : null;
}

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const easeOut = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > width) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

function spaced(ctx: CanvasRenderingContext2D, px: number) {
  // Letter spacing on a canvas is recent; where it's missing the words simply sit closer.
  (ctx as unknown as { letterSpacing?: string }).letterSpacing = `${px}px`;
}

const FADE_IN = 0.8;
const FADE_OUT = 0.45;
const RISE = 22;
/** A thirtieth of a second: how often the recording loop draws. */
const FRAME_MS = 1000 / 30;
/** The longest the recording waits for the planets' pictures before it starts. */
const WARM_UP_MS = 1500;

/** Which card is showing `t` seconds into the film, and how far into that card we are. */
export function shotAt(shots: ShareShot[], t: number): { index: number; local: number } {
  let index = 0;
  let start = 0;
  while (index < shots.length - 1 && start + shots[index].seconds <= t) start += shots[index++].seconds;
  return { index, local: Math.max(0, t - start) };
}

/** When each part of a card's words comes in, in seconds from the card's start. The opening card is there from the first frame. */
export function wordDelays(shot: ShareShot): { kicker: number; title: number; text: number } {
  if (shot.id === "open") return { kicker: -FADE_IN, title: -FADE_IN, text: -FADE_IN };
  return shot.big ? { kicker: 0.15, title: 1, text: 2.1 } : { kicker: 0.15, title: 0.4, text: 1 };
}

/**
 * How strongly one part of a card's words shows, `t` seconds into the card: nothing until its turn, up to full
 * over 0.8 s, held there, and away over the card's last 0.45 s (the closing card holds to the end). It depends on
 * nothing but the film's own clock, so each part comes in once and stays, however unevenly the frames arrive.
 */
export function wordStrength(shot: ShareShot, delay: number, t: number): number {
  const arriving = easeOut((t - delay) / FADE_IN);
  return shot.end ? arriving : Math.min(arriving, clamp01((shot.seconds - t) / FADE_OUT));
}

/** One part of a card's words (the small line, the title, the lines beneath) as a picture made once. */
interface WordLayer {
  image: HTMLCanvasElement;
  /** Where the picture's top goes on the frame. */
  top: number;
  delay: number;
  strength: number;
}

/** A card's words, laid out and drawn once. Each frame only stamps these pictures, more or less strongly. */
export interface CardWords {
  shot: ShareShot;
  layers: WordLayer[];
  /** The site's address at the foot of the frame (not on the last card, which says it large). */
  foot: WordLayer | null;
}

/** Room round each picture for the title's soft shadow. */
const PAD = 44;

function layer(w: number, top: number, height: number, delay: number, strength: number, paint: (ctx: CanvasRenderingContext2D, y: number) => void): WordLayer | null {
  const image = document.createElement("canvas");
  image.width = w;
  image.height = Math.ceil(height) + PAD * 2;
  const ctx = image.getContext("2d");
  if (!ctx) return null;
  ctx.textBaseline = "alphabetic";
  paint(ctx, PAD);
  return { image, top: Math.round(top) - PAD, delay, strength };
}

/**
 * Lays a card's words out and draws them, once, onto small canvases of their own.
 *
 * They are not drawn straight onto the frame because Safari does not fade text that has a shadow: with
 * `globalAlpha` at 0 it drew a new card's title and lines at full strength for one frame, and it left a title at
 * full strength while the rest of its card faded out. Stamping a finished picture with `drawImage` fades the same
 * in every browser, and the layout and the shadow are worked out once a card, not once a frame.
 */
export function prepareWords(shot: ShareShot, w: number, h: number, fonts: { serif: string; sans: string }, host: string): CardWords {
  const measure = document.createElement("canvas").getContext("2d");
  const layers: WordLayer[] = [];
  if (!measure) return { shot, layers, foot: null };
  const gold = "#f3d27a";
  const margin = 54;
  const width = w - margin * 2;
  const centred = !!(shot.big || shot.end);
  const align: CanvasTextAlign = centred ? "center" : "left";
  const x = centred ? w / 2 : margin;

  const titleSize = shot.big ? (shot.title.length > 22 ? 78 : 96) : shot.end ? 70 : 72;
  const titleFont = `600 ${titleSize}px ${fonts.serif}`;
  measure.font = titleFont;
  const titleLines = wrap(measure, shot.title, width);
  const textSize = shot.end ? 44 : 32;
  const textFont = `${shot.end ? 600 : 400} ${textSize}px ${shot.end ? fonts.serif : fonts.sans}`;
  measure.font = textFont;
  const textLines = shot.text ? wrap(measure, shot.text, width) : [];
  const titleHeight = titleLines.length * titleSize * 1.1;
  const textHeight = textLines.length * textSize * 1.45;
  const block = 44 + titleHeight + (textLines.length ? 26 + textHeight : 0);
  const top = centred ? h * 0.7 - block / 2 : h - 190 - block;
  const delays = wordDelays(shot);
  const add = (made: WordLayer | null) => { if (made) layers.push(made); };

  // The small line above.
  add(layer(w, top - 30, 42, delays.kicker, 1, (ctx, y) => {
    ctx.textAlign = align;
    ctx.font = `600 23px ${fonts.sans}`;
    spaced(ctx, 4.5);
    ctx.fillStyle = gold;
    ctx.fillText(shot.kicker.toUpperCase(), x, y + 30);
  }));

  // The title.
  add(layer(w, top + 44, titleHeight + titleSize * 0.15, delays.title, 1, (ctx, y) => {
    ctx.textAlign = align;
    ctx.font = titleFont;
    if (shot.big) {
      const sheen = ctx.createLinearGradient(margin, 0, w - margin, 0);
      sheen.addColorStop(0, "#fff6d8");
      sheen.addColorStop(0.45, gold);
      sheen.addColorStop(0.62, "#ffffff");
      sheen.addColorStop(1, "#f0b86a");
      ctx.fillStyle = sheen;
    } else ctx.fillStyle = "#ffffff";
    ctx.shadowColor = "rgba(0, 0, 0, 0.7)";
    ctx.shadowBlur = 24;
    titleLines.forEach((line, i) => ctx.fillText(line, x, y + (i + 1) * titleSize * 1.1 - titleSize * 0.2));
  }));

  // The line or two beneath.
  if (textLines.length) {
    add(layer(w, top + 44 + titleHeight + 26, textHeight, delays.text, shot.end ? 1 : 0.95, (ctx, y) => {
      ctx.textAlign = align;
      ctx.font = textFont;
      ctx.fillStyle = shot.end ? gold : "#e6e9ff";
      textLines.forEach((line, i) => ctx.fillText(line, x, y + (i + 1) * textSize * 1.45 - textSize * 0.4));
    }));
  }

  // Where it came from, quietly, on every card but the last (which says it large).
  const foot = shot.end ? null : layer(w, h - 62 - 28, 40, 0, 0.72, (ctx, y) => {
    ctx.textAlign = "center";
    ctx.font = `600 24px ${fonts.serif}`;
    ctx.fillStyle = "#ffffff";
    ctx.fillText(host, w / 2, y + 28);
  });
  return { shot, layers, foot };
}

/** Where the dark at the foot of the picture starts, and where it is two thirds of the way to black. */
function shadeOf(shot: ShareShot): [number, number] {
  return shot.big || shot.end ? [0.36, 0.3] : [0.42, 0.5];
}

/**
 * A card's words, stamped onto the frame. `t` is seconds into the card; `before` is the card it followed, so
 * the dark behind the words slides from one card's shape to the next and doesn't jump.
 */
export function drawWords(ctx: CanvasRenderingContext2D, words: CardWords, t: number, w: number, h: number, before?: ShareShot) {
  const { shot } = words;
  // Darken the foot of the picture so words read over anything.
  const [toTop, toMid] = shadeOf(shot);
  const [fromTop, fromMid] = before ? shadeOf(before) : [toTop, toMid];
  const settle = easeOut(t / 0.7);
  const shade = ctx.createLinearGradient(0, h * (fromTop + (toTop - fromTop) * settle), 0, h);
  shade.addColorStop(0, "rgba(4, 5, 13, 0)");
  shade.addColorStop(fromMid + (toMid - fromMid) * settle, "rgba(4, 5, 13, 0.62)");
  shade.addColorStop(1, "rgba(4, 5, 13, 0.94)");
  ctx.globalAlpha = 1;
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, w, h);

  for (const part of words.layers) {
    const strength = wordStrength(shot, part.delay, t) * part.strength;
    if (strength < 0.004) continue;
    ctx.globalAlpha = strength;
    ctx.drawImage(part.image, 0, part.top + Math.round((1 - easeOut((t - part.delay) / FADE_IN)) * RISE));
  }
  if (words.foot) {
    ctx.globalAlpha = words.foot.strength;
    ctx.drawImage(words.foot.image, 0, words.foot.top);
  }
  ctx.globalAlpha = 1;
}

function cameraFor(scene: SkyScene, shot: ShareShot, index: number, t: number): Camera {
  const pos = shot.focus ? scene.positionOf(shot.focus) : null;
  if (!pos) {
    return { yaw: 0.62 + [0, -1.05, -0.4][index % 3] + t * 0.06, pitch: scene.hasHorizon ? 0.32 : 0.72, dist: shot.end ? 5.2 : 4.5, at: [0, 0, 0] };
  }
  return { yaw: Math.atan2(pos[0], pos[2]) + 0.5 + t * 0.05, pitch: 0.26, dist: 1.9, at: [pos[0] * 0.8, pos[1] * 0.8, pos[2] * 0.8] };
}

/** One still frame (the name card), shown before the video is made. */
export function drawPoster(
  canvas: HTMLCanvasElement, chart: StoredChart, shots: ShareShot[], host: string, fonts: { serif: string; sans: string }
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.width = VIDEO_WIDTH;
  canvas.height = VIDEO_HEIGHT;
  const scene = new SkyScene(chart, { horizonLine: 0.31 });
  const index = Math.max(0, shots.findIndex((shot) => shot.big));
  const shot = shots[index];
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  scene.draw(ctx, {
    w: VIDEO_WIDTH, h: VIDEO_HEIGHT, cam: cameraFor(scene, shot, index, 4), clock: 4, intro: 1,
    selected: null, hover: null, time: null, fast: false, labels: false, plain: true,
  });
  drawWords(ctx, prepareWords(shot, VIDEO_WIDTH, VIDEO_HEIGHT, fonts, host), shot.seconds - 2, VIDEO_WIDTH, VIDEO_HEIGHT);
}

export interface RecordOptions {
  canvas: HTMLCanvasElement;
  chart: StoredChart;
  shots: ShareShot[];
  host: string;
  fonts: { serif: string; sans: string };
  /** Already started, with recording on. Null for a silent video. */
  sound: FilmSound | null;
  onProgress: (done: number) => void;
  signal: AbortSignal;
}

/** Plays the cut on the canvas in real time and records it. Resolves with the finished video. */
export function recordFilm({ canvas, chart, shots, host, fonts, sound, onProgress, signal }: RecordOptions): Promise<{ blob: Blob; ext: "mp4" | "webm" }> {
  return new Promise((resolve, reject) => {
    const kind = videoType();
    const ctx = canvas.getContext("2d");
    if (!kind || !ctx || !canvas.captureStream) {
      reject(new Error("unsupported"));
      return;
    }
    canvas.width = VIDEO_WIDTH;
    canvas.height = VIDEO_HEIGHT;
    const scene = new SkyScene(chart, { horizonLine: 0.31 });
    // No rate given: the recorder takes a frame each time the picture changes, and the loop below draws 30 a second.
    const stream = canvas.captureStream();
    for (const track of sound?.stream?.getAudioTracks() ?? []) stream.addTrack(track);

    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(stream, { mimeType: kind.mime, videoBitsPerSecond: 2_600_000, audioBitsPerSecond: 128_000 });
    } catch {
      reject(new Error("unsupported"));
      return;
    }
    const chunks: Blob[] = [];
    recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    recorder.onerror = () => reject(new Error("failed"));

    const total = videoLength(shots);
    const cards = shots.map((shot) => prepareWords(shot, VIDEO_WIDTH, VIDEO_HEIGHT, fonts, host));
    let cam: Camera | null = null;
    /** When the last frame was drawn, when the recording began, and how long the page has spent hidden since. */
    let last = 0;
    let begun = 0;
    let away = 0;
    let hiddenAt = 0;
    let readySince = 0;
    let current = -1;
    let raf = 0;
    let faded = false;

    // If the page is hidden (the phone locks, another app comes forward) nothing can be drawn. The recording and
    // the music wait, and the film's clock leaves that time out, so it carries on from where it was.
    const onHide = () => {
      if (!begun) return;
      if (document.hidden && !hiddenAt) {
        hiddenAt = performance.now();
        if (recorder.state === "recording") recorder.pause();
        sound?.setPaused(true);
      } else if (!document.hidden && hiddenAt) {
        away += performance.now() - hiddenAt;
        hiddenAt = 0;
        if (recorder.state === "paused") recorder.resume();
        sound?.setPaused(false);
      }
    };
    document.addEventListener("visibilitychange", onHide);

    const finish = (ok: boolean) => {
      cancelAnimationFrame(raf);
      signal.removeEventListener("abort", onAbort);
      document.removeEventListener("visibilitychange", onHide);
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => { if (track.kind === "video") track.stop(); });
        if (ok) resolve({ blob: new Blob(chunks, { type: kind.mime.split(";")[0] }), ext: kind.ext });
        else reject(new DOMException("Stopped", "AbortError"));
      };
      if (recorder.state !== "inactive") recorder.stop();
      else recorder.onstop(new Event("stop"));
    };
    const onAbort = () => finish(false);
    signal.addEventListener("abort", onAbort);

    /** Draws the frame for `t` seconds into the film; `dt` is how long since the frame before. */
    const paint = (t: number, dt: number) => {
      const { index, local } = shotAt(shots, t);
      const shot = shots[index];
      const target = cameraFor(scene, shot, index, local);
      if (!cam) cam = { ...target, at: [...(target.at ?? [0, 0, 0])] as [number, number, number], dist: 8, pitch: 1.05 };
      const k = 1 - Math.exp(-dt * 2.1);
      let turn = target.yaw - cam.yaw;
      turn = ((turn + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
      cam.yaw += turn * k;
      cam.pitch += (target.pitch - cam.pitch) * k;
      cam.dist += (target.dist - cam.dist) * k;
      const at = cam.at!;
      const to = target.at ?? [0, 0, 0];
      at[0] += (to[0] - at[0]) * k; at[1] += (to[1] - at[1]) * k; at[2] += (to[2] - at[2]) * k;

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      scene.draw(ctx, {
        w: VIDEO_WIDTH, h: VIDEO_HEIGHT, cam, clock: t, intro: Math.min(1, t / 3),
        selected: shot.focus, hover: null, time: null, fast: false, labels: false, plain: true,
      });
      drawWords(ctx, cards[index], local, VIDEO_WIDTH, VIDEO_HEIGHT, shots[index - 1]);
      // Fade the whole picture out over the last half second.
      if (t > total - 0.5) {
        ctx.globalAlpha = clamp01((t - (total - 0.5)) / 0.5);
        ctx.fillStyle = "#04050d";
        ctx.fillRect(0, 0, VIDEO_WIDTH, VIDEO_HEIGHT);
        ctx.globalAlpha = 1;
      }
      return index;
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (hiddenAt) return;
      // Thirty frames a second is all the video holds. Drawing on every refresh of the screen (up to 120 a second
      // on a phone) only took time away from recording them.
      if (last && now - last < FRAME_MS - 4) return;
      if (!begun) {
        // Before recording: show the opening frame and give the planets' pictures, which are painted in the
        // background, a moment to finish, so the film doesn't open on a stutter.
        if (!readySince) readySince = now;
        paint(0, 0);
        last = now;
        if (scene.pending && now - readySince < WARM_UP_MS) return;
        begun = now;
        recorder.start(250);
        return;
      }
      const t = (now - begun - away) / 1000;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const index = paint(t, dt);
      if (index !== current) {
        current = index;
        const shot = shots[index];
        if (sound?.on) {
          if (shot.big) sound.reveal((["sun", "moon", "asc"] as ReadKey[]).flatMap((k) => longitudeFor(chart, k) ?? []));
          else if (shot.focus) {
            const lon = longitudeFor(chart, shot.focus);
            if (lon != null) sound.note(lon, shot.focus === "sun" ? 1 : 2, 0.4);
          }
        }
      }
      if (!faded && t > total - 1.3) { faded = true; sound?.fade(1.2); }
      onProgress(clamp01(t / total));
      if (t >= total) finish(true);
    };
    raf = requestAnimationFrame(frame);
  });
}
