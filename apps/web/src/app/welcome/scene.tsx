"use client";

/**
 * The street setup happens on: a row of houses at dusk, one of them dark
 * until the new member moves in. Everything they answer shows up here (their
 * name on the mailbox, lights, their picture in the attic window, the things
 * they're into around the house, the colours of the theme they pick), and a
 * camera glides between framings from one screen to the next.
 *
 * Drawn in plain SVG with flat fills and two gradients, no filters, so it
 * stays light on phones. Decorative: the card beside it is the real page.
 *
 * A CSS animation's `transform` replaces an SVG element's own `transform`
 * attribute, so anything animated sits inside a <g> that does the placing.
 */

import { useMemo } from "react";
import { cameraFor, type FreeArea, type SetupStep, type Shot } from "@/lib/onboarding";
import { PROFILE_THEMES } from "@/lib/profile-themes";
import type { LookId } from "@/lib/page-looks";
import { LOOK_HOUSE } from "@/lib/setup-looks";
import styles from "./welcome.module.css";
import {
  Aerial, Bicycle, BookPile, Boxes, Camera, Cat, Climber, Constellation, Counter, DeskLamp, Diary, Dice, Doormat, Easel,
  Fence, Inkwell, JackInTheBox, Newspaper, Notes, Owl, PaintSamples, Pie, Post, Pots, ReadersSign, Suitcase, SwingTree,
  Telescope, Television, Typewriter, WallpaperDefs,
} from "./scene-things";

export const GROUND = 700;
const HOUSE_X = 800;

export const SHOTS: Record<string, Shot> = {
  sky: { cx: 820, cy: 120, w: 760, h: 340 },
  street: { cx: 800, cy: 500, w: 1560, h: 560 },
  neighbours: { cx: 800, cy: 520, w: 1280, h: 470 },
  house: { cx: 800, cy: 500, w: 620, h: 500 },
  mailbox: { cx: 700, cy: 585, w: 400, h: 290 },
  yard: { cx: 842, cy: 470, w: 770, h: 600 },
  // Where there is little height (a phone, above the sheet): the yard without the sky over it.
  yardLow: { cx: 842, cy: 520, w: 770, h: 470 },
  attic: { cx: 800, cy: 430, w: 380, h: 300 },
  door: { cx: 800, cy: 630, w: 300, h: 220 },
  chimney: { cx: 820, cy: 420, w: 600, h: 560 },
  lamps: { cx: 805, cy: 545, w: 860, h: 420 },
  inside: { cx: 800, cy: 628, w: 330, h: 250 },
};

export function shotFor(step: SetupStep, arrival: number): Shot {
  switch (step) {
    case "arrive":
      return arrival === 0 ? SHOTS.sky : arrival === 1 ? SHOTS.street : SHOTS.house;
    case "name":
      return SHOTS.mailbox;
    case "interests":
      return SHOTS.yard;
    case "face":
      return SHOTS.attic;
    case "walls":
      return SHOTS.house;
    case "rules":
      return SHOTS.door;
    case "page":
      return SHOTS.chimney;
    case "people":
      return SHOTS.neighbours;
    case "lamps":
      return SHOTS.lamps;
    case "home":
      return SHOTS.inside;
  }
}

export interface Paint {
  wall: string;
  roof: string;
  door: string;
  trim: string;
}

const PRIMER: Paint = { wall: "#c9cde0", roof: "#525a8c", door: "#6d5f8f", trim: "#aab0cc" };

/** The colours a Look, or a theme, paints the house. */
export function paintFor(themeId: string | null, wearing: LookId | null = null): Paint {
  if (wearing) return LOOK_HOUSE[wearing];
  if (!themeId) return PRIMER;
  const theme = PROFILE_THEMES.find((t) => t.id === themeId);
  const v = theme?.vars ?? {};
  return {
    wall: v["--profile-surface"] ?? "#f4eee0",
    roof: v["--profile-accent"] ?? "#2d4a8a",
    door: v["--profile-accent"] ?? "#b5482f",
    trim: v["--profile-border"] ?? "#d8cdb6",
  };
}

export interface Neighbour {
  name: string;
  avatarUrl: string | null;
  followed: boolean;
}

