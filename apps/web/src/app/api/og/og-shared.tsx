import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { toJpeg } from "@/lib/image-convert";

/**
 * An image as a data URI for next/og, or null. Satori decodes PNG and JPEG
 * reliably, so AVIF, WebP and GIF are converted to JPEG first (sharp); SVG and
 * anything that won't convert is skipped, and the caller draws its card
 * without the picture.
 */
export async function fetchImageDataUri(url: string, maxBytes: number): Promise<string | null> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    const type = (res.headers.get("content-type") ?? "").split(";")[0].trim();
    const convertible = type === "image/avif" || type === "image/webp" || type === "image/gif";
    if (type !== "image/jpeg" && type !== "image/png" && !convertible) return null;
    let buf: Buffer = Buffer.from(await res.arrayBuffer());
    let outType = type;
    if (convertible) {
      // Cards are 1200×630; no need to carry a full-size photo.
      const jpeg = await toJpeg(buf, undefined, 1600);
      if (!jpeg) return null;
      buf = jpeg;
      outType = "image/jpeg";
    }
    if (buf.length > maxBytes) return null;
    return `data:${outType};base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}

// Pen nib SVG path data from favicon.svg (simplified for OG card)
const PEN_NIB_PATH_1 =
  "M1381.98 42.001C1392.85 48.4527 1403.18 56.8657 1419.35 72.001C1435.29 86.9164 1445.47 101.702 1451 111.004C1434.57 125.64 1400.8 158.604 1374.38 203.331C1342.24 257.731 1327.03 288.034 1320.42 302.294C1319.76 302.287 1319.1 302.287 1318.44 302.287C1270.57 302.287 1222.63 317.511 1185.51 333.483L1288.48 230.52C1291.82 231.46 1295.27 231.956 1298.74 231.956C1308.74 231.956 1318.14 228.064 1325.22 220.996C1332.33 213.892 1336.25 204.433 1336.25 194.38C1336.25 184.324 1332.33 174.869 1325.23 167.772C1318.13 160.664 1308.68 156.749 1298.63 156.749C1288.57 156.749 1279.13 160.66 1272.03 167.753C1262.21 177.541 1258.91 191.749 1262.5 204.52L1159.5 307.503C1175.7 269.873 1191.13 221.106 1190.68 172.56C1204.94 165.959 1235.24 150.756 1289.63 118.626C1334.37 92.2151 1367.33 58.4464 1381.98 41.9997M1378.29 22.6834C1378.29 22.6834 1340.27 70.9401 1281.85 105.437C1201.74 152.75 1175.02 162.68 1175.02 162.68C1180.9 261.32 1110.62 367.667 1110.62 367.667C1110.62 367.667 1108.26 366.991 1105.25 366.991C1101.14 366.991 1095.82 368.244 1093.6 374.175C1091.45 379.935 1095.5 386.323 1098.57 390.09L1280.92 207.76C1274.28 199.017 1274.86 186.559 1282.84 178.6C1287.2 174.248 1292.91 172.067 1298.62 172.067C1304.33 172.067 1310.04 174.243 1314.39 178.6C1323.11 187.308 1323.11 201.448 1314.39 210.156C1310.05 214.48 1304.4 216.636 1298.74 216.636C1293.99 216.636 1289.23 215.117 1285.24 212.1L1102.89 394.433C1105.93 396.901 1110.66 399.985 1115.39 399.985C1116.54 399.985 1117.69 399.806 1118.82 399.389C1129.12 395.545 1125.34 382.36 1125.34 382.36C1125.34 382.36 1223.33 317.607 1318.43 317.607C1322.4 317.607 1326.35 317.719 1330.3 317.951C1330.3 317.951 1340.23 291.227 1387.56 211.127C1422.05 152.731 1470.3 114.694 1470.3 114.694C1470.3 114.694 1458.91 88.0493 1429.82 60.814C1408.11 40.4963 1395.77 31.1123 1378.29 22.684L1378.29 22.6834Z";

const PEN_NIB_PATH_2 =
  "M1485.33 107.321C1482.37 107.321 1479.54 105.585 1478.28 102.689C1478.18 102.437 1467.03 77.054 1439.61 51.3793C1417.81 30.9757 1406.21 22.3753 1389.98 14.5627C1386.17 12.7306 1384.57 8.15133 1386.4 4.33866C1388.25 0.52233 1392.83 -1.07267 1396.63 0.75933C1414.47 9.344 1426.97 18.555 1450.09 40.1893C1479.99 68.197 1491.88 95.4927 1492.36 96.6427C1494.04 100.531 1492.23 105.023 1488.35 106.691C1487.36 107.122 1486.34 107.322 1485.33 107.322L1485.33 107.321Z";

export function PenNibIcon({ size = 48, color = "#2d4a8a" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="1085 -5 415 415" fill="none">
      <path d={PEN_NIB_PATH_1} fill={color} />
      <path d={PEN_NIB_PATH_2} fill={color} />
    </svg>
  );
}

let logoCache: Promise<string> | null = null;

/**
 * The Inkwell logo (public/inkwell-logo.svg) for a drawn image, in one
 * colour. LOGO_RATIO is its width over its height.
 */
export const LOGO_RATIO = 1768 / 470;

export async function logoDataUri(color = "#1A2744"): Promise<string> {
  if (!logoCache) {
    logoCache = (async () => {
      const cwd = process.cwd();
      for (const dir of [join(cwd, "public"), join(cwd, "apps", "web", "public")]) {
        try {
          return await readFile(join(dir, "inkwell-logo.svg"), "utf8");
        } catch {
          continue;
        }
      }
      throw new Error("Logo not found");
    })();
    logoCache.catch(() => {
      logoCache = null;
    });
  }
  const svg = (await logoCache).replaceAll("#1A2744", color);
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

/** The plain Inkwell card, for links with nothing of their own to show. */
export function PlainCard({ logo }: { logo: string }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        width: "100%",
        height: "100%",
        backgroundColor: "#faf8f5",
        fontFamily: "Lora",
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={logo} width={Math.round(150 * LOGO_RATIO)} height={150} alt="" />
      <div style={{ display: "flex", fontSize: 26, color: "#666", marginTop: 32 }}>
        Your journal, your pen pals, your space.
      </div>
    </div>
  );
}

export function truncate(str: string, max: number): string {
  if (str.length <= max) return str;
  return str.slice(0, max - 1).replace(/\s+\S*$/, "") + "…";
}

let fontCache: Promise<{ regular: Buffer; bold: Buffer }> | null = null;

/** Lora from public/fonts — dev runs from apps/web, the Docker standalone from the repo root. */
export function loadFonts() {
  if (!fontCache) {
    fontCache = (async () => {
      const cwd = process.cwd();
      const candidates = [join(cwd, "public", "fonts"), join(cwd, "apps", "web", "public", "fonts")];
      for (const dir of candidates) {
        try {
          const [regular, bold] = await Promise.all([
            readFile(join(dir, "Lora-Regular.ttf")),
            readFile(join(dir, "Lora-Bold.ttf")),
          ]);
          return { regular, bold };
        } catch {
          continue;
        }
      }
      throw new Error("Lora fonts not found");
    })();
    fontCache.catch(() => {
      fontCache = null;
    });
  }
  return fontCache;
}

export async function ogFonts() {
  const { regular, bold } = await loadFonts();
  return [
    { name: "Lora", data: regular, weight: 400 as const, style: "normal" as const },
    { name: "Lora", data: bold, weight: 700 as const, style: "normal" as const },
  ];
}

/**
 * Drawing a preview card costs about a second of CPU, and when a post goes
 * out to the fediverse every server that receives it fetches the card at
 * once. Without this, each fetch drew it again and the web machines (one
 * shared CPU each) stalled for everyone. Cards are kept in memory by URL (the
 * pages link them with ?v=<stamp>, so an edit gets a new URL), and requests
 * that arrive while a card is being drawn wait for that one drawing.
 */
type CachedCard = { body: ArrayBuffer; status: number; headers: [string, string][]; expires: number };
const CARD_CACHE_MAX = 150;
const cardCache = new Map<string, CachedCard>();
const cardsInFlight = new Map<string, Promise<CachedCard>>();

function maxAgeMs(headers: Headers): number {
  const m = /max-age=(\d+)/.exec(headers.get("cache-control") ?? "");
  return Math.min(m ? Number(m[1]) * 1000 : 300_000, 6 * 60 * 60 * 1000);
}

function toResponse(card: CachedCard): Response {
  return new Response(card.body.slice(0), { status: card.status, headers: card.headers });
}

export async function cachedCard(req: Request, render: () => Promise<Response>): Promise<Response> {
  const url = new URL(req.url);
  const key = url.pathname + url.search;
  const hit = cardCache.get(key);
  if (hit && hit.expires > Date.now()) {
    cardCache.delete(key);
    cardCache.set(key, hit);
    return toResponse(hit);
  }

  let pending = cardsInFlight.get(key);
  if (!pending) {
    pending = (async () => {
      const res = await render();
      const body = await res.arrayBuffer();
      const card: CachedCard = {
        body,
        status: res.status,
        headers: [...res.headers.entries()],
        expires: Date.now() + (res.ok ? maxAgeMs(res.headers) : 0),
      };
      if (res.ok) {
        cardCache.set(key, card);
        while (cardCache.size > CARD_CACHE_MAX) {
          const oldest = cardCache.keys().next().value;
          if (oldest === undefined) break;
          cardCache.delete(oldest);
        }
      }
      return card;
    })().finally(() => cardsInFlight.delete(key));
    cardsInFlight.set(key, pending);
  }
  return toResponse(await pending);
}
