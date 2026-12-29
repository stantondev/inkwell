/**
 * The name of a chart's Sun, Moon and rising sign together. There are 1,728 of
 * them, written by hand, kept one file per Sun sign and loaded only when a chart
 * needs it. Until a trio's own name is written, one is put together from the
 * three signs so that no chart goes without.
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

/** The Sun as a role and a drive, the Moon as a temper and a need, the rising sign as an entrance and a manner. */
const SUN: Record<Sign, [string, string]> = {
  aries: ["Firestarter", "You are built to begin things and to go first"],
  taurus: ["Gardener", "You are built to make something lasting and to enjoy it slowly"],
  gemini: ["Messenger", "You are built to learn a little of everything and pass it on"],
  cancer: ["Harbor Keeper", "You are built to protect what you love and to make a home of it"],
  leo: ["Performer", "You are built to be seen doing what you love"],
  virgo: ["Craftsperson", "You are built to make things work properly and to be of use"],
  libra: ["Diplomat", "You are built to bring people and things into balance"],
  scorpio: ["Diver", "You are built to go under the surface and come back changed"],
  sagittarius: ["Wayfinder", "You are built to go further and to find what it means"],
  capricorn: ["Builder", "You are built to climb patiently and to leave something standing"],
  aquarius: ["Inventor", "You are built to think for yourself and to improve the plan"],
  pisces: ["Tide Reader", "You are built to feel what others miss and to give it a shape"],
};
const MOON: Record<Sign, [string, string]> = {
  aries: ["Restless", "in private you need action and room to be blunt"],
  taurus: ["Steady", "in private you need calm, good food and nothing changing too fast"],
  gemini: ["Talkative", "in private you need someone to think aloud with"],
  cancer: ["Tender", "in private you need to be mothered a little and to mother back"],
  leo: ["Open-Handed", "in private you need to be adored out loud"],
  virgo: ["Exacting", "in private you need order and a problem small enough to fix"],
  libra: ["Gracious", "in private you need peace and somebody across the table"],
  scorpio: ["Guarded", "in private you need the whole truth and very few witnesses"],
  sagittarius: ["Roaming", "in private you need an open door and something to look forward to"],
  capricorn: ["Self-Contained", "in private you need to feel useful and in control of yourself"],
  aquarius: ["Cool-Headed", "in private you need space and friends who ask for nothing"],
  pisces: ["Porous", "in private you need quiet, music and a way to disappear for a while"],
};
const RISING: Record<Sign, [string, string]> = {
  aries: ["Who Arrives First", "you come across as direct and already moving"],
  taurus: ["In No Hurry", "you come across as calm and hard to rush"],
  gemini: ["Mid-Sentence", "you come across as quick, curious and easy to talk to"],
  cancer: ["Behind a Soft Shell", "you come across as gentle and a little watchful"],
  leo: ["In Full Color", "you come across as warm and impossible to overlook"],
  virgo: ["With a Pressed Collar", "you come across as composed, observant and ready to help"],
  libra: ["With an Easy Smile", "you come across as charming and fair"],
  scorpio: ["Behind Dark Glasses", "you come across as intense and hard to read"],
  sagittarius: ["With a Packed Bag", "you come across as cheerful, frank and halfway out the door"],
  capricorn: ["In a Good Coat", "you come across as capable and older than your years"],
  aquarius: ["From Left Field", "you come across as friendly, original and slightly apart"],
  pisces: ["Half in a Daydream", "you come across as soft, kind and somewhere else"],
};

function composed(sun: Sign, moon: Sign, rising: Sign | null): Named {
  const name = `The ${MOON[moon][0]} ${SUN[sun][0]}${rising ? ` ${RISING[rising][0]}` : ""}`;
  const line = rising
    ? `${SUN[sun][1]}, ${MOON[moon][1]}, and ${RISING[rising][1]}.`
    : `${SUN[sun][1]}, and ${MOON[moon][1]}.`;
  return { name, line };
}

/** Sign numbers in (0 = Aries). Without a rising sign, the name for the Sun and Moon alone. */
export async function loadTrio(sun: number, moon: number, rising: number | null): Promise<Named> {
  const fallback = composed(SIGNS[sun], SIGNS[moon], rising == null ? null : SIGNS[rising]);
  try {
    const { TRIOS } = await LOADERS[SIGNS[sun]]();
    const entry = TRIOS[SIGNS[moon]];
    const written = rising == null ? entry?.duo : entry?.rising?.[SIGNS[rising]];
    return written?.name && written.line ? written : fallback;
  } catch {
    return fallback;
  }
}
