/**
 * Inkwell's own astrological glyphs, drawn as pen strokes on a 24×24 square so
 * they look the same on every device (font symbols turn into colour emoji on
 * phones). No hooks: safe in server components.
 */
import type { ReactNode } from "react";

export type GlyphName =
  | "aries" | "taurus" | "gemini" | "cancer" | "leo" | "virgo"
  | "libra" | "scorpio" | "sagittarius" | "capricorn" | "aquarius" | "pisces"
  | "sun" | "moon" | "mercury" | "venus" | "mars" | "jupiter" | "saturn"
  | "uranus" | "neptune" | "pluto" | "node" | "chiron" | "lilith" | "fortune";

const c = (cx: number, cy: number, r: number, filled = false) => (
  <circle cx={cx} cy={cy} r={r} fill={filled ? "currentColor" : "none"} stroke={filled ? "none" : undefined} />
);
const p = (d: string, filled = false) => <path d={d} fill={filled ? "currentColor" : "none"} />;

const M_STEM = "M4 6V19M4 8.2C4 6.2 5.6 5 7 5C8.6 5 9.5 6.2 9.5 8.2V19M9.5 8.2C9.5 6.2 11.1 5 12.5 5C14.1 5 15 6.2 15 8.2";

export const GLYPHS: Record<GlyphName, ReactNode> = {
  aries: p("M12 21V9.5M12 9.5C12 5.5 9.8 3.5 7.6 3.5C5.6 3.5 4 5 4 7C4 8.6 5 9.8 6.4 10M12 9.5C12 5.5 14.2 3.5 16.4 3.5C18.4 3.5 20 5 20 7C20 8.6 19 9.8 17.6 10"),
  taurus: <>{c(12, 15, 5.2)}{p("M5 3.5C6 7.8 8.8 9.8 12 9.8C15.2 9.8 18 7.8 19 3.5")}</>,
  gemini: p("M5 4C9 6.2 15 6.2 19 4M5 20C9 17.8 15 17.8 19 20M9 5.5V18.5M15 5.5V18.5"),
  cancer: <>{c(7.2, 9.2, 2.7)}{p("M4.5 9C5.2 5 13 3.6 20 7.2")}{c(16.8, 14.8, 2.7)}{p("M19.5 15C18.8 19 11 20.4 4 16.8")}</>,
  leo: <>{c(7.4, 14.6, 2.7)}{p("M10.1 14.2C10.2 10.6 7 9.4 7 6.6C7 4.6 8.9 3 11.5 3C14.6 3 16.6 5.4 16.6 8.6C16.6 12.2 14 14.8 14 18C14 19.9 15.3 21 16.9 21C18.3 21 19.4 20.2 20 19")}</>,
  virgo: <>{p(M_STEM + "V16.5C15 19 16.6 20.8 19.2 21.5")}{p("M15 11C16.6 9.2 20 9.4 20 12.6C20 16 16.2 19.2 13 21")}</>,
  libra: p("M4 20H20M4 16H9C7.5 14.8 6.5 13 6.5 11C6.5 7.6 9 5 12 5C15 5 17.5 7.6 17.5 11C17.5 13 16.5 14.8 15 16H20"),
  scorpio: p(M_STEM + "V17.2C15 19 16 20 17.6 20H21M18.8 17.4L21.4 20L18.8 22.6"),
  sagittarius: p("M5 19L19 5M11.5 5H19V12.5M7.5 10.5L13.5 16.5"),
  capricorn: p("M4 5C6 5 7.5 7 7.5 10V17M7.5 10C7.5 7 9 5 11 5C13 5 14 7 14 10V16.4C14 19 12.6 20.8 10.6 21.5M14 16C14 13.8 15.4 12.5 17 12.5C18.8 12.5 20 14 20 15.8C20 17.6 18.8 19 17 19C15.4 19 14 17.8 14 16"),
  aquarius: p("M3 10L6.5 7L10 10L13.5 7L17 10L20.5 7M3 17L6.5 14L10 17L13.5 14L17 17L20.5 14"),
  pisces: p("M6 3.5C9.2 8 9.2 16 6 20.5M18 3.5C14.8 8 14.8 16 18 20.5M4.5 12H19.5"),
  sun: <>{c(12, 12, 7.6)}{c(12, 12, 1.5, true)}</>,
  moon: p("M15.5 3.5C10 4 6 7.6 6 12C6 16.4 10 20 15.5 20.5C12.6 18.6 11 15.6 11 12C11 8.4 12.6 5.4 15.5 3.5Z"),
  mercury: <>{c(12, 10.6, 4)}{p("M12 14.6V21.5M9 18.4H15M7.6 3C7.6 5.4 9.6 6.6 12 6.6C14.4 6.6 16.4 5.4 16.4 3")}</>,
  venus: <>{c(12, 8.6, 5)}{p("M12 13.6V21.5M8.5 17.8H15.5")}</>,
  mars: <>{c(10, 14, 5.6)}{p("M14 10L20 4M15 4H20V9")}</>,
  jupiter: p("M5 8C5 5.6 6.8 4 9 4C11.4 4 13 5.8 13 8.4C13 12 9.2 14.6 4.5 16H19.5M16 4V21"),
  saturn: p("M6 4.5H12M9 2.5V15M9 10C10 8.2 11.8 7 13.8 7C16 7 17.5 8.7 17.5 11C17.5 14 14.6 15.6 14.6 18.6C14.6 20 15.6 21 17 21C17.8 21 18.5 20.6 19 20"),
  uranus: <>{c(12, 18.4, 2.7)}{p("M12 15.7V3M5 4V12M19 4V12M5 8H19")}</>,
  neptune: p("M5 4C5 9.4 8 12 12 12C16 12 19 9.4 19 4M12 4V21M8.5 17H15.5M3.4 5.6L5 4L6.6 5.6M10.4 5.6L12 4L13.6 5.6M17.4 5.6L19 4L20.6 5.6"),
  pluto: <>{c(12, 6, 2.6)}{p("M6 4C6 9 8.6 11.6 12 11.6C15.4 11.6 18 9 18 4M12 11.6V21M8.5 17H15.5")}</>,
  node: <>{p("M7.6 17.4C5.2 15.4 5 12.4 5 10.2C5 6.2 8 3.5 12 3.5C16 3.5 19 6.2 19 10.2C19 12.4 18.8 15.4 16.4 17.4")}{c(6.4, 19, 2.2)}{c(17.6, 19, 2.2)}</>,
  chiron: <>{c(10, 18, 3)}{p("M10 15V2.5M10 9.2L16.5 3.5M10 9.2L16.5 14")}</>,
  lilith: <>{p("M14.6 2.5C10.8 3 8 5.6 8 8.8C8 12 10.8 14.6 14.6 15.1C12.6 13.6 11.4 11.4 11.4 8.8C11.4 6.2 12.6 4 14.6 2.5Z")}{p("M11.4 15V21.5M8.4 18.4H14.4")}</>,
  fortune: <>{c(12, 12, 8)}{p("M6.4 6.4L17.6 17.6M17.6 6.4L6.4 17.6")}</>,
};

/** A glyph as its own small picture. */
export function Glyph({ name, size = 18, title, className }: { name: GlyphName; size?: number; title?: string; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      style={{ display: "inline-block", flex: "none", verticalAlign: "-0.18em" }}
    >
      {GLYPHS[name]}
    </svg>
  );
}

/** A glyph placed inside a larger drawing, centred on (x, y). */
export function GlyphAt({ name, x, y, size, strokeWidth = 1.7 }: { name: GlyphName; x: number; y: number; size: number; strokeWidth?: number }) {
  const k = size / 24;
  return (
    <g
      transform={`translate(${x - size / 2} ${y - size / 2}) scale(${k})`}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {GLYPHS[name]}
    </g>
  );
}
