import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { offsetMinutes, usableTimeZone, validTimeZone, wallTimeToUtc } from "./time";
import { parsePlaces, searchPlaces, placeLabel } from "./places";

test("daylight saving in the year of birth, not today's rules", () => {
  // Indianapolis kept standard time all year in 1989, and has had daylight time since 2006.
  assert.equal(wallTimeToUtc(1989, 8, 4, 9, 30, "America/Indiana/Indianapolis").toISOString(), "1989-08-04T14:30:00.000Z");
  assert.equal(wallTimeToUtc(2010, 8, 4, 9, 30, "America/Indiana/Indianapolis").toISOString(), "2010-08-04T13:30:00.000Z");
  // British double summer time, 1944.
  assert.equal(wallTimeToUtc(1944, 6, 6, 6, 30, "Europe/London").toISOString(), "1944-06-06T04:30:00.000Z");
});

test("southern hemisphere summer and half-hour zones", () => {
  assert.equal(wallTimeToUtc(1995, 1, 10, 15, 0, "Australia/Sydney").toISOString(), "1995-01-10T04:00:00.000Z");
  assert.equal(wallTimeToUtc(1995, 7, 10, 15, 0, "Australia/Sydney").toISOString(), "1995-07-10T05:00:00.000Z");
  assert.equal(wallTimeToUtc(1980, 3, 3, 12, 0, "Asia/Kolkata").toISOString(), "1980-03-03T06:30:00.000Z");
});

test("clock changes: the skipped hour and the repeated hour", () => {
  // 2:30 on 12 March 2000 never happened in New York... (it was 2 April in 2000)
  assert.equal(wallTimeToUtc(2000, 4, 2, 2, 30, "America/New_York").toISOString(), "2000-04-02T07:30:00.000Z");
  // 1:30 on 29 October 2000 happened twice: the first one (still daylight time).
  assert.equal(wallTimeToUtc(2000, 10, 29, 1, 30, "America/New_York").toISOString(), "2000-10-29T05:30:00.000Z");
  assert.equal(offsetMinutes(Date.UTC(2000, 6, 1), "America/New_York"), -240);
});

test("time zone names", () => {
  assert.ok(validTimeZone("Europe/Paris"));
  assert.ok(!validTimeZone("Mars/Olympus"));
});

test("the birthplace list: every zone is one the browser knows, and search works", () => {
  const index = parsePlaces(readFileSync(new URL("../../../public/astro/places.txt", import.meta.url), "utf8"));
  assert.ok(index.lines.length > 50000);
  for (const zone of index.zones) assert.ok(usableTimeZone(zone), zone);
  const indy = searchPlaces(index, "indianap")[0];
  assert.equal(indy.name, "Indianapolis");
  assert.equal(indy.timeZone, "America/Indiana/Indianapolis");
  assert.equal(placeLabel(indy), "Indianapolis, Indiana, United States");
  assert.equal(searchPlaces(index, "sao paulo")[0].name, "São Paulo");
  assert.equal(searchPlaces(index, "bloomington, ind")[0].region, "Indiana");
  assert.deepEqual(searchPlaces(index, "x"), []);
});
