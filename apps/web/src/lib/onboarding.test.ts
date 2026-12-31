import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  HOUSE_RULES,
  INTERESTS,
  REASONS,
  THING_BOXES,
  THINGS_TOGETHER,
  thingShot,
  SETUP_STEPS,
  aboutToHtml,
  cameraFor,
  cleanInterests,
  cleanReasons,
  firstPage,
  firstPagePrivacy,
  furthest,
  handleFrom,
  htmlToAbout,
  openingLines,
  progressOf,
  readingMs,
  stepAfter,
  stepBefore,
  stepsFor,
  suggestAbout,
  textToHtml,
  thingsToTry,
} from "./onboarding";
import { PAGE_LOOKS } from "./page-looks";
import { PAGE_PATTERNS } from "./profile-home";
import { LOOK_HOUSE, LOOK_INTERESTS, looksFor } from "./setup-looks";

const api = readFileSync(join(__dirname, "../../../api/lib/inkwell/interests.ex"), "utf8");

test("interests, reasons and screens match the API's lists", () => {
  const ids = [...api.matchAll(/%\{id: "([a-z]+)", label: "([^"]+)"/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(ids, INTERESTS.map((i) => [i.id, i.label]));
  const reasons = api.match(/@here_for ~w\(([^)]+)\)/)![1].split(" ");
  assert.deepEqual(reasons, REASONS.map((r) => r.id));
  const steps = api.match(/@steps ~w\(([^)]+)\)/)![1].split(" ");
  assert.deepEqual(steps, [...SETUP_STEPS]);
});

test("a self-hosted server has no membership screen, and steps move one at a time", () => {
  const all = stepsFor({ selfHosted: false });
  const own = stepsFor({ selfHosted: true });
  assert.ok(all.includes("lamps"));
  assert.ok(!own.includes("lamps"));
  assert.equal(stepAfter(own, "people"), "home");
  assert.equal(stepAfter(all, "people"), "lamps");
  assert.equal(stepBefore(own, "home"), "people");
  assert.equal(stepAfter(all, "home"), "home");
  assert.equal(stepBefore(all, "arrive"), "arrive");
  assert.equal(furthest("rules", "name"), "rules");
  assert.equal(furthest("name", "rules"), "rules");
  assert.equal(furthest(null, "name"), "name");
});

test("the progress line starts part-filled, only grows, and moves fastest early", () => {
  const steps = stepsFor({ selfHosted: false });
  const values = steps.filter((s) => s !== "arrive").map((s) => progressOf(steps, s));
  assert.ok(values[0] > 0.3, "the first screen already shows real progress");
  for (let i = 1; i < values.length; i++) assert.ok(values[i] > values[i - 1]);
  assert.ok(values[1] - values[0] > values[values.length - 2] - values[values.length - 3]);
  assert.equal(values[values.length - 1], 1);
});

test("only known picks are kept", () => {
  assert.deepEqual(cleanInterests(["books", "nope", 4, "books", "music"]), ["books", "music"]);
  assert.deepEqual(cleanInterests("books"), []);
  assert.equal(cleanInterests(INTERESTS.map((i) => i.id)).length, 12);
  assert.deepEqual(cleanReasons(["penpals", "x"]), ["penpals"]);
});

test("the suggested line reads as a sentence", () => {
  assert.equal(suggestAbout([]), "");
  assert.equal(suggestAbout(["books"]), "Into books.");
  assert.equal(suggestAbout(["books", "music"]), "Into books and music.");
  assert.equal(suggestAbout(["books", "music", "stars", "oldweb", "games"]), "Into books, music, astrology and the old internet.");
});

