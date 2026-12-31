"use client";

import Link from "next/link";

import { lookInfo, sceneUrl, type LookId } from "@/lib/page-looks";
import s from "./customize.module.css";

/**
 * What the page wears: a Look or the writer's own design, never both. Said as
 * a choice of two because it is one; switching saves at once.
 */
export function DressChoice({
  look,
  lastLook,
  own,
  busy,
  error,
  onWear,
}: {
  look: LookId | null;
  /** The Look taken off during this visit, to put back with one press. */
  lastLook: LookId | null;
  own: { parts: string[]; background?: string; foreground: string; accent: string };
  busy: boolean;
  error: string | null;
  onWear: (look: LookId | null) => void;
}) {
  const shown = look ?? lastLook;
  return (
    <section className={s.dress} aria-labelledby="dress-title">
      <h2 id="dress-title" className={s.dressTitle}>What your page is wearing</h2>
      <p className={s.dressLede}>
        A page wears a Look or your own design, one at a time. Whichever you&rsquo;re not wearing is kept, so you can
        always switch back.
      </p>
      <div className={s.pair}>
        <div className={s.option} data-on={look ? "" : undefined}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={s.art} src={sceneUrl(shown ?? "train", "day")} alt="" />
          <div className={s.words}>
            <p className={s.name}>A Look{look && <span className={s.on}>On your page</span>}</p>
            <p className={s.what}>
              {look
                ? `${lookInfo(look).name}. A whole design with its own picture, colors and type.`
                : "A whole design with its own picture, colors and type. Twelve to choose from."}
            </p>
            <div className={s.acts}>
              {!look && lastLook && (
                <button type="button" className={s.act} disabled={busy} onClick={() => onWear(lastLook)}>
                  {busy ? "Switching…" : `Put ${lookInfo(lastLook).name} back on`}
                </button>
              )}
              <Link href="/decorate" className={look || lastLook ? s.link : s.act}>
                {look ? "Change it, or add stickers" : lastLook ? "See all twelve" : "Choose a Look"}
              </Link>
            </div>
          </div>
        </div>

        <div className={s.option} data-on={look ? undefined : ""}>
          <div className={s.art} style={{ background: own.background, color: own.foreground }} aria-hidden="true">
            <span className={s.sampleCard}>
              <b style={{ color: own.accent }}>Aa</b>
              <i /><i /><i />
            </span>
          </div>
          <div className={s.words}>
            <p className={s.name}>My own design{!look && <span className={s.on}>On your page</span>}</p>
            <p className={s.what}>{sentence(own.parts)}</p>
            {look && (
              <div className={s.acts}>
                <button type="button" className={s.act} disabled={busy} onClick={() => onWear(null)}>
                  {busy ? "Switching…" : "Wear this instead"}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
      {error && <p className={s.error} role="alert">{error}</p>}
    </section>
  );
}

/** "Zine theme, Lines wallpaper and custom CSS." */
export function sentence(parts: string[]): string {
  const all = parts.length < 2 ? parts.join("") : `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
  return `${all}.`;
}
