import { ImageResponse } from "next/og";
import { PenNibIcon, cachedCard, ogFonts } from "../og-shared";
import { getSite } from "@/lib/site";
import { yearFor } from "@/lib/new-year";

export const dynamic = "force-dynamic";

/** Stars in the same places every time. */
const STARS: [number, number, number][] = Array.from({ length: 130 }, (_, i): [number, number, number] => {
  const a = Math.sin(i * 127.1) * 43758.5453, b = Math.sin(i * 311.7) * 12543.7;
  return [(a - Math.floor(a)) * 1200, (b - Math.floor(b)) * 440, i % 9 === 0 ? 2.2 : 1.2];
  // None behind the words.
}).filter(([x, y]) => x > 650 || y < 84);

/** The picture a link to /new-year shows: the moon over the water, and what the page is for. */
export async function GET(req: Request) {
  // One card a year: keyed on the path and the year alone, so a made-up query string can't force a fresh drawing.
  return cachedCard(new Request(new URL(`/api/og/new-year?y=${yearFor(new Date())}`, req.url)), draw);
}

async function draw(): Promise<Response> {
  const site = getSite();
  const year = yearFor(new Date());
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", position: "relative", fontFamily: "Lora", color: "#f4efe2", background: "linear-gradient(180deg, #040714 0%, #0c1436 48%, #24305f 80%, #0a1130 80.2%, #050919 100%)" }}>
        <svg width="1200" height="630" viewBox="0 0 1200 630" style={{ position: "absolute", left: 0, top: 0 }}>
          {STARS.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="#e6ecff" opacity={0.35 + (i % 5) * 0.12} />)}
          {[250, 210, 178].map((r, i) => <circle key={r} cx="920" cy="235" r={r} fill="#c8d2ff" opacity={0.035 + i * 0.02} />)}
          <circle cx="920" cy="235" r="142" fill="#f7efd9" />
          <ellipse cx="878" cy="196" rx="44" ry="38" fill="#cfc6b2" opacity="0.75" />
          <ellipse cx="864" cy="246" rx="26" ry="34" fill="#cfc6b2" opacity="0.7" />
          <ellipse cx="946" cy="192" rx="26" ry="23" fill="#cfc6b2" opacity="0.7" />
          <ellipse cx="976" cy="226" rx="30" ry="26" fill="#cfc6b2" opacity="0.7" />
          <ellipse cx="1012" cy="252" rx="17" ry="18" fill="#cfc6b2" opacity="0.65" />
          <path d="M0 505 V492 C160 470 300 486 460 480 C640 470 760 452 900 462 C1040 474 1120 484 1200 476 V505 Z" fill="#0a112c" />
          {Array.from({ length: 13 }, (_, i) => {
            const half = 34 + i * 7 + (i % 3) * 16;
            return <rect key={i} x={920 - half + ((i * 37) % 30) - 15} y={512 + i * 9} width={half * 2} height={2 + i * 0.14} rx="1.5" fill="#dfe4ff" opacity={0.5 - i * 0.03} />;
          })}
          {[[150, 566, 13], [420, 548, 9], [610, 586, 15]].map(([x, y, s]) => (
            <g key={x}>
              <circle cx={x} cy={y - s} r={s * 3.6} fill="#ffb65c" opacity="0.12" />
              <circle cx={x} cy={y - s} r={s * 2.1} fill="#ffb65c" opacity="0.16" />
              <path d={`M${x - s * 0.6} ${y} L${x - s * 0.7} ${y - s * 1.7} L${x + s * 0.7} ${y - s * 1.7} L${x + s * 0.6} ${y} Z`} fill="#ffdf9e" />
            </g>
          ))}
        </svg>
        <div style={{ display: "flex", flexDirection: "column", width: 700, padding: "92px 0 0 76px" }}>
          <div style={{ display: "flex", fontSize: 86, fontWeight: 700, lineHeight: 1.06 }}>Put {year} on paper.</div>
          <div style={{ display: "flex", fontSize: 31, lineHeight: 1.42, marginTop: 24, width: 560, color: "rgba(233,229,246,0.9)" }}>
            Look back, let go of what you&rsquo;re done carrying, and write down what you want next.
          </div>
          <div style={{ display: "flex", alignItems: "center", marginTop: 30 }}>
            <PenNibIcon size={32} color="#f2d08a" />
            <span style={{ fontSize: 26, marginLeft: 12, color: "#f2d08a" }}>{site.host}/new-year</span>
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts: await ogFonts(), headers: { "Cache-Control": "public, max-age=86400" } }
  );
}
