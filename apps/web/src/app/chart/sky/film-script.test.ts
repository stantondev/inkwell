import { test } from "node:test";
import assert from "node:assert/strict";
import { calcChart } from "@/lib/astro/chart";
import { birthMoment } from "@/lib/astro/deep";
import { readChart } from "@/lib/astro/read";
import { scriptFor } from "./film-script";

const words = (t: string) => t.trim().split(/\s+/).filter(Boolean).length;

test("every shot of the film stays up long enough to read", () => {
  for (const hasTime of [true, false]) {
    const chart = calcChart({
      utc: new Date(Date.UTC(1989, 7, 4, 14, 30)), hasTime, year: 1989, month: 8, day: 4,
      latitude: hasTime ? 39.77 : undefined, longitude: hasTime ? -86.16 : undefined,
    });
    const shots = scriptFor(chart, readChart(chart), { name: "The Stage Manager", line: "A line about the three of them together, about twenty words long, give or take a few more." }, birthMoment(chart));
    assert.ok(shots.length >= (hasTime ? 9 : 7));
    assert.equal(shots.some((s) => s.id === "rising"), hasTime);
    for (const shot of shots) {
      const count = words(shot.kicker) + words(shot.title) + words(shot.text);
      // No faster than about a word and a half a second once the words are up, and never under ten seconds.
      assert.ok(shot.seconds >= 10 && shot.seconds - 3 >= count / 1.6, `${shot.id}: ${count} words in ${shot.seconds}s`);
      assert.ok(!/undefined|null/.test(shot.title + shot.text), shot.id);
    }
    console.log(shots.map((s) => `${s.id} ${Math.round(s.seconds)}s`).join(", "), "= total", Math.round(shots.reduce((a, s) => a + s.seconds, 0)), "s");
  }
});
