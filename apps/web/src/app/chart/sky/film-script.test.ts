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

test("the cut made for sharing is short, readable and says where to make one", async () => {
  const { shareScript, videoLength } = await import("./film-export");
  for (const hasTime of [true, false]) {
    const chart = calcChart({
      utc: new Date(Date.UTC(1989, 7, 4, 14, 30)), hasTime, year: 1989, month: 8, day: 4,
      latitude: hasTime ? 39.77 : undefined, longitude: hasTime ? -86.16 : undefined,
    });
    const trio = { name: "The Stage Manager", line: "A line about the three of them together, about twenty words long, give or take a few more." };
    const shots = shareScript(readChart(chart), trio, "example.org");
    assert.deepEqual(shots.map((s) => s.id), hasTime ? ["open", "sun", "moon", "rising", "name", "end"] : ["open", "sun", "moon", "name", "end"]);
    const total = videoLength(shots);
    assert.ok(total >= 25 && total <= 60, `${total}s`);
    for (const shot of shots) {
      // The words arrive a second or so in; after that, no faster than four words a second.
      assert.ok(shot.seconds - 1.5 >= words(shot.text) / 4, `${shot.id}: ${words(shot.text)} words in ${shot.seconds}s`);
      assert.ok(!/undefined|null|\d+°/.test(shot.title + shot.text), shot.id);
    }
    assert.equal(shots.at(-1)!.text, "example.org/chart");
    assert.equal(shots.find((s) => s.big)!.title, trio.name);
    // With no name written yet it still has a title.
    assert.ok(shareScript(readChart(chart), null, "example.org").find((s) => s.big)!.title.length > 3);
  }
});
