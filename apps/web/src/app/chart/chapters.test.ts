import { test } from "node:test";
import assert from "node:assert/strict";
import { chaptersFor, keyTarget, neighbour, parseHash } from "./chapters";

const full = chaptersFor({ houses: true, patterns: true, years: true });
const bare = chaptersFor({ houses: false, patterns: false, years: false });

test("a chart with everything has eight chapters, starting with the overview; one without a birth time has fewer", () => {
  assert.deepEqual(full.map((c) => c.id), ["overview", "portrait", "planets", "aspects", "houses", "patterns", "now", "years"]);
  assert.deepEqual(bare.map((c) => c.id), ["overview", "portrait", "planets", "aspects", "now"]);
  for (const c of full) {
    assert.ok(c.tab.length <= 20, `${c.tab} fits the bar`);
    assert.ok(c.blurb.endsWith("."));
  }
});

test("an address finds its chapter, a planet inside it, the writing list or the page control", () => {
  assert.deepEqual(parseHash("#planets", full), { kind: "chapter", chapter: "planets" });
  assert.deepEqual(parseHash("#Aspects", full), { kind: "chapter", chapter: "aspects" });
  assert.deepEqual(parseHash("#planet-mars", full), { kind: "chapter", chapter: "planets", open: "mars" });
  assert.deepEqual(parseHash("#writing", full), { kind: "chapter", chapter: "overview", part: "writing" });
  assert.deepEqual(parseHash("#your-page", full), { kind: "page" });
  // The links the page had before chapters still land.
  for (const old of ["#portrait", "#aspects", "#patterns", "#now", "#years", "#houses"]) assert.ok(parseHash(old, full), old);
});

test("an address for a chapter this chart doesn't have, or for nothing, leaves the reader where they are", () => {
  assert.equal(parseHash("#houses", bare), null);
  assert.equal(parseHash("#years", bare), null);
  for (const none of ["", "#", "#nonsense", "#planet-", null, undefined]) assert.equal(parseHash(none, full), null);
});

test("previous and next stop at the ends; the arrow keys wrap", () => {
  assert.equal(neighbour(full, "overview", -1), null);
  assert.equal(neighbour(full, "overview", 1)?.id, "portrait");
  assert.equal(neighbour(full, "years", 1), null);
  assert.equal(neighbour(bare, "aspects", 1)?.id, "now");
  assert.equal(keyTarget(full, "years", "ArrowRight"), "overview");
  assert.equal(keyTarget(full, "overview", "ArrowLeft"), "years");
  assert.equal(keyTarget(full, "aspects", "Home"), "overview");
  assert.equal(keyTarget(full, "aspects", "End"), "years");
  assert.equal(keyTarget(full, "aspects", "Enter"), null);
});
