import assert from "node:assert/strict";
import { test } from "node:test";
import { decorationsOff, seasonAt, seasonKey } from "./seasons";

const DEC = new Date("2026-12-08T18:00:00Z");
const OCT = new Date("2026-10-30T18:00:00Z");

test("a season's key carries its year", () => {
  assert.equal(seasonAt(DEC), "christmas");
  assert.equal(seasonKey("christmas", DEC), "christmas-2026");
  assert.equal(seasonKey("halloween", OCT), "halloween-2026");
});

test("decorations show by default", () => {
  assert.equal(decorationsOff(null, undefined, "christmas", DEC), false);
  assert.equal(decorationsOff({}, undefined, "christmas", DEC), false);
});

test("hiding one holiday leaves the next one alone, and next year's", () => {
  const settings = { seasonal_hidden: "halloween-2026" };
  assert.equal(decorationsOff(settings, undefined, "halloween", OCT), true);
  assert.equal(decorationsOff(settings, "halloween-2026", "christmas", DEC), false);
  assert.equal(decorationsOff(settings, undefined, "halloween", new Date("2027-10-30T18:00:00Z")), false);
});

test("off for every holiday stays off", () => {
  assert.equal(decorationsOff({ seasonal_decorations: false }, undefined, "christmas", DEC), true);
  assert.equal(decorationsOff(null, "off", "christmas", DEC), true);
});

test("turned back on in Settings beats an old cookie in another browser", () => {
  const on = { seasonal_decorations: true, seasonal_hidden: null };
  assert.equal(decorationsOff(on, "off", "christmas", DEC), false);
  assert.equal(decorationsOff(on, "christmas-2026", "christmas", DEC), false);
});

test("hiding this holiday works for someone who once switched them on", () => {
  assert.equal(decorationsOff({ seasonal_decorations: true, seasonal_hidden: "christmas-2026" }, undefined, "christmas", DEC), true);
});
