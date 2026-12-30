"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { StoredChart } from "@/lib/astro/chart";
import type { Transit } from "@/lib/astro/deep";
import type { ReadKey } from "@/lib/astro/read";
import { NATURE_COLOR, SkyScene, type Camera, type Hit } from "./sky/scene";
import styles from "./chart.module.css";

const DAY = 86400000;
const YEAR = 365.2422 * DAY;

const SPEEDS = [
  { label: "A month a second", short: "1 mo/s", ms: 30.44 * DAY },
  { label: "A year a second", short: "1 yr/s", ms: YEAR },
  { label: "Five years a second", short: "5 yr/s", ms: 5 * YEAR },
];

const NAMES: Record<string, string> = {
  sun: "Sun", moon: "Moon", mercury: "Mercury", venus: "Venus", mars: "Mars", jupiter: "Jupiter",
  saturn: "Saturn", uranus: "Uranus", neptune: "Neptune", pluto: "Pluto", asc: "rising point", mc: "midheaven",
};
const CONTACT: Record<Transit["type"], string> = {
  conjunction: "meets", sextile: "helps", square: "presses on", trine: "lifts", opposition: "faces",
};

export interface SkyMark {
  key: string;
  name: string;
  at: number;
  age: number;
}

interface Props {
  chart: StoredChart;
  selected: ReadKey | null;
  onSelect: (key: ReadKey | null) => void;
  /** The birth moment, worked out from the chart. Without it there is no time bar. */
  born: Date | null;
  /** Turning points to mark on the time bar. */
  marks: SkyMark[];
  /** Ask the sky to travel to a moment: change `n` to ask again. */
  jump: { t: number; n: number } | null;
  /** What the picked planet means, shown over the sky when it fills the screen. */
  caption: { title: string; sub: string; text: string } | null;
  /** Change this number to open the sky full screen (the film does, when it ends). */
  enterSignal?: number;
  /** For a sky that isn't the reader's own (the sample on the welcome page): what to call its moment. */
  sample?: { heading: string; moment: string; start: string; here: string };
  /** Stop drawing for now: something else covers the sky and needs the phone's whole attention (the video being made). */
  resting?: boolean;
}

