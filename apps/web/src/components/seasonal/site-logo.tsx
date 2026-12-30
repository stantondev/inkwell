"use client";

import { useSeason } from "./season-context";
import { Bat } from "./bat";
import { Pumpkin } from "./pumpkin";

/**
 * The Inkwell logo, dressed for the season. The image stays for its size
 * and alt text; for Halloween it's hidden and the logo is repainted through
 * it as a mask (`.site-logo-ink`, candlelit orange), with decorations laid
 * over it in the logo's own coordinates (viewBox 0 45 1768 470).
 */
export function SiteLogo({ className, style }: { className?: string; style?: React.CSSProperties }) {
  const season = useSeason();
  return (
    <span className={`site-logo${season ? ` site-logo-${season}` : ""}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/inkwell-logo.svg" alt="Inkwell" className={className} style={style} />
      {season === "halloween" && (
        <>
          <span className="site-logo-ink" aria-hidden="true" />
          <HalloweenLogo />
        </>
      )}
      {season === "christmas" && (
        <>
          <span className="site-logo-ink" aria-hidden="true" />
          <HolidayLogo />
        </>
      )}
    </span>
  );
}

/** The pen in the logo file is drawn at 80%, its tip level with the full
 *  stop. The decorations on it are written in full-size coordinates and follow it. */
const ON_THE_PEN = "translate(1443 493) scale(0.8) translate(-1443 -464)";

function HalloweenLogo() {
  return (
    <svg className="site-logo-overlay" viewBox="0 45 1768 470" aria-hidden="true" focusable="false">
      <g className="site-logo-place" transform={ON_THE_PEN}>
        {/* The nib's breather hole lit like a jack-o'-lantern. */}
        <circle className="hl-glow" cx="1648.6" cy="259.3" r="23" />
        <circle className="hl-flame" cx="1648.6" cy="259.3" r="13" />

        {/* A witch's hat seated on the nib's end cap. The cap (the ink arc at
            the top right) runs from (1736, 78) to (1830, 133), measured from the
            logo file: it's cut at about 30°, not square to the nib's 45° body,
            so the hat is turned to sit flush on the cap, centred on its middle. */}
        <g transform="translate(1797 106) rotate(31) scale(1.4)">
          <g className="hl-hat">
            <path
              className="hl-hat-cone"
              d="M-38 -4C-30 -40-16 -86-6 -122C-2 -136 10 -146 22 -150C12 -138 8 -126 8 -110C14 -72 26 -36 38 -4Z"
            />
            <path className="hl-hat-band" d="M-36 -10L36 -10L32 -28L-32 -28Z" />
            <rect className="hl-hat-buckle" x="-8" y="-27" width="16" height="16" rx="2" />
            <ellipse className="hl-hat-brim" cx="0" cy="-2" rx="70" ry="13" />
          </g>
        </g>
      </g>

      {/* A bat over the wordmark. */}
      <g className="hl-bat">
        <Bat x={920} y={48} width={300} height={150} flap={0.34} />
      </g>

      {/* A jack-o'-lantern for the full stop (it covers the dot at 1390–1418, 465–493). */}
      <Pumpkin x={1322} y={362} size={150} className="hl-pumpkin" />
    </svg>
  );
}

/** A six-armed snowflake, r = 1, for the logo's overlay. */
const FLAKE_D = Array.from({ length: 6 }, (_, i) => {
  const a = (i * Math.PI) / 3 - Math.PI / 2;
  const p = (t: number, off = 0) => `${(Math.cos(a + off) * t).toFixed(3)} ${(Math.sin(a + off) * t).toFixed(3)}`;
  return `M0 0L${p(1)}M${p(0.86, 0.36)}L${p(0.58)}L${p(0.86, -0.36)}`;
}).join("");

function HolidayLogo() {
  return (
    <svg className="site-logo-overlay" viewBox="0 45 1768 470" aria-hidden="true" focusable="false">
      <g className="site-logo-place" transform={ON_THE_PEN}>
        {/* The nib's breather hole lit like a candle in a window. */}
        <circle className="hl-glow" cx="1648.6" cy="259.3" r="23" />
        <circle className="hl-flame" cx="1648.6" cy="259.3" r="13" />

        {/* A knitted bobble hat pulled down over the nib's end cap. The cap runs
            from (1736, 78) to (1830, 133): its middle is (1783, 106) and it leans
            30°. `site-logo-place` makes the transform mean what it says (see CSS). */}
        <g className="site-logo-place" transform="translate(1783 106) rotate(30) scale(1.4)">
          <g className="hl-hat">
            <path className="xm-hat-knit" d="M-42 -6C-44 -52-24 -84 0 -84C24 -84 44 -52 42 -6Z" />
            <path className="xm-hat-rib" d="M-22 -72C-28 -52-30 -34-30 -18M0 -84V-18M22 -72C28 -52 30 -34 30 -18" />
            <rect className="xm-hat-band" x="-50" y="-22" width="100" height="26" rx="12" />
            <circle className="xm-hat-pom" cx="0" cy="-94" r="19" />
          </g>
        </g>
      </g>

      {/* A bauble hung where the full stop is (the dot is at 1390–1418, 465–493). */}
      <g className="xm-bauble">
        <rect className="xm-bauble-cap" x="1393" y="418" width="22" height="16" rx="3" />
        <circle className="xm-bauble-ball" cx="1404" cy="470" r="40" />
        <path className="xm-bauble-shine" d="M1380 452A30 30 0 0 1 1400 438" />
      </g>

      {/* Snowflakes in the gaps of the wordmark, clear of every letter:
          over the "n", over the "we", and between the last "l" and the nib. */}
      {[
        [440, 150, 30, 0],
        [905, 100, 42, 1.3],
        [1425, 120, 26, 2.4],
      ].map(([x, y, r, d], i) => (
        <g key={i} className="site-logo-place" transform={`translate(${x} ${y}) scale(${r})`}>
          <path className="xm-flake" d={FLAKE_D} style={{ animationDelay: `${d}s` }} />
        </g>
      ))}
    </svg>
  );
}
