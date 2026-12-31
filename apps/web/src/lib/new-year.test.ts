import { test } from "node:test";
import assert from "node:assert/strict";
import * as A from "astronomy-engine";
import {
  EMPTY_DRAFT, ENVELOPE_SETTING, ENVELOPE_YEAR, PARTS, STEPS, YEAR_NUMBERS, asText, buildEntry, envelopeDue, keptPrompt, moonNow, newYearSeason, parseDraft,
  sharedParts, sharedPrompt, sharedTitle, written, yearFor, yourYear, type YearDraft,
} from "./new-year";
import { openPrompt } from "./writing-prompts";

const page: YearDraft = {
  keep: "The night we <drove> home & sang\nbadly\n\nMy sister\u2019s laugh",
  word: "Steady",
  intentions: ["I finish the book", "  ", "I say yes to \"no\""],
  letter: "Hello you",
  name: "Ana",
};

test("the page is for the next year from December 26, and menus offer it until the end of January", () => {
  assert.equal(yearFor(new Date("2026-12-31T12:00:00Z")), 2027);
  assert.equal(yearFor(new Date("2027-01-01T03:00:00Z")), 2027);
  assert.equal(yearFor(new Date("2027-07-04T00:00:00Z")), 2027);
  assert.equal(yearFor(new Date("2027-12-26T00:00:00Z")), 2028);
  assert.equal(newYearSeason(new Date("2026-12-25T23:59:00Z")), false);
  assert.equal(newYearSeason(new Date("2026-12-26T00:00:00Z")), true);
  assert.equal(newYearSeason(new Date("2027-01-31T23:00:00Z")), true);
  assert.equal(newYearSeason(new Date("2027-02-01T00:00:00Z")), false);
});

test("the sealed letter comes once, to members who have settled in, and not in another year", () => {
  const nye = new Date("2026-12-31T20:00:00Z");
  const member = { created_at: "2026-05-01T00:00:00Z", settings: { onboarded: true } as Record<string, unknown> };
  assert.equal(envelopeDue(member, nye), true);
  assert.equal(envelopeDue(member, new Date("2027-01-31T20:00:00Z")), true);
  assert.equal(envelopeDue({ ...member, settings: { onboarded: true, [ENVELOPE_SETTING]: ENVELOPE_YEAR } }, nye), false);
  assert.equal(envelopeDue(member, new Date("2027-02-01T00:00:00Z")), false);
  assert.equal(envelopeDue(member, new Date("2027-12-31T20:00:00Z")), false, "next December is not this letter's");
  assert.equal(envelopeDue({ ...member, settings: {} }, nye), false, "still setting up");
  assert.equal(envelopeDue({ ...member, self_hosted: true }, nye), false);
  assert.equal(envelopeDue({ ...member, created_at: "2026-12-31T09:00:00Z" }, nye), false, "joined today");
  assert.equal(envelopeDue({ ...member, created_at: "2026-12-30T09:00:00Z" }, nye), true);
});

test("the entry holds only the parts asked for, safely escaped, and matches what the editor keeps", () => {
  const all = buildEntry(page, 2027, PARTS, { name: "Ana", date: "December 31, 2026" });
  assert.match(all.body_html, /<h2>My word for 2027<\/h2><p><strong>Steady<\/strong><\/p>/);
  assert.match(all.body_html, /&lt;drove&gt; home &amp; sang<br>badly<\/p><p>My sister/);
  assert.equal(all.body_html.match(/<li>/g)?.length, 2, "a blank line isn't an intention");
  assert.match(all.body_html, /<p><em>Ana, December 31, 2026<\/em><\/p>$/);

  const text = (n: { text?: string; content?: unknown[] }): string => (n.text ?? "") + (n.content ?? []).map((c) => text(c as never)).join("|");
  const raw = text(all.body_raw);
  for (const piece of ["Steady", "drove", "badly", "I finish the book", "Hello you", "Ana, December 31, 2026"]) assert.ok(raw.includes(piece), piece);

  const some = buildEntry(page, 2027, ["intentions"]);
  assert.ok(!some.body_html.includes("Steady") && !some.body_html.includes("Hello you") && !some.body_html.includes("Ana"));
  assert.equal(buildEntry(EMPTY_DRAFT, 2027, PARTS).body_html, "");
});