test("typed text becomes safe entry HTML", () => {
  assert.equal(textToHtml("  "), "");
  assert.equal(textToHtml("Hello <b>there</b> & you\nnext line\n\n\nSecond"), "<p>Hello &lt;b&gt;there&lt;/b&gt; &amp; you<br>next line</p><p>Second</p>");
  assert.equal(aboutToHtml("  a  <script>  line "), "<p>a &lt;script&gt; line</p>");
  assert.equal(aboutToHtml(" "), "");
  assert.equal(htmlToAbout("<p>Into books &amp; <em>tea</em>.</p>"), "Into books & tea.");
  assert.equal(htmlToAbout("<p>One</p><p>Two</p>"), "One Two");
  assert.equal(htmlToAbout(`<p>${"long ".repeat(60)}</p>`), "");
});

test("the first page asks a question and offers openers from what they picked", () => {
  const page = firstPage(["books", "music", "games"], ["penpals"]);
  assert.ok(page.prompt.endsWith("?"));
  assert.equal(page.starters.length, 4);
  assert.ok(page.starters.includes("Right now I'm reading "));
  assert.equal(new Set(page.starters).size, page.starters.length);
  assert.equal(firstPage([], []).starters.length, 3);
  assert.equal(firstPagePrivacy(["diary"]), "private");
  assert.equal(firstPagePrivacy(["diary", "penpals"]), "public");
  assert.equal(firstPagePrivacy([]), "public");
});

test("things to try: four at most, no repeats, chart first for those who came for it", () => {
  for (const interests of [[], ["stars"], INTERESTS.map((i) => i.id)]) {
    for (const reasons of [[], ["moving", "penpals", "readers"]]) {
      const list = thingsToTry(interests, reasons);
      assert.ok(list.length >= 3 && list.length <= 4);
      assert.equal(new Set(list.map((p) => p.id)).size, list.length);
      assert.ok(list.every((p) => p.href.startsWith("/")));
      assert.ok(list.some((p) => p.id === "arrange"));
    }
  }
  assert.equal(thingsToTry([], [], { cameForChart: true })[0].id, "chart");
  assert.equal(thingsToTry(["stars"], [])[0].id, "chart");
  assert.ok(thingsToTry([], ["moving"]).some((p) => p.id === "import"));
});

test("the house rules stay short and never say how spam is caught", () => {
  assert.ok(HOUSE_RULES.length <= 8);
  for (const r of HOUSE_RULES) {
    assert.ok(r.text.length <= 170, r.title);
    assert.ok(!/—/.test(r.title + r.text));
  }
  const spam = HOUSE_RULES.find((r) => /spam/i.test(r.title))!;
  assert.match(spam.text, /caught and suspended/);
  assert.ok(!/days|links?|until|unless/i.test(spam.text));
});

test("a handle made from a name", () => {
  assert.equal(handleFrom("June Halloway"), "june_halloway");
  assert.equal(handleFrom("  Zoë!! "), "zoe");
});

test("the camera puts a shot inside the free part of the window", () => {
  const shot = { cx: 800, cy: 500, w: 600, h: 500 };
  const wide = cameraFor(shot, { x: 0, y: 0, w: 600, h: 1000 });
  assert.equal(wide.z, 1);
  assert.equal(wide.x, 300 - 800);
  // Spare height goes mostly to the sky: the shot sits below the middle.
  assert.ok(wide.y + 500 * wide.z > 500);
  const tall = cameraFor(shot, { x: 10, y: 52, w: 370, h: 250 });
  assert.equal(tall.z, 0.5);
  assert.equal(tall.x + shot.cx * tall.z, 10 + 185);
  assert.equal(tall.y + shot.cy * tall.z, 52 + 125);
  const none = cameraFor(shot, { x: 0, y: 0, w: 0, h: 0 });
  assert.ok(Number.isFinite(none.x) && Number.isFinite(none.z) && none.z > 0);
});

test("each opening line stays up long enough to read", () => {
  for (const selfHosted of [false, true]) {
    for (const text of openingLines({ selfHosted })) {
      const words = text.split(/\s+/).length;
      const ms = readingMs(text);
      // Slower than 200 words a minute once the line has had a second to appear.
      assert.ok((ms - 1000) / words >= 300, `${text}: ${ms}ms for ${words} words`);
      assert.ok(ms <= 8000);
    }
  }
  assert.equal(readingMs("Hi"), 3200);
  assert.equal(readingMs("word ".repeat(80)), 8000);
});

