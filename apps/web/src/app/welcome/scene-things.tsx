/**
 * The things that appear around the house as a new member says what they're
 * into and why they came. Each has one fixed place, on the house or inside
 * the yard, chosen so that every one of them can be out at once without
 * touching another (a test checks the boxes below).
 *
 * Drawn in scene units with the origin where the thing stands.
 */

import type { ReactNode } from "react";
import styles from "./welcome.module.css";

const CREAM = "#fdf6e3";
const PAPER_EDGE = "#b9a988";
const NAVY = "#1a2144";
const STEEL = "#8a93bd";
const PALE = "#cfd5f2";
const GOLD = "#e7c46a";
const BRASS = "#d9b25a";
const RED = "#c9463a";
const GREEN = "#5f9a6a";
const WOOD = "#b08a5c";

/** Stands on something: grows up from its base. */
function Stand({ x, y, delay, children }: { x: number; y: number; delay?: number; children: ReactNode }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={styles.pop} style={delay ? { animationDelay: `${delay}s` } : undefined}>{children}</g>
    </g>
  );
}

/** Hangs, floats or glows: fades in where it is. */
function Appear({ x, y, children }: { x: number; y: number; children: ReactNode }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={styles.fadeIn}>{children}</g>
    </g>
  );
}

function sparkle(cx: number, cy: number, r: number): string {
  return `M${cx} ${cy - r} Q${cx} ${cy} ${cx + r} ${cy} Q${cx} ${cy} ${cx} ${cy + r} Q${cx} ${cy} ${cx - r} ${cy} Q${cx} ${cy} ${cx} ${cy - r} Z`;
}

// ---------------------------------------------------------------------------
// The sky and the roof
// ---------------------------------------------------------------------------

/** Astrology: a constellation over the house. */
export function Constellation() {
  const stars: [number, number, number][] = [
    [942, 291, 6], [988, 248, 9], [1046, 262, 6], [1080, 219, 7], [1040, 182, 10], [986, 200, 6], [1110, 277, 5],
  ];
  return (
    <g className={styles.fadeIn}>
      <polyline points="942,291 988,248 1046,262 1080,219 1040,182 986,200 988,248" fill="none" stroke="#fff6dc" strokeWidth="1.1" strokeDasharray="1 5" strokeLinecap="round" opacity="0.7" />
      <polyline points="1046,262 1110,277" fill="none" stroke="#fff6dc" strokeWidth="1.1" strokeDasharray="1 5" strokeLinecap="round" opacity="0.7" />
      <circle cx="1040" cy="182" r="17" fill="#fff6dc" opacity="0.14" />
      {stars.map(([x, y, r], i) => (
        <path key={i} d={sparkle(x, y, r)} fill="#fff6dc" className={i % 2 ? styles.twinkle : undefined} style={i % 2 ? { animationDelay: `${i * 0.6}s` } : undefined} />
      ))}
    </g>
  );
}

/** Astrology: a brass telescope on the ridge, aimed at the constellation. */
export function Telescope() {
  return (
    <Stand x={800} y={328}>
      <path d="M-11 8 L0 -2 L11 8" fill="none" stroke="#3a4170" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
      <rect x="-2" y="-21" width="4" height="20" fill={STEEL} />
      <g transform="translate(0 -22) rotate(-30)">
        <rect x="-30" y="-3.5" width="5" height="7" rx="1.5" fill="#3a3150" />
        <rect x="-26" y="-2.6" width="10" height="5.2" fill="#9a7a2c" />
        <rect x="-17" y="-4.6" width="42" height="9.2" rx="1.5" fill={BRASS} />
        <rect x="-17" y="-4.6" width="42" height="3" rx="1.5" fill="#f1d68a" opacity="0.7" />
        <rect x="-4" y="-5.2" width="3" height="10.4" fill="#9a7a2c" />
        <rect x="11" y="-5.2" width="3" height="10.4" fill="#9a7a2c" />
        <rect x="23" y="-6.4" width="12" height="12.8" rx="1.5" fill="#f1d68a" />
        <ellipse cx="35" cy="0" rx="1.8" ry="5.4" fill="#bfe3ff" />
        <rect x="-2" y="-9.6" width="15" height="3.2" rx="1.2" fill="#9a7a2c" />
      </g>
      <circle cx="0" cy="-22" r="3.4" fill={PALE} />
    </Stand>
  );
}

/** Big questions: an owl on the roof, wondering. */
export function Owl() {
  return (
    <>
      <Stand x={722} y={397}>
        <path d="M-11 0 Q-14 -18 -9 -27 L-6 -33 L-2 -28 L2 -28 L6 -33 L9 -27 Q14 -18 11 0 Z" fill="#b89a78" />
        <path d="M-11 0 Q-14 -14 -10 -22 Q-5 -10 -6 0 Z" fill="#8f7558" />
        <path d="M11 0 Q14 -14 10 -22 Q5 -10 6 0 Z" fill="#8f7558" />
        <path d="M-3 -9 L0 -6 L3 -9 M-4 -4 L0 -1 L4 -4" fill="none" stroke="#8f7558" strokeWidth="1.2" strokeLinecap="round" />
        <circle cx="-4.6" cy="-20" r="4.6" fill="#fff6dc" />
        <circle cx="4.6" cy="-20" r="4.6" fill="#fff6dc" />
        <circle cx="-4.6" cy="-20" r="2" fill={NAVY} className={styles.blink} />
        <circle cx="4.6" cy="-20" r="2" fill={NAVY} className={styles.blink} />
        <path d="M-1.8 -16 L1.8 -16 L0 -12.4 Z" fill="#e0a23c" />
        <path d="M-5 0 L-5 2.5 M-2.6 0 L-2.6 2.5 M2.6 0 L2.6 2.5 M5 0 L5 2.5" stroke="#e0a23c" strokeWidth="1.3" strokeLinecap="round" />
      </Stand>
      <Appear x={722} y={397}>
        <circle cx="-13" cy="-36" r="1.6" fill={CREAM} opacity="0.9" />
        <circle cx="-17" cy="-42" r="2.4" fill={CREAM} opacity="0.9" />
        <g className={styles.wonder}>
          <circle cx="-25" cy="-55" r="10" fill={CREAM} />
          <path d="M-28.4 -58 Q-28.4 -62.4 -25 -62.4 Q-21.4 -62.4 -21.4 -58.8 Q-21.4 -56.4 -24.8 -55 L-24.8 -53" fill="none" stroke={NAVY} strokeWidth="2" strokeLinecap="round" />
          <circle cx="-24.8" cy="-49.6" r="1.3" fill={NAVY} />
        </g>
      </Appear>
    </>
  );
}