test("titles, prompts and the plain-text copy", () => {
  assert.equal(sharedTitle(page, 2027, PARTS), "My word for 2027: Steady");
  assert.equal(sharedTitle(page, 2027, ["intentions"]), "What I want from 2027");
  // The title already says the word, so it isn't said twice, unless it's all there is.
  assert.deepEqual(sharedParts(page, ["word", "intentions"]), ["intentions"]);
  assert.deepEqual(sharedParts(page, ["word"]), ["word"]);
  assert.equal(keptPrompt(2027), "my-year-2027");
  // Shared pages are listed at /prompts/new-year-2027; the kept one has no page.
  assert.ok(openPrompt(sharedPrompt(2027)));
  assert.equal(openPrompt(keptPrompt(2027)), null);
  assert.match(asText(page, 2027), /What I want from 2027\n- I finish the book\n- I say yes/);
});

test("a draft comes back as it was, and anything odd is dropped", () => {
  const back = parseDraft(JSON.stringify({ draft: page, step: "letter" }));
  assert.deepEqual(back, { draft: page, step: "letter" });
  assert.equal(parseDraft(JSON.stringify({ draft: EMPTY_DRAFT, step: "letter" })), null);
  assert.equal(parseDraft("{nope"), null);
  assert.equal(parseDraft(JSON.stringify({ draft: { ...page, intentions: "x", keep: 4 }, step: "kept" }))?.step, "keep");
  // Nothing about letting go is part of a draft.
  assert.deepEqual(Object.keys(parseDraft(JSON.stringify({ draft: { ...page, slips: ["secret"] }, slips: ["secret"] }))!.draft).sort(), Object.keys(EMPTY_DRAFT).sort());
  assert.ok(written(page) && !written(EMPTY_DRAFT));
  assert.equal(STEPS.length, 8);
});

test("2027 adds up to 11, and everyone's own number is one digit with words", () => {
  assert.equal([..."2027"].reduce((n, d) => n + Number(d), 0), 11);
  assert.match(YEAR_NUMBERS[2027].sum, /= 11$/);
  const seen = new Set<number>();
  for (let m = 1; m <= 12; m++) {
    for (let d = 1; d <= 31; d++) {
      const y = yourYear(m, d, 2027);
      if (!y) continue;
      assert.ok(y.number >= 1 && y.number <= 9 && y.title && y.text && y.ask, `${m}/${d}`);
      seen.add(y.number);
    }
  }
  assert.equal(seen.size, 9);
  assert.equal(yourYear(1, 1, 2027)?.number, 4); // 1 + 1 + 11 = 13
  assert.deepEqual([yourYear(9, 27, 2027)?.number, yourYear(9, 27, 2027)?.through], [2, 11]); // 29, 11, 2
  assert.deepEqual([yourYear(2, 9, 2027)?.number, yourYear(2, 9, 2027)?.through], [4, 22]); // 22, 4
  assert.equal(yourYear(2, 30, 2027), null);
  assert.ok(yourYear(2, 29, 2027));
});

test("what we say about the real moon is true", () => {
  for (let day = 0; day < 40; day++) {
    const at = new Date(Date.UTC(2026, 11, 26 + day, 23));
    const elongation = A.MoonPhase(at);
    const said = moonNow(at);
    assert.ok(said, at.toISOString());
    assert.equal(/is growing/.test(said), elongation < 180, `${at.toISOString()} ${elongation}`);
  }
  assert.match(moonNow(new Date("2026-12-31T23:00:00Z"))!, /goes dark on January 7/);
  assert.equal(moonNow(new Date("2027-06-01T00:00:00Z")), null);
});

test("no em dashes in anything people read", () => {
  const said = [YEAR_NUMBERS[2027].text, moonNow(new Date("2026-12-31T00:00:00Z"))!, ...Array.from({ length: 28 }, (_, i) => Object.values(yourYear(3, i + 1, 2027)!).join(" "))].join(" ");
  assert.ok(!/\u2014/.test(said));
});
