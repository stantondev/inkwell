"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useSeason } from "./season-context";
import { useSnowTilt } from "./snow-tilt";

/** Fired by the advent calendar's snow globe. */
export const FLURRY_EVENT = "inkwell-holiday-flurry";

export function playFlurry(line: string) {
  window.dispatchEvent(new CustomEvent<{ line: string }>(FLURRY_EVENT, { detail: { line } }));
}

function reducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// Pages where nothing should drift past: writing and reading letters.
function quietPage(path: string): boolean {
  return path.startsWith("/editor") || /^\/letters\/[^/]+/.test(path) || path.startsWith("/arrange") || path.startsWith("/decorate") || path.startsWith("/stamp-album");
}

interface Flake {
  left: number; // vw
  size: number; // px
  duration: number; // s
  delay: number; // s (negative: already falling when the page opens)
  drift: number; // px
  opacity: number;
}

/** The same snowfall on the server and in the browser: no random numbers. */
function snowfall(count: number): Flake[] {
  return Array.from({ length: count }, (_, i) => {
    const duration = 15 + ((i * 7) % 13);
    return {
      left: (i * 37 + 11) % 100,
      size: 3 + ((i * 5) % 5),
      duration,
      delay: -((i * 3.7) % duration),
      drift: ((i * 29) % 90) - 45,
      opacity: 0.45 + ((i * 3) % 5) * 0.1,
    };
  });
}

const BULBS = ["red", "gold", "green", "blue"] as const;

/**
 * December in the margins: snow falls slowly behind the page's edges, a
 * string of lights hangs along the top of the reading area (signed-in
 * desktop, where the top is clear), and the advent calendar's snow globe
 * brings a flurry. On a phone the snow is a snow globe: it falls toward
 * whichever way is down, and shaking the phone brings the flurry too (see
 * snow-tilt.ts). Nothing here takes a click; with reduced motion there is
 * no snow and the lights don't blink.
 */
export function HolidayAtmosphere({ sidebar }: { sidebar: boolean }) {
  const season = useSeason();
  if (season !== "christmas") return null;
  return <Atmosphere sidebar={sidebar} />;
}

function Atmosphere({ sidebar }: { sidebar: boolean }) {
  const pathname = usePathname() || "/";
  const quiet = quietPage(pathname);
  const [still, setStill] = useState(true);
  const [flurry, setFlurry] = useState<number | null>(null);
  const [caption, setCaption] = useState<{ id: number; line: string } | null>(null);

  useEffect(() => {
    setStill(reducedMotion());
  }, []);

  // The snow globe. The sky is a square bigger than the screen that turns
  // about the middle, so the snow keeps falling toward the ground however the
  // phone is held, and no corner is ever left without any.
  const globe = useRef<HTMLDivElement>(null);
  const onShake = useCallback(() => playFlurry("Let it snow!"), []);
  const tilting = useSnowTilt(globe, !still && !quiet, onShake);

  useEffect(() => {
    const onFlurry = (e: Event) => {
      const id = Date.now();
      setCaption({ id, line: (e as CustomEvent<{ line: string }>).detail.line });
      setTimeout(() => setCaption((c) => (c && c.id === id ? null : c)), 3600);
      if (reducedMotion()) return;
      setFlurry(id);
      setTimeout(() => setFlurry((f) => (f === id ? null : f)), 9000);
    };
    window.addEventListener(FLURRY_EVENT, onFlurry);
    return () => window.removeEventListener(FLURRY_EVENT, onFlurry);
  }, []);

  return (
    <div className="season-layer" aria-hidden="true">
      {sidebar && !quiet && (
        <div className="season-lights">
          {Array.from({ length: 26 }, (_, s) => (
            <svg key={s} viewBox="0 0 120 34" className="season-lights-swag">
              <path d="M0 3Q60 27 120 3" className="season-lights-wire" />
              {[
                [24, 11.2],
                [60, 15],
                [96, 11.2],
              ].map(([x, y], b) => {
                const k = (s * 3 + b) % BULBS.length;
                return (
                  <g key={b} className={`season-bulb season-bulb-${BULBS[k]}`} style={{ animationDelay: `${-((s * 3 + b) * 0.7) % 4}s` }}>
                    <rect x={x - 1.6} y={y - 0.6} width="3.2" height="3" rx="0.6" className="season-bulb-cap" />
                    <ellipse cx={x} cy={y + 6.6} rx="3.4" ry="4.8" />
                  </g>
                );
              })}
            </svg>
          ))}
        </div>
      )}

      <div ref={globe} className={tilting ? "season-globe" : "season-sky"}>
        {!quiet && !still && (
          <div className="season-snow">
            {snowfall(tilting ? 60 : 22).map((f, i) => (
              <span
                key={i}
                className={`season-snowflake${!tilting && i >= 12 ? " season-snowflake-wide" : ""}`}
                style={flakeStyle(tilting ? { ...f, duration: f.duration * 1.4, delay: f.delay * 1.4 } : f)}
              />
            ))}
          </div>
        )}

        {flurry && (
          <div key={flurry} className="season-snow season-snow-flurry">
            {snowfall(tilting ? 180 : 70).map((f, i) => (
              <span
                key={i}
                className="season-snowflake"
                style={flakeStyle({ ...f, duration: 3 + (i % 5) * 0.8, delay: (i % 14) * 0.3, size: f.size + 2, opacity: 0.9 })}
              />
            ))}
          </div>
        )}
      </div>

      {caption && (
        <div key={caption.id} className="season-caption" role="status">
          {caption.line}
        </div>
      )}
    </div>
  );
}

function flakeStyle(f: Flake): React.CSSProperties {
  return {
    left: `${f.left}%`,
    width: f.size,
    height: f.size,
    opacity: f.opacity,
    animationDuration: `${f.duration}s`,
    animationDelay: `${f.delay}s`,
    "--drift": `${f.drift}px`,
  } as React.CSSProperties;
}