/** Tech and the web: an aerial strapped to the chimney, sending. */
export function Aerial() {
  return (
    <Stand x={893} y={404}>
      <rect x="-28" y="-24" width="32" height="3" fill="#2a2f55" />
      <rect x="-28" y="-44" width="32" height="3" fill="#2a2f55" />
      <path d="M0 0 L0 -112" stroke={PALE} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M-15 -100 L15 -100 M-11 -89 L11 -89 M-7 -78 L7 -78" stroke={PALE} strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="0" cy="-114" r="3.2" fill="#ff8f7a" className={styles.blink} />
      {[11, 19, 27].map((r, i) => (
        <path
          key={r}
          d={`M${(r * 0.26).toFixed(1)} ${(-114 - r * 0.97).toFixed(1)} A${r} ${r} 0 0 1 ${(r * 0.97).toFixed(1)} ${(-114 - r * 0.26).toFixed(1)}`}
          fill="none"
          stroke="#9fd0ff"
          strokeWidth="2.2"
          strokeLinecap="round"
          className={styles.signal}
          style={{ animationDelay: `${i * 0.28}s` }}
        />
      ))}
    </Stand>
  );
}

/** Just looking around: a cat on the eave, watching the street. */
export function Cat() {
  return (
    <Stand x={916} y={431}>
      <g transform="rotate(4)">
        <path d="M6 -2 Q17 -1 18 8 Q18 13 14 13" fill="none" stroke="#d98b4a" strokeWidth="3.4" strokeLinecap="round" className={styles.tail} />
        <path d="M-9 0 Q-11 -15 -3 -20 Q7 -19 8 0 Z" fill="#d98b4a" />
        <path d="M-6 0 Q-7 -9 -3 -13 Q1 -8 0 0 Z" fill="#f3d2a8" />
        <circle cx="-5" cy="-24" r="7" fill="#d98b4a" />
        <path d="M-11 -27 L-10.5 -35 L-5.5 -30 Z M1 -27 L0.5 -35 L-4.5 -30 Z" fill="#d98b4a" />
        <circle cx="-8" cy="-24.6" r="1.2" fill={NAVY} className={styles.blink} />
        <circle cx="-3" cy="-24.6" r="1.2" fill={NAVY} className={styles.blink} />
        <path d="M-6.4 -21.6 L-4.6 -21.6 L-5.5 -20.4 Z" fill="#b5482f" />
        <path d="M-10 -21.6 L-15 -22.6 M-10 -20.4 L-15 -19.6 M-1 -21.6 L4 -22.6 M-1 -20.4 L4 -19.6" stroke={CREAM} strokeWidth="0.6" opacity="0.8" />
      </g>
    </Stand>
  );
}

// ---------------------------------------------------------------------------
// In the windows and on the sills
// ---------------------------------------------------------------------------

/** Keeping a journal: a desk lamp on, upstairs. Drawn inside a window (origin its top-left). */
export function DeskLamp() {
  return (
    <g className={styles.fadeIn}>
      <path d="M5 40 L23 40 L31 60 L-3 60 Z" fill="#fff6d0" opacity="0.7" />
      <rect x="6" y="56" width="16" height="4" rx="1.5" fill="#5a3d24" />
      <path d="M14 56 L14 47 Q14 41 19 40" fill="none" stroke="#5a3d24" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M7 31 L22 31 L26 40 L3 40 Z" fill="#3f7a5f" />
      <rect x="3" y="39" width="23" height="2" fill="#2c5a45" />
    </g>
  );
}

/** Film and TV: the set is on downstairs. Drawn inside a window (origin its top-left). */
export function Television() {
  return (
    <g className={styles.fadeIn}>
      <rect x="0" y="0" width="48" height="60" fill="#8fc4ff" className={styles.tvGlow} />
      <path d="M24 31 L15 18 M24 31 L34 17" stroke="#2b2233" strokeWidth="1.7" strokeLinecap="round" />
      <circle cx="15" cy="18" r="1.7" fill="#2b2233" />
      <circle cx="34" cy="17" r="1.7" fill="#2b2233" />
      <path d="M13 52 L10 60 M35 52 L38 60" stroke="#2b2233" strokeWidth="2.2" strokeLinecap="round" />
      <rect x="7" y="30" width="34" height="24" rx="3.5" fill="#3a2a2f" />
      <rect x="10" y="33" width="22" height="18" rx="3" fill="#dff1ff" />
      <rect x="10" y="33" width="22" height="18" rx="3" fill="#6fb0f0" className={styles.tvScreen} />
      <path d="M12 47 L18 40 L22 44 L26 38 L30 47 Z" fill="#2b4f86" opacity="0.55" />
      <circle cx="27" cy="37.5" r="1.8" fill="#fff6dc" opacity="0.9" />
      <circle cx="36.5" cy="38" r="1.7" fill={GOLD} />
      <circle cx="36.5" cy="44" r="1.7" fill={GOLD} />
      <path d="M34.6 49 L38.4 49" stroke="#8a6f5a" strokeWidth="1" />
    </g>
  );
}

