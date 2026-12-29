import { test } from "node:test";
import assert from "node:assert/strict";
import { PLANETS, SIGNS } from "./chart";
import { loadTrio } from "./trio";
import { ASPECTS_A } from "./words/aspects-a";
import { ASPECTS_B } from "./words/aspects-b";
import * as points from "./words/aspects-points";
import * as blends from "./words/blends";
import * as houses from "./words/houses";
import * as rulers from "./words/rulers";
import * as outer from "./words/signs-outer";
import * as personal from "./words/signs-personal";
import * as transits from "./words/transits";
import type { TrioFile } from "./words/trios/types";

const strings = (v: unknown, out: string[] = []): string[] => {
  if (typeof v === "string") out.push(v);
  else if (v && typeof v === "object") for (const x of Object.values(v)) strings(x, out);
  return out;
};

test("every pair of planets has all six aspects written", () => {
  const all = { ...ASPECTS_A, ...ASPECTS_B };
  for (let i = 0; i < PLANETS.length; i++) {
    for (let j = i + 1; j < PLANETS.length; j++) {
      const pair = all[`${PLANETS[i]}-${PLANETS[j]}`];
      assert.ok(pair, `${PLANETS[i]}-${PLANETS[j]} is missing`);
      for (const type of ["conjunction", "sextile", "square", "trine", "opposition", "quincunx"] as const) {
        assert.ok(pair[type]?.length > 40, `${PLANETS[i]}-${PLANETS[j]} ${type}`);
      }
    }
  }
  assert.equal(Object.keys(all).length, 45);
});

test("the library has no dashes and never says the same thing twice", () => {
  const texts = strings([ASPECTS_A, ASPECTS_B, points, blends, houses, rulers, outer, personal, transits]).filter((t) => t.split(/\s+/).length >= 8);
  assert.ok(texts.length > 1700, `only ${texts.length} texts`);
  const seen = new Set<string>();
  for (const text of texts) {
    assert.ok(!/[—–]/.test(text), `dash in: ${text.slice(0, 80)}`);
    assert.ok(!seen.has(text), `written twice: ${text.slice(0, 80)}`);
    seen.add(text);
  }
});

test("all 1,728 trios and 144 pairs have their own name", async () => {
  const names = new Map<string, string>();
  for (const sun of SIGNS) {
    const { TRIOS } = (await import(`./words/trios/${sun}.ts`)) as { TRIOS: TrioFile };
    for (const moon of SIGNS) {
      const entry = TRIOS[moon];
      assert.ok(entry?.duo?.name && entry.duo.line.length > 60, `${sun} ${moon} duo`);
      const add = (name: string, where: string) => {
        assert.ok(/^The \S/.test(name), `${where}: ${name}`);
        assert.ok(!names.has(name), `${name} names both ${names.get(name)} and ${where}`);
        names.set(name, where);
      };
      add(entry.duo.name, `${sun}/${moon}`);
      for (const rising of SIGNS) {
        const trio = entry.rising?.[rising];
        assert.ok(trio?.name && trio.line.length > 60, `${sun} ${moon} ${rising}`);
        assert.ok(!/[—–]/.test(trio.line + trio.name), `dash in ${sun} ${moon} ${rising}`);
        add(trio.name, `${sun}/${moon}/${rising}`);
      }
    }
  }
  assert.equal(names.size, 1728 + 144);
  assert.equal((await loadTrio(4, 5, 5)).name, "The Stage Manager");
});

test("a trio whose own name isn't written yet still gets one", async () => {
  const names = new Set<string>();
  for (let sun = 0; sun < 12; sun++) for (let moon = 0; moon < 12; moon++) for (let rising = 0; rising < 12; rising++) {
    const named = await loadTrio(sun, moon, rising);
    assert.ok(named.name.startsWith("The ") && named.line.length > 60 && !/[—–]/.test(named.line));
    names.add(named.name);
  }
  assert.equal(names.size, 1728);
});