test("every interest and reason draws something, in a place of its own, inside the yard's frame", () => {
  const scene = readFileSync(join(__dirname, "../app/welcome/scene.tsx"), "utf8");
  for (const i of INTERESTS) {
    assert.ok(scene.includes(`has("${i.id}")`), `${i.id} is never drawn`);
    assert.ok(thingShot(i.id), `${i.id} has no place to look at`);
  }
  for (const r of REASONS) {
    assert.ok(scene.includes(`here("${r.id}")`), `the reason ${r.id} is never drawn`);
    assert.ok(thingShot(`reason:${r.id}`), `the reason ${r.id} has no place to look at`);
  }
  // The yard shot: { cx: 842, cy: 470, w: 770, h: 600 }.
  assert.ok(scene.includes("yard: { cx: 842, cy: 470, w: 770, h: 600 }"));
  const keys = Object.keys(THING_BOXES);
  const owner = (k: string) => k.split("#")[0];
  for (const k of keys) {
    const [l, t, r, b] = THING_BOXES[k];
    assert.ok(l >= 457 && r <= 1227 && t >= 170 && b <= 770, `${k} is outside the yard's frame`);
  }
  const allowed = new Set(THINGS_TOGETHER.flatMap(([a, b]) => [`${a}|${b}`, `${b}|${a}`]));
  const SLACK = 3;
  for (let i = 0; i < keys.length; i++) {
    for (let j = i + 1; j < keys.length; j++) {
      const [a, b] = [keys[i], keys[j]];
      if (owner(a) === owner(b) || allowed.has(`${owner(a)}|${owner(b)}`)) continue;
      const [al, at, ar, ab] = THING_BOXES[a];
      const [bl, bt, br, bb] = THING_BOXES[b];
      const overlapX = Math.min(ar, br) - Math.max(al, bl);
      const overlapY = Math.min(ab, bb) - Math.max(at, bt);
      assert.ok(overlapX <= SLACK || overlapY <= SLACK, `${a} and ${b} overlap`);
    }
  }
});

test("every Look can be picked in setup, the fitting ones first", () => {
  const all = PAGE_LOOKS.map((l) => l.id);
  assert.deepEqual(looksFor([]), all);
  assert.equal(looksFor(["books"])[0], "catalog");
  assert.equal(looksFor(["stars"])[0], "atlas");
  assert.equal(looksFor(["music", "film"])[0], "record");
  for (const picks of [["books", "tech"], INTERESTS.map((i) => i.id)]) assert.deepEqual([...looksFor(picks)].sort(), [...all].sort());

  const known = new Set(INTERESTS.map((i) => i.id));
  for (const [look, ids] of Object.entries(LOOK_INTERESTS)) for (const id of ids) assert.ok(known.has(id), `${look}: ${id}`);
  // Whatever someone picks, it brings some Look forward.
  const led = new Set(Object.values(LOOK_INTERESTS).flat());
  for (const id of known) assert.ok(led.has(id), `no Look for ${id}`);
});

test("each Look paints the house its own way, with a wallpaper that exists", () => {
  const papers = new Set<string>(PAGE_PATTERNS.map((p) => p.id));
  const paints = Object.values(LOOK_HOUSE).map((h) => {
    assert.ok(papers.has(h.paper) && h.paper !== "none");
    return `${h.wall}${h.roof}${h.door}`;
  });
  assert.equal(new Set(paints).size, PAGE_LOOKS.length);
});

test("someone who chose a Look isn't told to go and choose one", () => {
  assert.match(thingsToTry([], [])[0].text, /twelve Looks/);
  assert.match(thingsToTry([], [], { wearing: true })[0].text, /stickers/);
});
