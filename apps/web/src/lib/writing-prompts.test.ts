import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ALL_PROMPTS, EVERYDAY_PROMPTS, FIRST_WEEK, PROMPT_KINDS, RESERVED_IDS, WEEKLY_PROMPTS,
  drawPrompt, earlierWeeklyPrompts, isWeeklyPrompt, lastWeekOf, openPrompt, promptById, rememberSeen,
  weekLabel, weekNumber, weeklyPrompt, weeklyPromptsNote, weeklyStatus,
} from "./writing-prompts";

const WEEK = 7 * 24 * 60 * 60 * 1000;
const at = (week: number, extraMs = 0) => new Date(FIRST_WEEK + week * WEEK + extraMs);

test("every prompt has a unique id the API accepts, a title and a prompt", () => {
  // The same shape Inkwell.Journals.Entry checks.
  const shape = /^[a-z0-9][a-z0-9-]{0,59}$/;
  const ids = new Set<string>();
  for (const p of ALL_PROMPTS) {
    assert.match(p.id, shape, p.id);
    assert.ok(!ids.has(p.id), `duplicate id ${p.id}`);
    assert.ok(!RESERVED_IDS.includes(p.id), `${p.id} is reserved`);
    ids.add(p.id);
    assert.ok(p.title.trim().length >= 3 && p.title.length <= 60, `title of ${p.id}`);
    assert.ok(p.prompt.trim().length >= 10 && p.prompt.length <= 220, `prompt of ${p.id}`);
    assert.ok(PROMPT_KINDS.some((k) => k.id === p.kind), `kind of ${p.id}`);
    // Prompts sit above the page as plain text: no markup, no dashes used as
    // punctuation.
    assert.ok(!/[<>—]/.test(p.title + p.prompt), `markup or em dash in ${p.id}`);
  }
});

test("no two prompts share a title", () => {
  const titles = ALL_PROMPTS.map((p) => p.title.toLowerCase());
  assert.equal(new Set(titles).size, titles.length);
});

test("there are enough: over a year of weekly prompts, and plenty of each kind", () => {
  assert.ok(WEEKLY_PROMPTS.length >= 60, `${WEEKLY_PROMPTS.length} weekly`);
  for (const kind of PROMPT_KINDS) {
    const n = EVERYDAY_PROMPTS.filter((p) => p.kind === kind.id).length;
    assert.ok(n >= 20, `${kind.id}: ${n}`);
  }
});

test("the weekly prompt follows the calendar and is the same all week", () => {
  assert.equal(FIRST_WEEK, Date.UTC(2026, 11, 7));
  assert.equal(new Date(FIRST_WEEK).getUTCDay(), 1, "the first week starts on a Monday");
  assert.equal(weeklyPrompt(at(0)).id, WEEKLY_PROMPTS[0].id);
  assert.equal(weeklyPrompt(at(0, WEEK - 1)).id, WEEKLY_PROMPTS[0].id, "Sunday night");
  assert.equal(weeklyPrompt(at(1)).id, WEEKLY_PROMPTS[1].id, "Monday morning");
  assert.equal(weeklyPrompt(at(5, 3 * 24 * 60 * 60 * 1000)).id, WEEKLY_PROMPTS[5].id);
  // Before the first week (clocks, old links): the first prompt.
  assert.equal(weeklyPrompt(new Date(Date.UTC(2026, 10, 1))).id, WEEKLY_PROMPTS[0].id);
  assert.equal(weekNumber(new Date(Date.UTC(2026, 10, 1))), 0);
});

test("when the weekly list is used up it starts again from the first", () => {
  const n = WEEKLY_PROMPTS.length;
  assert.equal(weeklyPrompt(at(n - 1)).id, WEEKLY_PROMPTS[n - 1].id);
  assert.equal(weeklyPrompt(at(n)).id, WEEKLY_PROMPTS[0].id);
  assert.equal(weeklyPrompt(at(n + 3)).id, WEEKLY_PROMPTS[3].id);
});

test("weeklyStatus counts down the unused weeks and says when it repeats", () => {
  const n = WEEKLY_PROMPTS.length;
  assert.deepEqual(
    { ...weeklyStatus(at(0)), lastFreshMonday: undefined },
    { week: 0, total: n, weeksLeft: n - 1, repeating: false, lastFreshMonday: undefined },
  );
  assert.equal(weeklyStatus(at(n - 9)).weeksLeft, 8);
  assert.equal(weeklyStatus(at(n - 1)).weeksLeft, 0);
  assert.equal(weeklyStatus(at(n - 1)).repeating, false);
  assert.equal(weeklyStatus(at(n)).repeating, true);
  assert.equal(weeklyStatus(at(n)).weeksLeft, 0);
  assert.equal(weeklyStatus(at(0)).lastFreshMonday.getTime(), FIRST_WEEK + (n - 1) * WEEK);
});

