/**
 * The name of a chart's Sun, Moon and rising sign together. There are 1,728 of
 * them, kept one file per Sun sign and loaded only when a chart needs it.
 */
import { SIGNS, type Sign } from "./chart";
import type { Named, TrioFile } from "./words/trios/types";

const LOADERS: Record<Sign, () => Promise<{ TRIOS: TrioFile }>> = {
  aries: () => import("./words/trios/aries"),
  taurus: () => import("./words/trios/taurus"),
  gemini: () => import("./words/trios/gemini"),
  cancer: () => import("./words/trios/cancer"),
  leo: () => import("./words/trios/leo"),
  virgo: () => import("./words/trios/virgo"),
  libra: () => import("./words/trios/libra"),
  scorpio: () => import("./words/trios/scorpio"),
  sagittarius: () => import("./words/trios/sagittarius"),
  capricorn: () => import("./words/trios/capricorn"),
  aquarius: () => import("./words/trios/aquarius"),
  pisces: () => import("./words/trios/pisces"),
};

/** Sign numbers in (0 = Aries). Without a rising sign, the name for the Sun and Moon alone. */
export async function loadTrio(sun: number, moon: number, rising: number | null): Promise<Named | null> {
  try {
    const { TRIOS } = await LOADERS[SIGNS[sun]]();
    const entry = TRIOS[SIGNS[moon]];
    return rising == null ? entry.duo : entry.rising[SIGNS[rising]];
  } catch {
    return null;
  }
}
