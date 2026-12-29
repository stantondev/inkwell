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
    about: "The North Node points to qualities that feel unfamiliar at first and rewarding to develop.",
  },
  chiron: {
    name: "Chiron",
    short: "a tender spot turned insight",
    about: "Chiron marks a lasting sensitivity that, once understood, becomes a source of insight and empathy.",
  },
  lilith: {
    name: "Lilith",
    short: "where you refuse to be tamed",
    about: "Lilith, the Black Moon, shows a raw and independent part of you that refuses to be shaped by other people's expectations.",
  },
  asc: {
    name: "Rising sign",
    short: "how you meet the world",
    about: "The Rising sign, or Ascendant, is your outward manner and the first impression you make.",
  },
  mc: {
    name: "Midheaven",
    short: "your public role and calling",
    about: "The Midheaven is the top of the chart, describing your aspirations and the role you grow toward in public.",
  },
  fortune: {
    name: "Part of Fortune",
    short: "where things feel natural",
    about: "The Part of Fortune is a calculated point showing where you tend to feel most in step with yourself.",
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

/** Planet in sign. */
export const PLANET_IN_SIGN: Record<Planet, Record<Sign, string>> = {
  sun: {
    aries:
      "You come alive at the start of things. There is a directness in you that prefers a clear yes or no to a long maybe, and you tend to find out what you think by acting on it. Patience is learned rather than given, but your courage is the real thing, and it shows most when something needs a first move.",
    taurus:
      "Steadiness is close to the center of who you are. You build slowly, trust what you can touch and taste, and tend to stay loyal to people, places and routines long after others have moved on. Being rushed brings out your stubborn side, while being given time brings out your warmth and your considerable staying power.",
    gemini:
      "Your mind is the liveliest room in the house. You collect ideas, phrases and odd facts, and you often understand something best by talking or writing your way through it. Variety feeds you, and a single fixed version of yourself can feel like a coat that is a size too small.",
    cancer:
      "At your core is a strong instinct to protect and to belong. You remember how things felt, sometimes for years, and you read the mood of a room before anyone has spoken. The shell is real, and so is the tenderness under it, which you offer most freely where you feel safe.",
    leo:
      "Something in you wants to be seen doing what you love. You give generously, of attention, praise and effort, and you tend to treat life as something worth making an occasion of. Pride can be a sore point, yet your warmth is sincere, and people often feel more like themselves around you.",
    virgo:
      "You notice what others walk past. A typo, a loose hinge, a friend who has gone quiet: your attention goes to what could be better, and you feel most like yourself when you are being useful. The same eye turns inward easily, so kindness toward your own rough drafts is a skill worth practicing.",
    libra:
      "You think in pairs. Fairness, proportion and the other person's side of the story matter to you, and you are often the one who can see what both people meant. Deciding can take a while because you weigh things honestly. Beauty and good manners are not decoration to you. They are how respect looks.",
    scorpio:
      "Very little about you is casual. You want the real story, the thing under the thing, and you can stay with subjects that make other people change the topic. Trust comes slowly and then goes deep. You keep a private interior, and the people allowed in tend to know they have been chosen.",
    sagittarius:
      "Your nature leans toward the horizon. You are happiest with room to roam, whether across a map or through a big idea, and you tend to say what you believe plainly. Optimism comes easily, and so does restlessness. Meaning matters more to you than comfort, and a good question can keep you going for years.",
    capricorn:
      "There is a long view built into you. You take responsibility seriously, often from an early age, and you tend to measure yourself by what you have actually built. Dry humor lives alongside the discipline. You may warm up slowly, but your word holds, and you often grow lighter as you grow older.",
    aquarius:
      "You stand a half step outside the group, even the groups you love. From there you see patterns, ask why things are done the way they are, and hold to your own conclusions with surprising firmness. Friendship and principle matter deeply to you. So does the freedom to be a little strange.",
    pisces:
      "The edges between you and the world are thin. You absorb moods, music and other people's stories, and imagination is less a hobby for you than a place you live part of the time. Compassion comes naturally. So does the need to slip away alone, which is how you find your own shape again.",
  },
  moon: {
    aries:
      "Your feelings arrive fast and at full volume. You would rather have something out in the open than let it simmer, and once it is said you usually move on quickly. Comfort, for you, often looks like motion: a walk, a project, a problem you can do something about right now.",
    taurus:
      "You feel safest when life is steady and your senses are fed. A familiar meal, a soft blanket, the same chair by the same window can settle you more than any pep talk. Your moods change slowly, which makes you a calming presence, and also someone who needs real time to adjust to change.",
    gemini:
      "Talking is how you digest a feeling. Your inner weather shifts quickly, and you often need to name a mood, joke about it or write it down before you know what it is. Boredom unsettles you more than most troubles do. Good conversation is a form of comfort you rarely turn down.",
    cancer:
      "The Moon is at home here, and your emotional life runs deep and tidal. You hold on to memories, keepsakes and people, and you tend to care for others the way you wish to be cared for. Home, however you define it, is the place where you finally exhale.",
    leo:
      "Your heart wants to be noticed and enjoyed. You feel most secure when you are appreciated out loud, and you return that warmth with loyalty and a real talent for making people feel special. Being ignored stings more than being disagreed with. Play, in almost any form, restores you.",
    virgo:
      "You soothe yourself by putting things in order. When feelings get loud, you tidy a drawer, make a list or fix the small problem in front of you, and it genuinely helps. Care, for you, is practical. You show love in details remembered, and you may need reminding that you deserve the same attention.",
    libra:
      "Harmony is an emotional need for you, not just a preference. Tension in a room reaches you quickly, and you often smooth things over before deciding how you feel yourself. You are at your easiest in good company and pleasant surroundings. Learning to stay with an awkward feeling is part of your growing.",
    scorpio:
      "You feel everything at depth and show only part of it. Loyalty, for you, is close to absolute, and so is your memory for who was there when it mattered. One honest, difficult conversation means more to you than a hundred polite ones. Privacy is how you keep your intensity safe.",
    sagittarius:
      "Your spirits need room. You recover from low moods by getting outside, getting perspective or finding the funny side, and you resist being fenced in by other people's expectations. Hope is a reflex in you. When something hurts, you tend to look for what it means, and that search is itself a comfort.",
    capricorn:
      "You tend to hold your feelings with a firm hand. Being capable is how you feel safe, so you may get on with things first and feel them later, in private. There is deep loyalty and a dry tenderness under the composure. Letting yourself be looked after is a quiet act of trust for you.",
    aquarius:
      "Stepping back is often how you come to understand what you feel. A little distance, a wider frame, a talk with a friend who gets it: these steady you more than being fussed over. You need space inside closeness. Your care is real, and it tends to show up as acceptance without conditions.",
    pisces:
      "Your emotional world is porous and enormous. You pick up what others feel almost without trying, and you may need solitude, music or water nearby to rinse the day off. Kindness is your first instinct. So is drifting, and a little daydreaming is real rest for you.",
  },
  mercury: {
    aries:
      "Your thoughts come quickly and you tend to say them as they arrive. You argue to find out what is true, not to wound, and you lose interest once a debate turns into paperwork.",
    taurus:
      "You think at a walking pace and arrive at conclusions that hold. Once your mind is made up it rarely changes without good evidence, and your plain, sensible way of speaking tends to calm a discussion down.",
    gemini:
      "Mercury is at home here, and your mind moves like a quick conversation. Curiosity pulls you across many subjects, and you have a knack for finding the right word, the link between two ideas, or the question nobody asked.",
    cancer:
      "Memory and feeling shape how you think. You recall the tone of a conversation as clearly as its words, and you speak most freely with people you trust, often through stories from your own life.",
    leo:
      "You speak with warmth and a sense of story. Ideas matter more to you when you can put your heart behind them, and you hold your opinions with pride, which makes you persuasive and occasionally hard to talk out of something.",
    virgo:
      "Precision comes naturally to your mind. You sort, edit and troubleshoot almost automatically, and you explain things clearly because you have already taken them apart to see how they work.",
    libra:
      "Before you answer, you tend to consider how it will land. You think best in dialogue, weigh both sides with care, and have a gift for phrasing hard things so that people can actually hear them.",
    scorpio:
      "Your mind goes looking for what is not being said. You research like a detective, keep confidences well, and prefer one conversation that gets somewhere to a great deal of small talk.",
    sagittarius:
      "Big pictures interest you more than fine print. You think in themes and possibilities, speak frankly, and learn fastest when a subject connects to something you believe in or a place you would like to go.",
    capricorn:
      "You think in structures and plans. Your words are measured, your humor is dry, and you tend to trust an idea only after asking how it would actually work in practice.",
    aquarius:
      "Ideas are where you feel most free. You think in systems, enjoy an unusual angle, and can hold to your own reasoning even when the whole room sees it differently.",
    pisces:
      "Your mind works in images and impressions more than in straight lines. You understand people by feel, pick up meaning between the words, and often express yourself best through metaphor, music or story.",
  },
  venus: {
    aries:
      "You love with enthusiasm and little pretense. The spark and the honest declaration appeal to you, and you tend to show affection by doing something bold on someone's behalf.",
    taurus:
      "Venus is at home here, and affection for you is something felt through the senses. You love steadily, enjoy good food, texture and unhurried time, and show devotion by being reliably, physically present.",
    gemini:
      "Wit is the way to your heart. You are drawn to people who can surprise you in conversation, and you keep affection fresh with curiosity, playfulness and a steady stream of things to share.",
    cancer:
      "You love by taking care. Remembered favorites, a cooked meal, a safe place to land: your affection is protective, and you open up fully only where you feel you are truly wanted.",
    leo:
      "Affection, for you, should be generous and visible. You love to celebrate the people you care about, enjoy a touch of romance and ceremony, and feel most loved when someone is openly proud of you.",
    virgo:
      "Your love shows up in the details. You notice what someone needs before they ask, express care through small acts of help, and tend to be modest about how deeply you feel.",
    libra:
      "Venus is at home here, and you have a fine sense for grace between people. Partnership matters to you, as do courtesy and beauty, and you bring ease and consideration into the lives of those you love.",
    scorpio:
      "You do not love lightly. You want closeness that is honest all the way down, you are fiercely loyal once committed, and you tend to value depth of feeling over ease.",
    sagittarius:
      "People who widen your world are the ones you are drawn to. Laughter, honesty and shared adventures are how you show affection, and it grows best for you where there is plenty of room to breathe.",
    capricorn:
      "Affection is something you take seriously. You show love through commitment, time and practical support, and you tend to warm slowly, revealing a loyal and quietly romantic side to those who stay.",
    aquarius:
      "Friendship is the ground your affection grows from. You are drawn to originality, need a good measure of independence, and love people best by letting them be exactly who they are.",
    pisces:
      "Your heart is tender and imaginative. You love with compassion, look for the best in people, and are moved by small gestures, music and moments that feel a little enchanted.",
  },
  mars: {
    aries:
      "Mars is at home here, and your energy is quick and direct. You like a challenge you can meet head on, tend to act before the plan is finished, and get over anger about as fast as it arrives.",
    taurus:
      "Your drive is slow to start and very hard to stop. You work at a steady pace toward things that last, and it takes a lot to make you angry, though once you are, you do not budge easily.",
    gemini:
      "Your energy runs through your mind and your hands. You like to have several things going at once, fight with words rather than force, and do your best work when you can switch tasks and stay interested.",
    cancer:
      "You act on instinct and feeling. Your strength comes out most clearly when someone you love needs defending, and you tend to approach conflict sideways, protecting yourself before you push forward.",
    leo:
      "Whatever you do, you put your whole heart into it. Your drive is creative and proud, you work hardest when the work feels like an expression of who you are, and you prefer an open disagreement to a hidden one.",
    virgo:
      "Your energy goes into doing things properly. You are a careful, tireless worker who improves whatever you touch, and irritation tends to show up as criticism or a sudden urge to reorganize.",
    libra:
      "You would rather persuade than push. Unfairness is what moves you to act, you work best alongside someone else, and you look for the move that keeps both the peace and your principles.",
    scorpio:
      "Your will is quiet and formidable. You pursue what you want with patience and total focus, rarely show your hand early, and have reserves of stamina that surprise people.",
    sagittarius:
      "Enthusiasm and a sense of purpose are what drive you. You like a big goal, plenty of movement and room to improvise, and you argue for what you believe with real heat and good humor.",
    capricorn:
      "Your energy is disciplined and aimed at the long term. You like a clear goal and a hard climb, pace yourself well, and tend to channel frustration into getting something done.",
    aquarius:
      "You act on principle more than impulse. Your drive wakes up for causes, experiments and group efforts, and you resist, firmly and coolly, anyone telling you how things must be done.",
    pisces:
      "Your energy moves in tides rather than straight lines. Compassion or inspiration is what moves you to act, you prefer to flow around an obstacle than fight it, and you often do your strongest work in creative or quiet ways.",
  },
  jupiter: {
    aries:
      "You grow by taking the first step. Confidence builds in you through action, and your faith in fresh starts tends to encourage other people to begin as well.",
    taurus:
      "Your sense of abundance is rooted in simple, tangible good things. You grow through patience and steady effort, and you have a generous appreciation for comfort, nature and work done well.",
    gemini:
      "Curiosity is where life opens up for you. You grow by learning a little about a great deal, asking questions, and passing along whatever you find.",
    cancer:
      "You grow by caring and being cared for. Generosity in you tends to take the form of hospitality, emotional warmth and a wide definition of who counts as family.",
    leo:
      "Your generosity is large and wholehearted. You grow through creative risk and through encouraging others, and you have a gift for making an ordinary moment feel like a celebration.",
    virgo:
      "Meaning, for you, is found in useful work and small improvements. Growth comes through skill, service and attention to detail, and you tend to be generous with practical help.",
    libra:
      "You grow through other people. Fairness, cooperation and good conversation widen your world, and you are often at your most hopeful when you are bringing two sides together.",
    scorpio:
      "Your faith is in what lies beneath the surface. You grow by looking honestly at difficult things, and you bring unusual depth and resilience to whatever you commit to exploring.",
    sagittarius:
      "Jupiter is at home here, and your optimism has real reach. You grow through travel, study and big questions, and you tend to trust that life is larger than it looks on a bad day.",
    capricorn:
      "You grow by building something solid. Your optimism is the practical kind, earned through effort, and you tend to find meaning in responsibility carried well over time.",
    aquarius:
      "Your sense of possibility is tied to ideas and to people as a whole. You grow through friendship, open-minded thinking and a belief that things can be arranged more fairly.",
    pisces:
      "Compassion is the source of your generosity. You grow through imagination, quiet faith and kindness with no audience, and you tend to believe in people when they have stopped believing in themselves.",
  },
  saturn: {
    aries:
      "You learn, over time, how to act on your own authority. Initiative may feel weighty at first, and the confidence you build by starting things anyway is durable.",
    taurus:
      "Security is something you take seriously and build slowly. You learn patience with what you have, and your sense of worth grows firmer as you prove you can rely on yourself.",
    gemini:
      "You hold yourself to a high standard in how you think and speak. Learning may feel like serious business, and with time you become someone whose words are careful, clear and trusted.",
    cancer:
      "Feelings may be something you learned to handle carefully. Your long lesson is letting yourself need people, and the emotional steadiness you build becomes shelter for others too.",
    leo:
      "Being seen can feel like a test for you. You learn to create and to shine without waiting for permission, and the self-respect you earn this way does not depend on applause.",
    virgo:
      "You ask a great deal of yourself in work and in detail. Your lesson is telling the difference between care and perfectionism, and your craftsmanship deepens as you find it.",
    libra:
      "Saturn is strong here, and you take fairness and commitment seriously. You learn what real partnership asks of you, and you tend to become a thoughtful, even-handed judge of situations.",
    scorpio:
      "Trust and control are matters you approach with caution. Your lesson is facing what you fear rather than managing it, and the inner strength you gain from that is hard to shake.",
    sagittarius:
      "Belief is something you have to work out for yourself. You test big ideas against experience, and over time you build a philosophy that is honest because it has been questioned.",
    capricorn:
      "Saturn is at home here, giving you a natural respect for structure and effort. You learn that achievement and self-worth are different things, and your discipline serves you best when it has some mercy in it.",
    aquarius:
      "Saturn is at home here too, and you think seriously about where you belong. You learn to stand by your own ideas while still being part of something larger than yourself.",
    pisces:
      "Boundaries are your long study. You learn to give shape to compassion and imagination, so that your sensitivity becomes something you can rely on instead of something that floods you.",
  },
  uranus: {
    aries:
      "Shared by everyone born within about seven years of you, this placement describes a generation more than one person: restless to start over and to do it their own way.",
    taurus:
      "Everyone born within several years of you has this placement, so it describes a generation's mood more than yours alone: one that rethinks land, food, possessions and what security means.",
    gemini:
      "This belongs to your whole generation, everyone born within about seven years. Its mood is quick and inventive, changing how people learn, talk and pass ideas around.",
    cancer:
      "You share this with everyone born within several years of you. It describes a generation that questions inherited ideas of home and family and looks for new ways to belong.",
    leo:
      "A placement shared by everyone born within about seven years, so more a generation's mood than a personal trait: bold self-expression and impatience with being told how to shine.",
    virgo:
      "Everyone born within several years of you carries this. As a generation it shows up as a drive to overhaul how work, routines and everyday systems are done.",
    libra:
      "This is a generational placement, shared with everyone born within about seven years. Its mood is one of rewriting the rules of partnership and what fairness between people looks like.",
    scorpio:
      "Shared with everyone born within several years of you, this describes a generation willing to break taboos and to look directly at subjects once kept hidden.",
    sagittarius:
      "Your whole generation, everyone born within about seven years, has this placement. Together it shows as a hunger for freedom of belief and a wide, borderless view of the world.",
    capricorn:
      "This is common to everyone born within several years of you, so it speaks of a generation: one that questions old institutions and experiments with how authority is built.",
    aquarius:
      "Uranus is at home here, and everyone born within about seven years shares it. It marks a generation at ease with technology, networks and unconventional ideas of community.",
    pisces:
      "Everyone born within several years of you shares this placement. Its generational mood is a loosening of old certainties and a fresh, experimental approach to imagination and faith.",
  },
  neptune: {
    aries:
      "Neptune spends about fourteen years in each sign, so you share this with a whole generation. Its dream is of new beginnings and of courage as an ideal.",
    taurus:
      "Shared by everyone born within roughly fourteen years of you, this describes a generation that idealizes the natural world, simple pleasures and a gentler relationship with material things.",
    gemini:
      "This placement belongs to a generation, everyone born within about fourteen years. Its mood is a fascination with words, ideas and the blurry line between information and imagination.",
    cancer:
      "Everyone born within roughly fourteen years of you has this. As a generation it carries a longing for home, roots and an idealized sense of family.",
    leo:
      "A generational placement, shared across about fourteen years of births. It describes a collective romance with glamour, creativity and the dream of a life lived grandly.",
    virgo:
      "You share this with everyone born within about fourteen years. It speaks of a generation that idealizes service and usefulness and looks for meaning in everyday work.",
    libra:
      "This is shared by everyone born within roughly fourteen years of you, so it is a generation's mood: a dream of peace, equality and ideal love.",
    scorpio:
      "Everyone born within about fourteen years of you carries this placement. Together it shows as a pull toward mystery, depth and honest talk about what was once unspoken.",
    sagittarius:
      "A whole generation, born across about fourteen years, shares this. Its mood is a search for meaning that crosses borders and borrows freely from many traditions.",
    capricorn:
      "Shared with everyone born within roughly fourteen years of you, this describes a generation that both idealizes and sees through structures, ambition and tradition.",
    aquarius:
      "This placement is common to everyone born within about fourteen years. It describes a generation that dreams in networks and imagines community without the old boundaries.",
    pisces:
      "Neptune is at home here, and everyone born within about fourteen years shares it. As a generation it shows as heightened sensitivity, compassion and a longing for something beyond the everyday.",
  },
  pluto: {
    aries:
      "Pluto moves so slowly that everyone born across many years shares this. It marks a generation with a fierce instinct to break ground and remake identity from scratch.",
    taurus:
      "Shared by everyone born across a long span of years, this describes a generation shaped by deep questions about resources, endurance and what is truly worth keeping.",
    gemini:
      "This is a generational placement, common to everyone born over many years. Its mood is a thorough transformation in how people think, communicate and move information.",
    cancer:
      "Everyone born within many years of you has this placement, so it describes a generation: one for whom home, family and safety were matters of real intensity.",
    leo:
      "You share this with everyone born across roughly two decades. It speaks of a generation with a powerful drive toward self-expression and individual significance.",
    virgo:
      "A placement shared by everyone born within about fifteen years of you. As a generation it shows as an urge to reform work, craft and the systems of daily life.",
    libra:
      "Everyone born within about a dozen years of you carries this. It describes a generation that reexamined partnership, fairness and the agreements people make with one another.",
    scorpio:
      "Pluto is at home here, and everyone born within about a dozen years shares it. The generational mood is unflinching: comfortable with intensity and drawn to what is hidden.",
    sagittarius:
      "This is shared with everyone born within about a dozen years of you. It marks a generation that questions belief itself and is reshaping ideas of truth and freedom.",
    capricorn:
      "Everyone born within roughly fifteen years of you has this placement. It describes a generation growing up while old structures and institutions are taken apart and rebuilt.",
    aquarius:
      "A generational placement, shared by everyone born across about two decades. Its mood is a deep reworking of community, technology and what people owe one another.",
    pisces:
      "Shared with everyone born across a long span of years, this speaks of a generation rather than one person: a slow transformation of imagination, compassion and shared belief.",
  },
};

/** Rising sign: first impressions and how you meet the world. */
export const RISING_IN_SIGN: Record<Sign, string> = {
  aries:
    "People meet your energy before anything else. You come across as direct, quick and ready to go, and you tend to walk into new situations as if the door were already open. First impressions of you are rarely vague. A slower, softer side often waits behind the brisk entrance.",
  taurus:
    "You give an impression of calm. There is something unhurried and solid in how you carry yourself, and people often feel steadier in your company before they know why. You meet the world through your senses and at your own pace, and you do not like to be pushed.",
  gemini:
    "Curious and quick on your feet, you tend to meet the world with a question. People notice your alertness, your expressive hands or voice, and your ability to talk with almost anyone. You adapt fast to new company, which can make you hard to pin down on first meeting.",
  cancer:
    "Your first instinct in a new setting is to sense whether it is safe. Others see someone gentle, a little reserved and quietly attentive, and they often find themselves confiding in you. You approach life sideways rather than head on, and your warmth unfolds as trust grows.",
  leo:
    "There is a natural presence about you. You tend to enter a room with warmth and a certain sparkle, and people notice even when you are not trying. You meet the world with generosity and a sense of occasion, and you like to be received with the same good heart you offer.",
  virgo:
    "At first meeting you seem composed, observant and a little reserved. You take in the details of a place or person before you commit yourself, and you often make yourself useful as a way of settling in. People read you as capable and modest, and they are usually right.",
  libra:
    "You meet the world with courtesy. People tend to find you agreeable, well put together and easy to talk to, because you instinctively make room for them. You look for balance in new situations and prefer to enter them alongside someone. Your own firm opinions appear a little later.",
  scorpio:
    "People sense your intensity before you say much. You tend to watch first, reveal little and take the measure of a room with a steady gaze. This can make you seem guarded or magnetic, often both. You approach life as something to be looked into rather than skimmed.",
  sagittarius:
    "Open and friendly, you tend to greet new experiences as adventures. People notice your easy humor, your frankness and a certain restlessness, as if part of you is already looking past the next hill. You meet the world with trust, and you like plenty of room to move.",
  capricorn:
    "You come across as composed and capable, often older than your years when young. In new situations you hold back, assess, and then take things on with quiet seriousness. People tend to trust you with responsibility quickly. The humor and warmth under the reserve are a pleasant discovery for those who stay.",
  aquarius:
    "Something about you reads as a little different, in a good way. You come across as friendly yet detached, interested in everyone and attached to no one too quickly. You meet the world as an observer with your own ideas, and you tend to resist being put in a category.",
  pisces:
    "Your presence is soft and hard to define. People may see in you whatever they are looking for, because you take on the mood of your surroundings so readily. You meet the world with sympathy and imagination, and you often need a moment alone to remember which feelings are yours.",
};

/** Midheaven: the kind of work or public role that feels like yours. */
export const MIDHEAVEN_IN_SIGN: Record<Sign, string> = {
  aries:
    "Work that lets you start things feels like yours. You are drawn to roles with independence and a bit of challenge, and you would rather lead a small effort than follow a large one.",
  taurus:
    "You are drawn to work that produces something lasting and real. A public role built on patience, reliability and good taste suits you, and you prefer steady progress to sudden leaps.",
  gemini:
    "A role with variety, words and ideas feels right to you. In public you are at your best when explaining, connecting or learning, and you may wear more than one hat.",
  cancer:
    "Work that looks after people or places tends to feel like your own. In public you come across as caring and protective, and you do best where the atmosphere feels a little like family.",
  leo:
    "You are drawn to roles where you can put your own stamp on things. Being recognized for creative or wholehearted work matters to you, and you tend to carry responsibility with warmth.",
  virgo:
    "Work that asks for skill and care feels like yours. You tend to be known for competence and helpfulness, and you find a quiet pride in doing a job precisely.",
  libra:
    "A public role involving people, fairness or beauty suits you. You tend to be known for tact and good judgment, and you often do your best work in partnership.",
  scorpio:
    "You are drawn to work with depth and real stakes. Roles that involve research, trust or transformation feel like yours, and you prefer influence that works quietly to attention for its own sake.",
  sagittarius:
    "Work that widens horizons, yours or other people's, tends to feel right. You are drawn to roles involving teaching, travel, ideas or belief, and you need a sense of purpose in what you do.",
  capricorn:
    "You take your public role seriously and build it patiently. Work with structure, responsibility and room to master something suits you, and you tend to be known for dependability.",
  aquarius:
    "A role that lets you think differently feels like your own. You are drawn to work that serves a group or an idea, and you prefer freedom and originality to a conventional ladder.",
  pisces:
    "Work with imagination or compassion in it tends to feel like yours. Your sense of calling may be fluid and hard to name, and you do best where intuition is welcome.",
};

/** North Node: what growing looks like. */
export const NODE_IN_SIGN: Record<Sign, string> = {
  aries:
    "Growing, for you, looks like choosing for yourself. You are learning to act on your own wishes without first checking that everyone else is comfortable.",
  taurus:
    "Your growth lies in simplicity and steadiness. You are learning to trust calm, your own resources and the slow pleasure of building something.",
  gemini:
    "Growth looks like curiosity over certainty. You are learning to ask, listen and enjoy the nearby and the everyday instead of always reaching for the grand answer.",
  cancer:
    "You grow by letting yourself feel and be cared for. The pull is away from constant achievement and toward home, tenderness and emotional honesty.",
  leo:
    "Growing means stepping into the light. You are learning to create, to take up space and to let your own heart lead instead of blending into the group.",
  virgo:
    "Your growth is in the practical and the particular. You are learning to bring drifting ideals down to earth through daily habits, skill and useful work.",
  libra:
    "Growth, for you, looks like partnership. You are learning to listen, to share decisions and to find that cooperation does not cost you your independence.",
  scorpio:
    "You grow by going deeper. The pull is away from comfort and toward real intimacy, honest change and letting go of what you have outgrown.",
  sagittarius:
    "Growing looks like trusting the bigger picture. You are learning to follow your own sense of meaning instead of collecting ever more facts and opinions.",
  capricorn:
    "Your growth lies in standing on your own feet. You are learning to take responsibility, set your own goals and become someone others can lean on.",
  aquarius:
    "You grow by widening the circle. The pull is away from needing the spotlight and toward friendship, shared causes and seeing yourself as one among many.",
  pisces:
    "Growth, for you, looks like letting go a little. You are learning to trust intuition, accept imperfection and rest in what cannot be organized.",
};

/** Chiron: a tender spot that becomes something you understand well. */
export const CHIRON_IN_SIGN: Record<Sign, string> = {
  aries:
    "The tender spot is around your right to exist and assert yourself. Having doubted it, you come to understand courage and self-worth unusually well.",
  taurus:
    "A sensitivity around worth and security runs through you. Over time you come to understand, better than most, what makes a person feel they have enough.",
  gemini:
    "You may carry a soreness about being heard or understood. It tends to make you an especially careful listener and a thoughtful user of words.",
  cancer:
    "The tender place is belonging and being nurtured. Knowing that ache gives you a real understanding of how to make others feel at home.",
  leo:
    "There is a sensitivity around being seen and celebrated. Having felt it, you become good at noticing other people's gifts and encouraging them to show.",
  virgo:
    "Your sore spot is the feeling of never being quite good enough. Working with it gives you deep insight into perfectionism and a gentle way of helping.",
  libra:
    "A tenderness around relationships and fairness stays with you. From it you gain a fine understanding of how people balance their own needs with another's.",
  scorpio:
    "The sensitive place involves trust, loss and power. Having looked at these closely, you are able to stay present with others through their hardest moments.",
  sagittarius:
    "You may carry an ache around meaning or belief. Questioning it honestly makes you a wise companion to anyone searching for their own truth.",
  capricorn:
    "The tender spot is around achievement and recognition. Feeling it teaches you a great deal about self-respect that does not depend on success.",
  aquarius:
    "A sense of being the outsider may run deep in you. That experience becomes real understanding of difference and a talent for making others feel included.",
  pisces:
    "Your sensitivity is to the suffering of the world itself. In learning to hold that without being swamped, you come to understand compassion from the inside.",
};

/** Lilith: where you refuse to be told what to be. */
export const LILITH_IN_SIGN: Record<Sign, string> = {
  aries:
    "You refuse to be told to tone yourself down. Your anger, your wants and your independence are yours, and you see no reason to apologize for them.",
  taurus:
    "Nobody gets to tell you what you should want or what your pleasures should look like. You keep your appetites and your pace your own.",
  gemini:
    "You refuse to be told what you may say or think. Your curiosity goes where it likes, and you resist anyone who tries to edit your voice.",
  cancer:
    "Every script about how a caring person, or a family, is supposed to look meets resistance in you. Your tenderness is real, and it is given on your own terms.",
  leo:
    "Being told not to shine is where you push back. You claim your right to be seen and admired without shrinking to make others comfortable.",
  virgo:
    "You refuse the demand to be pure, tidy or endlessly useful. Your standards are your own, and so is your right to be imperfect.",
  libra:
    "Where others expect you to be agreeable, you draw a line. You insist on relationships between equals and decline to be pleasant at your own expense.",
  scorpio:
    "You refuse to be shamed for your depth or your desires. What is intense in you stays intense, and you do not hand control of it to anyone.",
  sagittarius:
    "Nobody tells you what to believe or where you may go. You guard your freedom of mind fiercely and distrust any creed that asks for obedience.",
  capricorn:
    "You resist being told what success should mean or how ambitious you are allowed to be. Authority over your own life is something you keep for yourself.",
  aquarius:
    "Fitting the group's idea of you is something you refuse, even when the group is a rebellious one. Your individuality is not up for a vote.",
  pisces:
    "Where others want you to be endlessly giving and vague, you push back. Your inner life, your dreams and your spirituality answer to no one.",
};

/** The twelve houses, index 0 = first house. */
export const HOUSE_WORDS: { name: string; area: string; about: string }[] = [
  {
    name: "First house",
    area: "self and first impressions",
    about: "How you show up, your manner and appearance, and the way you begin things.",
  },
  {
    name: "Second house",
    area: "resources and self-worth",
    about: "What you value, what you own and earn, and what makes you feel secure.",
  },
  {
    name: "Third house",
    area: "thinking, talking and nearby life",
    about: "Everyday communication and learning, along with siblings, neighbors and short journeys.",
  },
  {
    name: "Fourth house",
    area: "home, roots and private life",
    about: "Where you come from, your family and foundations, and the place you retreat to.",
  },
  {
    name: "Fifth house",
    area: "play, creativity and romance",
    about: "What you do for the joy of it, including making things, falling in love and time with children.",
  },
  {
    name: "Sixth house",
    area: "daily work and routines",
    about: "The rhythm of ordinary days, your habits, your craft and the ways you are of service.",
  },
  {
    name: "Seventh house",
    area: "partnership and close others",
    about: "One-to-one relationships of every kind, and the qualities you look for in other people.",
  },
  {
    name: "Eighth house",
    area: "intimacy, change and shared resources",
    about: "What you share deeply with others, and how you meet endings, trust and renewal.",
  },
  {
    name: "Ninth house",
    area: "travel, study and belief",
    about: "Your search for meaning through learning, distant places and a philosophy of life.",
  },
  {
    name: "Tenth house",
    area: "calling and public life",
    about: "Your vocation and reputation, and what you hope to be known for.",
  },
  {
    name: "Eleventh house",
    area: "friends, groups and hopes",
    about: "The communities you belong to, your friendships and the future you hope for.",
  },
  {
    name: "Twelfth house",
    area: "solitude, rest and the unseen",
    about: "Your inner and private world, including dreams, retreat and whatever you keep out of view.",
  },
];

/** Planet in house. PLANET_IN_HOUSE.moon[3] is the Moon in the fourth house. */
export const PLANET_IN_HOUSE: Record<Planet, string[]> = {
  sun: [
    "Your sense of self is out in the open, and you tend to make a clear, memorable impression simply by being present.",
    "You find your footing through what you build and value, and self-respect is closely tied to standing on your own resources.",
    "Your identity lives in ideas and conversation, and you feel most yourself when learning, writing or swapping news with people nearby.",
    "Home and roots sit at the center of your life, and you tend to shine most fully in private, among your own people.",
    "Creativity and play are central to you, and you come alive when you are making something or simply enjoying yourself wholeheartedly.",
    "You find purpose in daily work done well, and your sense of self grows through useful routines and steady improvement.",
    "Other people bring you into focus, and you tend to discover who you are through partnership and one-to-one exchange.",
    "You are drawn toward the deep end of life, and your identity is shaped by honesty, change and what you share with others.",
    "Your spirit needs a wide horizon, and you feel most yourself when exploring ideas, cultures or questions of meaning.",
    "A sense of vocation matters to you, and you tend to define yourself partly through what you contribute in public.",
    "Friends and shared ideals light you up, and you often find your purpose as part of a group working toward something.",
    "Much of your light shines inwardly, and you need solitude and reflection to know who you are apart from the crowd.",
  ],
  moon: [
    "Your feelings show on your face, and people tend to sense your mood and your caring nature right away.",
    "Emotional security for you is linked to material steadiness, and familiar belongings can carry a great deal of comfort.",
    "You process feelings by talking and writing, and your mood is easily colored by the conversations of the day.",
    "Home is your emotional anchor, and you have a deep need for a private place that feels entirely your own.",
    "Play, romance and creative expression nourish you, and your emotions often come out through the things you make.",
    "Routine steadies you, and you tend to show care through small daily acts of help and practical attention.",
    "You feel most at home in close partnership, and you are highly attuned to the moods of the people beside you.",
    "Your emotional life runs deep and private, and you bond most strongly through trust and shared vulnerability.",
    "New places and big ideas feed your heart, and you may feel most at home when you are learning or far away.",
    "Your caring side is visible in your public life, and you may feel emotionally invested in your work and reputation.",
    "Friendship is emotional sustenance for you, and you feel secure when you belong to a circle of like-minded people.",
    "You keep many feelings to yourself, and quiet time alone is how you sort out which emotions are truly your own.",
  ],
  mercury: [
    "You lead with your mind, and people quickly notice your curiosity, quick speech and readiness to ask questions.",
    "Your thinking is practical, and you have a good head for weighing value, planning ahead and putting ideas to use.",
    "Mercury is comfortable here, giving you a busy, curious mind that thrives on reading, talking and everyday exchange.",
    "Your thoughts often turn to home, family and the past, and you may do your best thinking in private.",
    "You think playfully, and your mind enjoys games, stories, wit and any chance to express ideas creatively.",
    "Your mind is suited to detail, and you tend to analyze, organize and refine the tasks of daily life.",
    "You think best in dialogue, and you are drawn to partners and friends who make good, lively conversation.",
    "Your mind likes to dig, and you are drawn to mysteries, psychology and conversations that go beneath the surface.",
    "You love to learn broadly, and your thinking reaches naturally toward philosophy, languages and distant places.",
    "Communication is part of your public role, and you tend to be known for what you say, write or know.",
    "Your ideas come alive in groups, and you enjoy trading thoughts with friends and thinking about the future.",
    "Much of your thinking happens quietly, and you may understand things intuitively before you can put them into words.",
  ],
  venus: [
    "You meet the world with charm and ease, and people tend to find your manner pleasant and inviting.",
    "You take real pleasure in good things, and you have a fine sense of quality, comfort and lasting worth.",
    "Your words carry warmth, and you find pleasure in conversation, writing and friendly everyday connections.",
    "You love a beautiful, peaceful home, and affection for you is closely tied to family and private comfort.",
    "Romance, art and play delight you, and you express affection generously and with a sense of fun.",
    "You bring grace to everyday tasks, and you care for people through small, thoughtful acts of service.",
    "Partnership is dear to you, and you tend to bring kindness, fairness and attentiveness to your closest relationships.",
    "You love deeply and privately, and you are drawn to bonds built on trust and complete honesty.",
    "The unfamiliar charms you, and you find beauty in travel, learning and other ways of seeing life.",
    "Your public manner is gracious, and you tend to be well liked for your tact and sense of style.",
    "Friendship is one of your great pleasures, and you tend to bring warmth and harmony to any group you join.",
    "Your affections are tender and private, and you may love most freely in quiet ways that few people see.",
  ],
  mars: [
    "Your energy is visible at once, and you tend to approach life directly, with drive and a competitive spark.",
    "You put real effort into building security, and you are determined and resourceful about whatever you value.",
    "Your mind is energetic and your speech direct, and you enjoy a lively debate or a mental challenge.",
    "Much of your drive goes into home and family, and you may protect your private life with some fierceness.",
    "You throw yourself into play, creativity and romance, and you enjoy friendly competition and bold self-expression.",
    "You are a hard and energetic worker, and you feel best when your days are active and productive.",
    "You bring energy to partnership, and you are drawn to strong-minded people who can match your directness.",
    "Your will is intense and private, and you pursue what matters to you with great determination and stamina.",
    "You act on your beliefs, with an adventurous drive to explore, learn and argue for what you think is true.",
    "Ambition is strong in you, and you put considerable energy into your goals and your public work.",
    "Group efforts and causes energize you, and you are often the one who takes the initiative among friends.",
    "Your drive works quietly behind the scenes, and you may find your strength in solitude or in helping without credit.",
  ],
  jupiter: [
    "You meet life with optimism and openness, and your generous manner tends to put people at ease.",
    "You have a trusting, open-handed attitude toward what you have, and you find a sense of plenty in sharing it.",
    "Your mind is expansive and curious, and you find joy in learning, talking and exploring your own neighborhood.",
    "Home is a source of growth and generosity for you, and you may have a large-hearted sense of family.",
    "Joy comes easily to you through creativity and play, and you are generous with encouragement and fun.",
    "You find meaning in daily work and service, and you tend to bring good cheer to routine tasks.",
    "You grow through partnership, and you tend to be generous, fair and optimistic with the people closest to you.",
    "You find growth in the deep places, and you bring faith and resilience to times of change.",
    "Jupiter is comfortable here, giving you a love of travel, learning and the lifelong search for meaning.",
    "You bring vision and generosity to your public role, and you tend to think big about what you could contribute.",
    "Friendship widens your world, and you are generous within groups and hopeful about what people can do together.",
    "You have a quiet inner faith, and you find growth through solitude, reflection and private acts of kindness.",
  ],
  saturn: [
    "You present yourself with seriousness and reserve, and you grow more confident and at ease in yourself with time.",
    "You are careful about security and worth, and you build your sense of self-reliance slowly and deliberately.",
    "You think and speak with care, and you may become an authority on a subject through patient study.",
    "You take home and family seriously, and you work, over time, to build the stable roots you need.",
    "Play and self-expression may come cautiously to you, and the creative confidence you build is all the more lasting.",
    "You are conscientious about daily duties, and you bring discipline and reliability to whatever work you take on.",
    "You approach commitment seriously, and you value relationships that are mature, loyal and built to last.",
    "You are cautious with deep trust, and you grow strong by facing change and vulnerability rather than avoiding them.",
    "You hold your beliefs to a high standard, building your understanding of life through careful study and experience.",
    "Saturn is strong here, giving you ambition, patience and a serious sense of responsibility in your public life.",
    "You choose friends carefully, and you bring loyalty and a sense of duty to the groups you join.",
    "You carry some burdens privately, and solitude becomes a source of strength once you learn to keep yourself good company.",
  ],
  uranus: [
    "There is something original and unpredictable in how you come across, and you resist being defined by others.",
    "Your relationship to possessions and values is unconventional, and you tend to prize freedom over fixed security.",
    "Your mind is quick and inventive, and you tend to think in sudden insights and unusual connections.",
    "Your idea of home is unconventional, and you need plenty of freedom within family and private life.",
    "You express yourself in original ways, and you bring spontaneity and experiment to creativity and romance.",
    "You need variety and independence in daily work, and you tend to find inventive ways of doing routine things.",
    "You seek freedom within partnership, and you are drawn to unusual people and unconventional arrangements.",
    "Change tends to feel sudden and deep for you, and you approach life's mysteries with an independent, questioning mind.",
    "Your beliefs are your own, and you are drawn to unconventional ideas, unusual journeys and independent study.",
    "Your public path tends to be unconventional, and you need freedom to do your work in your own way.",
    "Uranus is comfortable here, and you are drawn to unusual friends, forward-looking groups and original ideals of your own.",
    "Your independent streak runs beneath the surface, and sudden insights often come to you in solitude.",
  ],
  neptune: [
    "You have a gentle, impressionable presence, and people may find you dreamy, sympathetic and a little hard to define.",
    "Your sense of value is idealistic, and you may care more about meaning than about material things.",
    "Your mind is imaginative and intuitive, and you often communicate best through images, poetry or tone.",
    "You long for an ideal home, and your private life is colored by imagination, memory and sensitivity.",
    "Your creativity is inspired and romantic, and you bring imagination and tenderness to everything you make and love.",
    "You bring compassion to daily work, and you do best in routines that leave room for intuition and care.",
    "You look for the best in partners, and you bring idealism, empathy and devotion to your closest relationships.",
    "You are sensitive to hidden currents, and you approach intimacy and change with intuition and a sense of mystery.",
    "Your beliefs are shaped by imagination and wonder, and you are drawn to spiritual or visionary ways of understanding life.",
    "Your sense of calling is idealistic, and you are drawn to public work with compassion or imagination in it.",
    "You dream alongside your friends, and you are drawn to groups united by ideals, art or compassion.",
    "Neptune is comfortable here, giving you a rich inner world and a strong need for quiet, dreaming solitude.",
  ],
  pluto: [
    "You have an intense, magnetic presence, and you tend to remake yourself more than once over the years.",
    "You feel strongly about what you value, and your relationship to worth and resources goes through deep changes.",
    "Your mind is probing and persuasive, and you are rarely satisfied with a surface explanation of anything.",
    "Your roots run deep and complicated, and home is a place of powerful feeling and ongoing transformation for you.",
    "You create and love with intensity, and self-expression can be a deeply transforming experience for you.",
    "You bring great focus to daily work, with a drive to overhaul and perfect how things are done.",
    "Your close relationships are intense and transforming, and you are drawn to partners of real depth.",
    "Pluto is comfortable here, giving you emotional depth, resilience and little fear of life's hardest subjects.",
    "Your beliefs go through profound changes, and you search with real intensity for what is true.",
    "You bring intensity and determination to your public life, and you want your work to have real impact.",
    "Your friendships and ideals run deep, and the groups you join tend to change you as much as you change them.",
    "Much of your strength lies hidden, and you do deep inner work in solitude that few people ever see.",
  ],
};

/** Aspect types. `join` fits the sentence "Your {A} {join} your {B}." */
export const ASPECT_WORDS: Record<
  "conjunction" | "sextile" | "square" | "trine" | "opposition" | "quincunx",
  { name: string; nature: string; about: string; join: string }
> = {
  conjunction: {
    name: "Conjunction",
    nature: "blend",
    about: "Two planets in the same part of the sky act as one, each coloring everything the other does.",
    join: "sits right beside",
  },
  sextile: {
    name: "Sextile",
    nature: "ease",
    about: "Two planets about sixty degrees apart cooperate readily, offering an opening that rewards a little effort.",
    join: "works well with",
  },
  square: {
    name: "Square",
    nature: "friction",
    about: "Two planets ninety degrees apart work at cross purposes, creating a tension that pushes you to act and grow.",
    join: "pushes against",
  },
  trine: {
    name: "Trine",
    nature: "ease",
    about: "Two planets a hundred and twenty degrees apart support each other without effort, a talent so natural you may overlook it.",
    join: "flows easily with",
  },
  opposition: {
    name: "Opposition",
    nature: "pull",
    about: "Two planets on opposite sides of the sky pull in different directions and ask to be balanced, often through other people.",
    join: "faces",
  },
  quincunx: {
    name: "Quincunx",
    nature: "friction",
    about: "Two planets a hundred and fifty degrees apart have little in common, so they call for constant small adjustments.",
    join: "never quite lines up with",
  },
};

/** Planet pairs: easy aspect (trine, sextile), hard aspect (square, opposition, quincunx), and conjunct. */
export const PAIR_WORDS: Record<string, { ease: string; friction: string; blend: string }> = {
  "sun-moon": {
    ease: "What you want and what you need tend to agree, giving you a settled sense of being at home in yourself.",
    friction: "Your aims and your emotional needs often tug in different directions, and working between them keeps you self-aware.",
    blend: "Will and feeling move together in you, giving you focus and a strongly personal, wholehearted way of living.",
  },
  "sun-mercury": {
    ease: "Your thinking serves your sense of purpose smoothly, and you tend to speak about yourself with clarity.",
    friction: "Ideas and identity do not always line up for you, which keeps you rethinking how you explain yourself.",
    blend: "Mind and identity are closely joined in you, so you think with conviction and speak very much as yourself.",
  },
  "sun-venus": {
    ease: "Warmth and charm come naturally to your character, and you enjoy people, pleasure and beauty without strain.",
    friction: "What you want for yourself and what pleases others can pull apart, teaching you about your own worth.",
    blend: "Affection and grace are woven into your identity, and you tend to be likable, sociable and fond of harmony.",
  },
  "sun-mars": {
    ease: "Your energy backs up your intentions readily, so you act with confidence and get things moving without fuss.",
    friction: "Drive and pride can collide in you, producing impatience and also a formidable capacity to push through obstacles.",
    blend: "Will and drive are fused in you, giving you vigor, courage and a strong need to act on your own terms.",
  },
  "sun-jupiter": {
    ease: "Optimism comes easily to you, and your confident, generous outlook tends to draw goodwill from others.",
    friction: "Your enthusiasm can outrun your limits, and you learn over time where confidence ends and overreach begins.",
    blend: "Your sense of self is large and hopeful, and you approach life with generosity, humor and faith in possibility.",
  },
  "sun-saturn": {
    ease: "Discipline supports your aims quietly, and you build what you want with patience, realism and steady effort.",
    friction: "You may feel you must prove yourself to an inner critic, and the self-respect you earn is hard won and solid.",
    blend: "Seriousness is part of your character, and you carry responsibility early while growing steadily into your own authority.",
  },
  "sun-uranus": {
    ease: "Originality sits comfortably in you, and you express your independent streak without needing to rebel to do it.",
    friction: "A restless need for freedom unsettles your sense of self, pushing you to break patterns and reinvent who you are.",
    blend: "You are unmistakably your own person, inventive and independent, with a strong dislike of being ordinary on demand.",
  },
  "sun-neptune": {
    ease: "Imagination and compassion blend easily into who you are, lending you a gentle, creative and intuitive character.",
    friction: "Your sense of self can blur at the edges, and you learn to tell your ideals from what is in front of you.",
    blend: "Dream and identity merge in you, making you sensitive, idealistic and drawn to art, spirit or service.",
  },
  "sun-pluto": {
    ease: "You have deep reserves of will and renew yourself with ease, handling intensity without being thrown by it.",
    friction: "Power and control are live themes for you, and you grow through confronting what you would rather keep hidden.",
    blend: "Your character is intense and concentrated, with strong willpower and a tendency to transform yourself completely over time.",
  },
  "moon-mercury": {
    ease: "Feeling and thought talk to each other well in you, so you put emotions into words with ease.",
    friction: "Head and heart can argue, and you may talk yourself out of feelings or let moods color your reasoning.",
    blend: "Your mind and emotions are closely linked, making you expressive, perceptive and a natural teller of personal stories.",
  },
  "moon-venus": {
    ease: "Affection flows easily from you, and you have a gift for comfort, kindness and making people feel welcome.",
    friction: "What soothes you and what you desire do not always match, and you learn over time to ask for both.",
    blend: "Tenderness and charm combine in you, giving you a warm, gracious nature and a love of comfort and beauty.",
  },
  "moon-mars": {
    ease: "Your feelings give you energy, and you act on your instincts with courage and emotional honesty.",
    friction: "Emotions heat up quickly in you, and learning to pause between feeling and reacting is a lifelong practice.",
    blend: "Feeling and action are fused, so you respond instantly, defend what you love and rarely hide your moods.",
  },
  "moon-jupiter": {
    ease: "You have a generous heart and buoyant moods, and your emotional warmth tends to lift the people around you.",
    friction: "Your feelings tend to run large, and you may overdo or overpromise before finding a comfortable sense of proportion.",
    blend: "Emotional generosity is central to you, with big feelings, an open heart and a ready instinct to nurture.",
  },
  "moon-saturn": {
    ease: "Your emotions are steady and well contained, and you offer reliable, practical care to those you love.",
    friction: "You may hold feelings in or feel you must cope alone, and learning to be kind to yourself is deeply freeing.",
    blend: "Feeling and duty are joined in you, giving you emotional seriousness, self-control and a strong sense of responsibility.",
  },
  "moon-uranus": {
    ease: "You are emotionally independent and open to change, and you bring a fresh, accepting attitude to closeness.",
    friction: "Your moods can shift suddenly, and you need both freedom and belonging without always knowing how to have both.",
    blend: "Your emotional nature is unconventional and electric, with quick intuitions and a real need for space.",
  },
  "moon-neptune": {
    ease: "Sensitivity and imagination enrich your inner life, and you tune in to others with quiet, intuitive sympathy.",
    friction: "You absorb moods so readily that boundaries blur, and you learn to tell your own feelings from other people's.",
    blend: "Your feelings are dreamy and boundless, making you deeply empathic, imaginative and in need of regular retreat.",
  },
  "moon-pluto": {
    ease: "Your emotional depth is a source of strength, and you move through intense feelings with resilience.",
    friction: "Your feelings are powerful and sometimes consuming, and you grow by loosening your grip on what you fear losing.",
    blend: "Emotion runs very deep in you, giving you intensity, fierce loyalty and a capacity for profound inner change.",
  },
  "mercury-venus": {
    ease: "Your words have charm, and you express affection, taste and ideas with a light and pleasing touch.",
    friction: "What you think and what you like can differ slightly, which sharpens both your taste and your tact over time.",
    blend: "Thought and grace are joined in you, giving you a pleasant voice, a diplomatic manner and an eye for style.",
  },
  "mercury-mars": {
    ease: "Your mind is quick and decisive, and you put ideas into action or argument with skill and confidence.",
    friction: "Words can come out sharper or faster than you intended, and you have a keen talent for debate.",
    blend: "Thinking and drive combine, making you mentally energetic, direct in speech and quick to defend your ideas.",
  },
  "mercury-jupiter": {
    ease: "Your mind is broad and hopeful, and you learn, teach and tell stories with real enthusiasm.",
    friction: "Big ideas can outpace the details for you, and you learn to check the facts behind your enthusiasm.",
    blend: "Your thinking is expansive and optimistic, drawn to large ideas, wide reading and generous conversation.",
  },
  "mercury-saturn": {
    ease: "Your thinking is orderly and patient, and you have a gift for concentration, planning and clear structure.",
    friction: "You may doubt your own intelligence or voice, and that doubt drives you to think with real rigor.",
    blend: "Your mind is serious and methodical, careful with words and well suited to deep, sustained study.",
  },
  "mercury-uranus": {
    ease: "Insight comes to you in quick flashes, and you think inventively without losing your train of thought.",
    friction: "Your mind races and resists convention, bringing brilliant ideas along with some restlessness and scattered attention.",
    blend: "Your thinking is original and lightning fast, drawn to new ideas and impatient with stale assumptions.",
  },
  "mercury-neptune": {
    ease: "Imagination enriches your thinking, and you have a feel for poetry, nuance and what goes unsaid.",
    friction: "Facts and impressions can blur for you, so you learn to pair your vivid imagination with careful checking.",
    blend: "Your mind is intuitive and rich in images, more poet than accountant, and sensitive to subtle shades of meaning.",
  },
  "mercury-pluto": {
    ease: "Your mind goes deep with ease, and you research, analyze and persuade with quiet power.",
    friction: "Your thinking can become fixed or suspicious, and you have a strong need to uncover what is hidden.",
    blend: "Your mind is penetrating and intense, drawn to secrets and root causes, and your words carry weight.",
  },
  "venus-mars": {
    ease: "Affection and desire work together in you, giving you warmth, magnetism and ease in expressing what you want.",
    friction: "Wanting and giving pull against each other, bringing passion and a certain spark of tension to your attachments.",
    blend: "Tenderness and desire are fused in you, making you passionate, expressive and wholehearted in what you love.",
  },
  "venus-jupiter": {
    ease: "You are generous in affection and enjoy life's pleasures freely, with a gracious and open-handed nature.",
    friction: "Your taste for pleasure and generosity can run to excess, and moderation is something you learn by experience.",
    blend: "Your affections are large and warm, with a love of beauty, celebration and giving freely.",
  },
  "venus-saturn": {
    ease: "You are steady and loyal in affection, and you value the kind of love that is proven over time.",
    friction: "You may be cautious about love or doubt that you are wanted, and you grow into deep, lasting devotion.",
    blend: "Affection is a serious matter for you, expressed through commitment, loyalty and reserve more than display.",
  },
  "venus-uranus": {
    ease: "You enjoy freedom and freshness in love and friendship, and you are attracted to the original and unexpected.",
    friction: "Your need for closeness and your need for space take turns, and you resist affection that feels confining.",
    blend: "Your tastes and affections are unconventional, and you need excitement, independence and room to be yourself.",
  },
  "venus-neptune": {
    ease: "You have a romantic, artistic sensitivity, and you love with tenderness and an eye for beauty.",
    friction: "You tend to idealize what you love, and you learn to see people clearly while keeping your tenderness.",
    blend: "Love and imagination merge in you, giving you a dreamy, devoted heart and refined artistic feeling.",
  },
  "venus-pluto": {
    ease: "Your affections run deep and steady, and you bring loyalty and emotional honesty to your attachments.",
    friction: "You love with all-or-nothing intensity, and you learn to hold what you care about with an open hand.",
    blend: "Love is a profound and transforming experience for you, marked by depth, magnetism and complete commitment.",
  },
  "mars-jupiter": {
    ease: "Your energy is buoyant and your confidence high, and you pursue big goals with enthusiasm.",
    friction: "You tend to take on too much or act too boldly, and you learn to match ambition with pacing.",
    blend: "Drive and optimism are joined in you, giving you great vitality, boldness and an appetite for adventure.",
  },
  "mars-saturn": {
    ease: "Your energy is disciplined and enduring, and you work toward your goals with patience and control.",
    friction: "You may feel your drive is blocked or that it stops and starts, and you develop real strength through persistence.",
    blend: "Force and restraint are combined in you, producing endurance, self-discipline and a careful, deliberate way of acting.",
  },
  "mars-uranus": {
    ease: "You act with originality and quick reflexes, and you enjoy doing things in new and independent ways.",
    friction: "Your energy is restless and impatient with restriction, and you act suddenly when you feel hemmed in.",
    blend: "Your drive is electric and independent, quick to act, hungry for freedom and unafraid of the untried.",
  },
  "mars-neptune": {
    ease: "Your actions are guided by imagination and compassion, and you put real energy into creative or idealistic aims.",
    friction: "Your drive can waver or lose direction, and you act best when inspired by something you truly believe in.",
    blend: "Action and imagination are merged in you, so inspiration moves you and you fight most readily for ideals.",
  },
  "mars-pluto": {
    ease: "You have deep stamina and focused willpower, and you pursue your aims with steady, concentrated effort.",
    friction: "Your will is forceful and sometimes clashes with others, and you learn to use your intensity with care.",
    blend: "Your drive is extremely concentrated and tireless, giving you formidable determination and a refusal to give up easily.",
  },
  "jupiter-saturn": {
    ease: "Hope and realism cooperate in you, helping you build ambitious things with patience and sound judgment.",
    friction: "Optimism and caution take turns in you, and you learn when to expand and when to hold steady.",
    blend: "Vision and discipline are joined in you, giving you a serious, constructive approach to long-term goals.",
  },
  "jupiter-uranus": {
    ease: "You welcome new possibilities, and you have a knack for noticing fresh ideas and unexpected openings.",
    friction: "You are restless for freedom and change, and you sometimes leap toward the new before thinking it through.",
    blend: "Your optimism is inventive and freedom-loving, and you are drawn to sudden insights, progress and unconventional beliefs.",
  },
  "jupiter-neptune": {
    ease: "Your idealism is gentle and generous, with an easy faith and a compassionate view of people.",
    friction: "Your ideals and hopes can grow larger than life, and you learn to ground your faith in what is real.",
    blend: "Faith and imagination merge in you, giving you a visionary, compassionate and deeply idealistic outlook.",
  },
  "jupiter-pluto": {
    ease: "You have quiet confidence in your ability to grow and renew, and you pursue meaning with depth.",
    friction: "Your ambitions and convictions run strong, and you learn to hold your beliefs without forcing them on others.",
    blend: "Your drive for growth is intense, with powerful convictions and a wish to make a real difference.",
  },
  "saturn-uranus": {
    ease: "You are able to bring new ideas into lasting form, balancing tradition and innovation with good sense.",
    friction: "The old and the new pull at you, and you feel the tension between keeping order and breaking free.",
    blend: "Structure and change are joined in you, giving you a disciplined way of bringing about reform.",
  },
  "saturn-neptune": {
    ease: "You give practical shape to your ideals, and your sense of duty is softened by compassion.",
    friction: "Reality and dream can seem at odds for you, and you work to keep faith without losing your footing.",
    blend: "Realism and idealism meet in you, giving you a sober commitment to making visions real.",
  },
  "saturn-pluto": {
    ease: "You have great endurance and self-command, and you tend to handle heavy responsibilities with a steady resolve.",
    friction: "You may feel pressure from forces beyond your control, and you develop toughness and depth through perseverance.",
    blend: "Discipline and intensity are combined in you, giving you formidable persistence and seriousness of purpose.",
  },
  "uranus-neptune": {
    ease: "Along with your whole generation, you have an easy blend of intuition and invention in how you imagine the future.",
    friction: "This is a generational signature, a tension between new ideas and old dreams that people your age work through together.",
    blend: "Your generation shares this fusion of vision and innovation, and you carry its feel for imaginative change.",
  },
  "uranus-pluto": {
    ease: "Common to everyone near your age, this brings an ease with deep change and a readiness to rework what is outdated.",
    friction: "People born around when you were share this urgent, sometimes disruptive push to overturn what no longer serves.",
    blend: "You were born in a period of upheaval, and like your peers you carry a strong instinct for radical renewal.",
  },
  "neptune-pluto": {
    ease: "Nearly everyone alive for generations shares this, a quiet background support for spiritual and cultural renewal.",
    friction: "An aspect shared across a whole era, it points to a deep collective tension between old ideals and the need for change.",
    blend: "Rare and shared across an entire era, this marks a turning point in what people collectively dream and believe.",
  },
};

/** Elements: when one dominates a chart, and when a chart has little or none of it. */
export const ELEMENT_WORDS: Record<
  "fire" | "earth" | "air" | "water",
  { name: string; about: string; low: string }
> = {
  fire: {
    name: "Fire",
    about: "With a lot of fire, you run on enthusiasm, instinct and the need to act on what excites you.",
    low: "With little fire, confidence and spontaneity may take longer to kindle, and you tend to find motivation through other routes.",
  },
  earth: {
    name: "Earth",
    about: "With a lot of earth, you are practical and steady, trusting what is tangible and what has been proven.",
    low: "With little earth, routines and practical details may not come naturally, so grounding is something you build on purpose.",
  },
  air: {
    name: "Air",
    about: "With a lot of air, you live through ideas, words and connection, and you need to understand things to feel at ease.",
    low: "With little air, stepping back to see things objectively can take effort, and you tend to know by feel or by doing.",
  },
  water: {
    name: "Water",
    about: "With a lot of water, you are led by feeling and intuition, and you sense emotional undercurrents quickly.",
    low: "With little water, feelings may be handled briskly or reasoned through, and tenderness may ask for conscious attention.",
  },
};

/** Modes: when one dominates a chart. */
export const MODE_WORDS: Record<"cardinal" | "fixed" | "mutable", { name: string; about: string }> = {
  cardinal: {
    name: "Cardinal",
    about: "A cardinal emphasis makes you an initiator, quick to begin things and happiest when something is getting underway.",
  },
  fixed: {
    name: "Fixed",
    about: "A fixed emphasis gives you persistence and loyalty, with a gift for seeing things through and some resistance to change.",
  },
  mutable: {
    name: "Mutable",
    about: "A mutable emphasis makes you adaptable and versatile, at ease with change and able to see many sides of a question.",
  },
};

/** Chart patterns. */
export const PATTERN_WORDS: Record<
  "stellium" | "grand_trine" | "t_square" | "grand_cross" | "yod" | "kite" | "mystic_rectangle",
  { name: string; about: string }
> = {
  stellium: {
    name: "Stellium",
    about: "Three or more planets gathered in one sign or house concentrate your energy there. That part of life becomes a major focus, sometimes at the expense of others.",
  },
  grand_trine: {
    name: "Grand Trine",
    about: "Three planets form an easy triangle in the same element. It marks a flowing talent that works so smoothly you may need to choose, deliberately, to use it.",
  },
  t_square: {
    name: "T-Square",
    about: "Two planets oppose each other and both square a third. The tension is uncomfortable and motivating, and the planet at the point shows where you work hardest.",
  },
  grand_cross: {
    name: "Grand Cross",
    about: "Four planets form a cross of squares and oppositions. You can feel pulled four ways at once, and from that pressure you develop unusual stamina and resourcefulness.",
  },
  yod: {
    name: "Yod",
    about: "Two planets in sextile both form a quincunx to a third, making a narrow arrowhead. It suggests a restless sense of purpose that asks for continual fine adjustment.",
  },
  kite: {
    name: "Kite",
    about: "A grand trine with a fourth planet opposite one of its corners. The added tension gives the easy talent of the triangle a direction and a reason to be used.",
  },
  mystic_rectangle: {
    name: "Mystic Rectangle",
    about: "Two oppositions linked by trines and sextiles. It combines tension with harmony, suggesting a practical gift for holding opposites together.",
  },
};

/** Dignities. */
export const DIGNITY_WORDS: Record<
  "domicile" | "exaltation" | "detriment" | "fall",
  { name: string; about: string }
> = {
  domicile: {
    name: "Domicile",
    about: "The planet is in the sign it rules, where it works in its most natural and uncomplicated way.",
  },
  exaltation: {
    name: "Exaltation",
    about: "The planet is an honored guest in this sign and expresses its best qualities with ease.",
  },
  detriment: {
    name: "Detriment",
    about: "The planet is opposite its home sign, so it works in an unfamiliar style and finds less obvious ways to do its job.",
  },
  fall: {
    name: "Fall",
    about: "The planet is opposite its sign of exaltation, so it operates quietly and its strengths take more effort to bring out.",
  },
};

/** Retrograde at birth: that function turned inward. */
export const RETROGRADE_WORDS: Record<Exclude<Planet, "sun" | "moon">, string> = {
  mercury:
    "You tend to think things over privately and revise before speaking, and your best insights often come on second thought.",
  venus:
    "Your affections and values are worked out inwardly, and you may be reserved about showing what you love.",
  mars:
    "Your drive turns inward first, so you tend to deliberate before acting and compete mostly with yourself.",
  jupiter:
    "Meaning is something you look for within, building a personal philosophy instead of accepting one handed to you.",
  saturn:
    "Your sense of authority and discipline is internal, and you tend to be your own strictest judge.",
  uranus:
    "Your urge for freedom works quietly within, changing how you think before it changes how you live.",
  neptune:
    "Your imagination and spiritual sense are private and reflective, and you question ideals before you trust them.",
  pluto:
    "Your deepest changes tend to happen inwardly, through long private reflection more than through any outward upheaval.",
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

/** Moon phase at birth. */
export const MOON_PHASE_WORDS: Record<string, { name: string; about: string }> = {
  new: {
    name: "New Moon",
    about: "You tend to act on instinct and fresh impulse, starting things from feeling before you can explain why.",
  },
  waxing_crescent: {
    name: "Waxing Crescent",
    about: "There is a determined, forward-leaning quality in you, a need to push past the familiar and get something growing.",
  },
  first_quarter: {
    name: "First Quarter",
    about: "Challenge and decision energize you, and you tend to act boldly when things reach a turning point.",
  },
  waxing_gibbous: {
    name: "Waxing Gibbous",
    about: "You have an improving, questioning temperament, always refining and looking for a better way to do things.",
  },
  full: {
    name: "Full Moon",
    about: "You see life through relationships and contrasts, and you seek clarity by finding yourself reflected in others.",
  },
  waning_gibbous: {
    name: "Waning Gibbous",
    about: "You have an urge to share what you have learned, with something of a teacher's or storyteller's temperament.",
  },
  last_quarter: {
    name: "Last Quarter",
    about: "You are inclined to question and rethink, following your own principles even when that means turning from convention.",
  },
  waning_crescent: {
    name: "Waning Crescent",
    about: "You have a reflective, intuitive temperament, drawn to quiet, to endings and to preparing the ground for what comes next.",
  },
};
