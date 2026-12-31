"use client";

import { useCallback, useEffect, useLayoutEffect, useRef } from "react";

import { clearAllStickers } from "@/app/[username]/sticker-text-guard";
import type { LookId } from "@/lib/page-looks";
import { swipeOutcome } from "@/lib/sticker-gestures";
import { calm, tapFeel } from "./feel";
import s from "./decorate.module.css";

export type Dress = LookId | null;

/**
 * Swiping the page sideways pulls the next Look across it, with the writer's
 * own words already in it.
 *
 * Every Look is the same HTML with a different `data-look` (lib/page-looks.ts),
 * so the page coming in is a plain copy of the page on screen with that one
 * attribute changed: no drawing, no loading, ready in the time a finger takes
 * to start moving. The copy sits on top, uncovered as far as the finger has
 * gone. When it's let go the real page changes underneath and the copy goes.
 */
export function useWipe({
  wrap,
  stage,
  ownPage,
  lookPage,
  order,
  current,
  enabled,
  onChange,
}: {
  /** The box around the scrolling page; copies are laid over it. */
  wrap: React.RefObject<HTMLElement | null>;
  stage: React.RefObject<HTMLElement | null>;
  ownPage: React.RefObject<HTMLElement | null>;
  lookPage: React.RefObject<HTMLElement | null>;
  order: Dress[];
  current: Dress;
  enabled: boolean;
  onChange: (to: Dress) => void;
}) {
  const live = useRef({ order, current, enabled, onChange });
  useEffect(() => {
    live.current = { order, current, enabled, onChange };
  });
  const copy = useRef<{ layer: HTMLElement; edge: HTMLElement; to: Dress; dir: 1 | -1; at: number } | null>(null);
  const frame = useRef(0);
  const settled = useRef(true);
  const peeking = useRef(false);

  const drop = useCallback(() => {
    cancelAnimationFrame(frame.current);
    copy.current?.layer.remove();
    copy.current?.edge.remove();
    copy.current = null;
    settled.current = true;
    peeking.current = false;
  }, []);

  /** Uncover the copy: 0 not at all, 1 all of it. */
  const reveal = useCallback((at: number) => {
    const c = copy.current;
    if (!c) return;
    c.at = Math.min(1, Math.max(0, at));
    const hidden = `${((1 - c.at) * 100).toFixed(3)}%`;
    c.layer.style.clipPath = c.dir === 1 ? `inset(0 0 0 ${hidden})` : `inset(0 ${hidden} 0 0)`;
    c.edge.style.left = c.dir === 1 ? hidden : `${(c.at * 100).toFixed(3)}%`;
    c.edge.style.opacity = c.at > 0.005 && c.at < 0.995 ? "1" : "0";
  }, []);

  const open = useCallback(
    (to: Dress, dir: 1 | -1) => {
      drop();
      const source = to ? lookPage.current : ownPage.current;
      if (!wrap.current || !stage.current || !source) return false;
      const page = source.cloneNode(true) as HTMLElement;
      page.hidden = false;
      const dressed = page.querySelector<HTMLElement>("[data-look]");
      if (dressed && to) dressed.dataset.look = to;
      // A copied player would start loading itself again.
      page.querySelectorAll("iframe").forEach((f) => f.replaceWith(Object.assign(document.createElement("div"), { className: s.quiet })));
      const layer = document.createElement("div");
      layer.className = s.wipe;
      layer.setAttribute("aria-hidden", "true");
      layer.inert = true;
      layer.append(page);
      const edge = document.createElement("div");
      edge.className = s.wipeEdge;
      edge.dataset.dir = dir === 1 ? "left" : "right";
      wrap.current.append(layer, edge);
      clearAllStickers(page);
      page.style.transform = `translateY(${-Math.min(stage.current.scrollTop, Math.max(0, page.scrollHeight - stage.current.clientHeight))}px)`;
      copy.current = { layer, edge, to, dir, at: 0 };
      settled.current = false;
      reveal(0);
      return true;
    },
    [drop, lookPage, ownPage, reveal, stage, wrap],
  );

  const settle = useCallback(
    (target: 0 | 1, ms: number) => {
      const c = copy.current;
      if (!c) return;
      cancelAnimationFrame(frame.current);
      const from = c.at;
      const t0 = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - t0) / ms);
        reveal(from + (target - from) * (1 - (1 - t) ** 3));
        if (t < 1) {
          frame.current = requestAnimationFrame(step);
          return;
        }
        if (target === 0) {
          drop();
          return;
        }
        // The page underneath changes in one go, not through its own slow fade.
        const under = lookPage.current?.querySelector<HTMLElement>("[data-look]");
        if (under) under.dataset.instant = "";
        tapFeel("light");
        settled.current = true;
        live.current.onChange(c.to);
      };
      frame.current = requestAnimationFrame(step);
    },
    [drop, lookPage, reveal],
  );

  // The real page has changed: take the copy away in the same frame.
  useLayoutEffect(() => {
    clearAllStickers(current ? lookPage.current : ownPage.current);
    if (copy.current && copy.current.to === current && settled.current) drop();
    const under = lookPage.current?.querySelector<HTMLElement>("[data-look]");
    if (!under?.hasAttribute("data-instant")) return;
    const id = requestAnimationFrame(() => requestAnimationFrame(() => delete under.dataset.instant));
    return () => cancelAnimationFrame(id);
  }, [current, drop, lookPage, ownPage]);

  /** Change to a Look picked from the list, or by the arrow keys. */
  const go = useCallback(
    (to: Dress, way?: 1 | -1) => {
      const { order: all, current: now, onChange: change } = live.current;
      if (to === now) return;
      if (peeking.current) drop(); // only a hint: the choice comes first
      if (!settled.current) return;
      const dir = way ?? (all.indexOf(to) > all.indexOf(now) ? 1 : -1);
      if (calm() || !open(to, dir)) {
        const under = lookPage.current?.querySelector<HTMLElement>("[data-look]");
        if (under) under.dataset.instant = "";
        change(to);
        return;
      }
      settle(1, 460);
    },
    [drop, lookPage, open, settle],
  );

  const step = useCallback(
    (dir: 1 | -1) => {
      const { order: all, current: now } = live.current;
      go(all[(all.indexOf(now) + dir + all.length) % all.length], dir);
    },
    [go],
  );

  /** A glimpse of the next Look at the page's edge, to show that it swipes. */
  const peek = useCallback(() => {
    const { order: all, current: now } = live.current;
    if (calm() || !settled.current) return;
    if (!open(all[(all.indexOf(now) + 1) % all.length], 1)) return;
    peeking.current = true;
    const t0 = performance.now();
    const run = (t: number) => {
      const p = (t - t0) / 1150;
      if (p >= 1 || !copy.current) {
        drop();
        return;
      }
      reveal(0.2 * Math.sin(Math.PI * p) ** 1.4);
      frame.current = requestAnimationFrame(run);
    };
    frame.current = requestAnimationFrame(run);
  }, [drop, open, reveal]);

  // The first copy is the slow one (its type and pictures are new to the
  // browser), so one is made and thrown away before anybody swipes.
  useEffect(() => {
    const id = window.setTimeout(() => {
      const { order: all, current: now } = live.current;
      if (!live.current.enabled || copy.current || !open(all[(all.indexOf(now) + 1) % all.length], 1)) return;
      const layer = copy.current as { layer: HTMLElement } | null;
      requestAnimationFrame(() => {
        if (copy.current && copy.current === layer && copy.current.at === 0) drop();
      });
    }, 700);
    return () => window.clearTimeout(id);
  }, [drop, open]);

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    let start: { id: number; x: number; y: number } | null = null;
    let pulling = false;
    let last = { x: 0, t: 0 };
    let speed = 0;

    const neighbour = (dir: 1 | -1): Dress => {
      const { order: all, current: now } = live.current;
      return all[(all.indexOf(now) + dir + all.length) % all.length];
    };
    const down = (e: PointerEvent) => {
      if (!live.current.enabled || e.button !== 0 || !e.isPrimary) return;
      if ((e.target as HTMLElement).closest("[data-sticker-id]")) return;
      // Caught mid-change: finish that one now and start from it.
      if (copy.current && !settled.current && copy.current.at < 1) drop();
      start = { id: e.pointerId, x: e.clientX, y: e.clientY };
      pulling = false;
      speed = 0;
      last = { x: e.clientX, t: e.timeStamp };
    };
    const move = (e: PointerEvent) => {
      if (!start || e.pointerId !== start.id) return;
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      if (!pulling) {
        if (Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)) {
          start = null; // reading down the page
          return;
        }
        if (Math.abs(dx) < 9 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
        const dir = dx < 0 ? 1 : -1;
        if (!open(neighbour(dir), dir)) return;
        pulling = true;
        try {
          el.setPointerCapture(e.pointerId);
        } catch {
          // already gone
        }
      }
      const dir = dx < 0 ? 1 : -1;
      if (copy.current && dx !== 0 && copy.current.dir !== dir) open(neighbour(dir), dir);
      const dt = e.timeStamp - last.t;
      if (dt > 0) speed = 0.7 * ((e.clientX - last.x) / dt) + 0.3 * speed;
      last = { x: e.clientX, t: e.timeStamp };
      reveal(Math.abs(dx) / el.clientWidth);
    };
    const up = (e: PointerEvent) => {
      if (!start || e.pointerId !== start.id) return;
      const dx = e.clientX - start.x;
      const was = pulling;
      start = null;
      pulling = false;
      if (!was) return;
      if (e.timeStamp - last.t > 90) speed = 0; // held still before letting go
      const outcome = e.type === "pointercancel" ? 0 : swipeOutcome(dx, el.clientWidth, speed);
      settle(outcome === 0 ? 0 : 1, outcome === 0 ? 220 : 260);
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      drop();
    };
  }, [drop, open, reveal, settle, stage]);

  return { go, step, peek };
}
