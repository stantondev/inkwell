"use client";

import { useEffect, useRef, useState } from "react";
import { MAX_SLIPS, SLIP_MAX, SLIP_STARTS } from "@/lib/new-year";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import styles from "./new-year.module.css";

const BURN_MS = 1700;
const APART_MS = 520;
/** A beat before the first one catches: time for the keyboard to close and the moon to come back into view. */
const START_MS = 650;

/**
 * Letting go. The slips live in this component's memory and nowhere else:
 * they are never put in the draft, in storage or in a request, and they are
 * gone when it unmounts. Keep it that way; the page promises it.
 */
export function Slips({ onStart, onBurn, onGone }: { onStart: () => void; onBurn: (el: Element, ms: number, share: number) => void; onGone: () => void }) {
  const [slips, setSlips] = useState<{ id: number; text: string }[]>([]);
  const [text, setText] = useState("");
  const [burning, setBurning] = useState(false);
  const still = usePrefersReducedMotion();
  const next = useRef(1);
  const input = useRef<HTMLInputElement>(null);
  const pile = useRef<HTMLUListElement>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const full = slips.length >= MAX_SLIPS;

  function add() {
    const t = text.trim();
    if (!t || full) return;
    setSlips((s) => [...s, { id: next.current++, text: t }]);
    setText("");
    input.current?.focus();
  }

  function start(words: string) {
    setText(words);
    input.current?.focus();
  }

  function letGo() {
    // Whatever is still in the box goes too.
    const left = text.trim();
    const all = left && !full ? [...slips, { id: next.current++, text: left }] : slips;
    const burned = all.length ? all : [{ id: next.current++, text: "" }];
    setSlips(burned);
    setText("");
    setBurning(true);
    onStart();
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    const each = still ? 0 : APART_MS;
    burned.forEach((s, i) => {
      timers.current.push(window.setTimeout(() => {
        const el = pile.current?.querySelector(`[data-slip="${s.id}"]`);
        if (el) onBurn(el, BURN_MS, (i + 1) / burned.length);
      }, START_MS + i * each));
    });
    timers.current.push(window.setTimeout(() => {
      setSlips([]);
      onGone();
    }, START_MS + (burned.length - 1) * each + (still ? 900 : BURN_MS + 500)));
  }

  return (
    <div className={styles.letgo}>
      {!burning && (
        <>
          <form
            className={styles.slipForm}
            onSubmit={(e) => { e.preventDefault(); add(); }}
            autoComplete="off"
          >
            <label className={styles.srOnly} htmlFor="ny-slip">Something you&rsquo;re done carrying</label>
            <input
              id="ny-slip"
              ref={input}
              className={styles.slipInput}
              value={text}
              maxLength={SLIP_MAX}
              disabled={full}
              onChange={(e) => setText(e.target.value)}
              placeholder={full ? "That\u2019s plenty for one sitting" : "Write one thing"}
              autoComplete="off"
              enterKeyHint="done"
              data-1p-ignore
            />
            <button type="submit" className={styles.slipAdd} disabled={!text.trim() || full}>Add</button>
          </form>
          {slips.length === 0 && (
            <div className={styles.starts} role="group" aria-label="Ways to begin">
              {SLIP_STARTS.map((s) => (
                <button key={s} type="button" onClick={() => start(s)}>{s.trim()}&hellip;</button>
              ))}
            </div>
          )}
        </>
      )}

      <ul className={styles.pile} ref={pile} data-burning={burning || undefined} aria-label="Your slips">
        {slips.map((s, i) => (
          <li
            key={s.id}
            data-slip={s.id}
            className={styles.slip}
            style={{ "--tilt": `${[-1.6, 1.1, -0.5, 1.9, -1.2, 0.6, -2, 1.4, -0.8][i % 9]}deg`, "--wait": `${START_MS + i * (still ? 0 : APART_MS)}ms`, "--burn": `${BURN_MS}ms` } as React.CSSProperties}
          >
            <span className={styles.slipFire} aria-hidden="true" />
            <span className={styles.slipChar} aria-hidden="true" />
            <span className={styles.slipPaper}>
              <span className={styles.slipText}>{s.text || "\u00a0"}</span>
              {!burning && (
                <button type="button" aria-label={`Take back: ${s.text}`} onClick={() => setSlips((all) => all.filter((x) => x.id !== s.id))}>×</button>
              )}
            </span>
          </li>
        ))}
      </ul>

      {!burning && (
        <div className={styles.foot}>
          <button type="button" className={styles.go} onClick={letGo}>
            {slips.length + (text.trim() ? 1 : 0) > 1 ? "Let them go" : slips.length || text.trim() ? "Let it go" : "I\u2019ll do it in my head"}
          </button>
          <p className={styles.promise}>
            These slips never leave this screen. They aren&rsquo;t saved or sent, and once they burn nobody can get them back, us included.
          </p>
        </div>
      )}
      <p className={styles.srOnly} role="status">{burning ? "Your slips are burning." : ""}</p>
    </div>
  );
}
