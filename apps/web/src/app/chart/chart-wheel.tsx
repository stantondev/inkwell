"use client";

import { useMemo } from "react";
import { GlyphAt, type GlyphName } from "@/components/astro/glyph";
import { SIGNS, aspectsOf, cuspsOf, elementOf, formatDegree, norm360, signIndex, type StoredChart } from "@/lib/astro/chart";
import { longitudeFor, READ_ORDER, type ReadKey } from "@/lib/astro/read";
import { polar, ringSegment, spread } from "@/lib/astro/wheel";
import { POINT_WORDS, SIGN_WORDS } from "@/lib/astro/words";
import styles from "./chart.module.css";

const SIZE = 640;
const C = SIZE / 2;
const R_OUT = 312;
const R_SIGN = 266;
const R_GLYPH = 236;
const R_DEGREE = 203;
const R_HOUSE = 160;
const R_INNER = 142;

const ON_WHEEL = READ_ORDER.filter((k) => k !== "asc" && k !== "mc");

interface Props {
  chart: StoredChart;
  selected: ReadKey | null;
  onSelect: (key: ReadKey | null) => void;
}

/** The chart wheel: rising sign at the left, zodiac running counterclockwise. */
export function ChartWheel({ chart, selected, onSelect }: Props) {
  const turn = chart.asc ?? 0;
  const cusps = cuspsOf(chart);

  const bodies = useMemo(() => {
    const items = ON_WHEEL.flatMap((key) => {
      const lon = longitudeFor(chart, key);
      return lon == null ? [] : [{ key, lon, angle: lon }];
    });
    return spread(items, 8.2);
  }, [chart]);

  const aspects = useMemo(() => aspectsOf(chart), [chart]);
  const at = (r: number, lon: number) => polar(C, C, r, lon, turn);
  const line = (r1: number, r2: number, lon: number) => {
    const [x1, y1] = at(r1, lon);
    const [x2, y2] = at(r2, lon);
    return { x1, y1, x2, y2 };
  };
  const touches = (a: string, b: string) => selected != null && (a === selected || b === selected);

  const summary = `Birth chart wheel. Sun in ${SIGN_WORDS[SIGNS[signIndex(chart.points.sun.lon)]].name}, Moon in ${
    SIGN_WORDS[SIGNS[signIndex(chart.points.moon.lon)]].name
  }${chart.asc != null ? `, ${SIGN_WORDS[SIGNS[signIndex(chart.asc)]].name} rising` : ""}.`;

  return (
    <svg
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      className={styles.wheel}
      role="group"
      aria-label={summary}
      onClick={(e) => {
        if (e.target === e.currentTarget) onSelect(null);
      }}
    >
      <circle cx={C} cy={C} r={R_OUT} className={styles.wheelDisc} onClick={() => onSelect(null)} />

      {/* The twelve signs */}
      {SIGNS.map((sign, i) => {
        const [gx, gy] = at((R_OUT + R_SIGN) / 2, i * 30 + 15);
        return (
          <g key={sign} className={styles[`el_${elementOf(i)}`]}>
            <path d={ringSegment(C, C, R_OUT, R_SIGN, i * 30, i * 30 + 30, turn)} className={styles.signBand} />
            <GlyphAt name={sign} x={gx} y={gy} size={26} strokeWidth={1.9} />
            <title>{SIGN_WORDS[sign].name}</title>
          </g>
        );
      })}

      {/* Degree ticks */}
      <g className={styles.ticks}>
        {Array.from({ length: 360 }, (_, d) => (
          <line key={d} {...line(R_SIGN, R_SIGN - (d % 10 === 0 ? 9 : d % 5 === 0 ? 6 : 3), d)} />
        ))}
      </g>
      <circle cx={C} cy={C} r={R_SIGN} className={styles.ring} />
      <circle cx={C} cy={C} r={R_INNER} className={styles.ring} />

      {/* Houses */}
      {cusps &&
        cusps.map((cusp, i) => {
          const next = cusps[(i + 1) % 12];
          const mid = cusp + (norm360(next - cusp) || 360) / 2;
          const [nx, ny] = at(R_HOUSE - 4, mid);
          const angle = i % 3 === 0;
          return (
            <g key={i}>
              <line {...line(R_SIGN, angle ? 0 : R_INNER, cusp)} className={angle ? styles.axis : styles.cusp} />
              <text x={nx} y={ny} className={styles.houseNumber} textAnchor="middle" dominantBaseline="central">
                {i + 1}
              </text>
            </g>
          );
        })}
      {chart.asc != null && chart.mc != null && (
        <g className={styles.angleLabels}>
          {(
            [
              ["Rising", chart.asc],
              ["Setting", chart.asc + 180],
              ["Top", chart.mc],
              ["Bottom", chart.mc + 180],
            ] as const
          ).map(([label, lon]) => {
            const [x, y] = at(R_INNER - 16, lon + 5.5);
            return (
              <text key={label} x={x} y={y} textAnchor="middle" dominantBaseline="central">
                {label}
              </text>
            );
          })}
        </g>
      )}

      {/* Aspects */}
      <g>
        {aspects.map((a) => {
          const la = longitudeFor(chart, a.a);
          const lb = longitudeFor(chart, a.b);
          if (la == null || lb == null || a.type === "conjunction") return null;
          const [x1, y1] = at(R_INNER, la);
          const [x2, y2] = at(R_INNER, lb);
          const lit = touches(a.a, a.b);
          return (
            <line
              key={`${a.a}-${a.b}`}
              x1={x1} y1={y1} x2={x2} y2={y2}
              className={`${styles.aspect} ${styles[`asp_${a.type}`]}`}
              opacity={selected ? (lit ? 1 : 0.08) : Math.max(0.3, 1 - a.orb / 9)}
              strokeWidth={lit ? 2.2 : 1.3}
            />
          );
        })}
      </g>

      {/* Planets and points */}
      {bodies.map((b) => {
        const [gx, gy] = at(R_GLYPH, b.shown);
        const [dx, dy] = at(R_DEGREE, b.shown);
        const [tx, ty] = at(R_SIGN - 10, b.lon);
        const [ex, ey] = at(R_GLYPH + 15, b.shown);
        const [ix1, iy1] = at(R_INNER, b.lon);
        const [ix2, iy2] = at(R_INNER + 7, b.lon);
        const words = POINT_WORDS[b.key];
        const retro = b.key !== "fortune" && chart.points[b.key as keyof StoredChart["points"]]?.retro;
        const isSelected = selected === b.key;
        const label = `${words.name}, ${formatDegree(b.lon)} ${SIGN_WORDS[SIGNS[signIndex(b.lon)]].name}${retro ? ", retrograde" : ""}`;
        return (
          <g
            key={b.key}
            role="button"
            tabIndex={0}
            aria-label={label}
            aria-pressed={isSelected}
            className={`${styles.body} ${isSelected ? styles.bodySelected : ""} ${selected && !isSelected ? styles.bodyDim : ""} ${
              b.key === "node" || b.key === "chiron" || b.key === "lilith" || b.key === "fortune" ? styles.bodyMinor : ""
            }`}
            onClick={(e) => {
              e.stopPropagation();
              onSelect(isSelected ? null : b.key);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onSelect(isSelected ? null : b.key);
              }
            }}
          >
            <title>{label}</title>
            <line x1={tx} y1={ty} x2={ex} y2={ey} className={styles.lead} />
            <line x1={ix1} y1={iy1} x2={ix2} y2={iy2} className={styles.lead} />
            <circle cx={gx} cy={gy} r={17} className={styles.bodyHit} />
            <GlyphAt name={b.key as GlyphName} x={gx} y={gy} size={b.key === "sun" || b.key === "moon" ? 27 : 23} strokeWidth={1.8} />
            <text x={dx} y={dy} className={styles.degree} textAnchor="middle" dominantBaseline="central">
              {Math.floor(norm360(b.lon) % 30)}°{retro && <tspan className={styles.retro} dy="-3">R</tspan>}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
