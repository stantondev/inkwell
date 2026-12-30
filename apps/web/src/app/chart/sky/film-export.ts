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

/** The words of a shot, drawn into the picture. `t` is seconds into the shot. */
export function drawWords(
  ctx: CanvasRenderingContext2D, shot: ShareShot, t: number, w: number, h: number, fonts: { serif: string; sans: string }, host: string
) {
  const fadeOut = clamp01((shot.seconds - t) / 0.45);
  const show = (delay: number) => Math.min(easeOut((t - delay) / 0.8), shot.end ? 1 : fadeOut);
  const rise = (delay: number) => (1 - easeOut((t - delay) / 0.8)) * 22;
  const gold = "#f3d27a";

  // Darken the foot of the picture so words read over anything.
  const shade = ctx.createLinearGradient(0, h * (shot.big || shot.end ? 0.36 : 0.42), 0, h);
  shade.addColorStop(0, "rgba(4, 5, 13, 0)");
  shade.addColorStop(shot.big || shot.end ? 0.3 : 0.5, "rgba(4, 5, 13, 0.62)");
  shade.addColorStop(1, "rgba(4, 5, 13, 0.94)");
  ctx.globalAlpha = 1;
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, w, h);

  const margin = 54;
  const width = w - margin * 2;
  const centred = !!(shot.big || shot.end);
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = centred ? "center" : "left";
  const x = centred ? w / 2 : margin;

  const titleSize = shot.big ? (shot.title.length > 22 ? 78 : 96) : shot.end ? 70 : 72;
  ctx.font = `600 ${titleSize}px ${fonts.serif}`;
  const titleLines = wrap(ctx, shot.title, width);
  const textSize = shot.end ? 44 : 32;
  ctx.font = `${shot.end ? 600 : 400} ${textSize}px ${shot.end ? fonts.serif : fonts.sans}`;
  const textLines = shot.text ? wrap(ctx, shot.text, width) : [];
  const titleHeight = titleLines.length * titleSize * 1.1;
  const textHeight = textLines.length * textSize * 1.45;
  const block = 44 + titleHeight + (textLines.length ? 26 + textHeight : 0);
  let y = centred ? h * 0.7 - block / 2 : h - 190 - block;

  // The small line above.
  ctx.font = `600 23px ${fonts.sans}`;
  spaced(ctx, 4.5);
  ctx.globalAlpha = show(0.15);
  ctx.fillStyle = gold;
  ctx.fillText(shot.kicker.toUpperCase(), x, y + rise(0.15));
  spaced(ctx, 0);
  y += 44;

  // The title.
  ctx.font = `600 ${titleSize}px ${fonts.serif}`;
  ctx.globalAlpha = show(shot.big ? 1 : 0.4);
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
  for (const line of titleLines) {
    y += titleSize * 1.1;
    ctx.fillText(line, x, y - titleSize * 0.2 + rise(shot.big ? 1 : 0.4));
  }
  ctx.shadowBlur = 0;

  // The line or two beneath.
  if (textLines.length) {
    y += 26;
    ctx.font = `${shot.end ? 600 : 400} ${textSize}px ${shot.end ? fonts.serif : fonts.sans}`;
    ctx.globalAlpha = show(shot.big ? 2.1 : 1) * (shot.end ? 1 : 0.95);
    ctx.fillStyle = shot.end ? gold : "#e6e9ff";
    for (const line of textLines) {
      y += textSize * 1.45;
      ctx.fillText(line, x, y - textSize * 0.4 + rise(shot.big ? 2.1 : 1));
    }
  }

  // Where it came from, quietly, on every frame but the last (which says it large).
  if (!shot.end) {
    ctx.textAlign = "center";
    ctx.font = `600 24px ${fonts.serif}`;
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = "#ffffff";
    ctx.fillText(host, w / 2, h - 62);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = "left";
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
  drawWords(ctx, shot, shot.seconds - 2, VIDEO_WIDTH, VIDEO_HEIGHT, fonts, host);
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
    const stream = canvas.captureStream(30);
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
    const starts: number[] = [];
    shots.reduce((at, shot) => { starts.push(at); return at + shot.seconds; }, 0);
    let cam: Camera | null = null;
    let last = 0;
    let begun = 0;
    let current = -1;
    let raf = 0;
    let faded = false;

    const finish = (ok: boolean) => {
      cancelAnimationFrame(raf);
      signal.removeEventListener("abort", onAbort);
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

    const frame = (now: number) => {
      if (!begun) { begun = now; last = now; recorder.start(250); }
      const t = (now - begun) / 1000;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      let index = 0;
      while (index < shots.length - 1 && starts[index + 1] <= t) index++;
      const shot = shots[index];
      const local = t - starts[index];

      if (index !== current) {
        current = index;
        if (sound?.on) {
          if (shot.big) sound.reveal((["sun", "moon", "asc"] as ReadKey[]).flatMap((k) => longitudeFor(chart, k) ?? []));
          else if (shot.focus) {
            const lon = longitudeFor(chart, shot.focus);
            if (lon != null) sound.note(lon, shot.focus === "sun" ? 1 : 2, 0.4);
          }
        }
      }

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
      drawWords(ctx, shot, local, VIDEO_WIDTH, VIDEO_HEIGHT, fonts, host);
      // Fade the whole picture out over the last half second.
      if (t > total - 0.5) {
        ctx.globalAlpha = clamp01((t - (total - 0.5)) / 0.5);
        ctx.fillStyle = "#04050d";
        ctx.fillRect(0, 0, VIDEO_WIDTH, VIDEO_HEIGHT);
        ctx.globalAlpha = 1;
      }
      if (!faded && t > total - 1.3) { faded = true; sound?.fade(1.2); }
      onProgress(clamp01(t / total));
      if (t >= total) { finish(true); return; }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
  });
}
