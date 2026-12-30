// Rewrites src/app/chart/sample-chart.ts: the sample sky on the signed-out welcome page at /chart.
// Run from apps/web after changing the library or the "What stands out" wording:
//   npx tsx scripts/bake-sample-chart.mts
import { writeFileSync } from "node:fs";
import { calcChart } from "../src/lib/astro/chart";
import { loadTrio } from "../src/lib/astro/trio";
import { bakeSample } from "../src/app/chart/sample-bake";

// Kitty Hawk, North Carolina, 10:35 Eastern Standard Time on December 17, 1903: the first powered flight.
const utc = new Date(Date.UTC(1903, 11, 17, 15, 35));
const round = (value: unknown): unknown =>
  typeof value === "number" ? Math.round(value * 1e4) / 1e4
  : Array.isArray(value) ? value.map(round)
  : value && typeof value === "object" ? Object.fromEntries(Object.entries(value).map(([k, v]) => [k, round(v)]))
  : value;

const chart = round(calcChart({ utc, hasTime: true, year: 1903, month: 12, day: 17, latitude: 36.0195, longitude: -75.6688 })) as ReturnType<typeof calcChart>;
const baked = bakeSample(chart);
const sign = (lon: number) => Math.floor((((lon % 360) + 360) % 360) / 30);
const named = await loadTrio(sign(chart.points.sun.lon), sign(chart.points.moon.lon), chart.asc == null ? null : sign(chart.asc));

const body = `import type { StoredChart } from "@/lib/astro/chart";
import type { SampleReading } from "./sample-bake";

/**
 * The sample sky on the signed-out welcome page: Kitty Hawk, North Carolina, at 10:35 in the morning on
 * December 17, 1903 (15:35 UTC), as the first powered flight left the ground. Nobody's chart, and a moment
 * anyone can look up. WRITTEN BY scripts/bake-sample-chart.mts: change that and run it, don't edit this.
 * sample-chart.test.ts fails when the saved reading no longer matches what the library says.
 */
export const SAMPLE_CHART = ${JSON.stringify(chart, null, 2)} as unknown as StoredChart;

export const SAMPLE_BORN_MS = ${utc.getTime()};

export const SAMPLE_NAME = ${JSON.stringify({ name: named.name, line: named.line }, null, 2)};

export const SAMPLE_READING: SampleReading = ${JSON.stringify(baked, null, 2)};
`;
writeFileSync(new URL("../src/app/chart/sample-chart.ts", import.meta.url), body);
console.log(`sample-chart.ts written: ${named.name}, ${baked.points.length} points, ${baked.standouts.length} lines that stand out`);