const easeOut = (t: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** The chart as a sky to turn, step into and run forward through time. */
export function ChartSky({ chart, selected, onSelect, born, marks, jump, caption, enterSignal = 0, sample, resting = false }: Props) {
  const restingRef = useRef(resting);
  useEffect(() => { restingRef.current = resting; }, [resting]);
  const here = sample?.here;
  const scene = useMemo(() => new SkyScene(chart, here ? { here } : {}), [chart, here]);
  const home = useMemo<Camera>(
    () => (scene.hasHorizon ? { yaw: 0.62, pitch: 0.3, dist: 3.7 } : { yaw: 0.2, pitch: 0.72, dist: 3.95 }),
    [scene]
  );
  const bornMs = born?.getTime() ?? null;
  const endMs = bornMs == null ? null : Math.min(bornMs + 95 * YEAR, Date.UTC(2099, 0, 1));

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sliderRef = useRef<HTMLInputElement>(null);
  const dateRef = useRef<HTMLSpanElement>(null);

  const [immersive, setImmersive] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [labels, setLabels] = useState(true);
  const [travelling, setTravelling] = useState(false);
  const [chips, setChips] = useState<Transit[]>([]);
  const [touched, setTouched] = useState(false);

  const st = useRef({
    cam: { ...home },
    vel: 0,
    fly: null as Camera | null,
    intro: 0,
    clock: 0,
    drift: true,
    dragging: false,
    dirty: true,
    visible: true,
    reduce: false,
    hover: null as string | null,
    hits: [] as Hit[],
    time: null as number | null,
    warp: null as { from: number; to: number; start: number } | null,
    playing: false,
    speed: SPEEDS[1].ms,
    selected: selected as string | null,
    labels: true,
    fromCanvas: false,
    chipKey: "",
    chipAt: 0,
  });

  const fmt = useMemo(() => new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }), []);
  const sampleSky = !!sample;
  const momentWords = sample?.moment ?? "The moment you were born";

  const showTime = useCallback(() => {
    const s = st.current;
    if (bornMs == null) return;
    const t = s.time ?? bornMs;
    if (sliderRef.current) sliderRef.current.value = String(t);
    if (dateRef.current) {
      const years = Math.max(0, Math.floor((t - bornMs) / YEAR));
      dateRef.current.textContent = s.time == null
        ? momentWords
        : `${fmt.format(new Date(t))} · ${sampleSky ? `${years} ${years === 1 ? "year" : "years"} on` : `age ${years}`}`;
    }
  }, [bornMs, fmt, momentWords, sampleSky]);

  const setTime = useCallback((t: number | null) => {
    const s = st.current;
    s.time = t == null || bornMs == null || t <= bornMs + DAY ? null : Math.min(t, endMs ?? t);
    s.dirty = true;
    setTravelling(s.time != null);
    if (s.time == null) { setChips([]); s.chipKey = ""; }
    showTime();
  }, [bornMs, endMs, showTime]);

  const stop = useCallback(() => {
    st.current.playing = false;
    setPlaying(false);
  }, []);

  const travelTo = useCallback((t: number) => {
    const s = st.current;
    if (bornMs == null) return;
    stop();
    const to = Math.max(bornMs, Math.min(t, endMs ?? t));
    if (s.reduce) { setTime(to); return; }
    s.warp = { from: s.time ?? bornMs, to, start: performance.now() };
    s.drift = false;
    setTravelling(true);
  }, [bornMs, endMs, setTime, stop]);

  // Keep the loop's copy of what React knows.
  useEffect(() => {
    const s = st.current;
    const changed = s.selected !== selected;
    s.selected = selected;
    s.dirty = true;
    if (changed && selected && !s.fromCanvas && s.intro >= 1) {
      const yaw = scene.facing(selected);
      if (yaw != null) {
        // Go round the short way.
        let turn = yaw - s.cam.yaw;
        turn = ((turn + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
        s.fly = { yaw: s.cam.yaw + turn, pitch: s.cam.pitch, dist: Math.min(s.cam.dist, 3.5) };
        s.drift = false;
      }
    }
    s.fromCanvas = false;
  }, [selected, scene]);
  useEffect(() => { st.current.labels = labels; st.current.dirty = true; }, [labels]);
  useEffect(() => { st.current.speed = SPEEDS[speed].ms; }, [speed]);
  useEffect(() => { if (jump) travelTo(jump.t); }, [jump, travelTo]);
  useEffect(() => { showTime(); }, [showTime]);

  // The drawing loop.
  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const s = st.current;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    s.reduce = media.matches;
    if (s.reduce) { s.intro = 1; s.drift = false; }
    const onMedia = () => { s.reduce = media.matches; s.dirty = true; };
    media.addEventListener("change", onMedia);

    let w = 0, h = 0, dpr = 1;
    const size = () => {
      const box = canvas.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = Math.max(1, box.width);
      h = Math.max(1, box.height);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      s.dirty = true;
    };
    size();
    const resize = new ResizeObserver(size);
    resize.observe(canvas);
    const seen = new IntersectionObserver(([entry]) => { s.visible = entry.isIntersecting; s.dirty = true; });
    seen.observe(wrap);

    const start: Camera = { yaw: home.yaw - 2.3, pitch: 1.2, dist: 8.5 };
    let last = performance.now();
    let raf = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!s.visible || restingRef.current || document.hidden || w < 2) return;
      let moving = false;

      if (s.intro < 1) {
        s.intro = Math.min(1, s.intro + dt / 3.1);
        moving = true;
      } else if (s.fly) {
        const k = 1 - Math.exp(-dt * 4.2);
        s.cam.yaw += (s.fly.yaw - s.cam.yaw) * k;
        s.cam.pitch += (s.fly.pitch - s.cam.pitch) * k;
        s.cam.dist += (s.fly.dist - s.cam.dist) * k;
        if (Math.abs(s.fly.yaw - s.cam.yaw) < 0.002 && Math.abs(s.fly.dist - s.cam.dist) < 0.004) s.fly = null;
        moving = true;
      } else if (!s.dragging) {
        if (Math.abs(s.vel) > 0.004) {
          s.cam.yaw += s.vel * dt;
          s.vel *= Math.exp(-dt * 3);
          moving = true;
        } else if (s.drift && !s.reduce) {
          s.cam.yaw += dt * 0.03;
          moving = true;
        }
      }

      let fast = false;
      if (s.warp && bornMs != null) {
        const k = (now - s.warp.start) / 1900;
        const t = s.warp.from + (s.warp.to - s.warp.from) * easeInOut(Math.min(1, k));
        s.time = t <= bornMs + DAY ? null : t;
        fast = k < 0.92;
        if (k >= 1) { s.warp = null; setTravelling(s.time != null); if (s.time == null) { setChips([]); s.chipKey = ""; } }
        showTime();
        moving = true;
      } else if (s.playing && bornMs != null && endMs != null) {
        const t = (s.time ?? bornMs) + s.speed * dt;
        if (t >= endMs) { s.time = endMs; s.playing = false; setPlaying(false); }
        else s.time = t;
        fast = s.speed >= YEAR;
        showTime();
        moving = true;
      }

      if (!s.reduce) { s.clock += dt; moving = true; }
      if (!moving && !s.dirty) return;
      s.dirty = false;

      const e = easeOut(s.intro);
      const cam: Camera = s.intro < 1
        ? {
            yaw: start.yaw + (s.cam.yaw - start.yaw) * e,
            pitch: start.pitch + (s.cam.pitch - start.pitch) * e,
            dist: start.dist + (s.cam.dist - start.dist) * e,
          }
        : s.cam;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      s.hits = scene.draw(ctx, {
        w, h, cam, clock: s.clock, intro: s.intro, selected: s.selected, hover: s.hover,
        time: s.time, fast, labels: s.labels, inSign: true,
      });
      // Planet pictures are painted in the background: until they are all in, draw again even when nothing moves.
      if (scene.pending) s.dirty = true;

      if (s.time != null && now - s.chipAt > 240) {
        s.chipAt = now;
        const top = scene.transits.slice(0, 3);
        const key = top.map((t) => `${t.mover}${t.type}${t.target}`).join();
        if (key !== s.chipKey) { s.chipKey = key; setChips(top); }
      }
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      resize.disconnect();
      seen.disconnect();
      media.removeEventListener("change", onMedia);
    };
  }, [scene, home, bornMs, endMs, showTime]);

  // Pointer, wheel and keys.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const s = st.current;
    const pointers = new Map<number, { x: number; y: number }>();
    let down = { x: 0, y: 0, at: 0, moved: 0 };
    let pinch = 0;
    let lastMove = 0;
    const pitchRange: [number, number] = scene.hasHorizon ? [0.07, 1.45] : [0.2, 1.5];
    // Full screen lets you fly right in among the planets.
    const nearest = () => (canvas.dataset.inside === "1" ? 1.15 : 2.1);

    const wake = () => {
      if (s.intro < 1) {
        // Taking hold mid-flight: land where the camera is now.
        const e = easeOut(s.intro);
        s.cam = {
          yaw: home.yaw - 2.3 + (s.cam.yaw - (home.yaw - 2.3)) * e,
          pitch: 1.2 + (s.cam.pitch - 1.2) * e,
          dist: 8.5 + (s.cam.dist - 8.5) * e,
        };
        s.intro = 1;
        s.fly = { ...home };
      }
      s.drift = false;
      setTouched(true);
    };
    const local = (e: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      return { x: e.clientX - box.left, y: e.clientY - box.top };
    };
    const hitAt = (x: number, y: number): Hit | null => {
      let best: Hit | null = null;
      let bestD = Infinity;
      for (const hit of s.hits) {
        const d = Math.hypot(hit.x - x, hit.y - y);
        if (d <= hit.r && d < bestD) { best = hit; bestD = d; }
      }
      return best;
    };

    const onDown = (e: PointerEvent) => {
      canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 1) {
        down = { x: e.clientX, y: e.clientY, at: performance.now(), moved: 0 };
        s.dragging = true;
        s.vel = 0;
        s.fly = s.intro < 1 ? s.fly : null;
        wake();
      } else if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        pinch = Math.hypot(a.x - b.x, a.y - b.y);
      }
    };
    const onMove = (e: PointerEvent) => {
      const prev = pointers.get(e.pointerId);
      if (!prev) {
        const p = local(e);
        const hit = hitAt(p.x, p.y);
        const key = hit?.key ?? null;
        if (key !== s.hover) { s.hover = key; s.dirty = true; canvas.style.cursor = key ? "pointer" : "grab"; }
        return;
      }
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 1) {
        down.moved += Math.abs(dx) + Math.abs(dy);
        const now = performance.now();
        const dt = Math.max(0.008, (now - lastMove) / 1000);
        lastMove = now;
        s.cam.yaw -= dx * 0.0062;
        s.vel = Math.max(-6, Math.min(6, (-dx * 0.0062) / dt));
        // One finger turns; tilting is for the mouse, two fingers, or once you have stepped inside.
        if (e.pointerType !== "touch" || canvas.dataset.inside === "1") {
          s.cam.pitch = Math.max(pitchRange[0], Math.min(pitchRange[1], s.cam.pitch + dy * 0.0045));
        }
        s.fly = null;
        s.dirty = true;
      } else if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        const gap = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch > 0) s.cam.dist = Math.max(nearest(), Math.min(8, s.cam.dist * (pinch / gap)));
        pinch = gap;
        s.cam.pitch = Math.max(pitchRange[0], Math.min(pitchRange[1], s.cam.pitch + dy * 0.003));
        s.fly = null;
        s.dirty = true;
      }
    };
    const onUp = (e: PointerEvent) => {
      const had = pointers.delete(e.pointerId);
      if (pointers.size < 2) pinch = 0;
      if (pointers.size === 0) {
        s.dragging = false;
        if (had && e.type === "pointerup" && down.moved < 7 && performance.now() - down.at < 600) {
          s.vel = 0;
          const p = local(e);
          const hit = hitAt(p.x, p.y);
          s.fromCanvas = true;
          onSelect(hit ? (hit.key as ReadKey) : null);
        }
      }
    };
    const onLeave = () => {
      if (s.hover) { s.hover = null; s.dirty = true; }
    };
    const onWheel = (e: WheelEvent) => {
      if (canvas.dataset.inside !== "1" && !e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      wake();
      s.cam.dist = Math.max(nearest(), Math.min(8, s.cam.dist * Math.exp(e.deltaY * 0.0016)));
      s.fly = null;
      s.dirty = true;
    };
    const onDouble = (e: MouseEvent) => {
      const box = canvas.getBoundingClientRect();
      if (hitAt(e.clientX - box.left, e.clientY - box.top)) return;
      canvas.dispatchEvent(new CustomEvent("sky-fullscreen", { bubbles: true }));
    };
    canvas.addEventListener("dblclick", onDouble);
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    canvas.addEventListener("pointerleave", onLeave);
    canvas.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      canvas.removeEventListener("dblclick", onDouble);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("wheel", onWheel);
    };
  }, [scene, home, onSelect]);

  // Full screen: the real thing where the browser allows it, and the whole window where it doesn't (iPhones).
  const enter = useCallback(() => {
    setImmersive(true);
    setTouched(false);
    st.current.drift = false;
    const el = wrapRef.current;
    if (el?.requestFullscreen && !document.fullscreenElement) void el.requestFullscreen().catch(() => {});
  }, []);
  const leave = useCallback(() => {
    setImmersive(false);
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
  }, []);
  useEffect(() => {
    const onChange = () => { if (!document.fullscreenElement) setImmersive(false); };
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);
  const entered = useRef(enterSignal);
  useEffect(() => {
    if (enterSignal !== entered.current) { entered.current = enterSignal; enter(); }
  }, [enterSignal, enter]);

  // While it fills the screen, the page behind holds still.
  useEffect(() => {
    if (!immersive) return;
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    st.current.dirty = true;
    // Escape leaves, wherever the keyboard's attention happens to be.
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") leave(); };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = before;
      window.removeEventListener("keydown", onKey);
    };
  }, [immersive, leave]);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const toggle = () => (immersive ? leave() : enter());
    wrap.addEventListener("sky-fullscreen", toggle);
    return () => wrap.removeEventListener("sky-fullscreen", toggle);
  }, [immersive, enter, leave]);

  function zoom(by: number) {
    const s = st.current;
    s.drift = false;
    s.fly = { yaw: s.cam.yaw, pitch: s.cam.pitch, dist: Math.max(immersive ? 1.15 : 2.1, Math.min(8, s.cam.dist * by)) };
    if (s.reduce) { s.cam.dist = s.fly.dist; s.fly = null; s.dirty = true; }
  }

  function onKey(e: React.KeyboardEvent) {
    const s = st.current;
    const turn = (yaw: number, pitch: number) => {
      s.drift = false;
      s.fly = null;
      s.cam.yaw += yaw;
      s.cam.pitch = Math.max(0.07, Math.min(1.45, s.cam.pitch + pitch));
      s.dirty = true;
      e.preventDefault();
    };
    if (e.key === "ArrowLeft") turn(0.14, 0);
    else if (e.key === "ArrowRight") turn(-0.14, 0);
    else if (e.key === "ArrowUp") turn(0, 0.08);
    else if (e.key === "ArrowDown") turn(0, -0.08);
    else if (e.key === "+" || e.key === "=") { zoom(0.85); e.preventDefault(); }
    else if (e.key === "-") { zoom(1.18); e.preventDefault(); }
    else if (e.key === "Escape" && immersive) { leave(); e.preventDefault(); }
    else if (e.key === "f" || e.key === "F") { if (immersive) leave(); else enter(); e.preventDefault(); }
  }

  function togglePlay() {
    const s = st.current;
    if (bornMs == null || endMs == null) return;
    if (s.playing) { stop(); return; }
    if ((s.time ?? bornMs) >= endMs - DAY) s.time = null;
    s.warp = null;
    s.playing = true;
    s.drift = false;
    setPlaying(true);
    setTravelling(true);
    setTouched(true);
  }

  function reset() {
    const s = st.current;
    s.fly = { ...home };
    s.vel = 0;
    if (s.reduce) { s.cam = { ...home }; s.fly = null; s.dirty = true; }
  }

  const span = bornMs != null && endMs != null ? endMs - bornMs : 1;

  return (
    <div
      ref={wrapRef}
      className={`${styles.sky} ${immersive ? styles.skyInside : ""}`}
      onKeyDown={onKey}
    >
      <canvas
        ref={canvasRef}
        className={styles.skyCanvas}
        data-inside={immersive ? "1" : "0"}
        tabIndex={0}
        role="img"
        aria-label={sample ? "A sample birth chart as a sky you can turn." : "Your birth chart as a sky you can turn. The planets are listed with their readings below."}
      />

      <div className={styles.skyTop}>
        <div className={styles.skyTitle}>
          <strong>{travelling ? (sample ? "The sky moving over this chart" : "The sky moving over your chart") : sample ? sample.heading : scene.hasHorizon ? "The sky when you were born" : "Your planets around the zodiac"}</strong>
          <span>
            {travelling
              ? `The planets are where they stand on this date. Dotted circles mark where each stood ${sample ? "at the start" : "when you were born"}, and beams show where the two meet.`
              : scene.hasHorizon
                ? "Above the ground is what was overhead. Under it is what was below the horizon."
                : "Add a birth time to see the horizon and the houses."}
          </span>
        </div>
        <div className={styles.skyTools}>
          <button type="button" onClick={() => zoom(0.82)} aria-label="Move closer" title="Closer">+</button>
          <button type="button" onClick={() => zoom(1.22)} aria-label="Move back" title="Further">−</button>
          <button type="button" onClick={() => setLabels((v) => !v)} aria-pressed={labels} title="Names on or off">Aa</button>
          <button type="button" onClick={reset} title="Back to the first view">Reset</button>
          <button type="button" className={styles.skyEnter} onClick={() => (immersive ? leave() : enter())} title="Full screen (F)">
            <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              {immersive ? <path d="M6 2v4H2M10 2v4h4M6 14v-4H2M10 14v-4h4" /> : <path d="M2 6V2h4M14 6V2h-4M2 10v4h4M14 10v4h-4" />}
            </svg>
            {immersive ? "Exit full screen" : "Full screen"}
          </button>
        </div>
      </div>

      {!touched && (
        <p className={styles.skyHint} aria-hidden="true">
          {immersive ? "Drag to look around. Scroll or pinch to move in. Tap a planet to read it." : "Drag to turn the sky. Tap a planet to read it."}
        </p>
      )}

      {immersive && caption && (
        <aside className={styles.skyCaption}>
          <strong>{caption.title}</strong>
          <em>{caption.sub}</em>
          <p>{caption.text}</p>
        </aside>
      )}

      <div className={styles.skyBottom}>
        {chips.length > 0 && (
          <ul className={styles.skyChips} aria-live="off">
            {chips.map((chip) => (
              <li key={`${chip.mover}${chip.type}${chip.target}`} style={{ borderColor: NATURE_COLOR[chip.nature] }}>
                <i style={{ background: NATURE_COLOR[chip.nature] }} />
                {NAMES[chip.mover]} {CONTACT[chip.type]} {sample ? "its" : "your"} {NAMES[chip.target]}
                <small>{chip.orb < 0.25 ? "exact" : `${chip.orb.toFixed(1)}°`}</small>
              </li>
            ))}
          </ul>
        )}

        {bornMs != null && endMs != null && (
          <div className={styles.skyTime}>
            <button type="button" className={styles.skyPlay} onClick={togglePlay} aria-label={playing ? "Pause" : sample ? "Play the years forward" : "Play your life forward"}>
              {playing ? (
                <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4 3h3v10H4zM9 3h3v10H9z" fill="currentColor" /></svg>
              ) : (
                <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4.5 2.5v11l9-5.5z" fill="currentColor" /></svg>
              )}
            </button>
            <div className={styles.skyTrack}>
              <div className={styles.skyMarks} aria-hidden="true">
                {marks.map((mark) => (
                  <button
                    key={`${mark.key}${mark.at}`}
                    type="button"
                    tabIndex={-1}
                    title={`${mark.name}, age ${Math.round(mark.age)}`}
                    style={{ left: `${((mark.at - bornMs) / span) * 100}%` }}
                    onClick={() => travelTo(mark.at)}
                  />
                ))}
                <span style={{ left: `${Math.min(100, ((Date.now() - bornMs) / span) * 100)}%` }} suppressHydrationWarning />
              </div>
              <input
                ref={sliderRef}
                type="range"
                min={bornMs}
                max={endMs}
                step={DAY}
                defaultValue={bornMs}
                aria-label="Move through time"
                onInput={(e) => { stop(); st.current.warp = null; st.current.drift = false; setTouched(true); setTime(Number((e.target as HTMLInputElement).value)); }}
              />
            </div>
            <span ref={dateRef} className={styles.skyDate}>{momentWords}</span>
            <div className={styles.skyJumps}>
              <button type="button" onClick={() => travelTo(bornMs)} disabled={!travelling}>{sample?.start ?? "Birth"}</button>
              <button type="button" onClick={() => travelTo(Date.now())}>Today</button>
              <button type="button" onClick={() => setSpeed((v) => (v + 1) % SPEEDS.length)} title={`Speed: ${SPEEDS[speed].label}`}>
                {SPEEDS[speed].short}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
