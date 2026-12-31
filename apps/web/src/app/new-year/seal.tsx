"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./new-year.module.css";

const HOLD_MS = 1100;

// The wax spreads unevenly, the same way every time.
function blob(r: number, seed: number): string {
  const n = 30;
  return `M${Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const rr = r * (1 + Math.sin(a * 3 + seed) * 0.045 + Math.sin(a * 5 + seed * 1.7) * 0.03 + Math.sin(a * 9 + seed * 0.3) * 0.018);
    return `${(50 + Math.cos(a) * rr).toFixed(2)},${(50 + Math.sin(a) * rr).toFixed(2)}`;
  }).join("L")}Z`;
}
const OUTER = blob(43, 1.3), INNER = blob(31, 4.1);
const CRESCENT = "M57 34a18 18 0 1 0 0 32a21 21 0 0 1 0-32z";

/** Press and hold to seal the page. A keyboard or screen reader press seals it straight away. */
export function Seal({ busy, onSeal }: { busy: boolean; onSeal: () => Promise<void> }) {
  const [holding, setHolding] = useState(false);
  const [short, setShort] = useState(false);
  const timer = useRef(0);
  const done = useRef(false);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function finish() {
    if (done.current || busy) return;
    done.current = true;
    setHolding(false);
    setShort(false);
    navigator.vibrate?.(18);
    // Ready again as soon as it's over: a save that failed has to be able to be tried again, however fast it failed.
    void onSeal().finally(() => { done.current = false; });
  }
  function press() {
    if (busy) return;
    setHolding(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(finish, HOLD_MS);
  }
  function release(early: boolean) {
    window.clearTimeout(timer.current);
    if (holding && early && !done.current) setShort(true);
    setHolding(false);
  }

  return (
    <div className={styles.sealBox}>
      <button
        type="button"
        className={styles.seal}
        data-holding={holding || undefined}
        data-busy={busy || undefined}
        disabled={busy}
        aria-label="Seal the page"
        onPointerDown={(e) => { if (e.button === 0) { e.currentTarget.setPointerCapture?.(e.pointerId); press(); } }}
        onPointerUp={() => release(true)}
        onPointerCancel={() => release(false)}
        onContextMenu={(e) => e.preventDefault()}
        // Keyboards and screen readers send a click with no pointer behind it.
        onClick={(e) => { if (e.detail === 0) finish(); }}
        style={{ "--hold": `${HOLD_MS}ms` } as React.CSSProperties}
      >
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="48" className={styles.sealTrack} />
          <circle cx="50" cy="50" r="48" className={styles.sealRing} pathLength={100} />
          <path d={OUTER} fill="#5d1220" opacity="0.5" transform="translate(1.2 2.2)" />
          <path d={OUTER} fill="#a32638" />
          <path d={INNER} fill="none" stroke="#6d1526" strokeWidth="2.4" opacity="0.8" />
          <path d={INNER} fill="none" stroke="#e08a92" strokeWidth="0.9" opacity="0.6" transform="translate(-0.8 -0.9)" />
          <path d={CRESCENT} fill="#6d1526" />
          <path d={CRESCENT} fill="none" stroke="#e08a92" strokeWidth="0.9" opacity="0.7" transform="translate(-0.7 -0.8)" />
          <ellipse cx="35" cy="29" rx="11" ry="5.5" fill="#fff" opacity="0.16" transform="rotate(-30 35 29)" />
        </svg>
      </button>
      <p className={styles.sealHint} role="status">
        {busy ? "Putting it away\u2026" : short ? "Keep holding until the ring closes" : "Press and hold to seal it"}
      </p>
    </div>
  );
}
