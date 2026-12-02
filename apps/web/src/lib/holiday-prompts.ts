/**
 * Behind the doors of December's advent calendar: one writing prompt a day,
 * the 1st to the 25th. Written for anyone's December (Christmas, Hanukkah,
 * solstice, or none of them). The editor opens one with
 * `/editor?prompt=holidays&n=<index>`; keep the order stable so a link
 * someone shared opens the same prompt. Door N is index N - 1.
 */

import type { SeasonPrompt } from "./halloween-prompts";

export const HOLIDAY_PROMPTS: SeasonPrompt[] = [
  { title: "The first cold morning", body: "The day you knew the season had turned. What did the air feel like, and what did you reach for?" },
  { title: "A recipe in someone's handwriting", body: "A dish that only appears this time of year. Who made it first, and what do you do differently?" },
  { title: "The box in the cupboard", body: "Decorations, candles, an old tin. Take one thing out and tell where it came from." },
  { title: "A light in a window", body: "Write about a window you remember lit up in the dark, and who was behind it." },
  { title: "The card I meant to send", body: "Someone you've been meaning to write to. Write it here first." },
  { title: "What the house smelled like", body: "Pine, oranges, frying oil, wet wool, something burning. Start with a smell and follow it." },
  { title: "A gift that wasn't wrapped", body: "A lift home, a seat saved, an hour of someone's time. The best thing you were given that never came in paper." },
  { title: "The longest night", body: "A night you sat up through, by choice or not. What kept you company?" },
  { title: "Snow, or the wish for it", body: "A snow day you remember, or the year it never came." },
  { title: "The song I can't escape", body: "The one that plays in every shop. Where does it take you, whether you like it or not?" },
  { title: "Travelling home", body: "A station, a motorway, an airport in December. Write the journey, not the arrival." },
  { title: "Eight small lights", body: "Name eight small things that brightened this year, one line each." },
  { title: "The table", body: "Who sat where. Who is missing now, and who is new?" },
  { title: "A tradition I invented", body: "Something your family or your friends do that nobody else does. How did it start?" },
  { title: "The year in one photograph", body: "Describe a picture from this year without showing it. What's just outside the frame?" },
  { title: "Something I gave away", body: "A thing you parted with this year, gladly or not." },
  { title: "Mittens, scarves and other lost things", body: "Write an appreciation of something you lost this winter, or any winter." },
  { title: "A stranger's kindness", body: "Someone whose name you never learned, who made a cold day easier." },
  { title: "What I'd tell last December's me", body: "A letter back twelve months. Keep it kind." },
  { title: "The quiet after everyone leaves", body: "The house when the door has closed and the dishes are stacked. What do you do first?" },
  { title: "The shortest day", body: "The light today, hour by hour. Write it as it goes." },
  { title: "A holiday that went wrong", body: "The burnt dinner, the missed train, the argument. Tell it now that it's funny, or now that it isn't." },
  { title: "By the fire, or the radiator", body: "Where you go to get warm, and what you think about there." },
  { title: "The night before", body: "Waiting for something. What did it feel like as a child, and what does it feel like now?" },
  { title: "Today", body: "Wherever you are and whatever today is for you: write down what it was like, so you can read it next year." },
];

export function holidayPrompt(n: number): SeasonPrompt | null {
  return Number.isInteger(n) && n >= 0 && n < HOLIDAY_PROMPTS.length ? HOLIDAY_PROMPTS[n] : null;
}