/** Keeping a diary: a locked diary propped on the sill. */
export function Diary() {
  return (
    <Stand x={750} y={538}>
      <g transform="rotate(-7) scale(0.92)">
        <rect x="-11" y="-33" width="25" height="33" rx="2" fill="#f3ead2" />
        <rect x="-13" y="-34" width="25" height="34" rx="2.5" fill="#8f2f3a" />
        <rect x="-13" y="-34" width="5.5" height="34" rx="2" fill="#6d1f2b" />
        <rect x="-4.5" y="-28" width="13" height="9" rx="1.5" fill="none" stroke="#e7c46a" strokeWidth="1.1" />
        <path d="M-2 -23.5 L6 -23.5" stroke="#e7c46a" strokeWidth="1.1" strokeLinecap="round" />
        <rect x="3" y="-13" width="11" height="5" fill="#5a1722" />
        <rect x="9.5" y="-15.5" width="7" height="10" rx="1.6" fill={GOLD} />
        <circle cx="13" cy="-11.4" r="1.3" fill="#6d1f2b" />
        <rect x="12.5" y="-11" width="1" height="3" fill="#6d1f2b" />
      </g>
      <path d="M-4 0 L-4 7 L-2 5 L0 7 L0 0 Z" fill="#e7c46a" />
      <g transform="translate(16 -1) rotate(-3)">
        <rect x="-9" y="-2" width="15" height="3" fill="#e0a23c" />
        <path d="M6 -2 L10.5 -0.5 L6 1 Z" fill="#f3d2a8" />
        <rect x="-11" y="-2" width="2.4" height="3" fill="#f2a5b8" />
      </g>
    </Stand>
  );
}

/** Poetry: an inkwell and a quill. */
export function Inkwell() {
  return (
    <Stand x={862} y={538}>
      <path d="M7 -15 Q16 -40 40 -58 Q37 -38 22 -22 Q16 -15 9 -13 Z" fill={CREAM} />
      <path d="M40 -58 Q30 -34 9 -13" fill="none" stroke={PAPER_EDGE} strokeWidth="1.1" />
      <path d="M26 -45 L20 -42 M31 -39 L23 -35 M27 -30 L19 -28 M22 -23 L16 -22" stroke={PAPER_EDGE} strokeWidth="0.8" />
      <path d="M8 -14 L5 -6" stroke="#8a7a58" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M-13 0 L-13 -9 Q-13 -15 -6 -15 L6 -15 Q13 -15 13 -9 L13 0 Z" fill="#161c3c" />
      <rect x="-7" y="-20" width="14" height="6" rx="1" fill="#2d4a8a" />
      <rect x="-8.5" y="-22" width="17" height="3" rx="1.2" fill="#3b5ea6" />
      <path d="M-9 -4 Q-9 -11 -5 -11.5" fill="none" stroke="#5b6fb8" strokeWidth="1.4" strokeLinecap="round" opacity="0.8" />
    </Stand>
  );
}

/** Food and cooking: a pie cooling on the sill. */
export function Pie() {
  return (
    <Stand x={864} y={650}>
      <path d="M-20 0 L20 0 L15 7 L10 2 L5 7 L0 2 L-5 7 L-10 2 L-15 7 Z" fill="#c9463a" />
      <g transform="scale(1.15)">
        <path d="M-19 0 L-15 -8 L15 -8 L19 0 Z" fill="#6f7894" />
        <path d="M-19 0 L19 0 L18.4 -1.6 L-18.4 -1.6 Z" fill="#555d78" />
        <path d="M-17.5 -7 Q-13.5 -11.5 -9.5 -8 Q-5.5 -11.5 -1.5 -8 Q2.5 -11.5 6.5 -8 Q10.5 -11.5 14.5 -8 Q17.5 -9 17.5 -7 Z" fill="#a8672c" />
        <path d="M-15 -8.5 Q0 -23 15 -8.5 Z" fill="#d18f45" />
        <path d="M-9 -11 L-3 -17 M-3 -10.5 L3 -17.5 M3 -11 L8 -16 M-7 -15.5 L-1 -10.5 M-1 -18 L6 -11.5" stroke="#7d4718" strokeWidth="1.5" strokeLinecap="round" />
      </g>
      <path d="M-8 -28 Q-12 -34 -7 -40 M1 -30 Q-3 -36 2 -43 M10 -28 Q6 -34 11 -40" stroke="#ffffff" strokeWidth="1.8" fill="none" strokeLinecap="round" className={styles.steam} />
    </Stand>
  );
}

/** Music: notes drifting out of the upstairs window. */
export function Notes() {
  const notes = [
    <g key="a"><ellipse cx="0" cy="0" rx="5.4" ry="4" fill="#ffe2a0" transform="rotate(-20)" /><path d="M4.8 -1.4 L4.8 -21 Q10 -19 11.5 -13" stroke="#ffe2a0" strokeWidth="2.1" fill="none" strokeLinecap="round" /></g>,
    <g key="b"><ellipse cx="0" cy="0" rx="5" ry="3.7" fill="#ffd0e0" transform="rotate(-20)" /><ellipse cx="14" cy="-3" rx="5" ry="3.7" fill="#ffd0e0" transform="rotate(-20 14 -3)" /><path d="M4.4 -1.2 L4.4 -20 L18.4 -23 L18.4 -4.4" stroke="#ffd0e0" strokeWidth="2.1" fill="none" strokeLinejoin="round" /><path d="M4.4 -16 L18.4 -19" stroke="#ffd0e0" strokeWidth="2.1" /></g>,
    <g key="c"><ellipse cx="0" cy="0" rx="4.6" ry="3.4" fill="#bfe3ff" transform="rotate(-20)" /><path d="M4 -1.2 L4 -17" stroke="#bfe3ff" strokeWidth="2" fill="none" strokeLinecap="round" /></g>,
  ];
  return (
    <g transform="translate(846 472)">
      {notes.map((n, i) => (
        <g key={i} transform={`translate(${i * 15} ${i % 2 ? -6 : 0})`}>
          <g className={styles.note} style={{ animationDelay: `${i * 1.1}s` }}>{n}</g>
        </g>
      ))}
    </g>
  );
}

