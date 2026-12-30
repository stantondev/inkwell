/**
 * Inkwell's own words for reading a birth chart.
 *
 * Everything here is written for reflection, not prediction. The texts describe
 * temperament and tendencies, never events, and they make no claims about health,
 * money, legal matters or how a relationship turns out. They are original to
 * Inkwell and are meant to be read the way a journal prompt is read: as something
 * to hold up against your own experience.
 */

type Sign =
  | "aries"
  | "taurus"
  | "gemini"
  | "cancer"
  | "leo"
  | "virgo"
  | "libra"
  | "scorpio"
  | "sagittarius"
  | "capricorn"
  | "aquarius"
  | "pisces";

type Planet =
  | "sun"
  | "moon"
  | "mercury"
  | "venus"
  | "mars"
  | "jupiter"
  | "saturn"
  | "uranus"
  | "neptune"
  | "pluto";

/** What each point stands for. */
export const POINT_WORDS: Record<
  Planet | "node" | "chiron" | "lilith" | "asc" | "mc" | "fortune",
  { name: string; short: string; about: string }
> = {
  sun: {
    name: "Sun",
    short: "who you are at heart",
    about: "The Sun is your core identity, the purpose and vitality you grow into across a lifetime.",
  },
  moon: {
    name: "Moon",
    short: "how you feel safe",
    about: "The Moon is your emotional nature, your instincts and what you need to feel at home.",
  },
  mercury: {
    name: "Mercury",
    short: "how you think and speak",
    about: "Mercury is your mind, the way you learn, reason and put things into words.",
  },
  venus: {
    name: "Venus",
    short: "how you love and enjoy",
    about: "Venus is what you value and find beautiful, and how you give and receive affection.",
  },
  mars: {
    name: "Mars",
    short: "how you act and want",
    about: "Mars is your drive, the way you go after what you want and how you handle anger.",
  },
  jupiter: {
    name: "Jupiter",
    short: "where you grow and trust",
    about: "Jupiter is your sense of meaning and optimism, the part of life you approach with the most generosity.",
  },
  saturn: {
    name: "Saturn",
    short: "where you build discipline",
    about: "Saturn is your sense of responsibility and limits, the slow lessons that mature you over time.",
  },
  uranus: {
    name: "Uranus",
    short: "where you break the mold",
    about: "Uranus is your urge for freedom and originality, the place where you resist doing things the expected way.",
  },
  neptune: {
    name: "Neptune",
    short: "where you dream and dissolve",
    about: "Neptune is your imagination and longing, where you are most idealistic and least bounded.",
  },
  pluto: {
    name: "Pluto",
    short: "where you transform deeply",
    about: "Pluto is where life asks you for depth and renewal, the matters you cannot treat lightly.",
  },
  node: {
    name: "North Node",
    short: "the direction you grow in",
    about: "The North Node is a point, not a planet: one of the two places where the Moon's path crosses the Sun's. Astrologers read it as a direction, toward qualities that feel unfamiliar at first and rewarding to grow into.",
  },
  chiron: {
    name: "Chiron",
    short: "a tender spot turned insight",
    about: "Chiron is a small icy body that circles between Saturn and Uranus, found in 1977 and named for the wounded healer of Greek myth. It marks a lasting sore spot that, once understood, becomes a source of insight and empathy.",
  },
  lilith: {
    name: "Lilith",
    short: "where you refuse to be tamed",
    about: "Lilith, the Black Moon, is the far point of the Moon's orbit, where it swings farthest from the Earth. It shows a raw and independent part of you that refuses to be shaped by other people's expectations.",
  },
  asc: {
    name: "Rising sign",
    short: "how you meet the world",
    about: "Your rising sign is the sign that was coming up over the eastern horizon at the minute you were born, which is why it needs a birth time. It describes your outward manner and the first impression you make. Astrologers also call it the Ascendant.",
  },
  mc: {
    name: "Midheaven",
    short: "your public role and calling",
    about: "The Midheaven is the part of the zodiac that was highest in the sky when you were born, the top of your chart. It describes what you aim for and the role you grow toward in public.",
  },
  fortune: {
    name: "Part of Fortune",
    short: "where things feel natural",
    about: "The Part of Fortune is a point worked out from your Sun, Moon and rising sign, used since ancient Greece. It shows where you tend to feel most in step with yourself.",
  },
};

/** Each sign in brief. Dates are approximate tropical dates. */
export const SIGN_WORDS: Record<
  Sign,
  {
    name: string;
    dates: string;
    element: "fire" | "earth" | "air" | "water";
    mode: "cardinal" | "fixed" | "mutable";
    ruler: Planet;
    motto: string;
    style: string;
  }