export interface SceneProps {
  step: SetupStep;
  arrival: number;
  size: { w: number; h: number };
  free: FreeArea;
  /** The name on the mailbox. Empty until they type one. */
  name: string;
  /** Lights on: someone lives here now. */
  lit: boolean;
  avatarUrl: string | null;
  interests: string[];
  /** Why they came: each reason leaves a small mark too. */
  reasons: string[];
  /** The Look their page wears, if they picked one: it brings its own paint and paper. */
  wearing: LookId | null;
  /** The wallpaper they chose, seen through the lit windows. */
  pattern: string;
  themeId: string | null;
  /** The house rules on the door: not up yet, pinned, or agreed. */
  rules: "none" | "pinned" | "agreed";
  /** A first page exists: smoke from the chimney. */
  wrote: boolean;
  /** It was published: a paper plane leaves the house. */
  sent: boolean;
  neighbours: Neighbour[];
  doorOpen: boolean;
  still: boolean;
  /** Look here instead of where the step would. */
  shot?: Shot;
  /** Get there quickly: a glance, not a move. */
  quick?: boolean;
}

// Two up, two down. Upstairs has four panes; downstairs is one big pane under a transom.
const WINDOWS = [
  { id: "ul", x: 712, y: 478, d: 0.15, up: true },
  { id: "ur", x: 840, y: 478, d: 0.4, up: true },
  { id: "ll", x: 712, y: 590, d: 0.65, up: false },
  { id: "lr", x: 840, y: 590, d: 0.9, up: false },
];

// A small fixed sky: the same stars every visit.
function makeStars(count: number) {
  let seed = 20261230;
  const next = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  return Array.from({ length: count }, (_, i) => ({
    x: Math.round(-700 + next() * 3000),
    y: Math.round(-620 + next() * 1040),
    r: Math.round((0.7 + next() * 1.5) * 10) / 10,
    twinkle: i % 7 === 0,
    delay: Math.round(next() * 40) / 10,
  }));
}

const NEIGHBOUR_HOUSES = [
  { x: 110, w: 170, h: 150, roof: 80, wall: "#2a3366", roofFill: "#1c2350", door: "#3d4a86" },
  { x: 356, w: 190, h: 185, roof: 95, wall: "#35305f", roofFill: "#231f47", door: "#51467f" },
  { x: 1312, w: 180, h: 170, roof: 110, wall: "#263a5e", roofFill: "#192848", door: "#3a5584" },
  { x: 1500, w: 170, h: 140, roof: 78, wall: "#3a2f55", roofFill: "#281f3f", door: "#574677" },
];

const LAMPS = [246, 468, 1214, 1410];

