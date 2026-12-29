import type { TrioFile } from "./types";

export const TRIOS = {
  aries: {
    duo: { name: "The Trail Breaker", line: "You want the far horizon and you want it by Friday, so belief and impatience pull the same cart, fast, rarely glancing back at what fell off." },
    rising: {
      aries: { name: "The Starting Pistol", line: "Three kinds of go are stacked in you: a believer at the core, a hothead underneath, and a face that walks in already moving, leaving nobody time to object." },
      taurus: { name: "The Slow Fuse", line: "People meet someone calm and unhurried, then find the restless believer and the quick temper behind it, and that steady surface turns out to be your only brake." },
      gemini: { name: "The War Correspondent", line: "Curious chatter opens the door, conviction walks through it, and a private itch to act right now means you report from where things happen, never from the desk." },
      cancer: { name: "The Base Camp Cook", line: "Arriving soft and protective, you feed everyone first and then announce the summit plan, because under the caretaking sits a hunger for the climb and no patience for waiting." },
      leo: { name: "The Parade Marshal", line: "Warmth and swagger are what the room gets, a true believer is what drives you, and privately you simply need to be first off the line, every single time." },
      virgo: { name: "The Field Medic", line: "A tidy, careful manner fronts for someone who runs toward the trouble, sure it can be fixed and unwilling to wait, so you look cautious and act first anyway." },
      libra: { name: "The Fencing Master", line: "Graceful manners come first, a blunt truth-teller stands behind them, and a private appetite for a fair fight means you charm people right up until you disagree." },
      scorpio: { name: "The Tracker", line: "Others read you as guarded and intense, which hides how hopeful you are, while your private self only wants a chase worth the effort and no standing around." },
      sagittarius: { name: "The Long Shot", line: "What you believe and how you look match exactly, open and far-sighted twice over, with an inner impatience that looses the arrow before anyone finishes naming the target." },
      capricorn: { name: "The Expedition Captain", line: "Your serious, capable face earns you command, which suits both the optimist who picked the destination and the restless one who cannot stand a slow march." },
      aquarius: { name: "The Test Pilot", line: "Cool and slightly removed on arrival, you are really a believer with a need for speed, happiest proving a new idea by climbing in and trying it yourself." },
      pisces: { name: "The Soft-Spoken Daredevil", line: "Dreamy and mild at first glance, you surprise people with frank opinions and sudden leaps, since the misty surface covers a need to move before doubt arrives." },
    },
  },
  taurus: {
    duo: { name: "The Roadside Innkeeper", line: "Part of you packs for anywhere and part of you wants the same chair every evening, so you roam widely and insist on a good dinner waiting." },
    rising: {
      aries: { name: "The Chuckwagon Driver", line: "You come in at a gallop and look ready for anything, yet the wide-ranging believer inside travels with supper packed, because comfort is the one thing you refuse to outrun." },
      taurus: { name: "The Vineyard Philosopher", line: "Slow, pleasant and rooted is how you seem and how you rest, which gives your big restless ideas a long season to ripen before you finally say them aloud." },
      gemini: { name: "The Travel Writer", line: "Quick talk and a hundred questions greet the world, a hunger for meaning sends you abroad, and a private love of good sheets decides which hotel gets the review." },
      cancer: { name: "The Homecoming Cook", line: "Tender and a little shy at the door, you leave often and return oftener, since the explorer in you needs somewhere warm and well stocked to bring the stories." },
      leo: { name: "The Banquet Host", line: "Generosity is the first thing anyone notices, faith in life's abundance is what fuels it, and your own calm depends on a full table that nobody rushes." },
      virgo: { name: "The Provisioner", line: "Neat and modest on the surface, you plan the grand trip down to the snacks, because the wanderer at your center travels best when nothing essential runs out." },
      libra: { name: "The Wine Merchant", line: "Easy charm and good taste make the introduction, an honest opinion follows whether invited or not, and underneath you want pleasant things that stay exactly where you left them." },
      scorpio: { name: "The Truffle Hunter", line: "Watchful and hard to read from outside, you search with real optimism for the one rich thing worth finding, then guard it and savor it slowly at home." },
      sagittarius: { name: "The Comfortable Nomad", line: "Open-faced and ready to leave at once, twice over, you still feel safest with familiar food and your own pillow, so the caravan grows heavier every year." },
      capricorn: { name: "The Homesteader", line: "Sober and practical is the impression, a far-off promise is the motive, and what you privately want from all that distance is land, bread and an unhurried evening." },
      aquarius: { name: "The Almanac Maker", line: "A cool, slightly odd manner meets strangers, large theories keep you busy, and your contentment comes from seasons that repeat and a kitchen that smells the same each autumn." },
      pisces: { name: "The Houseboat Dweller", line: "Drifting and soft-edged to look at, you float wherever belief points while carrying home along, proof that wandering and staying put were never opposites for you." },
    },
  },
  gemini: {
    duo: { name: "The Polyglot", line: "The big meaning is what you chase while your private self wants ten small facts before lunch, so you learn everything, discuss all of it, and sit still for none." },
    rising: {
      aries: { name: "The Town Crier", line: "First through the door and loudest with the news, you announce what you believe before checking the room, fed by a mind that gets hungry again within the hour." },
      taurus: { name: "The Porch Storyteller", line: "An unhurried, comfortable presence hides a mind that never lands, and the tales you tell from that easy chair wander three continents before returning to the point." },
      gemini: { name: "The Simultaneous Interpreter", line: "Talk is both your greeting and your comfort, so the seeker in you thinks out loud in several directions, translating grand ideas into chatter and chatter back into meaning." },
      cancer: { name: "The Postcard Writer", line: "Guarded warmth is what strangers see, yet you are always half packed, soothing a restless mind by sending word home from every stop along the way." },
      leo: { name: "The Keynote Speaker", line: "Give you a stage and the showy surface, the sweeping vision and the nervous need for fresh material finally cooperate, at least until the questions run out." },
      virgo: { name: "The Fact Checker", line: "Precise and unassuming in manner, you make sweeping claims and then verify them afterward, because curiosity keeps you awake and being caught wrong bothers the face you show." },
      libra: { name: "The Dinner Debater", line: "Pleasant, well-mannered and apparently agreeable, you will still argue the opposite side for sport, since ideas are your comfort and frankness outranks tact after the second course." },
      scorpio: { name: "The Cross-Examiner", line: "That steady, unblinking look makes people confess things, which feeds an inner appetite for information and a core conviction that the truth should be said out loud." },
      sagittarius: { name: "The Traveling Lecturer", line: "Jovial and wide open in both nature and appearance, you settle your busy nerves by explaining things, in every town, to anyone who stands still long enough." },
      capricorn: { name: "The Encyclopedia Editor", line: "Reserved authority is the first impression, a love of the whole picture is the engine, and a fidgety private mind supplies entries far faster than you can organize them." },
      aquarius: { name: "The Shortwave Listener", line: "Friendly from a slight distance, you tune across the world for signals, collecting far-off voices to feed a faith in ideas and a mind that dreads silence." },
      pisces: { name: "The Folktale Collector", line: "Vague and mild in appearance, you drift into strangers' kitchens and leave with their stories, combining a philosopher's hunger for meaning with a magpie's delight in the telling." },
    },
  },
  // MORE
} as TrioFile;
