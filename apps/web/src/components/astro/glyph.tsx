/**
 * Inkwell's own astrological glyphs, drawn as pen strokes on a 24×24 square so
 * they look the same on every device (font symbols turn into colour emoji on
 * phones). No hooks: safe in server components.
 */
import { GLYPH_SHAPES, type GlyphName } from "@/lib/astro/glyph-shapes";

export type { GlyphName };

function Shapes({ name }: { name: GlyphName }) {
  return (
    <>
      {GLYPH_SHAPES[name].map((shape, i) =>
        "c" in shape ? (
          <circle key={i} cx={shape.c[0]} cy={shape.c[1]} r={shape.c[2]} fill={shape.fill ? "currentColor" : "none"} stroke={shape.fill ? "none" : undefined} />
        ) : (
          <path key={i} d={shape.d} fill={shape.fill ? "currentColor" : "none"} />
        )
      )}
    </>
  );
}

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
      <Shapes name={name} />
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
      <Shapes name={name} />
    </g>
  );
}
