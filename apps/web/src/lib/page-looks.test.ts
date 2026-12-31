// The twelve Looks. Run: npm run test:arrange -w apps/web
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { LOOK_FAMILIES, LOOK_STYLES, PAGE_LOOKS, SCENE_ANCHOR, SCENE_SIDES, canBeHalf, fitsHalf, lookOf, pairedHalves } from "./page-looks";
import { AVATAR_FRAMES, frameOpening } from "./avatar-frames";
import { addSticker, placeOn, pruneStickers, updateSticker } from "./home-edit";
import { CLASSIC_HOME, type ProfileBlock } from "./profile-home";
import { drawersAround, filedAs } from "../app/[username]/looks/drawer-labels";
import { LOOK_TIME_SCRIPT, isEvening } from "../app/[username]/looks/look-time";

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

test("dark mode shows the evening, otherwise the clock does, and the page's own script agrees", () => {
  const at = (h: number) => new Date(2026, 11, 31, h, 30);
  assert.equal(isEvening(true, at(12)), true, "noon, in dark mode");
  assert.equal(isEvening(false, at(12)), false);
  assert.deepEqual([5, 6, 17, 18].map((h) => isEvening(false, at(h))), [true, false, false, true]);
  for (const dark of [true, false]) {
    for (let h = 0; h < 24; h++) {
      let time = "";
      const page = { hasAttribute: () => true, setAttribute: (_: string, v: string) => (time = v) };
      const Clock = class { getHours() { return h; } };
      new Function("document", "matchMedia", "Date", LOOK_TIME_SCRIPT)({ currentScript: { parentNode: page } }, () => ({ matches: dark }), Clock);
      assert.equal(time, isEvening(dark, at(h)) ? "night" : "day", `${h}:30, dark ${dark}`);
    }
  }
});

test("every Look has a day, an evening, both pictures and its type", () => {
  assert.equal(PAGE_LOOKS.length, 12);
  assert.equal(new Set(PAGE_LOOKS.map((l) => l.id)).size, 12);
  for (const { id } of PAGE_LOOKS) {
    for (const time of ["day", "night"]) {
      assert.ok(existsSync(path(`../../public/looks/${id}-${time}.webp`)), `${id}-${time}.webp`);
      assert.ok(css.includes(`url("/looks/${id}-${time}.webp?v=`), `${id} ${time} in looks.css`);
      assert.ok(existsSync(path(`../../public/looks/${id}-${time}-wide.webp`)), `${id}-${time}-wide.webp`);
      assert.ok(css.includes(`url("/looks/${id}-${time}-wide.webp?v=`), `${id} ${time} wide in looks.css`);
    }
    for (const family of LOOK_FAMILIES[id]) assert.ok(fonts.includes(`${family.replace(/ /g, "_")}(`), `${id}: ${family}`);
  }
});

/** Width and height of a WebP, from its header. */
function webpSize(file: string): [number, number] {
  const b = readFileSync(path(`../../public/looks/${file}`));
  const kind = b.toString("latin1", 12, 16);
  if (kind === "VP8X") return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
  if (kind === "VP8L") return [(b.readUInt32LE(21) & 0x3fff) + 1, ((b.readUInt32LE(21) >> 14) & 0x3fff) + 1];
  return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
}

test("the wide picture is the phone's with more on each side, and the stylesheet agrees by how much", () => {
  for (const { id } of PAGE_LOOKS) {
    const block = css.slice(css.indexOf(`\n[data-look="${id}"] {`), css.indexOf("\n}\n", css.indexOf(`\n[data-look="${id}"] {`)));
    const side = (v: string) => Number((block.match(new RegExp(`${v}: ([0-9.]+);`)) ?? css.match(new RegExp(`\\.lk-page \\{[^}]*${v}: ([0-9.]+);`)))?.[1]);
    assert.deepEqual([side("--lk-xl"), side("--lk-xr")], SCENE_SIDES[id], id);
    const all = 1 + SCENE_SIDES[id][0] + SCENE_SIDES[id][1];
    for (const time of ["day", "night"]) {
      const [w, h] = webpSize(`${id}-${time}-wide.webp`);
      assert.ok(Math.abs(w / h - 1.3 * all) < 0.02, `${id} ${time} is ${w}×${h}`);
    }
  }
});

test("a picture in a frame is cropped to the frame, and only then", () => {
  for (const f of AVATAR_FRAMES) assert.equal(frameOpening(f.id), f.opening ?? "round");
  // The two Looks that square a picture off leave a framed one alone.
  const squared = [...css.matchAll(/([^{}\n]*\.lk-av[^{}\n]*)\{[^}]*border-radius: (?!50%)/g)].map((m) => m[1]);
  assert.ok(squared.length >= 2);
  for (const s of squared) for (const one of s.split(",").filter((x) => x.includes("avatar-with-frame"))) assert.match(one, /:not\(\[data-frame-opening\]\)/);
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

test("a sticker can go anywhere across a wide scene, but stays on a card", () => {
  const box = { left: 300, top: 0, width: 500, height: 400 };
  assert.deepEqual(placeOn(box, 100, 200, SCENE_ANCHOR), { edge: "free", x: -40, y: 50 });
  assert.equal(placeOn(box, 100, 200).x, -10);
  const home = { ...CLASSIC_HOME, stickers: [] };
  const wide = addSticker(home, { id: "k-1", key: "heart", anchor: SCENE_ANCHOR, edge: "free", x: 145, y: 50, rotate: 0, scale: 1 });
  assert.equal(wide.stickers[0].x, 145);
  assert.equal(updateSticker(wide, "k-1", { anchor: "b-entries" }).stickers[0].x, 110);
});

test("the card catalog files every name where it belongs", () => {
  assert.equal(filedAs("Juniper Vale"), "Vale, Juniper");
  assert.equal(filedAs("eve"), "eve");
  assert.equal(filedAs("  Ana  María   López "), "López, Ana María");
  assert.equal(filedAs("Sam ✨"), "Sam");
  const open = (name: string, user = "someone") => drawersAround(name, user)[13];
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
  // Seven columns of three, filed down each one: phones see the middle three.
  const all = drawersAround("Juniper Vale", "x");
  assert.equal(all.length, 21);
  assert.deepEqual(all.slice(12, 15), ["Ti – Ty", "U – Ve", "Vi – Wa"]);
});
