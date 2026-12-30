import type { StoredChart } from "@/lib/astro/chart";
import type { SampleReading } from "./sample-bake";

/**
 * The sample sky on the signed-out welcome page: Kitty Hawk, North Carolina, at 10:35 in the morning on
 * December 17, 1903 (15:35 UTC), as the first powered flight left the ground. Nobody's chart, and a moment
 * anyone can look up. WRITTEN BY scripts/bake-sample-chart.mts: change that and run it, don't edit this.
 * sample-chart.test.ts fails when the saved reading no longer matches what the library says.
 */
export const SAMPLE_CHART = {
  "v": 1,
  "has_time": true,
  "house_system": "placidus",
  "points": {
    "sun": {
      "lon": 264.535,
      "retro": false
    },
    "moon": {
      "lon": 250.2099,
      "retro": false
    },
    "mercury": {
      "lon": 278.7296,
      "retro": false
    },
    "venus": {
      "lon": 218.8292,
      "retro": false
    },
    "mars": {
      "lon": 304.0866,
      "retro": false
    },
    "jupiter": {
      "lon": 345.7805,
      "retro": false
    },
    "saturn": {
      "lon": 306.5012,
      "retro": false
    },
    "uranus": {
      "lon": 265.7339,
      "retro": false
    },
    "neptune": {
      "lon": 94.8258,
      "retro": true
    },
    "pluto": {
      "lon": 79.6008,
      "retro": true
    },
    "node": {
      "lon": 183.223,
      "retro": false
    },
    "chiron": {
      "lon": 291.2032,
      "retro": false
    },
    "lilith": {
      "lon": 315.5515,
      "retro": false
    }
  },
  "life_path": 6,
  "asc": 319.5408,
  "mc": 245.1034,
  "cusps": [
    319.5408,
    4.3669,
    39.1899,
    65.1034,
    87.2899,
    110.165,
    139.5408,
    184.3669,
    219.1899,
    245.1034,
    267.2899,
    290.165
  ]
} as unknown as StoredChart;

export const SAMPLE_BORN_MS = -2084084700000;

export const SAMPLE_NAME = {
  "name": "The Big-Picture Explorer",
  "line": "Friendly from a slight remove, you step back until the whole landscape fits the frame, doubly in love with open country and happier seeing everything than holding anything."
};

