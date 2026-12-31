"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";

import { PAGE_LOOKS, lookInfo, sceneUrl } from "@/lib/page-looks";
import type { Dress } from "./use-wipe";
import s from "./decorate.module.css";

/** The Looks, side by side, each in its own colours and type. */
export function LookSheet({
  current,
  night,
  own,
  onPick,
  onTime,
  onEdit,
}: {
  current: Dress;
  night: boolean;
  /** The page's own colours, for the first card. */
  own: { background?: string; accent: string; foreground: string };
  onPick: (to: Dress) => void;
  onTime: () => void;
  /** Leaving for Customize, where the writer's own design is made. */
  onEdit: (e: React.MouseEvent) => void;
}) {
  const strip = useRef<HTMLDivElement>(null);

  // Keep the one that's on in the middle of the strip.
  useEffect(() => {
    const el = strip.current;
    const on = el?.querySelector<HTMLElement>('[aria-checked="true"]');
    if (!el || !on) return;
    el.scrollTo({ left: on.offsetLeft - (el.clientWidth - on.offsetWidth) / 2, behavior: "smooth" });
  }, [current]);

  const info = current ? lookInfo(current) : null;
  const time = night ? "night" : "day";

  return (
    <div className={s.sheet}>
      <div className={s.sheetHead}>
        <p className={s.lookName} aria-live="polite">
          <strong>{info ? info.name : "My own design"}</strong>
          <span>{info ? info.blurb : "Your page without a Look: your own theme, colors and wallpaper."}</span>
        </p>
        {!info && (
          <Link href="/settings/customize" className={s.time} onClick={onEdit}>
            Edit it
          </Link>
        )}
        {info && (
          <button type="button" className={s.time} onClick={onTime} aria-label={night ? "Showing the evening. See it by day" : "Showing the day. See it in the evening"}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {night ? <path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z" /> : <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>}
            </svg>
            {night ? "Evening" : "Day"}
          </button>
        )}
      </div>
      <div ref={strip} className={s.strip} role="radiogroup" aria-label="Looks">
        <button type="button" role="radio" aria-checked={current === null} className={s.look} onClick={() => onPick(null)}>
          <span className={s.ownArt} style={{ background: own.background, color: own.foreground }}>
            <i style={{ background: own.accent }} /><i /><i />
          </span>
          <span className={s.plate} style={{ fontFamily: "var(--font-lora), Georgia, serif" }}>My own design</span>
        </button>
        {PAGE_LOOKS.map((l) => (
          <button key={l.id} type="button" role="radio" aria-checked={current === l.id} className={s.look} data-look={l.id} data-time={time} onClick={() => onPick(l.id)}>
            <span className={s.art} style={{ backgroundImage: `url("${sceneUrl(l.id, time)}")` }} />
            {/* In its own type, which also has the type ready before the page needs it. */}
            <span className={s.plate}>{l.name}</span>
            <span className={s.warm} aria-hidden="true">Aa<b>Aa</b></span>
          </button>
        ))}
      </div>
    </div>
  );
}
