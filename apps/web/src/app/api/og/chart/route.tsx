import { ImageResponse } from "next/og";
import { PenNibIcon, cachedCard, ogFonts } from "../og-shared";
import { getSite } from "@/lib/site";

export const dynamic = "force-dynamic";

/** Twelve marks round the ring and a handful of planets: a drawing of a chart, nobody's in particular. */
const PLANETS: [number, number, number, string][] = [
  [64, 0.36, 16, "#f4d27a"], [118, 0.58, 9, "#cfd6ff"], [163, 0.47, 11, "#e79a6a"], [205, 0.7, 7, "#9ec3f0"],
  [251, 0.52, 13, "#d9c08a"], [296, 0.64, 8, "#b9a6f0"], [338, 0.42, 10, "#f0b0a0"], [22, 0.74, 6, "#a8d8c8"],
];

/**
 * The picture a link to /chart shows on Facebook, Bluesky, Threads, X, Messages and the rest. People paste
 * that address under a shared film, so the preview has to say what waits there.
 */
export async function GET(req: Request) {
  // One card for everyone: keyed on the path alone, so a made-up query string can't force a fresh drawing.
  return cachedCard(new Request(new URL("/api/og/chart", req.url)), draw);
}

async function draw(): Promise<Response> {
  const site = getSite();
  const cx = 300, cy = 315, rx = 232, ry = 232;
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", fontFamily: "Lora", color: "#f3f4ff", background: "linear-gradient(135deg, #070a1f 0%, #141a4a 55%, #0a0c24 100%)" }}>
        <div style={{ display: "flex", width: 600, height: 630, position: "relative" }}>
          <svg width="600" height="630" viewBox="0 0 600 630">
            <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="none" stroke="rgba(190,200,255,0.55)" strokeWidth="2" />
            <ellipse cx={cx} cy={cy} rx={rx - 34} ry={ry - 34} fill="rgba(60,76,170,0.18)" stroke="rgba(190,200,255,0.3)" strokeWidth="1.5" />
            <ellipse cx={cx} cy={cy} rx={rx + 26} ry={72} fill="none" stroke="rgba(243,210,122,0.5)" strokeWidth="1.5" />
            {Array.from({ length: 12 }, (_, i) => {
              const a = (i * 30 * Math.PI) / 180;
              return (
                <line
                  key={i}
                  x1={cx + Math.cos(a) * (rx - 34)} y1={cy + Math.sin(a) * (ry - 34)}
                  x2={cx + Math.cos(a) * rx} y2={cy + Math.sin(a) * ry}
                  stroke="rgba(190,200,255,0.45)" strokeWidth="1.5"
                />
              );
            })}
            {PLANETS.map(([deg, far, size, fill], i) => {
              const a = (deg * Math.PI) / 180;
              const x = cx + Math.cos(a) * rx * far, y = cy + Math.sin(a) * ry * far;
              return (
                <g key={i}>
                  <line x1={cx} y1={cy} x2={x} y2={y} stroke="rgba(190,200,255,0.16)" strokeWidth="1" />
                  <circle cx={x} cy={y} r={size + 7} fill={fill} opacity="0.16" />
                  <circle cx={x} cy={y} r={size} fill={fill} />
                </g>
              );
            })}
            <circle cx={cx} cy={cy} r="5" fill="#f3f4ff" />
          </svg>
        </div>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", width: 600, paddingRight: 64 }}>
          <div style={{ display: "flex", fontSize: 22, letterSpacing: "0.16em", color: "#f3d27a" }}>A FREE BIRTH CHART</div>
          <div style={{ display: "flex", fontSize: 76, fontWeight: 700, lineHeight: 1.08, marginTop: 14 }}>What does your sky say?</div>
          <div style={{ display: "flex", fontSize: 28, lineHeight: 1.4, marginTop: 22, color: "rgba(225,230,255,0.85)" }}>
            Your sky in three dimensions, read in plain words, with a name and a film of its own.
          </div>
          <div style={{ display: "flex", alignItems: "center", marginTop: 34 }}>
            <PenNibIcon size={34} color="#cfd6ff" />
            <span style={{ fontSize: 26, marginLeft: 12, color: "#cfd6ff" }}>{site.host}/chart</span>
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts: await ogFonts(), headers: { "Cache-Control": "public, max-age=86400" } }
  );
}