test("lastWeekOf: the Monday a weekly prompt last had its week", () => {
  const n = WEEKLY_PROMPTS.length;
  assert.equal(lastWeekOf(WEEKLY_PROMPTS[0].id, at(0))?.getTime(), FIRST_WEEK);
  assert.equal(lastWeekOf(WEEKLY_PROMPTS[0].id, at(4))?.getTime(), FIRST_WEEK);
  assert.equal(lastWeekOf(WEEKLY_PROMPTS[3].id, at(4))?.getTime(), FIRST_WEEK + 3 * WEEK);
  assert.equal(lastWeekOf(WEEKLY_PROMPTS[5].id, at(4)), null, "its turn hasn't come");
  // Second time round.
  assert.equal(lastWeekOf(WEEKLY_PROMPTS[2].id, at(n + 2))?.getTime(), FIRST_WEEK + (n + 2) * WEEK);
  assert.equal(lastWeekOf(WEEKLY_PROMPTS[5].id, at(n + 2))?.getTime(), FIRST_WEEK + 5 * WEEK);
  assert.equal(lastWeekOf(EVERYDAY_PROMPTS[0].id, at(4)), null);
});

test("earlier weekly prompts: newest first, never this week's or a future one", () => {
  assert.deepEqual(earlierWeeklyPrompts(at(0)), []);
  const earlier = earlierWeeklyPrompts(at(3));
  assert.deepEqual(earlier.map((e) => e.prompt.id), [WEEKLY_PROMPTS[2].id, WEEKLY_PROMPTS[1].id, WEEKLY_PROMPTS[0].id]);
  assert.equal(earlier[0].monday.getTime(), FIRST_WEEK + 2 * WEEK);
  assert.equal(earlierWeeklyPrompts(at(30)).length, 8);
});

test("week labels", () => {
  assert.equal(weekLabel(new Date(Date.UTC(2026, 11, 7))), "December 7 to 13");
  assert.equal(weekLabel(new Date(Date.UTC(2026, 11, 28))), "December 28 to January 3");
});

test("promptById and isWeeklyPrompt", () => {
  assert.equal(promptById(WEEKLY_PROMPTS[0].id)?.title, WEEKLY_PROMPTS[0].title);
  assert.equal(promptById("no-such-prompt"), null);
  assert.equal(promptById(null), null);
  assert.equal(isWeeklyPrompt(WEEKLY_PROMPTS[0].id), true);
  assert.equal(isWeeklyPrompt(EVERYDAY_PROMPTS[0].id), false);
});

test("drawing prompts: every prompt of a kind comes up once before any repeats", () => {
  for (const kind of [...PROMPT_KINDS.map((k) => k.id), null]) {
    const pool = kind ? EVERYDAY_PROMPTS.filter((p) => p.kind === kind) : EVERYDAY_PROMPTS;
    let seen: string[] = [];
    let current: string | null = null;
    const drawn: string[] = [];
    for (let i = 0; i < pool.length; i++) {
      const p = drawPrompt(kind, seen, current);
      if (kind) assert.equal(p.kind, kind);
      drawn.push(p.id);
      current = p.id;
      seen = rememberSeen(seen, p, kind);
    }
    assert.equal(new Set(drawn).size, pool.length, `a repeat before the ${kind ?? "whole"} list was used up`);
    // The list starts over, and the next one isn't the one on the card.
    const again = drawPrompt(kind, seen, current);
    assert.notEqual(again.id, current);
    assert.ok(pool.some((p) => p.id === again.id));
  }
});

test("drawing never returns a weekly prompt, and survives stale ids in the seen list", () => {
  const seen = ["gone-prompt", WEEKLY_PROMPTS[0].id];
  for (let i = 0; i < 50; i++) {
    const p = drawPrompt(null, seen, null);
    assert.equal(isWeeklyPrompt(p.id), false);
  }
});

test("the admin note appears when the weekly list is running low, and not before", () => {
  const n = WEEKLY_PROMPTS.length;
  assert.equal(weeklyPromptsNote(at(0)), null);
  assert.equal(weeklyPromptsNote(at(n - 10)), null, "nine weeks left");
  assert.match(weeklyPromptsNote(at(n - 9)) ?? "", /run out in 8 weeks/);
  assert.match(weeklyPromptsNote(at(n - 2)) ?? "", /run out in 1 week \(/);
  assert.match(weeklyPromptsNote(at(n - 1)) ?? "", /last week with a new/);
  assert.match(weeklyPromptsNote(at(n)) ?? "", /going round again/);
  assert.match(weeklyPromptsNote(at(n + 40)) ?? "", /going round again/);
});

test("a weekly prompt can be opened from its own week on, an everyday one any time", () => {
  assert.equal(openPrompt(WEEKLY_PROMPTS[0].id, at(0))?.id, WEEKLY_PROMPTS[0].id);
  assert.equal(openPrompt(WEEKLY_PROMPTS[2].id, at(1)), null, "next week's");
  assert.equal(openPrompt(WEEKLY_PROMPTS[2].id, at(2))?.id, WEEKLY_PROMPTS[2].id);
  assert.equal(openPrompt(WEEKLY_PROMPTS[2].id, at(9))?.id, WEEKLY_PROMPTS[2].id, "a past week's");
  assert.equal(openPrompt(EVERYDAY_PROMPTS[0].id, at(0))?.id, EVERYDAY_PROMPTS[0].id);
  assert.equal(openPrompt("nope", at(0)), null);
  assert.equal(openPrompt(null, at(0)), null);
});