> = {
  aries: {
    name: "Aries",
    dates: "March 21 to April 19",
    element: "fire",
    mode: "cardinal",
    ruler: "mars",
    motto: "Begin, then figure it out",
    style: "Aries goes straight at things, with courage, speed and little patience for delay.",
  },
  taurus: {
    name: "Taurus",
    dates: "April 20 to May 20",
    element: "earth",
    mode: "fixed",
    ruler: "venus",
    motto: "Slow, steady and real",
    style: "Taurus builds patiently, trusts the senses and holds on to what has proven its worth.",
  },
  gemini: {
    name: "Gemini",
    dates: "May 21 to June 20",
    element: "air",
    mode: "mutable",
    ruler: "mercury",
    motto: "Ask, learn, tell someone",
    style: "Gemini approaches life with curiosity, gathering ideas and connecting them through conversation.",
  },
  cancer: {
    name: "Cancer",
    dates: "June 21 to July 22",
    element: "water",
    mode: "cardinal",
    ruler: "moon",
    motto: "Protect what you love",
    style: "Cancer moves by feeling, guarding what is dear and making a home wherever it lands.",
  },
  leo: {
    name: "Leo",
    dates: "July 23 to August 22",
    element: "fire",
    mode: "fixed",
    ruler: "sun",
    motto: "Give it your whole heart",
    style: "Leo acts with warmth and pride, putting its heart into things and wanting them to shine.",
  },
  virgo: {
    name: "Virgo",
    dates: "August 23 to September 22",
    element: "earth",
    mode: "mutable",
    ruler: "mercury",
    motto: "Make it a little better",
    style: "Virgo pays attention to detail, improving and refining and looking for ways to be useful.",
  },
  libra: {
    name: "Libra",
    dates: "September 23 to October 22",
    element: "air",
    mode: "cardinal",
    ruler: "venus",
    motto: "Find the fair balance",
    style: "Libra weighs both sides, seeking harmony, fairness and grace in its dealings with others.",
  },
  scorpio: {
    name: "Scorpio",
    dates: "October 23 to November 21",
    element: "water",
    mode: "fixed",
    ruler: "pluto",
    motto: "All the way down",
    style: "Scorpio goes deep, committing fully and looking beneath the surface for what is true.",
  },
  sagittarius: {
    name: "Sagittarius",
    dates: "November 22 to December 21",
    element: "fire",
    mode: "mutable",
    ruler: "jupiter",
    motto: "Look to the horizon",
    style: "Sagittarius aims far, seeking meaning, freedom and a wider view of everything.",
  },
  capricorn: {
    name: "Capricorn",
    dates: "December 22 to January 19",
    element: "earth",
    mode: "cardinal",
    ruler: "saturn",
    motto: "Build it to last",
    style: "Capricorn climbs steadily, with discipline, patience and respect for what takes time.",
  },
  aquarius: {
    name: "Aquarius",
    dates: "January 20 to February 18",
    element: "air",
    mode: "fixed",
    ruler: "uranus",
    motto: "Think for yourself, together",
    style: "Aquarius stands a little apart to see clearly, valuing ideas, independence and the good of the group.",
  },
  pisces: {
    name: "Pisces",
    dates: "February 19 to March 20",
    element: "water",
    mode: "mutable",
    ruler: "neptune",
    motto: "Feel it all, gently",
    style: "Pisces flows with feeling and imagination, softening boundaries and responding with compassion.",
  },
};

/** Dignities. */
export const DIGNITY_WORDS: Record<
  "domicile" | "exaltation" | "detriment" | "fall",
  { name: string; term: string; about: string }
> = {
  domicile: {
    name: "At home",
    term: "domicile",
    about: "Every planet has a sign of its own, and this planet is in it. It works here in its most natural and uncomplicated way.",
  },
  exaltation: {
    name: "At its best",
    term: "exaltation",
    about: "Besides its own sign, each planet has one sign where tradition says it shines. This planet is in that sign, and its best qualities come easily.",
  },
  detriment: {
    name: "Far from home",
    term: "detriment",
    about: "The planet is in the sign opposite its own, so it works in an unfamiliar style and finds less obvious ways to do its job. It is a different route, not a flaw.",
  },
  fall: {
    name: "Working uphill",
    term: "fall",
    about: "The planet is in the sign opposite the one where it shines, so it works quietly and its strengths take more effort to bring out.",
  },
};

/** Life Path numbers. */
export const LIFE_PATH_WORDS: Record<number, { title: string; about: string }> = {
  1: {
    title: "The Self-Starter",
    about: "You are inclined toward independence and originality. Your path is about trusting your own initiative, learning to lead yourself first, and finding the courage to go where there is no map.",
  },
  2: {
    title: "The Peacemaker",
    about: "Sensitivity and cooperation are your strengths. Your path is about partnership, patience and quiet influence, and about valuing your own needs as much as the harmony you create for others.",
  },
  3: {
    title: "The Storyteller",
    about: "Expression is at the heart of your nature, whether through words, art or humor. Your path is about creativity, joy and communication, and about giving your imagination a steady outlet.",
  },
  4: {
    title: "The Builder",
    about: "You value order, effort and things that last. Your path is about laying foundations patiently, keeping your word, and learning that structure can leave room for rest and play.",
  },
  5: {
    title: "The Free Spirit",
    about: "Change and variety keep you alive. Your path is about freedom, curiosity and experience, and about finding the kind of discipline that lets your restlessness take you somewhere.",
  },
  6: {
    title: "The Caretaker",
    about: "Responsibility and love of home run deep in you. Your path is about caring for others and creating harmony, while learning that looking after yourself is part of the job.",
  },
  7: {
    title: "The Seeker",
    about: "You are drawn to solitude, study and the questions beneath the surface. Your path is about understanding, trusting your inner life, and sharing what you find without giving up your privacy.",
  },
  8: {
    title: "The Achiever",
    about: "Ambition and a sense of authority come readily to you. Your path is about using influence well, keeping your integrity alongside your aims, and measuring success by more than results.",
  },
  9: {
    title: "The Humanitarian",
    about: "Compassion and a wide view of life mark your nature. Your path is about generosity, letting go of what is finished, and caring for the world without forgetting yourself.",
  },
  11: {
    title: "The Intuitive",
    about: "A master number, this suggests heightened sensitivity and inspiration. Your path is about trusting your intuition, staying grounded, and letting your insight be of quiet use to other people.",
  },
  22: {
    title: "The Master Builder",
    about: "This master number pairs large vision with practical skill. Your path is about turning ideals into something solid and lasting, and about pacing yourself under the weight of big ambitions.",
  },
  33: {
    title: "The Compassionate Teacher",
    about: "Rare among Life Paths, this master number points to deep compassion and a gift for guiding others. Your path is about nurturing through example and giving wholeheartedly without carrying everyone's burdens.",
  },
};