// ---------------------------------------------------------------------------
// On the walls
// ---------------------------------------------------------------------------

/** The old internet: a visitor counter over the door, and the stripes every unfinished page wore. */
export function Counter() {
  return (
    <Stand x={800} y={598}>
      <rect x="-34" y="-33" width="68" height="22" rx="3" fill="#0b0f22" stroke="#4a5590" strokeWidth="1.4" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <g key={i}>
          <rect x={-30 + i * 10.2} y="-30" width="9" height="16" rx="1" fill="#141a36" />
          <text x={-25.5 + i * 10.2} y="-17.6" textAnchor="middle" className={styles.counter}>{i === 5 ? "1" : "0"}</text>
        </g>
      ))}
      <rect x="-34" y="-8" width="68" height="6" rx="1" fill="#f1c93b" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <path key={i} d={`M${-32 + i * 10} -2 L${-27 + i * 10} -8 L${-23 + i * 10} -8 L${-28 + i * 10} -2 Z`} fill="#1a1a22" />
      ))}
    </Stand>
  );
}

/** Making a page that's mine: paint samples tried out on the wall. */
export function PaintSamples() {
  return (
    <Appear x={800} y={516}>
      <path d="M-22 -22 Q-8 -26 6 -22 Q9 -17 5 -12 Q-9 -9 -22 -12 Q-25 -17 -22 -22 Z" fill="#e58fa3" />
      <path d="M-14 -6 Q2 -10 18 -6 Q21 -1 17 4 Q2 7 -14 4 Q-17 -1 -14 -6 Z" fill="#4fa3a0" />
      <path d="M-22 10 Q-6 6 8 10 Q11 15 7 20 Q-8 23 -22 20 Q-25 15 -22 10 Z" fill="#e7b84a" />
      <path d="M5 -12 L6 -7 M17 4 L18 10 M7 20 L8 25" stroke="#00000022" strokeWidth="2" strokeLinecap="round" />
      <path d="M5 -12.5 L5.6 -6.5" stroke="#e58fa3" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M17 3.5 L17.6 10" stroke="#4fa3a0" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M7 19.5 L7.6 25.5" stroke="#e7b84a" strokeWidth="1.8" strokeLinecap="round" />
    </Appear>
  );
}

/** Writing for readers: a hanging sign with an open book on it. */
export function ReadersSign() {
  return (
    <Appear x={920} y={548}>
      <path d="M0 0 L40 0 M0 14 Q14 12 22 0" fill="none" stroke="#2a2f55" strokeWidth="3" strokeLinecap="round" />
      <circle cx="41" cy="0" r="2.6" fill="#2a2f55" />
      <g transform="translate(24 2)">
        <g className={styles.sway}>
          <path d="M-9 0 L-9 9 M9 0 L9 9" stroke={PALE} strokeWidth="1.3" />
          <rect x="-16" y="9" width="32" height="26" rx="3" fill="#2d4a8a" stroke={GOLD} strokeWidth="1.6" />
          <path d="M0 16 Q-6 13 -11 15 L-11 28 Q-6 26 0 29 Q6 26 11 28 L11 15 Q6 13 0 16 Z" fill={CREAM} />
          <path d="M0 16 L0 29" stroke={PAPER_EDGE} strokeWidth="1" />
          <path d="M-8 19 L-3 19.6 M-8 22.4 L-3 23 M3 19.6 L8 19 M3 23 L8 22.4" stroke="#9aa3c8" strokeWidth="0.9" />
        </g>
      </g>
    </Appear>
  );
}

/** Nature and gardening: a climbing rose up the corner of the house. */
export function Climber() {
  const leaves: [number, number, number][] = [
    [6, -22, 30], [-3, -46, 200], [8, -70, 20], [-2, -96, 190], [9, -122, 30], [-1, -148, 200], [8, -172, 10], [0, -196, 200], [10, -214, 40],
  ];
  const blooms: [number, number, string][] = [[9, -40, "#f2a5b8"], [-2, -84, "#ffe2a0"], [10, -136, "#f2a5b8"], [1, -184, "#f2a5b8"], [14, -226, "#ffe2a0"]];
  return (
    <Stand x={690} y={700}>
      <path d="M2 0 Q-6 -30 4 -58 Q12 -84 2 -112 Q-6 -140 5 -166 Q12 -190 4 -212 Q4 -224 14 -230" fill="none" stroke="#3f7a52" strokeWidth="2.6" strokeLinecap="round" />
      {leaves.map(([x, y, r], i) => (
        <path key={i} d="M0 0 Q6 -7 14 0 Q6 7 0 0 Z" fill={i % 2 ? "#4f8f5e" : GREEN} transform={`translate(${x} ${y}) rotate(${r})`} />
      ))}
      {blooms.map(([x, y, c], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <circle r="5" fill={c} />
          <circle r="2" fill="#fff6dc" />
        </g>
      ))}
    </Stand>
  );
}

// ---------------------------------------------------------------------------
// By the door
// ---------------------------------------------------------------------------

/** Nature and gardening: pots either side of the door. */
export function Pots() {
  return (
    <>
      {[761, 839].map((x, i) => (
        <Stand key={x} x={x} y={700} delay={i * 0.12}>
          <path d="M0 -15 Q-3 -30 -9 -36 M0 -15 Q1 -34 0 -46 M0 -15 Q4 -28 10 -33" fill="none" stroke="#3f7a52" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M-3 -24 Q-10 -24 -11 -30 Q-5 -30 -3 -24 Z M3 -22 Q10 -21 12 -27 Q6 -28 3 -22 Z" fill={GREEN} />
          <circle cx="-9" cy="-38" r="4.4" fill={i ? "#ffe2a0" : "#f2a5b8"} />
          <circle cx="0" cy="-48" r="5" fill={i ? "#f2a5b8" : "#ffe2a0"} />
          <circle cx="10" cy="-35" r="4.2" fill="#f7b7c6" />
          <circle cx="-9" cy="-38" r="1.5" fill="#fff6dc" />
          <circle cx="0" cy="-48" r="1.7" fill="#fff6dc" />
          <circle cx="10" cy="-35" r="1.4" fill="#fff6dc" />
          <path d="M-8 0 L-9.5 -12 L9.5 -12 L8 0 Z" fill="#b5694a" />
          <rect x="-10.5" y="-16" width="21" height="5" rx="1.5" fill="#c97e5c" />
        </Stand>
      ))}
    </>
  );
}

