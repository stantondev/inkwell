import { SIGNS, type StoredChart } from "@/lib/astro/chart";
import { readChart, type ReadKey } from "@/lib/astro/read";
import { standoutsOf } from "@/lib/astro/standouts";
import { SIGN_WORDS } from "@/lib/astro/words";

/** What the welcome page shows of the sample chart's reading, worked out ahead so the page ships no library. */
export interface SampleReading {
  signs: { sun: string; moon: string; rising: string | null };
  standouts: { text: string; term: string }[];
  points: { key: ReadKey; title: string; sub: string; lead: string }[];
}

/** Run by `scripts/bake-sample-chart.mts`, and by the test that keeps the saved copy from going stale. */
export function bakeSample(chart: StoredChart): SampleReading {
  const reading = readChart(chart);
  const signOf = (key: ReadKey) => {
    const point = reading.byKey.get(key);
    return point ? SIGN_WORDS[SIGNS[point.sign]].name : null;
  };
  return {
    signs: { sun: signOf("sun")!, moon: signOf("moon")!, rising: signOf("asc") },
    standouts: standoutsOf(reading).map(({ text, term }) => ({ text, term })),
    points: reading.points.map((p) => ({ key: p.key, title: p.title, sub: p.short, lead: p.lead })),
  };
}