export function Scene(props: SceneProps) {
  const { step, arrival, size, free, name, lit, avatarUrl, interests, reasons, wearing, themeId, rules, wrote, sent, neighbours, doorOpen, still } = props;
  const stars = useMemo(() => makeStars(110), []);
  const short = step === "interests" && free.w / Math.max(1, free.h) > 1.45;
  const cam = cameraFor(props.shot ?? (short ? SHOTS.yardLow : shotFor(step, arrival)), free);
  const paint = paintFor(themeId, wearing);
  const pattern = wearing ? LOOK_HOUSE[wearing].paper : props.pattern;
  const has = (id: string) => interests.includes(id);
  const here = (id: string) => reasons.includes(id);
  const papered = lit && pattern !== "none";
  const bright = step === "lamps" || step === "home";
  const shown = (name || "").trim();
  // The mailbox is small: a long name goes on it as the first name.
  const first = shown.split(/\s+/)[0] ?? "";
  const fits = shown.length <= 11 ? shown : first;
  const label = fits.length > 11 ? `${fits.slice(0, 10)}…` : fits;

  return (
    <svg
      className={`${styles.scene} ${still ? styles.still : ""} ${props.quick ? styles.quick : ""}`}
      width={size.w}
      height={size.h}
      viewBox={`0 0 ${size.w} ${size.h}`}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="wl-sky" gradientUnits="userSpaceOnUse" x1="0" y1="-420" x2="0" y2={GROUND}>
          <stop offset="0" stopColor="#0c1030" />
          <stop offset="0.45" stopColor="#1b2253" />
          <stop offset="0.76" stopColor="#3a3472" />
          <stop offset="0.92" stopColor="#8b5276" />
          <stop offset="1" stopColor="#e59470" />
        </linearGradient>
        <radialGradient id="wl-glow">
          <stop offset="0" stopColor="#ffdf9a" stopOpacity="0.75" />
          <stop offset="0.45" stopColor="#ffd27a" stopOpacity="0.22" />
          <stop offset="1" stopColor="#ffd27a" stopOpacity="0" />
        </radialGradient>
        <WallpaperDefs />
        <clipPath id="wl-attic">
          <circle cx={HOUSE_X} cy="398" r="29" />
        </clipPath>
        {NEIGHBOUR_HOUSES.map((n, i) => (
          <clipPath key={i} id={`wl-n${i}`}>
            <circle cx={n.x} cy={GROUND - n.h - n.roof * 0.42} r="17" />
          </clipPath>
        ))}
      </defs>

      <g
        className={styles.camera}
        style={{ transform: `translate(${cam.x}px, ${cam.y}px) scale(${cam.z})` }}
      >
        {/* Sky */}
        <rect x="-6000" y="-6000" width="14000" height={6000 + GROUND} fill="url(#wl-sky)" />
        {stars.map((s, i) => (
          <circle
            key={i}
            cx={s.x}
            cy={s.y}
            r={s.r}
            fill="#fff6dc"
            opacity={s.twinkle ? undefined : 0.75}
            className={s.twinkle ? styles.twinkle : undefined}
            style={s.twinkle ? { animationDelay: `${s.delay}s` } : undefined}
          />
        ))}
        {/* Moon */}
        <g transform="translate(1130 40)">
          <circle r="120" fill="url(#wl-glow)" opacity="0.5" />
          <circle r="40" fill="#fdf2c8" />
          <circle cx="16" cy="-10" r="36" fill="#1a2152" />
        </g>
        {/* A constellation over the house, for people who follow the stars */}
        {has("stars") && <Constellation />}

        {/* Hills */}
        <path d="M-6000 640 L-800 640 Q-380 500 60 600 Q420 470 760 590 Q1100 480 1500 600 Q1900 500 2500 640 L8000 640 L8000 760 L-6000 760 Z" fill="#1a2150" />
        <path d="M-6000 690 L-700 690 Q-200 600 300 668 Q700 610 1000 665 Q1500 590 2100 680 L8000 690 L8000 760 L-6000 760 Z" fill="#141a40" />
        {/* Far-off lit windows on the hills */}
        {[[-160, 612], [70, 596], [905, 598], [1440, 596], [1760, 606], [640, 604]].map(([x, y], i) => (
          <rect key={i} x={x} y={y} width="5" height="6" fill="#ffd27a" opacity="0.7" />
        ))}

        {/* Ground and the road */}
        <rect x="-6000" y={GROUND} width="14000" height="6000" fill="#10162f" />
        <rect x="-6000" y={GROUND} width="14000" height="16" fill="#1b2750" />
        <path d={`M-6000 ${GROUND + 46} L8000 ${GROUND + 46} L8000 ${GROUND + 118} L-6000 ${GROUND + 118} Z`} fill="#1a2145" />
        {Array.from({ length: 30 }, (_, i) => (
          <rect key={i} x={-1200 + i * 150} y={GROUND + 80} width="58" height="4" fill="#3a4478" />
        ))}

        {/* The near side of the road: a verge, a hedge and a few flowers */}
        <rect x="-6000" y={GROUND + 118} width="14000" height="12" fill="#1b2750" />
        {Array.from({ length: 26 }, (_, i) => {
          const x = -700 + i * 118 + ((i * 53) % 37);
          const rx = 46 + ((i * 29) % 30);
          return <ellipse key={i} cx={x} cy={GROUND + 196} rx={rx} ry={34 + ((i * 17) % 14)} fill={i % 3 ? "#131b42" : "#172050"} />;
        })}
        {Array.from({ length: 22 }, (_, i) => {
          const x = -520 + i * 121 + ((i * 71) % 64);
          const y = GROUND + 170 + ((i * 37) % 34);
          return <circle key={i} cx={x} cy={y} r={2.6 + (i % 3)} fill={["#f2a5b8", "#ffe2a0", "#9db7f0"][i % 3]} opacity="0.55" />;
        })}

        {/* Street lamps. Members keep them lit. */}
        {LAMPS.map((x, i) => (
          <g key={x}>
            <circle
              cx={x}
              cy={GROUND - 122}
              r={bright ? 110 : 70}
              fill="url(#wl-glow)"
              className={styles.lampGlow}
              style={{ opacity: bright ? 1 : 0.55, transitionDelay: `${i * 0.22}s` }}
            />
            <rect x={x - 2.5} y={GROUND - 116} width="5" height="116" fill="#0b0f26" />
            <rect x={x - 9} y={GROUND - 4} width="18" height="4" fill="#0b0f26" />
            <path d={`M${x - 10} ${GROUND - 116} L${x + 10} ${GROUND - 116} L${x + 6} ${GROUND - 134} L${x - 6} ${GROUND - 134} Z`} fill="#ffe2a0" />
            <path d={`M${x - 12} ${GROUND - 134} L${x + 12} ${GROUND - 134} L${x} ${GROUND - 146} Z`} fill="#0b0f26" />
          </g>
        ))}

        {/* The neighbours */}
        {NEIGHBOUR_HOUSES.map((n, i) => {
          const top = GROUND - n.h;
          const who = neighbours[i];
          const atticY = top - n.roof * 0.42;
          return (
            <g key={n.x}>
              <rect x={n.x + n.w * 0.18} y={top - n.roof * 0.75} width="18" height={n.roof * 0.6} fill={n.roofFill} />
              <rect x={n.x - n.w / 2} y={top} width={n.w} height={n.h} fill={n.wall} />
              <path d={`M${n.x - n.w / 2 - 12} ${top} L${n.x} ${top - n.roof} L${n.x + n.w / 2 + 12} ${top} Z`} fill={n.roofFill} />
              <rect x={n.x - 16} y={GROUND - 62} width="32" height="62" fill={n.door} />
              <circle cx={n.x + 9} cy={GROUND - 30} r="2" fill="#ffd27a" />
              {[-1, 1].map((side) => (
                <g key={side}>
                  <rect x={n.x + side * n.w * 0.3 - 15} y={top + 26} width="30" height="38" fill="#ffd27a" className={styles.window} style={{ animationDelay: `${(i * 3 + side + 1) * 0.9}s` }} />
                  <rect x={n.x + side * n.w * 0.3 - 1} y={top + 26} width="2" height="38" fill={n.wall} />
                  <rect x={n.x + side * n.w * 0.3 - 15} y={top + 44} width="30" height="2" fill={n.wall} />
                </g>
              ))}
              <circle cx={n.x} cy={atticY} r="19" fill={who ? "#ffe2a0" : "#151b40"} />
              {who && !who.avatarUrl && (
                <text x={n.x} y={atticY + 6} textAnchor="middle" className={styles.initial}>
                  {who.name.slice(0, 1).toUpperCase()}
                </text>
              )}
              {who?.avatarUrl && (
                <image
                  href={who.avatarUrl}
                  x={n.x - 17}
                  y={atticY - 17}
                  width="34"
                  height="34"
                  preserveAspectRatio="xMidYMid slice"
                  clipPath={`url(#wl-n${i})`}
                  className={styles.fadeIn}
                />
              )}
              {who?.followed && (
                <g transform={`translate(${n.x + n.w / 2 - 20} ${GROUND - 44})`}>
                  <g className={styles.pop}>
                    <rect x="-13" y="-9" width="26" height="18" rx="2" fill="#fdf6e3" />
                    <path d="M-13 -9 L0 3 L13 -9" fill="none" stroke="#b9a988" strokeWidth="1.6" />
                  </g>
                </g>
              )}
            </g>
          );
        })}

        <Fence />

        {/* ---- Your house ---- */}
        <g>
          {/* Chimney and its smoke */}
          <rect x="866" y="352" width="30" height="84" fill={paint.trim} className={styles.painted} />
          <rect x="862" y="346" width="38" height="9" fill={paint.roof} className={styles.painted} />
          {wrote && (
            <g>
              {[0, 1, 2].map((i) => (
                <g key={i} transform="translate(881 338)">
                  <circle r={9 + i * 3} fill="#d8dcf2" className={styles.smoke} style={{ animationDelay: `${i * 1.3}s` }} />
                </g>
              ))}
            </g>
          )}
          {/* Walls */}
          <rect x="680" y="450" width="240" height="250" fill={paint.wall} className={styles.painted} />
          <rect x="680" y="450" width="240" height="250" fill="#141a40" opacity={lit ? 0.1 : 0.5} className={styles.dusk} />
          <rect x="680" y="558" width="240" height="5" fill={paint.trim} className={styles.painted} />
          {/* Roof */}
          <path d="M660 452 L800 326 L940 452 Z" fill={paint.roof} className={styles.painted} />
          <path d="M660 452 L940 452 L940 460 L660 460 Z" fill={paint.trim} className={styles.painted} />

          {/* The attic window: their picture */}
          <circle cx={HOUSE_X} cy="398" r="34" fill={paint.trim} className={styles.painted} />
          <circle cx={HOUSE_X} cy="398" r="29" fill={lit ? "#ffe2a0" : "#151b40"} className={styles.light} />
          {avatarUrl && (
            <image
              key={avatarUrl.slice(-48)}
              href={avatarUrl}
              x={HOUSE_X - 29}
              y="369"
              width="58"
              height="58"
              preserveAspectRatio="xMidYMid slice"
              clipPath="url(#wl-attic)"
              className={styles.fadeIn}
            />
          )}

          {/* On the roof */}
          {has("ideas") && <Owl />}
          {has("stars") && <Telescope />}
          {has("tech") && <Aerial />}
          {here("looking") && <Cat />}
          {has("nature") && <Climber />}

          {/* Windows */}
          {WINDOWS.map((w) => (
            <g key={w.id}>
              <rect x={w.x - 4} y={w.y - 4} width="56" height="68" fill={paint.trim} className={styles.painted} />
              <rect
                x={w.x}
                y={w.y}
                width="48"
                height="60"
                fill={lit ? "#ffd884" : "#161c42"}
                className={styles.light}
                style={{ transitionDelay: `${w.d}s` }}
              />
              {papered && (
                <rect key={pattern} x={w.x} y={w.y} width="48" height="60" fill={`url(#wl-wp-${pattern})`} opacity="0.55" className={styles.fadeIn} />
              )}
              {lit && <rect x={w.x} y={w.y + 45} width="48" height="15" fill="#a8692a" opacity="0.3" />}
              {lit && <rect x={w.x} y={w.y + 44} width="48" height="1.6" fill="#a8692a" opacity="0.5" />}
              <g transform={`translate(${w.x} ${w.y})`}>
                {w.id === "ul" && here("diary") && <DeskLamp />}
                {w.id === "ll" && has("film") && <Television />}
                {lit && (
                  <g fill={paint.door} className={styles.painted} opacity="0.92">
                    <path d="M0 0 L15 0 Q13 15 0 23 Z" />
                    <path d="M48 0 L33 0 Q35 15 48 23 Z" />
                  </g>
                )}
              </g>
              {w.up && <rect x={w.x + 23} y={w.y} width="2.4" height="60" fill={paint.trim} className={styles.painted} />}
              <rect x={w.x} y={w.y + (w.up ? 28 : 16)} width="48" height="2.4" fill={paint.trim} className={styles.painted} />
              <rect x={w.x - 8} y={w.y + 60} width="64" height="6" fill={paint.trim} className={styles.painted} />
            </g>
          ))}

          {/* On the sills and the walls */}
          {has("diary") && <Diary />}
          {has("poetry") && <Inkwell />}
          {has("food") && <Pie />}
          {has("music") && <Notes />}
          {here("page") && <PaintSamples />}
          {here("readers") && <ReadersSign />}

          {/* A visitor counter over the door, the way pages used to have */}
          {has("oldweb") && <Counter />}

          {/* Door */}
          <rect x="770" y="604" width="60" height="96" fill={paint.trim} className={styles.painted} />
          <rect x="776" y="610" width="48" height="90" fill="#ffe9b0" />
          {papered && <rect key={pattern} x="776" y="610" width="48" height="90" fill={`url(#wl-wp-${pattern})`} opacity="0.5" />}
          <g className={`${styles.doorLeaf} ${doorOpen ? styles.doorOpen : ""}`}>
            <rect x="776" y="610" width="48" height="90" fill={paint.door} className={styles.painted} />
            <rect x="776" y="610" width="48" height="90" fill="#141a40" opacity="0.18" />
            <rect x="782" y="617" width="36" height="34" fill="#000" opacity="0.14" />
            <rect x="782" y="658" width="36" height="34" fill="#000" opacity="0.14" />
            <circle cx="816" cy="658" r="2.6" fill="#f4dc94" />
            {rules !== "none" && (
              <g transform="translate(800 634)">
                <g className={styles.pop}>
                  <rect x="-14" y="-15" width="28" height="32" fill="#fdf6e3" transform="rotate(-3)" />
                  <path d="M-9 -8 L9 -9 M-9 -3 L8 -4 M-9 2 L9 1 M-9 7 L3 6.5" stroke="#9aa3c8" strokeWidth="1.3" />
                  <circle cx="0" cy="-15" r="2.4" fill="#b5482f" />
                  {rules === "agreed" && (
                    <g className={styles.pop}>
                      <circle cx="8" cy="11" r="7" fill="#b5482f" />
                      <path d="M4.5 11 L7 13.6 L11.6 8.4" stroke="#fdf6e3" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                    </g>
                  )}
                </g>
              </g>
            )}
          </g>
          {/* Light across the step when the door opens */}
          <path d="M776 700 L824 700 L880 760 L720 760 Z" fill="#ffe9b0" className={styles.spill} style={{ opacity: doorOpen ? 0.5 : 0 }} />
          <rect x="762" y="700" width="76" height="7" fill={paint.trim} className={styles.painted} />
          {/* Porch lamp */}
          <circle cx="833.5" cy="598" r="26" fill="url(#wl-glow)" className={styles.lampGlow} style={{ opacity: lit ? 0.9 : 0 }} />
          <rect x="830.5" y="592" width="6" height="11" rx="2" fill={lit ? "#ffe2a0" : "#39406f"} className={styles.light} />

          {/* On the step and by the door */}
          {here("penpals") && <Doormat />}
          {has("news") && <Newspaper />}
          {has("nature") && <Pots />}
          {has("humor") && <JackInTheBox />}
          {has("books") && <BookPile />}
          {has("travel") && <Suitcase />}
          {has("games") && <Dice />}
        </g>

        {/* ---- The yard ---- */}
        {/* The mailbox */}
        <g>
          <rect x="611" y="644" width="6" height="56" fill="#0b0f26" />
          {has("letters") && <Post />}
          <path d="M562 646 L562 620 Q562 602 580 602 L648 602 Q666 602 666 620 L666 646 Z" fill="#2d4a8a" />
          <path d="M562 646 L562 620 Q562 602 578 602 Q594 602 594 620 L594 646 Z" fill="#3b5ea6" />
          {/* The flag is fixed to the side of the box, near the back: up when there's a name on it. */}
          <g transform="translate(661 630)">
            <g className={`${styles.flag} ${shown ? styles.flagUp : ""}`}>
              <rect x="-1.5" y="-36" width="3" height="36" fill="#d9433a" />
              <rect x="-15" y="-36" width="14" height="10" fill="#d9433a" />
            </g>
            <circle r="2.6" fill="#f4dc94" />
          </g>
          {label && (
            <text key={label} x="626" y="632" textAnchor="middle" className={styles.nameplate} style={{ fontSize: label.length > 8 ? 12 : label.length > 5 ? 15 : 19 }}>
              {label}
            </text>
          )}
        </g>
        {has("fiction") && <Typewriter />}
        {has("family") && <SwingTree />}
        {has("wellbeing") && <Bicycle />}
        {has("art") && <Easel />}
        {has("photos") && <Camera />}
        {here("moving") && <Boxes />}

        {/* A paper plane leaves when the first page goes out */}
        {sent && (
          <g transform="translate(866 500)">
            <g className={styles.plane}>
              <path d="M0 0 L30 -11 L10 6 L8 -1 Z" fill="#fdf6e3" />
              <path d="M30 -11 L8 -1 L10 6" fill="#d9d2bd" />
            </g>
          </g>
        )}

        {/* Fireflies */}
        {[[556, 640], [676, 622], [960, 630], [1060, 612], [430, 672], [1236, 646]].map(([x, y], i) => (
          <g key={i} transform={`translate(${x} ${y})`}>
            <circle r="2.2" fill="#ffe9a0" className={styles.firefly} style={{ animationDelay: `${i * 1.7}s` }} />
          </g>
        ))}
      </g>
    </svg>
  );
}
