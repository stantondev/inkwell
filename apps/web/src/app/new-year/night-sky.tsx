"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import { NightScene, type Mood } from "./night-scene";
import styles from "./new-year.module.css";

export interface NightSkyHandle {
  burn: (el: Element, ms: number) => void;
  scroll: (top: number) => void;
}

/** The canvas behind the page. With reduced motion it is drawn only when something changes. */
export const NightSky = forwardRef<NightSkyHandle, { mood: Omit<Mood, "moonSize"> & { big: boolean } }>(function NightSky({ mood }, ref) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<NightScene | null>(null);
  const still = usePrefersReducedMotion();
  const wanted = useRef(mood);

  const sized = (): Mood => {
    const box = canvas.current?.getBoundingClientRect();
    const w = box?.width ?? 800, h = box?.height ?? 800;
    const m = wanted.current;
    return { ...m, moonSize: m.big ? Math.min(w * 0.2, h * 0.135, 132) : Math.min(w * 0.115, h * 0.068, 62) };
  };

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const night = new NightScene(el, sized(), still);
    scene.current = night;
    let frame = 0, last = 0;
    const loop = (t: number) => {
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016;
      last = t;
      night.step(dt);
      night.draw();
      frame = requestAnimationFrame(loop);
    };
    const once = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(() => night.draw()); };
    night.onChange = still ? once : () => {};
    night.set(sized());
    if (!still) frame = requestAnimationFrame(loop);
    const seen = new ResizeObserver(() => { night.resize(); night.set(sized()); });
    seen.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      seen.disconnect();
      night.destroy();
      scene.current = null;
    };
    // `sized` reads refs only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [still]);

  useEffect(() => {
    wanted.current = mood;
    scene.current?.set(sized());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mood.turn, mood.moonY, mood.big, mood.lights, mood.fireworks]);

  useImperativeHandle(ref, () => ({
    scroll: (top) => scene.current?.scroll(top),
    burn(el, ms) {
      const r = el.getBoundingClientRect(), box = canvas.current?.getBoundingClientRect();
      if (!box) return;
      scene.current?.burn({ left: r.left - box.left, right: r.right - box.left, top: r.top - box.top, bottom: r.bottom - box.top }, ms);
    },
  }), []);

  return <canvas ref={canvas} className={styles.sky} aria-hidden="true" />;
});