/** Humor: a jack-in-the-box by the door. */
export function JackInTheBox() {
  return (
    <Stand x={706} y={700}>
      <rect x="-11" y="-18" width="22" height="18" rx="1.5" fill="#4a6fc0" />
      <path d={`${sparkle(0, -9, 6)}`} fill={GOLD} />
      <rect x="-11" y="-18" width="22" height="2.6" fill="#c9463a" />
      <rect x="-11" y="-2.6" width="22" height="2.6" fill="#c9463a" />
      <path d="M-11 -18 L-21 -27 L-19 -30 L-9 -20 Z" fill="#3a5aa0" />
      <path d="M11 -9 L16 -9 L16 -13" fill="none" stroke={PALE} strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="16" cy="-14.5" r="2" fill={RED} />
      <g className={styles.bob}>
        <path d="M0 -18 L-5 -21 L5 -24 L-5 -27 L5 -30 L0 -33" fill="none" stroke={PALE} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M-9 -33 Q0 -29 9 -33 L6 -37 L-6 -37 Z" fill={GOLD} />
        <circle cx="0" cy="-43" r="8" fill="#fbe3c4" />
        <path d="M-8 -46 Q-12 -58 -17 -60 Q-9 -64 0 -50 Z" fill={RED} />
        <path d="M8 -46 Q12 -58 17 -60 Q9 -64 0 -50 Z" fill="#4a6fc0" />
        <circle cx="-17" cy="-60" r="2.2" fill={GOLD} />
        <circle cx="17" cy="-60" r="2.2" fill={GOLD} />
        <circle cx="-3" cy="-44.6" r="1.2" fill={NAVY} />
        <circle cx="3" cy="-44.6" r="1.2" fill={NAVY} />
        <circle cx="0" cy="-41.8" r="1.9" fill={RED} />
        <path d="M-4.4 -39.6 Q0 -35 4.4 -39.6" fill="none" stroke={NAVY} strokeWidth="1.2" strokeLinecap="round" />
      </g>
    </Stand>
  );
}

/** Books: a reading pile by the door, one still open on top. */
export function BookPile() {
  const books: [number, number, number, string][] = [
    [-14, 28, 8, "#b5482f"], [-12, 25, 7, "#3f6b5a"], [-15, 29, 8, "#e7c46a"], [-11, 24, 7, "#5b6fb8"], [-13, 26, 7, "#8a4f7d"],
  ];
  let y = 0;
  return (
    <Stand x={738} y={700}>
      {books.map(([x, w, h, fill], i) => {
        y -= h;
        return (
          <g key={i}>
            <rect x={x} y={y} width={w} height={h} rx="1" fill={fill} />
            <rect x={x + w - 4} y={y + 1.4} width="3" height={h - 2.8} fill={CREAM} opacity="0.85" />
            <path d={`M${x + 4} ${y + 1.2} L${x + 4} ${y + h - 1.2}`} stroke="#00000030" strokeWidth="1.2" />
          </g>
        );
      })}
      <path d="M-13 -37 L0 -46 L13 -37 L13 -39.5 L0 -48.5 L-13 -39.5 Z" fill="#2d4a8a" />
      <path d="M-11 -37.6 L0 -45 L11 -37.6 Z" fill={CREAM} />
    </Stand>
  );
}

/** News and ideas: the paper on the step. */
export function Newspaper() {
  return (
    <Stand x={788} y={700}>
      <g transform="rotate(-9)">
        <rect x="-12" y="-27" width="25" height="27" rx="1" fill="#efe9d6" />
        <rect x="-12" y="-27" width="25" height="27" rx="1" fill="none" stroke="#c9c2aa" strokeWidth="0.8" />
        <rect x="-9" y="-24" width="19" height="4.4" fill="#22263f" />
        <path d="M-9 -17 L10 -17" stroke="#22263f" strokeWidth="1.6" />
        <rect x="-9" y="-14" width="8.4" height="7.4" fill="#9aa3b8" />
        <path d="M1.4 -13.4 L10 -13.4 M1.4 -10.6 L10 -10.6 M1.4 -7.8 L10 -7.8 M-9 -4 L10 -4 M-9 -1.6 L6 -1.6" stroke="#8b8fa8" strokeWidth="0.9" />
      </g>
    </Stand>
  );
}

/** Meeting people: a mat at the door that says hello. */
export function Doormat() {
  return (
    <Appear x={800} y={719}>
      <path d="M-25 -10 L25 -10 L30 0 L-30 0 Z" fill="#a8693c" />
      <path d="M-22.6 -8.4 L22.6 -8.4 L26.4 -1.6 L-26.4 -1.6 Z" fill="none" stroke="#e7c46a" strokeWidth="0.9" />
      <text x="0" y="-2.6" textAnchor="middle" style={{ font: "700 6.6px/1 Georgia, serif", letterSpacing: "1.6px", fill: CREAM }}>HELLO</text>
    </Appear>
  );
}

