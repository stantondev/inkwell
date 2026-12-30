import { test } from "node:test";
import assert from "node:assert/strict";
import { shotAt, videoLength, wordDelays, wordStrength, type ShareShot } from "./film-export";

// A cut shaped like the real one. The words don't matter here, only the timing.
const shots: ShareShot[] = [
  { id: "open", seconds: 3.5, focus: null, kicker: "A birth chart", title: "The sky when I was born", text: "" },
  { id: "sun", seconds: 8.1, focus: "sun", kicker: "The Sun", title: "Sun in a sign", text: "A line about it." },
  { id: "moon", seconds: 6, focus: "moon", kicker: "The Moon", title: "Moon in a sign", text: "A line about it." },
  { id: "name", seconds: 9.4, focus: null, big: true, kicker: "Together they make", title: "A Name", text: "A line about them." },
  { id: "end", seconds: 5, focus: null, end: true, kicker: "What does your sky say?", title: "Make your birth chart", text: "example.test/chart" },
];

/** Times at which frames get drawn: steady, slow, and the way a busy phone delivers them (late, then in a burst). */
function frameTimes(kind: "steady" | "slow" | "ragged"): number[] {
  const total = videoLength(shots);
  const times: number[] = [];
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let t = 0; t < total; ) {
    times.push(t);
    if (kind === "steady") t += 1 / 30;
    else if (kind === "slow") t += 1 / 7;
    else t += random() < 0.06 ? 0.3 + random() * 0.5 : random() < 0.4 ? 0.008 : 0.02 + random() * 0.07;
  }
  return times;
}

test("the film's clock always names one card, and never a time before its start", () => {
  let start = 0;
  shots.forEach((shot, index) => {
    assert.deepEqual(shotAt(shots, start), { index, local: 0 });
    const inside = shotAt(shots, start + shot.seconds - 0.001);
    assert.equal(inside.index, index);
    assert.ok(Math.abs(inside.local - (shot.seconds - 0.001)) < 1e-9);
    start += shot.seconds;
  });
  assert.equal(shotAt(shots, videoLength(shots) + 3).index, shots.length - 1);
  assert.deepEqual(shotAt(shots, -1), { index: 0, local: 0 });
});

test("each part of a card's words comes in once and stays until the card changes, however the frames arrive", () => {
  for (const kind of ["steady", "slow", "ragged"] as const) {
    const seen = new Map<string, number[]>();
    for (const t of frameTimes(kind)) {
      const { index, local } = shotAt(shots, t);
      const shot = shots[index];
      for (const [part, delay] of Object.entries(wordDelays(shot))) {
        const strength = wordStrength(shot, delay, local);
        assert.ok(strength >= 0 && strength <= 1, `${kind} ${shot.id} ${part} at ${local}`);
        // Fully there from the end of its way in until the card starts to leave.
        if (local >= delay + 0.8 && (shot.end || local <= shot.seconds - 0.45)) assert.equal(strength, 1, `${kind} ${shot.id} ${part} at ${local.toFixed(2)}s`);
        const key = `${index}:${part}`;
        seen.set(key, [...(seen.get(key) ?? []), strength]);
      }
    }
    for (const [key, strengths] of seen) {
      // Up to its peak and then only down: once a part has started to leave it never comes back.
      const peak = strengths.indexOf(Math.max(...strengths));
      for (let i = 1; i < strengths.length; i++) {
        if (i <= peak) assert.ok(strengths[i] >= strengths[i - 1], `${kind} ${key} dips on its way in`);
        else assert.ok(strengths[i] <= strengths[i - 1], `${kind} ${key} comes back after leaving`);
      }
      assert.equal(Math.max(...strengths), 1, `${kind} ${key} never fully shows`);
    }
  }
});

test("a new card's words start from nothing, the opening card's are there on the first frame, and the last card's stay", () => {
  for (const shot of shots) {
    const delays = wordDelays(shot);
    for (const delay of Object.values(delays)) {
      assert.equal(wordStrength(shot, delay, 0), shot.id === "open" ? 1 : 0, shot.id);
      assert.equal(wordStrength(shot, delay, shot.seconds), shot.end ? 1 : 0, shot.id);
    }
    // The small line, then the title, then the lines beneath.
    assert.ok(delays.kicker <= delays.title && delays.title <= delays.text);
  }
});
