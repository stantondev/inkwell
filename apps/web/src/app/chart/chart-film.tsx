"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { StoredChart } from "@/lib/astro/chart";
import { longitudeFor, type ChartReading, type ReadKey } from "@/lib/astro/read";
import type { Named } from "@/lib/astro/words/trios/types";
import { scriptFor, type Shot } from "./sky/film-script";
import { FilmSound } from "./sky/film-sound";
import { SkyScene, type Camera } from "./sky/scene";
import styles from "./chart.module.css";

interface Props {
  chart: StoredChart;
  reading: ChartReading;
  trio: Named | null;
  born: Date | null;
  onClose: () => void;
  /** Close the film and open the sky full screen. */
  onExplore: () => void;
  /** Close the film and make a video of it to share. */
  onShare: () => void;
}

/** A short film of the chart: the same sky, a moving camera, and what stands out. */
export function ChartFilm({ chart, reading, trio, born, onClose, onExplore, onShare }: Props) {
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

  const pause = useCallback((on: boolean) => {
    st.current.paused = on;
    setPaused(on);
    sound.current?.setPaused(on);
  }, []);

  // A quick tap moves on; a press held down stops the film for as long as it is held.
  const press = useRef({ held: false, timer: 0 });
  const pressDown = () => {
    press.current.held = false;
    window.clearTimeout(press.current.timer);
    press.current.timer = window.setTimeout(() => { press.current.held = true; pause(true); }, 280);
  };
  const pressUp = (step: number) => {
    window.clearTimeout(press.current.timer);
    if (press.current.held) { press.current.held = false; pause(false); }
    else if (step) { if (st.current.paused) pause(false); go(st.current.index + step); }
  };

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
      else if (e.key === " ") { e.preventDefault(); pause(!s.paused); }
    };
    window.addEventListener("keydown", onKey, true);
    return () => {
      document.body.style.overflow = before;
      window.removeEventListener("keydown", onKey, true);
      sound.current?.stop();
    };
  }, [close, go, pause]);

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
        selected: playing ? shot.focus : null, hover: null, time: null, fast: false, labels: false, inSign: true,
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
          {([[-1, styles.filmTapBack, "Back"], [1, styles.filmTapNext, "Next"]] as const).map(([step, side, label]) => (
            <button
              key={label}
              type="button"
              className={`${styles.filmTap} ${side}`}
              aria-label={label}
              onPointerDown={pressDown}
              onPointerUp={() => pressUp(step)}
              onPointerCancel={() => pressUp(0)}
              onPointerLeave={() => pressUp(0)}
              onContextMenu={(e) => e.preventDefault()}
              onClick={(e) => { if (e.detail === 0) go(st.current.index + step); }}
            />
          ))}
        </>
      )}

      <div className={styles.filmBars} ref={barsRef} aria-hidden="true">
        {shots.map((s) => <span key={s.id}><i /></span>)}
      </div>

      <div className={styles.filmTools}>
        {phase === "playing" && (
          <button
            type="button"
            onClick={() => pause(!st.current.paused)}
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
            About four minutes at an easy reading pace; tap to move on sooner, hold to pause. Your Sun, Moon and
            rising sign, what they make together, and what stands out in the rest. Drawn on your device from your own
            chart.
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
          {shot.term && <p className={styles.filmTerm}>{shot.term}</p>}
        </div>
      )}
      {phase === "playing" && (
        <p className={styles.filmHint} aria-hidden="true">{paused ? "Paused" : "Tap to go on · hold to pause"}</p>
      )}

      {phase === "done" && (
        <div className={styles.filmCard}>
          <p className={styles.filmKicker}>{trio ? "You are" : "That was"}</p>
          <h2 className={styles.filmName}>{trio?.name ?? "your sky"}</h2>
          <div className={styles.filmActions}>
            <button type="button" className={styles.filmPrimary} onClick={() => { sound.current?.stop(); sound.current = null; onExplore(); }}>Explore your sky, full screen</button>
            <button type="button" className={styles.filmSecondary} onClick={() => { sound.current?.stop(); sound.current = null; onShare(); }}>Share this as a video</button>
            <button type="button" className={styles.filmSecondary} onClick={close}>Back to the chart</button>
            <button type="button" className={styles.filmSecondary} onClick={() => begin(hadSound.current)}>Watch again</button>
          </div>
        </div>
      )}
    </div>,
    document.body
  );
}
