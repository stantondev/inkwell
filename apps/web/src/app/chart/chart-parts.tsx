"use client";

import { Glyph, type GlyphName } from "@/components/astro/glyph";
import type { AspectKey } from "@/lib/astro/chart";
import { ORDINALS, type AspectReading, type Nature, type ReadKey, type Reading } from "@/lib/astro/read";
import { ASPECT_PLAIN, STRENGTH } from "@/lib/astro/plain";
import { ORB_WORDS } from "@/lib/astro/words/aspects-points";
import styles from "./chart.module.css";

// Small pieces the sky's side panel and the chapters both draw with.

export const NATURE_WORD: Record<Nature, string> = { blend: "Joined", ease: "Flowing", friction: "At odds" };
export const ASPECT_ORDER: AspectKey[] = ["conjunction", "trine", "sextile", "square", "opposition", "quincunx"];

/** A small drawn mark for each kind of aspect. */
export function AspectMark({ type, size = 14 }: { type: AspectKey; size?: number }) {
  const shapes: Record<AspectKey, React.ReactNode> = {
    conjunction: <><circle cx="9" cy="15" r="5" /><path d="M12.5 11.5L20 4" /></>,
    sextile: <path d="M12 3V21M4.2 7.5L19.8 16.5M19.8 7.5L4.2 16.5" />,
    square: <rect x="5" y="5" width="14" height="14" />,
    trine: <path d="M12 4L20.5 19H3.5Z" />,
    opposition: <><circle cx="6.5" cy="17.5" r="3.5" /><circle cx="17.5" cy="6.5" r="3.5" /><path d="M9 15L15 9" /></>,
    quincunx: <path d="M4 6H20M12 6V13M12 13L5 20M12 13L19 20" />,
  };
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden className={styles[`mark_${type}`]} style={{ display: "inline-block", flex: "none", verticalAlign: "-0.15em" }}>
      {shapes[type]}
    </svg>
  );
}

export function PointGlyph({ k, size = 18 }: { k: ReadKey; size?: number }) {
  return k === "asc" || k === "mc"
    ? (
      // The rising sign (an arrow coming up over the horizon) and the top of the sky (an arrow up to a line).
      <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden style={{ display: "inline-block", flex: "none", verticalAlign: "-0.15em" }}>
        {k === "asc" ? <path d="M3 18h18M12 14V5M8 9l4-4 4 4" /> : <path d="M5 5h14M12 20V9M8 13l4-4 4 4" />}
      </svg>
    )
    : <Glyph name={k as GlyphName} size={size} />;
}

/** The exact position, for people who read charts: "14° 58′ Capricorn · 3rd house · retrograde". */
export function where(r: Reading): string {
  return [
    r.either ? null : `${r.degree} ${r.signName}`,
    r.house ? `${ORDINALS[r.house - 1]} house` : null,
    r.retro ? "retrograde" : null,
  ].filter(Boolean).join(" · ");
}

export function AspectCard({ a }: { a: AspectReading }) {
  return (
    <li className={`${styles.aspectCard} ${styles[`nature_${a.nature}`]}`}>
      <span className={styles.aspectHead}>
        <AspectMark type={a.type} /> {ASPECT_PLAIN[a.type].name}
        <span className={styles.orb} title={ORB_WORDS[a.band]}>{STRENGTH[a.band]}</span>
      </span>
      <strong className={styles.plain}>{a.plain}</strong>
      <span>{a.text}</span>
      <span className={styles.termLine} title={`${a.orb.toFixed(1)}° from the exact angle. ${ORB_WORDS[a.band]}`}>
        Astrologers call this {a.title}, {a.orb < 0.1 ? "exact" : `${a.orb.toFixed(1)}° from exact`}.
      </span>
    </li>
  );
}

/** Everything written about one point: its sign, its finer notes and its aspects. */
export function PointBody({ r, aspects }: { r: Reading; aspects: AspectReading[] }) {
  return (
    <>
      <p className={styles.about}>{r.about}</p>
      <p className={styles.lead}>{r.lead}</p>
      {r.alt?.map((option) => (
        <p key={option.sign}><strong>If it is in {option.sign}:</strong> {option.text}</p>
      ))}
      {r.notes.length > 0 && (
        <dl className={styles.notes}>
          {r.notes.map((note) => (
            <div key={note.label} className={styles[`note_${note.kind}`]}>
              <dt>{note.label}</dt>
              <dd>{note.text}</dd>
              {note.term && (
                <dd className={styles.noteWhy}>
                  {note.hint ? (
                    <details>
                      <summary>Astrologers call this {note.term}. What is that?</summary>
                      {note.hint}
                    </details>
                  ) : (
                    <>Astrologers call this the {note.term}.</>
                  )}
                </dd>
              )}
            </div>
          ))}
        </dl>
      )}
      {aspects.length > 0 && (
        <>
          <h3 className={styles.small}>How it gets along with the rest of you</h3>
          <ul className={styles.aspectStack}>
            {aspects.map((a) => <AspectCard key={`${a.a}-${a.b}`} a={a} />)}
          </ul>
        </>
      )}
    </>
  );
}