/** Travel: a suitcase by the door, stickers and all. */
export function Suitcase() {
  return (
    <Stand x={874} y={700}>
      <path d="M-6 -25 L-6 -31 L6 -31 L6 -25" fill="none" stroke="#6e4322" strokeWidth="2.6" strokeLinejoin="round" />
      <rect x="-16" y="-25" width="32" height="25" rx="3.5" fill="#a8693c" />
      <rect x="-16" y="-25" width="32" height="25" rx="3.5" fill="none" stroke="#6e4322" strokeWidth="1.2" />
      <rect x="-10.5" y="-25" width="3.2" height="25" fill="#6e4322" />
      <rect x="7.3" y="-25" width="3.2" height="25" fill="#6e4322" />
      <circle cx="-1" cy="-16" r="4.4" fill={RED} />
      <path d={sparkle(-1, -16, 3.2)} fill={CREAM} />
      <rect x="-5" y="-9.4" width="9.4" height="6" rx="0.8" fill="#7fb6e8" transform="rotate(-10 0 -6)" />
      <path d="M1.4 -22 L5.4 -16 L-0.6 -16.6 Z" fill={GOLD} transform="translate(2.4 9)" />
      <path d="M12 -27 L18 -19" stroke={PALE} strokeWidth="0.9" />
      <rect x="15" y="-21" width="6.4" height="9" rx="1" fill={CREAM} transform="rotate(18 18 -17)" />
    </Stand>
  );
}

/** Games: dice and a playing piece by the door. */
export function Dice() {
  return (
    <Stand x={903} y={700}>
      <g transform="rotate(-8 -5 -9)">
        <rect x="-14" y="-18" width="18" height="18" rx="3.5" fill={CREAM} />
        {[[-10, -14], [0, -14], [-5, -9], [-10, -4], [0, -4]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="1.7" fill={NAVY} />
        ))}
      </g>
      <g transform="rotate(16 8 -6)">
        <rect x="2" y="-14" width="14" height="14" rx="3" fill={RED} />
        <circle cx="6" cy="-10" r="1.5" fill={CREAM} />
        <circle cx="12" cy="-4" r="1.5" fill={CREAM} />
      </g>
      <g transform="translate(13 -15) rotate(8)">
        <circle cx="0" cy="-12.4" r="3.2" fill="#4f9fd6" />
        <path d="M-7.4 -6 L-3 -9.6 L3 -9.6 L7.4 -6 L7.4 -3.4 L3.6 -4.2 L5.4 2 L1.4 2 L0 -1.4 L-1.4 2 L-5.4 2 L-3.6 -4.2 L-7.4 -3.4 Z" fill="#4f9fd6" />
      </g>
    </Stand>
  );
}

/** Moving a blog here: boxes waiting under the mailbox. */
export function Boxes() {
  return (
    <Stand x={647} y={700}>
      <rect x="-17" y="-22" width="34" height="22" fill="#c59a62" />
      <rect x="-17" y="-22" width="34" height="4" fill="#b08650" />
      <rect x="-3" y="-22" width="6" height="22" fill="#e6d3ae" opacity="0.85" />
      <path d="M-13 -8 L-7 -8 M-13 -5 L-9 -5" stroke="#8a6a3a" strokeWidth="1" />
      <g transform="rotate(-5 2 -30)">
        <rect x="-10" y="-38" width="24" height="16" fill="#d2a970" />
        <rect x="-10" y="-38" width="24" height="3.4" fill="#b08650" />
        <rect x="0" y="-38" width="5" height="16" fill="#e6d3ae" opacity="0.85" />
      </g>
    </Stand>
  );
}

// ---------------------------------------------------------------------------
// The yard
// ---------------------------------------------------------------------------

/** Letters and pen pals: post sticking out of the box. Drawn before the mailbox, so it sits in the slot. */
export function Post() {
  return (
    <Stand x={626} y={604}>
      <g transform="rotate(-10)">
        <rect x="-17" y="-20" width="27" height="19" rx="1" fill={CREAM} />
        <path d="M-17 -20 L-3.5 -9 L10 -20" fill="none" stroke={PAPER_EDGE} strokeWidth="1.2" />
        <circle cx="-3.5" cy="-9" r="2.8" fill={RED} />
      </g>
      <g transform="rotate(9)">
        <rect x="-2" y="-24" width="27" height="19" rx="1" fill="#f3e3c2" />
        <rect x="17.5" y="-22" width="5.4" height="6.4" fill="#7fb6e8" />
        <path d="M2 -15 L13 -15 M2 -11.6 L10 -11.6" stroke={PAPER_EDGE} strokeWidth="1.1" />
        <path d="M-2 -24 L-2 -5 M0.6 -24 L-2 -21.4 M3.2 -24 L-2 -18.8" stroke={RED} strokeWidth="0.9" opacity="0.7" />
      </g>
    </Stand>
  );
}

/** Stories and fiction: a typewriter on a garden table, a page getting away. */
export function Typewriter() {
  return (
    <>
      <Stand x={522} y={700}>
        <path d="M-27 -27 L27 -27" stroke={STEEL} strokeWidth="3.4" strokeLinecap="round" />
        <path d="M-21 -26 L-25 0 M21 -26 L25 0 M-23 -12 L23 -12" stroke={STEEL} strokeWidth="2.6" strokeLinecap="round" />
        <rect x="-10" y="-64" width="20" height="24" fill={CREAM} />
        <path d="M-6.6 -59 L6.6 -59 M-6.6 -55 L6.6 -55 M-6.6 -51 L3 -51" stroke="#9aa3c8" strokeWidth="1" />
        <rect x="-18" y="-47" width="36" height="5" rx="2.5" fill="#12172f" />
        <circle cx="-20" cy="-44.5" r="2.6" fill={PALE} />
        <circle cx="20" cy="-44.5" r="2.6" fill={PALE} />
        <path d="M-16 -43 L16 -43 L20 -28.6 L-20 -28.6 Z" fill="#2f6b6a" />
        <path d="M-16 -43 L16 -43 L17 -39.6 L-17 -39.6 Z" fill="#3f8584" />
        {[-36.4, -32.6].map((ky, r) =>
          [-12, -8, -4, 0, 4, 8, 12].map((kx) => <circle key={`${r}${kx}`} cx={kx + (r ? 2 : 0)} cy={ky} r="1.3" fill={CREAM} />),
        )}
      </Stand>
      <g transform="translate(534 628)">
        <g className={styles.drift}>
          <rect x="-7" y="-9" width="14" height="18" fill={CREAM} transform="rotate(18)" />
          <path d="M-3.4 -4 L4 -1.6 M-4.6 -0.6 L2.8 1.8" stroke="#9aa3c8" strokeWidth="0.9" />
        </g>
      </g>
    </>
  );
}

