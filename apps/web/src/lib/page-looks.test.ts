// The twelve Looks. Run: npm run test:arrange -w apps/web
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { LOOK_FAMILIES, LOOK_STYLES, PAGE_LOOKS, SCENE_ANCHOR, canBeHalf, fitsHalf, lookOf, pairedHalves } from "./page-looks";
import { addSticker, pruneStickers, updateSticker } from "./home-edit";
import { CLASSIC_HOME, type ProfileBlock } from "./profile-home";
import { drawersAround, filedAs } from "../app/[username]/looks/drawer-labels";

const path = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const css = readFileSync(path("../app/[username]/looks/looks.css"), "utf8");
const fonts = readFileSync(path("../app/[username]/looks/look-fonts.ts"), "utf8");

/** A Look's raw values, by day or with the evening's laid over them. */
function values(id: string, night: boolean): Record<string, string> {
  const start = css.indexOf(`\n[data-look="${id}"] {`);
  assert.ok(start > 0, `${id} has no styles`);
  const block = css.slice(start, css.indexOf("\n}\n", start));
  const read = (text: string) => Object.fromEntries([...text.matchAll(/(--lk-[a-z0-9]+):\s*(#[0-9a-f]{3,8})\s*;/gi)].map((m) => [m[1], m[2]]));
  const at = block.indexOf('&[data-time="night"] {');
  assert.ok(at > 0, `${id} has no evening`);
  const day = read(block.slice(0, at));
  return night ? { ...day, ...read(block.slice(at, block.indexOf("}", at))) } : day;
}

function light(hex: string): number {
  const h = hex.length === 4 ? [...hex.slice(1)].map((c) => c + c).join("") : hex.slice(1, 7);
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contrast = (a: string, b: string) => {
  const [x, y] = [light(a), light(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};

test("every Look has a day, an evening, both pictures and its type", () => {
  assert.equal(PAGE_LOOKS.length, 12);
  assert.equal(new Set(PAGE_LOOKS.map((l) => l.id)).size, 12);
  for (const { id } of PAGE_LOOKS) {
    for (const time of ["day", "night"]) {
      assert.ok(existsSync(path(`../../public/looks/${id}-${time}.webp`)), `${id}-${time}.webp`);
      assert.ok(css.includes(`url("/looks/${id}-${time}.webp?v=`), `${id} ${time} in looks.css`);
    }
    for (const family of LOOK_FAMILIES[id]) assert.ok(fonts.includes(`${family.replace(/ /g, "_")}(`), `${id}: ${family}`);
  }
});

test("words can be read on every Look, by day and in the evening", () => {
  for (const { id } of PAGE_LOOKS) {
    for (const night of [false, true]) {
      const v = values(id, night);
      const check = (words: string, on: string, least: number) => {
        const c = contrast(v[words], v[on]);
        assert.ok(c >= least, `${id} ${night ? "evening" : "day"}: ${words} ${v[words]} on ${on} ${v[on]} is ${c.toFixed(2)}`);
      };
      check("--lk-on", "--lk-b", 4.5);
      check("--lk-ink", "--lk-c", 7);
      check("--lk-a", "--lk-c", 4.5);
      check("--lk-oa", "--lk-a", 4.5);
      check("--lk-pa", "--lk-b", 3);
    }
  }
});

test("blocks are given variables, never colours, so all twelve draw the same page", () => {
  for (const [k, v] of Object.entries(LOOK_STYLES)) {
    if (typeof v === "string" && v && k !== "borderRadius") assert.match(v, /^var\(--lk-/, k);
  }
  assert.deepEqual(LOOK_STYLES.surface, {});
  assert.deepEqual(LOOK_STYLES.page, {});
});

test("an unknown Look is no Look", () => {
  assert.equal(lookOf({ look: "roses" }), "roses");
  for (const bad of [undefined, null, {}, { look: null }, { look: "Roses" }, { look: "midnight" }]) assert.equal(lookOf(bad), null);
});

const block = (id: string, type: ProfileBlock["type"], config: ProfileBlock["config"] = {}, phone?: "half" | "full"): ProfileBlock => ({ id, type, config, ...(phone ? { phone } : {}) });

test("small cards sit side by side; one on its own takes the whole line", () => {
  const now = block("now", "now", { items: [{ label: "Reading", value: "Dune" }] });
  const photo = block("photo", "photo", { image_id: "x" });
  const count = block("count", "countdown", { date: "2027-01-01" });
  const entries = block("entries", "entries");
  assert.deepEqual([...pairedHalves([now, photo, entries, count])], ["now", "photo"]);
  assert.deepEqual([...pairedHalves([now, photo, count])], ["now", "photo"]);
  assert.deepEqual([...pairedHalves([count, entries, now, photo])], ["now", "photo"]);
  assert.deepEqual([...pairedHalves([])], []);
});

test("a card with a lot in it stays whole, unless its writer says otherwise", () => {
  const long = { text: "Nothing is so painful to the human mind as a great and sudden change, she wrote.", cite: "Mary Shelley" };
  assert.equal(fitsHalf(block("q", "quote", long)), false);
  assert.equal(fitsHalf(block("q", "quote", long, "half")), true);
  assert.equal(fitsHalf(block("q", "quote", { text: "Be brief." })), true);
  assert.equal(fitsHalf(block("p", "photo", { image_id: "x" }, "full")), false);
  // A guestbook can't be squeezed, whatever was saved.
  assert.equal(fitsHalf(block("g", "guestbook", {}, "half")), false);
  assert.equal(canBeHalf(block("e", "entries")), false);
});

test("stickers on the scene are kept through every kind of edit", () => {
  const home = { ...CLASSIC_HOME, stickers: [] };
  const one = addSticker(home, { id: "k-1", key: "heart", anchor: SCENE_ANCHOR, edge: "free", x: 40, y: 60, rotate: 0, scale: 1 });
  assert.equal(one.stickers.length, 1);
  assert.equal(pruneStickers(one), one);
  assert.equal(updateSticker(one, "k-1", { anchor: "b-entries" }).stickers[0].anchor, "b-entries");
  const back = updateSticker(updateSticker(one, "k-1", { anchor: "b-entries" }), "k-1", { anchor: SCENE_ANCHOR });
  assert.equal(back.stickers[0].anchor, SCENE_ANCHOR);
});

test("the card catalog files every name where it belongs", () => {
  assert.equal(filedAs("Juniper Vale"), "Vale, Juniper");
  assert.equal(filedAs("eve"), "eve");
  assert.equal(filedAs("  Ana  María   López "), "López, Ana María");
  assert.equal(filedAs("Sam ✨"), "Sam");
  const open = (name: string, user = "someone") => drawersAround(name, user)[5];
  assert.equal(open("Juniper Vale"), "U – Ve");
  assert.equal(open("eve"), "Em – Ez");
  assert.equal(open("Ana María López"), "Li – Ly");
  assert.equal(open("Ada Ångström"), "Am – Az");
  assert.equal(open("Zadie"), "X – Z");
  assert.equal(open("Орлов", "orlov"), "O – Oz");
  assert.equal(open("🌙", "a_b"), "A – Al");
  // Every two-letter start has a drawer, and its name's letters are inside it.
  for (const a of "abcdefghijklmnopqrstuvwxyz")
    for (const b of "aeiouhlrsy") {
      const [from] = open(a + b).toLowerCase().split(" – ");
      assert.ok(from <= a + b, `${a + b} filed in ${open(a + b)}`);
    }
  assert.equal(drawersAround("Ann Abel", "x").length, 9);
});
