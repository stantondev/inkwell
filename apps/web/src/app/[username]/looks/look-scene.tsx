"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { sceneUrl, type LookId } from "@/lib/page-looks";
import { DrawerLabels } from "./drawer-labels";
import { DARK_MODE, LOOK_TIME_EVENT, isEveningHere } from "./look-time";

const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * The lit scene at the top of a Look, by day or by evening (look-time.ts). It
 * follows the reader's screen and clock while they're looking; tapping it
 * changes the time for this visit. Both pictures are in the stylesheet, but
 * only the one showing is downloaded until then.
 */
export function LookScene({ scene, name, username }: { scene: string; name: string; username: string }) {
  const ref = useRef<HTMLButtonElement>(null);
  const chosen = useRef(false);
  const turn = useRef(0);
  const [night, setNight] = useState<boolean | null>(null);

  /** Fades to the other picture, once it's here to fade to. */
  function show(page: HTMLElement, evening: boolean) {
    const time = evening ? "night" : "day";
    const n = ++turn.current;
    const go = () => {
      if (n !== turn.current) return; // changed again meanwhile
      page.dataset.both = "";
      page.dataset.time = time;
      setNight(evening);
      page.dispatchEvent(new Event(LOOK_TIME_EVENT));
    };
    const img = new Image();
    img.onload = go;
    img.onerror = go;
    const wide = getComputedStyle(ref.current!).getPropertyValue("--lk-wide").trim() === "1";
    img.src = sceneUrl(page.dataset.look as LookId, time, wide);
  }

  useBeforePaint(() => {
    const page = ref.current?.closest<HTMLElement>("[data-look]");
    if (!page) return;
    const evening = isEveningHere();
    page.dataset.time = evening ? "night" : "day";
    setNight(evening);

    const tick = () => {
      const clock = page.querySelector("[data-look-clock]");
      if (clock) clock.textContent = new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
      if (chosen.current || !ref.current) return;
      const now = isEveningHere();
      if (now !== (page.dataset.time === "night")) show(page, now);
    };
    tick();
    const timer = window.setInterval(tick, 20_000);
    const dark = window.matchMedia(DARK_MODE);
    dark.addEventListener("change", tick);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(timer);
      dark.removeEventListener("change", tick);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);

  function change() {
    const page = ref.current?.closest<HTMLElement>("[data-look]");
    if (!page) return;
    chosen.current = true;
    show(page, page.dataset.time !== "night");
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