/** Health and wellbeing: a bicycle against the wall. */
export function Bicycle() {
  return (
    <Stand x={982} y={700}>
      {[-20, 20].map((x) => (
        <g key={x}>
          <circle cx={x} cy="-14" r="13" fill="none" stroke={PALE} strokeWidth="2.4" />
          <path d={`M${x} -27 L${x} -1 M${x - 13} -14 L${x + 13} -14 M${x - 9.2} -23.2 L${x + 9.2} -4.8 M${x - 9.2} -4.8 L${x + 9.2} -23.2`} stroke={PALE} strokeWidth="0.7" opacity="0.6" />
          <circle cx={x} cy="-14" r="2" fill={PALE} />
        </g>
      ))}
      <path d="M-20 -14 L-8 -35 L12 -35 L0 -14 Z M12 -35 L20 -14 M-8 -35 L0 -14" fill="none" stroke={GOLD} strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M-8 -35 L-10 -41 M-15 -41 L-5 -41" stroke={NAVY} strokeWidth="3" strokeLinecap="round" />
      <path d="M12 -35 L10 -44 L17 -46" fill="none" stroke={PALE} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M14 -42 L28 -42 L26 -32 L16 -32 Z" fill={WOOD} />
      <path d="M15 -39 L27.4 -39 M15.6 -35.6 L26.6 -35.6 M18 -42 L19 -32 M23.6 -42 L23 -32" stroke="#8a6a3a" strokeWidth="0.8" />
      <circle cx="19" cy="-45" r="3" fill="#f2a5b8" />
      <circle cx="24" cy="-46" r="3" fill="#ffe2a0" />
      <circle cx="0" cy="-14" r="3" fill={STEEL} />
      <path d="M0 -14 L5 -9" stroke={STEEL} strokeWidth="2" strokeLinecap="round" />
    </Stand>
  );
}

/** Art and drawing: an easel with a painting on the go. */
export function Easel() {
  return (
    <Stand x={1044} y={700}>
      <path d="M-17 0 L-2 -66 M17 0 L2 -66 M0 -66 L0 -8" stroke={WOOD} strokeWidth="3" strokeLinecap="round" />
      <rect x="-21" y="-27" width="42" height="3.4" rx="1" fill="#8a6a3a" />
      <rect x="-20" y="-61" width="40" height="34" fill={CREAM} />
      <rect x="-18" y="-59" width="36" height="30" fill="#ffd9b0" />
      <circle cx="8" cy="-46" r="6.4" fill="#f2845b" />
      <path d="M-18 -40 Q-8 -50 0 -41 Q8 -47 18 -38 L18 -29 L-18 -29 Z" fill="#5f9a6a" />
      <path d="M-18 -35 Q-4 -40 18 -33 L18 -29 L-18 -29 Z" fill="#3f7a52" />
      <path d="M-12 -53 l3 -2 l3 2" fill="none" stroke={NAVY} strokeWidth="1" strokeLinecap="round" />
      <g transform="translate(25 0)">
        <path d="M-5 0 L-5 -10 L5 -10 L5 0 Z" fill="#7fb6e8" opacity="0.85" />
        <path d="M-2 -10 L-4 -21 M1 -10 L2 -23 M3 -10 L6 -19" stroke={WOOD} strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="-4" cy="-22" r="1.9" fill="#f2a5b8" />
        <circle cx="2" cy="-24" r="1.9" fill="#e7b84a" />
        <circle cx="6.4" cy="-20" r="1.9" fill="#5f9a6a" />
      </g>
    </Stand>
  );
}

/** Photography: a camera on a tripod. */
export function Camera() {
  return (
    <Stand x={1094} y={700}>
      <path d="M0 -40 L-14 0 M0 -40 L14 0 M0 -40 L0 -3" stroke={STEEL} strokeWidth="2.6" strokeLinecap="round" />
      <rect x="-3" y="-44" width="6" height="6" fill={STEEL} />
      <rect x="-9" y="-69" width="12" height="7" rx="1.5" fill="#2b3160" />
      <rect x="-17" y="-64" width="34" height="22" rx="3.5" fill="#2b3160" />
      <rect x="-17" y="-58" width="34" height="5" fill="#8a5a3a" />
      <circle cx="2" cy="-53" r="8.4" fill="#12172f" stroke={PALE} strokeWidth="1.8" />
      <circle cx="2" cy="-53" r="4.6" fill="#7fb6e8" />
      <circle cx="0" cy="-55" r="1.5" fill="#fff" opacity="0.85" />
      <rect x="10" y="-62" width="4.6" height="3" rx="1" fill="#ffe2a0" />
      <circle cx="-12.4" cy="-60.6" r="1.4" fill={RED} />
      <circle cx="2" cy="-53" r="15" fill="#fff" className={styles.flash} />
    </Stand>
  );
}

