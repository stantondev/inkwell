"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { sceneUrl, type LookId } from "@/lib/page-looks";
import { DrawerLabels } from "./drawer-labels";

const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;

const isEvening = (d = new Date()) => d.getHours() >= 18 || d.getHours() < 6;

/**
 * The lit scene at the top of a Look. By day or by evening as the reader's
 * own clock has it; tapping it changes the time for this visit. Both pictures
 * are in the stylesheet, but only the one showing is downloaded until then.
 */
export function LookScene({ scene, name, username }: { scene: string; name: string; username: string }) {
  const ref = useRef<HTMLButtonElement>(null);
  const chosen = useRef(false);
  const [night, setNight] = useState<boolean | null>(null);

  useBeforePaint(() => {
    const page = ref.current?.closest<HTMLElement>("[data-look]");
    if (!page) return;
    const tick = () => {
      const now = new Date();
      const clock = page.querySelector("[data-look-clock]");
      if (clock) clock.textContent = now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
      if (chosen.current) return;
      const evening = isEvening(now);
      page.dataset.time = evening ? "night" : "day";
      setNight(evening);
    };
    tick();
    const timer = window.setInterval(tick, 20_000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);

  function change() {
    const page = ref.current?.closest<HTMLElement>("[data-look]");
    if (!page) return;
    const next = page.dataset.time === "night" ? "day" : "night";
    chosen.current = true;
    // Have the other picture ready before fading to it.
    const img = new Image();
    const go = () => {
      page.dataset.both = "";
      page.dataset.time = next;
      setNight(next === "night");
    };
    img.onload = go;
    img.onerror = go;
    const wide = getComputedStyle(ref.current!).getPropertyValue("--lk-wide").trim() === "1";
    img.src = sceneUrl(page.dataset.look as LookId, next, wide);
  }

  return (
    <button
      ref={ref}
      type="button"
      className="lk-scene"
      onClick={change}
      aria-label={night === null ? `A picture of ${scene}` : night ? `${scene}, in the evening. Switch to day` : `${scene}, by day. Switch to evening`}
    >
      <span className="lk-art lk-art-day" />
      <span className="lk-art lk-art-night" />
      <DrawerLabels name={name} username={username} />
      <i className="lk-fx" /><i className="lk-fx" /><i className="lk-fx" /><i className="lk-fx" />
    </button>
  );
}