export const SAMPLE_READING: SampleReading = {
  "signs": {
    "sun": "Sagittarius",
    "moon": "Sagittarius",
    "rising": "Aquarius"
  },
  "standouts": [
    {
      "text": "Saturn shapes you more than anything else in your chart. Responsibility comes first with you, and you trust what you have earned slowly. It stands out because it is in the sign where it is most itself and is the planet in charge of your rising sign.",
      "term": "Read Saturn"
    },
    {
      "text": "The tightest link in your chart, exact to the degree, is between your intensity (Pluto) and the way you come across (Rising sign). They flow together without effort, a gift so natural that you may not notice it.",
      "term": "Pluto trine Rising sign"
    },
    {
      "text": "Three of your planets (Sun, Moon and Uranus) sit together in Sagittarius, so that sign's concerns weigh heavily in your life: freedom, travel and the search for meaning.",
      "term": "Stellium in Sagittarius"
    },
    {
      "text": "Your planets sit in two groups that face each other. You see both sides of everything, and weigh before you choose.",
      "term": "Seesaw shape"
    }
  ],
  "points": [
    {
      "key": "sun",
      "title": "Sun in Sagittarius",
      "sub": "who you are at heart",
      "lead": "Your pulse picks up at an airport gate, a trailhead, or the first page of a book that might change your mind. You need to feel that life is going somewhere and means something, and you argue cheerfully about what. You laugh easily, promise generously and say the blunt thing before considering how it lands. Being fenced in, by a schedule or a small-minded rule, makes you restless within days. Your optimism is real, and it sometimes skips the part where details get checked."
    },
    {
      "key": "moon",
      "title": "Moon in Sagittarius",
      "sub": "how you feel safe",
      "lead": "Open space is what settles you. When feelings crowd in, you want a long drive, a hillside, a joke, or a plan to be somewhere else by spring. You recover quickly because you turn pain into a story with a point, sometimes before you have finished hurting. Heavy moods and clinging people make you edge toward the door. Home is wherever your boots are, ideally with a map on the wall and friends dropping by. You need to believe things are getting better to feel safe at all."
    },
    {
      "key": "asc",
      "title": "Rising sign in Aquarius",
      "sub": "how you meet the world",
      "lead": "Friendly and slightly apart, you move through a gathering like a visiting researcher. Something about you is distinctive: the glasses, the haircut, the unexpected opinion delivered in a level voice. You register as bright, original and hard to categorize, pleasant to everyone and close to no one in the first hour. You set about things your own way and dislike being shown the usual method. You are curious about how people work and treat the janitor and the director exactly alike. Warmth is there, at a small remove."
    },
    {
      "key": "mercury",
      "title": "Mercury in Capricorn",
      "sub": "how you think and speak",
      "lead": "You think like someone building a staircase: one sound step, then the next. Before you speak you have checked whether the idea would hold weight, and your sentences come out spare, dry and to the point. You learn what is useful, in order, toward a goal, and have little patience for speculation that goes nowhere. Your first instinct with any plan is to find where it fails. People consult you for that. Your humor, when it surfaces, is so deadpan that half the room misses it."
    },
    {
      "key": "venus",
      "title": "Venus in Scorpio",
      "sub": "how you love and enjoy",
      "lead": "You do not date, you bond. Affection that stays on the surface bores you, and you want to know a lover's fears, history and the thing they have told nobody. You give yourself completely and expect the same, which is thrilling and a great deal to ask. Jealousy visits you. So does a memory for every broken promise. What is dark, strange and a little dangerous attracts you, in people and in art. With money and with secrets you keep your own counsel, and trust comes slowly."
    },
    {
      "key": "mars",
      "title": "Mars in Aquarius",
      "sub": "how you act and want",
      "lead": "Tell you that you must, and you have already decided against it. Ideas and principles are what set you in motion, and you work best for a cause, a team or an experiment nobody has tried. Your methods are your own. You work in unpredictable surges, with stretches of cool indifference between. When angry you go icy and logical, and argue the principle of the thing. Attraction, for you, is curious and friendly and needs air. You hold a position with a stubbornness that surprises people who took you for easygoing."
    },
    {
      "key": "jupiter",
      "title": "Jupiter in Pisces",
      "sub": "where you grow and trust",
      "lead": "Faith in you needs no proof. You sense that something kind sits underneath the visible world, and you meet it in music, in water, in prayer or its secular cousins, in helping a person who has no way to repay you. Rescue has a habit of finding you at the last minute, which strengthens the belief. The flood side is real too: giving until you are empty, believing every sad story, drifting into sleep, screens or wine when a decision is due."
    },
    {
      "key": "saturn",
      "title": "Saturn in Aquarius",
      "sub": "where you build discipline",
      "lead": "The old ache here is standing at the edge of the group, unsure whether you want in. You may have been the odd one in class, or felt like a visitor among your own friends. In defense you made a virtue of distance: few close ties, firm principles, feelings handled like data. The slow task is belonging without disappearing. As you age you often become the person who builds the structure others gather in: the organizer, the fair-minded chair, the keeper of the group's rules."
    },
    {
      "key": "uranus",
      "title": "Uranus in Sagittarius",
      "sub": "where you break the mold",
      "lead": "Those born from about 1981 to 1988 all carry this, a seven-year cohort that grew up as satellite television, cheap flights and home computers shrank the planet. Collectively they treat borders, religions and career paths as less fixed than their parents did. One person's portion of that is a freedom-loving mind that will not accept a belief secondhand. You change philosophies the way others change jobs, learn best by wandering, and feel trapped by any single version of the truth."
    },
    {
      "key": "neptune",
      "title": "Neptune in Cancer",
      "sub": "where you dream and dissolve",
      "lead": "Everyone born in a span of about fourteen years shares this, as did the children of roughly 1901 to 1915, raised on sentimental songs about mother and homeland while millions crossed oceans and left both behind. Their shared dream was the perfect home, and devotion to it later carried many through war. What reaches you from it is a tender, tidal feeling for family and the past. You idealize where you came from, absorb the moods of a household, and grieve places as others grieve people."
    },
    {
      "key": "pluto",
      "title": "Pluto in Gemini",
      "sub": "where you transform deeply",
      "lead": "This is generational, lasting some thirty years, and it marked everyone born from about 1882 to 1914, who watched the telephone, the wireless, the motorcar and the airplane abolish distance while new theories overturned what a mind was thought to be. A generation so marked learns that information is power. It leaves you with a probing intelligence that cannot leave a surface alone. You interrogate, research obsessively, wield words like instruments, and periodically tear down your whole way of thinking to build another."
    },
    {
      "key": "mc",
      "title": "Midheaven in Sagittarius",
      "sub": "your public role and calling",
      "lead": "Opinions and optimism are what the world knows you for. Work that suits you lets you teach, publish, advise, travel or argue for something you believe: a classroom, a courtroom, a pulpit, a guidebook, a far-flung office. People see you publicly as a person with a philosophy, inspiring on good days and preachy on tired ones. You need your work to mean something and to leave the horizon open. A role with no room to grow, or no larger purpose behind it, loses you quickly."
    },
    {
      "key": "node",
      "title": "North Node in Libra",
      "sub": "the direction you grow in",
      "lead": "Partnership is where you are headed. The stretch is to pause before acting and ask what the other person needs, to negotiate, to share credit, to stay in the conversation when you would rather win it. Cooperation turns out to be a strength, and being met by another person turns out to be better than being first."
    },
    {
      "key": "chiron",
      "title": "Chiron in Capricorn",
      "sub": "a tender spot turned insight",
      "lead": "Achievement is the sore point. However much you accomplish, it rarely feels like enough, and recognition slides off as though meant for someone more deserving. A parent's approval may have been tied to results, or simply out of reach. You carry heavy responsibility well and suspect, privately, that you are falling behind."
    },
    {
      "key": "lilith",
      "title": "Lilith in Aquarius",
      "sub": "where you refuse to be tamed",
      "lead": "Strangeness marked you out. Weird, aloof, contrary, impossible to categorize: the group pushed you to its margin and then blamed you for standing there. The untamed part of you refuses to conform in order to be loved and would sooner be exiled than edited. Its return comes when you treat your oddness as a signal worth broadcasting, never as a fault."
    },
    {
      "key": "fortune",
      "title": "Part of Fortune in Aquarius",
      "sub": "where things feel natural",
      "lead": "Ease comes to you in quiet places. Solitude, retreat, work behind the scenes and time away from the crowd are where your body settles and events take a kinder turn. What you do privately, without an audience, has a way of working out."
    }
  ]
};
