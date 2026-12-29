"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { StoredChart } from "@/lib/astro/chart";
import { sectOf } from "@/lib/astro/deep";
import { longitudeFor, type ChartReading, type ReadKey } from "@/lib/astro/read";
import { POINT_WORDS } from "@/lib/astro/words";
import type { Named } from "@/lib/astro/words/trios/types";
import { FilmSound } from "./sky/film-sound";
import { SkyScene, type Camera } from "./sky/scene";
import styles from "./chart.module.css";

interface Shot {
  id: string;
  seconds: number;
  /** What the camera moves in on, and what lights up. Null is the whole sky. */
  focus: ReadKey | null;
  kicker: string;
  title: string;
  text: string;
  /** The name card: set large, in the middle. */
  big?: boolean;
}

interface Props {
  chart: StoredChart;
  reading: ChartReading;
  trio: Named | null;
  born: Date | null;
  onClose: () => void;
}

const firstSentence = (text: string) => {
  const cut = text.search(/[.!?](\s|$)/);
  return cut < 0 ? text : text.slice(0, cut + 1);
};
const sentence = (words: string[]) => {
  const joined = words.join(", ");
  return joined ? `${joined[0].toUpperCase()}${joined.slice(1)}.` : "";
};

/** The shots, in order, from what this chart actually has. */
function scriptFor(chart: StoredChart, reading: ChartReading, trio: Named | null, born: Date | null): Shot[] {
  const { byKey, portrait, aspects, patterns } = reading;
  const shots: Shot[] = [];
  const sun = byKey.get("sun")!;
  const moon = byKey.get("moon")!;
  const rising = byKey.get("asc");
  const gift = (key: ReadKey) => {
    const r = byKey.get(key)!;
    return r.notes.find((n) => n.kind === "gift")?.text ?? firstSentence(r.lead);
  };
  const date = born
    ? new Intl.DateTimeFormat(undefined, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(born)
    : null;

  shots.push({
    id: "open", seconds: 5.5, focus: null,
    kicker: date ?? "The moment you were born",
    title: "This was the sky.",
    text: chart.has_time ? "Every planet where it stood, the ground beneath you, the stars turning overhead." : "Every planet where it stood that day.",
  });
  shots.push({ id: "sun", seconds: 7, focus: "sun", kicker: "Your Sun: who you are at heart", title: `Sun in ${sun.signName}`, text: gift("sun") });
  shots.push({ id: "moon", seconds: 7, focus: "moon", kicker: "Your Moon: what you need to feel safe", title: `Moon in ${moon.signName}`, text: gift("moon") });
  if (rising) {
    shots.push({ id: "rising", seconds: 7, focus: "asc", kicker: "Your rising sign: how you meet the world", title: `${rising.signName} rising`, text: gift("asc") });
  }
  shots.push({
    id: "name", seconds: 9, focus: null, big: true,
    kicker: rising ? "Sun, Moon and rising, together" : "Sun and Moon, together",
    title: trio?.name ?? "A sky of your own",
    text: trio?.line ?? portrait.blend ?? "",
  });
  if (portrait.strongest) {
    const s = portrait.strongest;
    shots.push({
      id: "loud", seconds: 7.5, focus: s.planet,
      kicker: "The loudest voice in your chart",
      title: POINT_WORDS[s.planet].name,
      text: `${sentence(s.reasons.slice(0, 3))} ${firstSentence(s.text)}`.trim(),
    });
  }
  if (aspects[0]) {
    const a = aspects[0];
    shots.push({
      id: "tight", seconds: 8, focus: a.a as ReadKey,
      kicker: `Your tightest aspect, ${a.orb < 0.1 ? "exact" : `${a.orb.toFixed(1)}° from exact`}`,
      title: a.title,
      text: `${a.plain} ${firstSentence(a.text)}`,
    });
  }
  const shape = patterns.find((p) => p.type !== "stellium" && p.texts.length) ?? patterns.find((p) => p.texts.length);
  if (shape) {
    shots.push({
      id: "pattern", seconds: 7.5, focus: shape.planets[0],
      kicker: shape.type === "stellium" ? "Where your planets crowd together" : "A shape your planets make",
      title: shape.name,
      text: `${shape.planets.map((p) => POINT_WORDS[p].name).join(", ")}. ${firstSentence(shape.texts[0])}`,
    });
  } else if (portrait.stars[0]) {
    const star = portrait.stars[0];
    const note = [...byKey.values()].flatMap((r) => r.notes).find((n) => n.kind === "star");
    shots.push({
      id: "star", seconds: 7.5, focus: null,
      kicker: "A star you were born with",
      title: star.name,
      text: `${star.with} stood within a degree of it. ${note ? firstSentence(note.text) : ""}`.trim(),
    });
  } else {
    shots.push({
      id: "shape", seconds: 7, focus: null,
      kicker: "The shape of the whole chart",
      title: portrait.shape.name,
      text: firstSentence(portrait.shape.about),
    });
  }
  const sect = sectOf(chart);
  if (sect && portrait.sect) {
    const above = [...byKey.values()].filter((r) => r.house != null && r.house >= 7 && r.key !== "fortune" && r.key !== "node" && r.key !== "chiron" && r.key !== "lilith").length;
    shots.push({
      id: "sect", seconds: 7, focus: null,
      kicker: `${above} of your ten planets were above the horizon`,
      title: sect === "day" ? "Born by day" : "Born by night",
      text: firstSentence(portrait.sect.about),
    });
  }
  shots.push({
    id: "close", seconds: 6.5, focus: null,
    kicker: "One sky",
    title: "No one else has this one.",
    text: "The same three signs come round again. Every planet where yours stood does not.",
  });
  return shots;
}

/** A short film of the chart: the same sky, a moving camera, and what stands out. */
export function ChartFilm({ chart, reading, trio, born, onClose }: Props) {
  const scene = useMemo(() => new SkyScene(chart, { horizonLine: 0.44 }), [chart]);
  const shots = useMemo(() => scriptFor(chart, reading, trio, born), [chart, reading, trio, born]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const barsRef = useRef<HTMLDivElement>(null);
  const startRef = useRef<HTMLButtonElement>(null);
  const sound = useRef<FilmSound | null>(null);
  const hadSound = useRef(false);
  const [phase, setPhase] = useState<"ready" | "playing" | "done">("ready");
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const st = useRef({ index: 0, elapsed: 0, paused: false, phase: "ready" as "ready" | "playing" | "done", clock: 0, intro: 0, cam: null as Camera | null, reduce: false });

  const wide = useCallback((turn: number): Camera => ({
    yaw: 0.62 + turn, pitch: scene.hasHorizon ? 0.3 : 0.7, dist: 4.3, at: [0, 0, 0],
  }), [scene]);

  const cameraFor = useCallback((shot: Shot, t: number): Camera => {
    // Wide shots stay within a third of a turn of the front: side on, the tilted ring closes to a line.
    if (!shot.focus) return wide([0, -1.05, -0.4][st.current.index % 3] + t * 0.05);
    const pos = scene.positionOf(shot.focus);
    if (!pos) return wide(t * 0.05);
    return {
      yaw: Math.atan2(pos[0], pos[2]) + 0.55 + t * 0.045,
      pitch: 0.26,
      dist: 1.75,
      at: [pos[0] * 0.8, pos[1] * 0.8, pos[2] * 0.8],
    };
  }, [scene, wide]);

  const go = useCallback((to: number) => {
    const s = st.current;
    if (to >= shots.length) {
      s.phase = "done";
      setPhase("done");
      return;
    }
    const next = Math.max(0, to);
    s.index = next;
    s.elapsed = 0;
    setIndex(next);
    const shot = shots[next];
    const player = sound.current;
    if (player?.on) {
      if (shot.id === "name") {
        player.reveal((["sun", "moon", "asc"] as ReadKey[]).flatMap((k) => longitudeFor(chart, k) ?? []));
      } else if (shot.focus) {
        const lon = longitudeFor(chart, shot.focus);
        if (lon != null) player.note(lon, shot.focus === "sun" ? 1 : 2, 0.5);
      }
    }
  }, [shots, chart]);

  function begin(withSound: boolean) {
    sound.current?.stop();
    sound.current = null;
    hadSound.current = withSound;
    if (withSound) {
      sound.current = new FilmSound();
      sound.current.start(reading.byKey.get("sun")!.sign);
    }
    const s = st.current;
    s.phase = "playing";
    s.intro = s.reduce ? 1 : 0;
    s.cam = null;
    s.paused = false;
    setPaused(false);
    setPhase("playing");
    go(0);
  }

  const close = useCallback(() => {
    sound.current?.stop();
    sound.current = null;
    onClose();
  }, [onClose]);

  useEffect(() => { startRef.current?.focus(); }, []);

  // Hold the page still behind the film, and listen for keys.
  useEffect(() => {
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      const s = st.current;
      if (e.key === "Escape") { e.stopPropagation(); close(); }
      else if (s.phase !== "playing") return;
      else if (e.key === "ArrowRight") go(s.index + 1);
      else if (e.key === "ArrowLeft") go(s.index - 1);
      else if (e.key === " ") { e.preventDefault(); s.paused = !s.paused; setPaused(s.paused); sound.current?.setPaused(s.paused); }
    };
    window.addEventListener("keydown", onKey, true);
    return () => {
      document.body.style.overflow = before;
      window.removeEventListener("keydown", onKey, true);
      sound.current?.stop();
    };
  }, [close, go]);

  // The picture.
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const s = st.current;
    s.reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0, h = 0, dpr = 1;
    const size = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    };
    size();
    window.addEventListener("resize", size);
    let last = performance.now();
    let raf = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (document.hidden) return;
      const playing = s.phase === "playing";
      if (!s.reduce) s.clock += dt;
      if (playing && !s.paused) {
        s.elapsed += dt;
        s.intro = Math.min(1, s.intro + dt / 3.4);
        const shot = shots[s.index];
        if (s.elapsed >= shot.seconds) go(s.index + 1);
      }
      const shot = shots[Math.min(s.index, shots.length - 1)];
      const target = s.phase === "ready"
        ? { yaw: 0.62 + s.clock * 0.04, pitch: 0.95, dist: 7.5, at: [0, 0, 0] as [number, number, number] }
        : s.phase === "done" ? wide(s.clock * 0.04) : cameraFor(shot, s.elapsed);
      if (!s.cam || s.reduce) s.cam = { ...target, at: [...(target.at ?? [0, 0, 0])] as [number, number, number] };
      else {
        // Ease toward the shot's camera; turn the short way round.
        const k = 1 - Math.exp(-dt * 1.9);
        let turn = target.yaw - s.cam.yaw;
        turn = ((turn + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
        s.cam.yaw += turn * k;
        s.cam.pitch += (target.pitch - s.cam.pitch) * k;
        s.cam.dist += (target.dist - s.cam.dist) * k;
        const at = s.cam.at!;
        const to = target.at ?? [0, 0, 0];
        at[0] += (to[0] - at[0]) * k; at[1] += (to[1] - at[1]) * k; at[2] += (to[2] - at[2]) * k;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      scene.draw(ctx, {
        w, h, cam: s.cam, clock: s.clock, intro: s.phase === "ready" ? 0.12 : s.phase === "done" ? 1 : s.intro,
        selected: playing ? shot.focus : null, hover: null, time: null, fast: false, labels: false,
      });
      // The story bars along the top.
      const bars = barsRef.current?.children;
      if (bars) {
        for (let i = 0; i < bars.length; i++) {
          const fill = (bars[i] as HTMLElement).firstElementChild as HTMLElement | null;
          const amount = s.phase === "done" || i < s.index ? 1 : i === s.index && playing ? Math.min(1, s.elapsed / shots[i].seconds) : 0;
          if (fill) fill.style.transform = `scaleX(${amount})`;
        }
      }
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", size);
    };
  }, [scene, shots, go, cameraFor, wide]);

  // The film only ever opens from a press in the browser, so there is always a document to put it in.
  if (typeof document === "undefined") return null;
  const shot = shots[Math.min(index, shots.length - 1)];

  return createPortal(
    <div className={styles.film} role="dialog" aria-modal="true" aria-label="A film of your chart">
      <canvas ref={canvasRef} className={styles.filmCanvas} aria-hidden="true" />

      {phase === "playing" && (
        <>
          <button type="button" className={`${styles.filmTap} ${styles.filmTapBack}`} aria-label="Back" onClick={() => go(st.current.index - 1)} />
          <button type="button" className={`${styles.filmTap} ${styles.filmTapNext}`} aria-label="Next" onClick={() => go(st.current.index + 1)} />
        </>
      )}

      <div className={styles.filmBars} ref={barsRef} aria-hidden="true">
        {shots.map((s) => <span key={s.id}><i /></span>)}
      </div>

      <div className={styles.filmTools}>
        {phase === "playing" && (
          <button
            type="button"
            onClick={() => { st.current.paused = !st.current.paused; setPaused(st.current.paused); sound.current?.setPaused(st.current.paused); }}
            aria-label={paused ? "Play" : "Pause"}
          >
            {paused ? "Play" : "Pause"}
          </button>
        )}
        <button type="button" onClick={close} aria-label="Close the film">Close</button>
      </div>

      {phase === "ready" && (
        <div className={styles.filmCard}>
          <p className={styles.filmKicker}>A short film of your chart</p>
          <h2 className={styles.filmName}>{trio?.name ?? "Your sky"}</h2>
          <p className={styles.filmText}>
            About a minute. Your Sun, Moon and rising sign, what they make together, and what stands out in the rest.
            Drawn on your device from your own chart.
          </p>
          <div className={styles.filmActions}>
            <button ref={startRef} type="button" className={styles.filmPrimary} onClick={() => begin(true)}>Play with sound</button>
            <button type="button" className={styles.filmSecondary} onClick={() => begin(false)}>Play without sound</button>
            <button type="button" className={styles.filmSecondary} onClick={close}>Not now</button>
          </div>
        </div>
      )}

      {phase === "playing" && (
        <div key={shot.id} className={`${styles.filmWords} ${shot.big ? styles.filmWordsBig : ""}`} aria-live="polite">
          <p className={styles.filmKicker}>{shot.kicker}</p>
          <h2 className={shot.big ? styles.filmName : styles.filmTitle}>{shot.title}</h2>
          {shot.text && <p className={styles.filmText}>{shot.text}</p>}
        </div>
      )}

      {phase === "done" && (
        <div className={styles.filmCard}>
          <p className={styles.filmKicker}>{trio ? "You are" : "That was"}</p>
          <h2 className={styles.filmName}>{trio?.name ?? "your sky"}</h2>
          <div className={styles.filmActions}>
            <button type="button" className={styles.filmPrimary} onClick={close}>Explore your sky</button>
            <button type="button" className={styles.filmSecondary} onClick={() => begin(hadSound.current)}>Watch again</button>
          </div>
        </div>
      )}
    </div>,
    document.body
  );
}