/** Family and home: a tree with a swing. */
export function SwingTree() {
  return (
    <Stand x={1150} y={700}>
      <path d="M-6 0 Q-4 -40 -5 -78 L5 -78 Q4 -40 7 0 Z" fill="#4a3a52" />
      <path d="M3 -52 Q16 -60 30 -62" fill="none" stroke="#4a3a52" strokeWidth="5" strokeLinecap="round" />
      <circle cx="0" cy="-104" r="36" fill="#2f5a55" />
      <circle cx="-26" cy="-86" r="22" fill="#2f5a55" />
      <circle cx="27" cy="-88" r="24" fill="#356660" />
      <circle cx="-8" cy="-112" r="16" fill="#3a726a" opacity="0.7" />
      <g transform="translate(28 -62)">
        <g className={styles.swing}>
          <path d="M-8 0 L-8 40 M8 0 L8 40" stroke={PALE} strokeWidth="1.3" />
          <rect x="-12" y="40" width="24" height="4.4" rx="1" fill={WOOD} />
        </g>
      </g>
    </Stand>
  );
}

/** A low fence around the yard, so what's in it reads as theirs. */
export function Fence() {
  const runs: [number, number][] = [[484, 664], [940, 1206]];
  return (
    <g>
      {runs.map(([from, to]) => (
        <g key={from}>
          <rect x={from} y="676" width={to - from} height="3" fill="#2d3769" />
          <rect x={from} y="689" width={to - from} height="3" fill="#2d3769" />
          {Array.from({ length: Math.floor((to - from) / 13) + 1 }, (_, i) => {
            const x = from + i * 13;
            return <path key={i} d={`M${x - 3.4} 700 L${x - 3.4} 671 L${x} 666 L${x + 3.4} 671 L${x + 3.4} 700 Z`} fill="#364278" />;
          })}
        </g>
      ))}
    </g>
  );
}

// ---------------------------------------------------------------------------
// Wallpaper, seen through the windows
// ---------------------------------------------------------------------------

/** One SVG pattern per wallpaper, in the colour of lamplight on paper. */
export function WallpaperDefs() {
  const ink = "#c98a2e";
  return (
    <>
      <pattern id="wl-wp-dots" width="10" height="10" patternUnits="userSpaceOnUse">
        <circle cx="2.5" cy="2.5" r="1.4" fill={ink} />
        <circle cx="7.5" cy="7.5" r="1.4" fill={ink} />
      </pattern>
      <pattern id="wl-wp-grid" width="9" height="9" patternUnits="userSpaceOnUse">
        <path d="M0 0.6 L9 0.6 M0.6 0 L0.6 9" stroke={ink} strokeWidth="1.1" />
      </pattern>
      <pattern id="wl-wp-lines" width="8" height="7" patternUnits="userSpaceOnUse">
        <path d="M0 3.5 L8 3.5" stroke={ink} strokeWidth="1.1" />
      </pattern>
      <pattern id="wl-wp-stripes" width="10" height="10" patternUnits="userSpaceOnUse">
        <rect x="0" y="0" width="5" height="10" fill={ink} opacity="0.7" />
      </pattern>
      <pattern id="wl-wp-gingham" width="12" height="12" patternUnits="userSpaceOnUse">
        <rect x="0" y="0" width="6" height="12" fill={ink} opacity="0.5" />
        <rect x="0" y="0" width="12" height="6" fill={ink} opacity="0.5" />
      </pattern>
      <pattern id="wl-wp-stars" width="16" height="16" patternUnits="userSpaceOnUse">
        <path d={sparkle(4, 4, 3.4)} fill={ink} />
        <path d={sparkle(12, 12, 2.4)} fill={ink} />
        <circle cx="12" cy="3.4" r="0.9" fill={ink} />
      </pattern>
      <pattern id="wl-wp-waves" width="14" height="8" patternUnits="userSpaceOnUse">
        <path d="M0 4 Q3.5 0.4 7 4 T14 4" fill="none" stroke={ink} strokeWidth="1.2" strokeLinecap="round" />
      </pattern>
      <pattern id="wl-wp-leaves" width="14" height="16" patternUnits="userSpaceOnUse">
        <path d="M2 7 Q5 1 9 3 Q7 8 2 7 Z" fill={ink} />
        <path d="M8 15 Q9 9 13 10 Q13 14 8 15 Z" fill={ink} />
      </pattern>
      <pattern id="wl-wp-confetti" width="18" height="18" patternUnits="userSpaceOnUse">
        <rect x="2" y="3" width="4" height="2" fill="#d0674a" transform="rotate(30 4 4)" />
        <rect x="11" y="2" width="4" height="2" fill="#5f8fb0" transform="rotate(-30 13 3)" />
        <circle cx="9" cy="10" r="1.4" fill={ink} />
        <rect x="3" y="13" width="4" height="2" fill="#6f9a5a" transform="rotate(-20 5 14)" />
        <rect x="12" y="13" width="4" height="2" fill="#b0679a" transform="rotate(40 14 14)" />
      </pattern>
    </>
  );
}

/** Where each thing sits, for the test that none of them touch. */
export const THING_BOXES: Record<string, [number, number, number, number]> = {
  // [left, top, right, bottom]
  stars: [770, 268, 838, 336],
  ideas: [686, 332, 734, 400],
  tech: [864, 262, 925, 404],
  "reason:looking": [900, 394, 936, 446],
  "reason:diary": [712, 508, 740, 538],
  diary: [730, 500, 772, 546],
  poetry: [848, 478, 904, 538],
  film: [712, 590, 760, 650],
  food: [842, 612, 888, 660],
  "reason:page": [774, 490, 824, 542],
  oldweb: [766, 565, 834, 598],
  "reason:readers": [920, 544, 964, 586],
  naturePots: [749, 648, 773, 700],
  naturePots2: [827, 648, 853, 700],
  humor: [685, 636, 724, 700],
  books: [723, 651, 753, 700],
  news: [772, 670, 804, 700],
  "reason:penpals": [770, 708, 830, 720],
  travel: [857, 668, 897, 700],
  games: [888, 668, 922, 700],
  "reason:moving": [630, 660, 665, 700],
  letters: [604, 578, 654, 604],
  fiction: [494, 618, 552, 700],
  wellbeing: [948, 652, 1012, 700],
  art: [1014, 634, 1066, 700],
  photos: [1076, 630, 1112, 700],
  family: [1112, 558, 1190, 700],
};
