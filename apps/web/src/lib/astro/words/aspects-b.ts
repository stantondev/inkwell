/**
 * Birth chart library: what two planets do to each other at each angle.
 * Part B: Venus and Mars with the planets beyond them, then the pairs of slow planets
 * (shared by everyone born within months or years of each other).
 * Keys are "first-second" in the usual planet order. See STYLE.md.
 */

export type AspectText = {
  conjunction: string;
  sextile: string;
  square: string;
  trine: string;
  opposition: string;
  quincunx: string;
};

export const ASPECTS_B: Record<string, AspectText> = {
  "venus-mars": {
    conjunction:
      "Liking someone and wanting them arrive in the same breath, so friendship, flirtation and appetite blur together. People feel it as warmth with heat under it, in the way you cook, dress, argue, or lean across a table. The gift is wholehearted attraction: when you are in, all of you is in. The work is telling affection from pursuit, and slowing down long enough to hear which one is speaking.",
    sextile:
      "Charm and initiative cooperate in you once you bother to use them together. A little nerve added to your friendliness goes a long way: the first message sent, the compliment said aloud, the creative idea actually started. Left alone, the two stay polite strangers. Put to work, they make you good at warm, direct approaches.",
    square:
      "What pleases you and what you chase keep getting in each other's way. You want closeness, then pick a fight, or win someone over and lose interest once the chase ends. Attraction often shows up as irritation first. That restlessness gives you real spark and makes you hard to bore. The skill to build is saying plainly what you want before frustration says it for you, usually at the worst moment of the evening.",
    trine:
      "Asking for what you like comes without strain. You flirt without scheming, compete without cruelty, and others relax around you because your charm and your drive point the same direction. Making things, dancing, courting, and friendly rivalry all draw on this. Since it costs you nothing, you may coast on being likable and never test how far desire and taste could carry a real project or a harder kind of love.",
    opposition:
      "One side of you wants to be chosen, the other wants to do the choosing, and you rarely hold both at once. So you hand one role to a partner: they pursue and you receive, or you push and they smooth things over, and then you resent the arrangement. Your relationships carry a charge others envy. Owning both the tender one and the bold one means no partner has to play your missing half.",
    quincunx:
      "Your way of loving and your way of going after things never quite fit, like shoes from two different pairs. You pursue people in a style that does not match what would please you, or show affection in a tone that cools the desire. Small corrections beat big resolutions: notice the mismatch, adjust, try again.",
  },
  "venus-jupiter": {
    conjunction:
      "Pleasure comes in the large size for you. You love generously, host generously, pour generously, and people remember how good it felt to be near you. Faith in life and fondness for it are one feeling, which makes you lucky company and an easy friend. The cost is too much of a good thing: promises made in a warm moment, sweetness that dodges the hard conversation. Choosing less, and meaning it, deepens what you give.",
    sextile:
      "A friendly, open-handed streak is yours to draw on whenever you reach for it. Saying yes to an invitation, sharing what you know, or dressing up an ordinary evening usually brings back more than it cost. It is an opportunity, not a guarantee: the good fortune shows up after you extend the welcome.",
    square:
      "Wanting more of what feels good is the itch you keep scratching. One more round, one more purchase, one more admirer, a bigger gesture than the moment called for. Friends enjoy your largesse and sometimes doubt your follow-through. Underneath is real warmth and a generous eye for beauty. Crises of excess keep arriving until you learn proportion: what is enough, what a promise costs, and how to say a kind no.",
    trine:
      "Good things reach you easily, and you pass them along just as easily. A natural graciousness opens doors: people forgive you quickly, invite you back, and assume the best. You have taste without snobbery and optimism in love. Because comfort arrives unasked, effort may feel optional, and a talent for art or friendship stays pleasant instead of developed. Pick one pleasure and take it seriously.",
    opposition:
      "Other people keep offering you more than you asked for, or expecting more than you offered. Your affections swing between indulging someone and feeling taken for granted, and you may choose partners who are extravagant, far away, or larger than life. Kindness draws people to you. The balance to find is between giving freely and keeping your own worth, so generosity stays a choice and not a way to be liked.",
    quincunx:
      "Affection and enthusiasm keep narrowly missing each other. You give a lot where a little was wanted, or hold back just when a grand gesture would have landed. Tastes and beliefs sit awkwardly together too. Reading the room before you pour is the ongoing adjustment, and it makes your kindness more accurate.",
  },
  "venus-saturn": {
    conjunction:
      "Love feels like a serious matter, never a game. You hold affection back until you are sure, and once given it is not withdrawn lightly. Others may read you as cool or hard to please, when in truth you fear being found unlovable and so request little. Loyalty, restraint, and a fine eye for form and craft come with this. What remains hard is receiving without earning it first.",
    sextile:
      "You have a knack for making affection durable once you put thought into it. Planning the visit, remembering the date, building something useful for a person you love: these small acts of structure pay off. It also lends patience to any art or craft you practice. Unused, it stays a mild preference for dependable people.",
    square:
      "A voice inside keeps saying you must deserve affection before you get any. So you work for love, test it, or refuse it before it refuses you, and each disappointment seems to prove the voice right. Feeling lonely in company is familiar. What this builds, slowly, is someone who knows real commitment from mere charm. It ends with a sense of worth that does not wait for anyone's verdict.",
    trine:
      "Affection and responsibility sit comfortably together in you. You keep old friends, show love by turning up on time and fixing the thing, and never expected fireworks to do the work of a relationship. There is a quiet elegance in your taste, plain and lasting. What slips is the tender thing said out loud, since you assume your reliability says it for you.",
    opposition:
      "Warmth stands on one side and a cold wall on the other, and it usually seems to be the other person holding the wall. You meet partners who are older, busier, critical, or unavailable, and feel judged by them. Often they carry a strictness you have not claimed as your own. You offer steadiness and take promises seriously. Growth comes from setting the limits yourself, which retires the judge.",
    quincunx:
      "You turn dutiful when someone wanted play, then relax just as a commitment needed attention: closeness and caution, slightly out of step. Guilt about pleasure flickers on and off without a clear cause. Nothing is broken. It takes regular small checks on whether a given distance protects anything or is only habit.",
  },
  "venus-uranus": {
    conjunction:
      "Attraction strikes you like a switch being thrown: sudden, electric, and not negotiable. You love what is unusual, in people, clothes, music, and living arrangements, and you need room inside any bond or you start looking at the door. Friends and lovers overlap. You care in a fresh, unpossessive way that lets others be themselves. Harder for you is staying present after the novelty fades, without mistaking calm for a cage.",
    sextile:
      "Novelty does your affections good, and it comes when invited. The odd restaurant, the outsider befriended, a routine changed with someone you love: these keep things alive. Your taste has an inventive edge worth using in creative work. Without your initiative it sits quietly as open-mindedness.",
    square:
      "Just when a relationship settles, something in you jolts it. You crave closeness and bolt from it, pick people who cannot stay, or announce a change of heart that surprises even you. Your tastes shift overnight. This friction keeps you honest and allergic to stale arrangements. The crises ease once you learn to request space in words, early, instead of creating it through an exit or a shock.",
    trine:
      "Being original in love and in taste costs you no effort. You make friends across every boundary, keep relationships light on rules, and wear or make things nobody else thought to combine. People find you refreshing because you do not grip. With so little friction, you might skim: charming to many, known deeply by few. Depth is something you have to choose on purpose, since nothing forces it.",
    opposition:
      "Freedom and affection stand on opposite sides, and other people act out whichever one you are avoiding. You fall for the unavailable, the eccentric, the one about to leave town, and then feel abandoned, or you play the cool one while a partner clings. Your relationships are never dull. Balance arrives when you admit that the wish to merge and the wish to roam both belong to you.",
    quincunx:
      "Your wish for company and your wish for independence run on different clocks. You want distance on the day someone needs you near, then feel affectionate once they have gone home. Odd attractions puzzle you. Managing it means naming the mismatch aloud and renegotiating often, in small doses, before it turns into a sudden swerve.",
  },
  "venus-neptune": {
    conjunction:
      "You fall in love with what a person could become, and with the feeling of love itself. Romance, music, and compassion run together, so you are moved easily and forgive almost anything. Others find you gentle, a little dreamy, hard to pin down. Devotion and real artistic feeling are what you bring. What you owe yourself is a clear look at the actual person, flaws included, before you hand over your heart.",
    sextile:
      "Imagination is ready to color your affections and your taste whenever you make time for it. A song written for someone, a thoughtful kindness, an evening planned with a little magic: effort turns a mild sweetness into something people remember. It also helps you read moods accurately, provided you check your guess.",
    square:
      "Longing outruns reality in your love life. You idealize someone, overlook plain evidence, rescue or wait or sacrifice, and then feel deceived when the person turns out ordinary. Sometimes the vagueness is yours: you avoid saying no and drift away instead. The same sensitivity feeds music, images, and kindness to strangers. Disillusion keeps returning until you are able to hold a dream and a fact about the same person at once.",
    trine:
      "Gentleness comes naturally to the way you love. You sense what someone feels without being told, forgive without keeping score, and have an ear or eye for beauty that needed no training. Life near you is softened. The danger is drift: pleasant daydreams, and romance or art that never gets put into a form that lasts. Finishing something gives this gift a body.",
    opposition:
      "Partners appear to you wrapped in fog: the artist, the lost soul, the one who needs saving, the one who is never fully there. You pour devotion toward them and wonder why you feel unseen. They are carrying your own unlived longing for something perfect. You bring tenderness and imagination to every bond. Clarity grows when you put direct questions early and believe the answers you get.",
    quincunx:
      "What you love and what you dream of rarely overlap neatly. You feel vaguely let down by good affection, or give in ways nobody requested and miss what was wanted. A faint guilt hangs around pleasure. The fix is modest: compare the fantasy with the day you actually had, and adjust by inches.",
  },
  "venus-pluto": {
    conjunction:
      "Love, for you, is all or nothing. You attach with your whole being, notice every shift in a partner's attention, and want to know the hidden things. Others sense a magnetic intensity and either lean in or step back. Loyalty that holds through the worst is your strength, along with a capacity to be changed by intimacy. Loosening the grip is the hard part: letting someone be separate without treating distance as betrayal.",
    sextile:
      "Depth is on offer in your relationships when you choose to go there. Putting the real question, staying through an uncomfortable talk, or giving your whole heart to a creative piece brings a richness the surface never gives. You also have a nose for what things and people are truly worth, once you apply it.",
    square:
      "Closeness stirs a fear of being left or controlled, and you defend against it with tests, silences, jealousy, or by taking charge of the bond. Attraction runs toward the forbidden and the complicated. Each upheaval strips away a pretense, which is its hidden purpose. You love with rare depth. Trust is what gets forged: wanting someone intensely while leaving their freedom, and your own dignity, intact.",
    trine:
      "Deep attachment comes to you without drama. You are comfortable with strong feeling, your own and other people's, and friends tell you things they tell no one else. There is a quiet magnetism in your presence and staying power in your loves. Intensity feels so normal that your influence over those who care for you goes unnoticed, by you most of all. Using it knowingly, and gently, is the refinement.",
    opposition:
      "Power struggles find you in relationships. A partner seems possessive, secretive, or overwhelming, or you are cast as the one who holds all the cards. Either way someone is trying to own what should be shared. These encounters change you more than calm ones could. Things even out once you recognize your own force of desire and stop meeting it only in other people's faces.",
    quincunx:
      "Fondness and intensity keep misjudging each other. A light flirtation turns heavy without warning, or a serious bond gets treated casually until jealousy flares from nowhere. You are never sure how much to invest. Regular honest check-ins, with yourself first, keep small resentments from compounding into a dramatic ending or a fixation.",
  },
  "mars-jupiter": {
    conjunction:
      "When you act, you act big. Drive and confidence are one muscle, so you start boldly, promise much, and assume it is going to work out, which often makes it so. You love a cause, a contest, a road trip, a dare. Courage with a sense of fun is what you offer. Aim and stamina are what you have to add: finishing the campaign you launched, and not picking fights on principle alone.",
    sextile:
      "Pair effort with a wider view and a door usually opens. Signing up for the course, taking the trip, pitching the idea: initiative backed by optimism is a combination that works for you. You are good at encouraging others into action too. It runs on demand, not by default.",
    square:
      "Your appetite for action outruns your sense of scale. You overcommit, overtrain, overstate, race toward a goal you chose in ten seconds, and then pay for the excess. Restlessness is constant. Yet you get more done than cautious people ever attempt. Repeated overreach eventually builds the missing skill, which is pacing: matching the size of the push to the size of the prize.",
    trine:
      "Effort and luck seem to like each other in your life. You move with easy confidence, recover quickly from setbacks, and enjoy physical activity, travel, and friendly competition. People trust your initiative because it comes without aggression. The risk is modest: since things mostly work out, you may never push to your limit or learn what you could do with a goal that scared you.",
    opposition:
      "Somebody is always egging you on or reining you in. You argue beliefs as if they were battles, meet rivals who exaggerate, or let another person's big plans set your direction. Competition excites you and now and then carries you too far. Your strength is the ability to rally a room. The balancing act is between conviction and combat: standing for something without needing an opponent to prove it.",
    quincunx:
      "Drive and hope pull at slightly different angles in you. You throw effort at things you do not believe in, or believe strongly and act half-heartedly. Bursts of overdoing alternate with flat patches. Checking, before each push, whether the action serves the larger aim saves you a great deal of wasted motion.",
  },
  "mars-saturn": {
    conjunction:
      "Your accelerator and your brake are bolted together. You act slowly, deliberately, and with great endurance, and you feel anger as a cold, controlled thing. Early on this may register as being blocked, or afraid to assert yourself. In time it becomes formidable discipline: you outlast everyone. What takes practice is telling when caution is wisdom and when it is fear, and letting some heat out before it hardens into resentment.",
    sextile:
      "Patience is a tool in your kit, there when you pick it up. Breaking a hard goal into steps, training on a schedule, or holding your tongue until the right moment all work well for you. Used on purpose, your effort gains staying power. Neglected, it shows only as a liking for things done properly.",
    square:
      "Every push meets a wall, inside you or out. You start, doubt, stop, then force it at the wrong moment. Authority figures frustrate you. Anger gets swallowed until it comes out harsh. This is the start-stop struggle of someone learning to use force precisely. Out of the repeated standoffs comes real competence: patience under pressure, strength you have tested, and timing nobody handed you.",
    trine:
      "Discipline comes without a fight. You work steadily, finish what you begin, and keep your temper where others lose theirs. People hand you the hard, long jobs because you are dependable under strain. Physical skill and craftsmanship suit you. The only cost is a life that runs too sensibly: you may take the safe route every time and never spend this endurance on a risk worth taking.",
    opposition:
      "It often feels as if someone else is holding you back: a boss, a parent, a partner who says no. Or you become the one who blocks. Will meets limit across a table. Much of that resistance is your own caution wearing another face. You are capable of sustained, serious effort. Set your own rules and deadlines, and outside authorities lose their hold on you.",
    quincunx:
      "Push and restraint never synchronize. You hold back when boldness was called for, then lunge after the moment has passed, and feel irritated at your own timing. Work habits swing between slack and strict. A workable rhythm comes from frequent small corrections: shorter tasks, clear stopping points, and honest notice of when you are stalling.",
  },
  "mars-uranus": {
    conjunction:
      "You move in bursts. Impulse and action are wired together, so decisions happen fast and you hate being told how or when. Under pressure you are quick, inventive, and startlingly brave. On an ordinary Tuesday you are restless and may snap without warning. Independence is the gift, along with a talent for breaking a stuck situation open. A half-second pause between the spark and the deed is all the discipline it needs.",
    sextile:
      "Trying a new method, taking the unconventional route, or acting on a bright idea before it cools usually works out for you. You are good in emergencies and with tools, quick without being rash. The inventiveness stays latent, though, until you deliberately do something differently.",
    square:
      "A live wire runs through your temper and your will. You rebel on reflex, quit suddenly, drive impatiently, and break things, including agreements, when you feel boxed in. Tension builds until something gives. The same charge makes you a fearless original. After enough abrupt ruptures you develop the craft of it: sending the jolt into sport, invention, or reform, where it does good instead of damage.",
    trine:
      "Quick reflexes and original moves come easily. You improvise well, pick up machines and techniques fast, and act on a hunch without fretting. Others see you as independent but not difficult. Freedom has seldom cost you much. That ease may leave your daring untested, a taste for novelty with no cause behind it, so give your inventiveness a problem hard enough to deserve it.",
    opposition:
      "Sudden clashes with other people punctuate your life. Someone acts erratically and you react, or you are the disruptor and they dig in. You attract the unpredictable and then fight it. Freedom is the real subject of these standoffs. You bring excitement and nerve to any partnership. Choose your own changes deliberately and you no longer need a collision to feel alive.",
    quincunx:
      "Will and the urge for change misfire by small amounts. You break routine at an inconvenient moment, then conform when a bold step was needed. Restlessness collects without an outlet and shows as fidgeting or abrupt remarks. Build in regular, harmless variety and something physical to do, and the awkward lurches get smaller.",
  },
  "mars-neptune": {
    conjunction:
      "Imagination is the fuel your drive runs on. You fight best for a dream, a person in need, or a piece of art, and lose steam when a task is merely practical. Anger is hard for you to locate, so it leaks out sideways as moodiness, lateness, or quiet withdrawal. You shine at inspired action: dance, music, film, service, anything that moves people. Honest, direct wanting, said plainly, is the part to practice.",
    sextile:
      "Picturing the performance beforehand, adding artistry to a physical skill, or putting your muscle behind a kind cause works well for you. Imagination and effort are willing partners here, and you soften your approach without losing effect. It takes a deliberate choice, since otherwise the sensitivity just idles.",
    square:
      "Wanting and acting get lost in mist. You chase a vision, lose heart, doubt your right to want it, and end up doing nothing or doing it secretly. Confrontation feels impossible, so you evade, and others call you slippery when you meant no harm. Testing a dream against small real steps is the cure for the discouragement, and it has to be learned. The reward is rare: will in service of something beyond yourself.",
    trine:
      "Grace enters whatever you do with your body or your will. You move fluidly, act on intuition, and sense the mood of a team or an audience without effort. Helping comes naturally and seldom leaves you bitter. Flowing around obstacles is so easy for you that pushing through one never gets practiced. Tie your imagination to a deadline now and then, and see what it produces.",
    opposition:
      "Whoever you team up with seems to blur your aim. You meet charmers, strugglers, and vague partners who drain your effort, or someone accuses you of dodging when you thought you were being kind. It is often unclear who wants what. You have a gift for acting on behalf of others. The seesaw is between surrender and assertion, and the middle is helping without disappearing while stating your own desire where it is heard.",
    quincunx:
      "Motivation shows up with nothing to aim at, or the vision comes with no push behind it: action and inspiration arrive on separate days. Effort sometimes goes to the wrong person or a lost cause. The remedy is ordinary: rest, a plain list, and a look at whether today's task still serves the dream.",
  },
  "mars-pluto": {
    conjunction:
      "Behind your will there is a furnace. When you decide, you commit totally, and you would sooner lose everything than back down. People feel the force even when you are silent. Anger, when it comes, is volcanic, so you usually keep a tight lid on it. Extraordinary stamina comes with it, and the power to start over from nothing. Your responsibility is to turn that force on yourself and your goals, never on people.",
    sextile:
      "When a task truly matters, you are able to call up a second, deeper gear. Digging into research, training past the plateau, or facing a hard truth head-on all reward you. You rebuild a project or a habit from the ground once you decide to. Without that decision, the strength stays in storage.",
    square:
      "A fight for control keeps erupting, with bosses, rivals, lovers, or your own compulsions. You push past every limit, refuse to yield, and sense threats quickly. Rage and ruthlessness are real temptations. So is exhausting yourself. Each crisis burns off something false and leaves you stronger. What gets built is command of your own intensity: knowing how much force a situation deserves, and stopping there.",
    trine:
      "Deep reserves of drive sit quietly at your disposal. You work hard for long stretches, stay calm in emergencies, and recover from defeats that would end another person's effort. Others sense you are not easily pushed. Because the power is steady and unshowy, you may underuse it, settling for goals far below your capacity. Aim it at something that needs everything you have.",
    opposition:
      "Power arrives in your life wearing other people's clothes. You run into bullies, manipulators, or immovable opponents, and are provoked into showing your own strength. Sometimes you are the one others fear. These contests are mirrors. You have enormous courage in a crisis. The balance lies in admitting your capacity to dominate and then choosing cooperation, so that not every disagreement turns into a duel to the finish.",
    quincunx:
      "Ordinary effort and deep compulsion keep different rhythms in you. You go at small matters with too much force, then feel oddly flat about big ones. Obsessive spells interrupt a normal week. Learning your own pattern, and easing off before the push becomes punishing, keeps your considerable drive working for you.",
  },
  "jupiter-saturn": {
    conjunction:
      "Everyone born within months of you shares this, because growth and limits meet only once in twenty years: 1961, 1981, 2000, 2020. In one life it reads as serious ambition, hope that insists on a plan, and a feeling of arriving as the times turn. It gets personal if your Sun, Moon, or an angle sits close by.",
    sextile:
      "This one belongs to everybody born in your season, a cooperative link between expansion and caution. For you it is practical optimism that has to be switched on: an adventure with a budget, a goal with dates. Close to your Sun, Moon, or rising sign, it becomes a personal talent for steady progress.",
    square:
      "Your birth fell about five years to either side of the twenty-year meeting of growth and restraint, so your whole class shares the strain. You feel it as hope and doubt arguing: expand, no, wait. Realistic timing is the craft it builds. Tied to your Sun, Moon, or an angle, it shapes your working life directly.",
    trine:
      "People born within several months of you share this agreement between faith and discipline. In practice you grow at a pace you are able to sustain and seldom bet more than you could carry. It may leave you content with moderate success. When your Sun or Moon joins the pattern, or it touches an angle, steadiness becomes a defining trait.",
    opposition:
      "Halfway through each twenty-year cycle, around 1970, 1990, and 2011, the urge to expand faces the urge to consolidate. If that is when you arrived, you see-saw between big plans and second thoughts, through bosses or mentors who take the other side. Should it fall across your Sun, Moon, or an angle, finding the middle becomes a life theme.",
    quincunx:
      "A cohort born within weeks of you carries this awkward angle between optimism and caution. Yours shows as mistimed confidence: bold when care was needed, careful when the door stood open. Frequent recalibration helps. It matters most when the Sun, the Moon, or an angle of your chart is drawn into it.",
  },
  "jupiter-uranus": {
    conjunction:
      "Roughly every fourteen years (1969, 1983, 1997, 2010, 2024) expansion meets sudden change, and everyone born that year carries the mark. In you it is a restless appetite for breakthroughs, lucky leaps, and ideas ahead of their time. With the Sun, Moon, or an angle nearby, you are the one who jumps first.",
    sextile:
      "Children born across the same few months share this friendly link between opportunity and invention. Your portion is an openness to the new that pays when acted on: the odd course, the unusual contact. It turns into a personal signature only where it meets your Sun, Moon, rising sign, or the top of your chart.",
    square:
      "A couple of times in each fourteen-year cycle, growth and upheaval collide, and those born under it share an itch for freedom at any price. You may overreach, quit on impulse, or stake everything on the untested, and gain judgment from the fallout. The pattern bites hardest when your Sun, Moon, or an angle is caught in it.",
    trine:
      "Luck and originality run together smoothly for your birth cohort. Personally, change usually arrives as a welcome surprise, and you adapt without much fuss. The ease makes waiting for a windfall tempting. If it connects to your Sun, Moon, or an angle, inventive optimism is part of your character and not only of your era.",
    opposition:
      "About seven years after each meeting of expansion and disruption (1976, 1989 to 1990, 2003, 2017), the two face off. People from those years swing between settled beliefs and the urge to overturn them, frequently provoked by someone unpredictable. Where it crosses your Sun, Moon, or an angle, the restlessness is yours and needs a constructive outlet.",
    quincunx:
      "Only those born in a narrow window near you have this odd angle between enthusiasm and rebellion. You get excited about changes that do not fit your larger plans, and must keep revising. Give it weight only when the Sun, Moon, or an angle of your chart is involved.",
  },
  "jupiter-neptune": {
    conjunction:
      "Every thirteen years or so (1971, 1984, 1997, 2009, 2022) belief meets imagination, and a whole school year is born idealistic. You carry generous faith, a taste for the mystical or the cinematic, and a habit of promising more than is real. It becomes your own story when it sits on your Sun, Moon, or an angle.",
    sextile:
      "Your classmates share this mild, helpful tie between hope and compassion. In your own life it works when used: volunteering, a contemplative practice, art with meaning. Otherwise it is a soft spot for good causes. Near the Sun, Moon, or an angle, it grows into inspiration you are able to rely on.",
    square:
      "Babies of the same stretch of months share inflated hopes pulling against clear sight. You are prone to believing the beautiful story, overextending kindness, or drifting toward escape, and disappointment does the correcting. Discernment is what it builds. The effect is strongest if your Sun or Moon, or the rising or highest point of your chart, is part of the picture.",
    trine:
      "Faith and imagination agree here, a gentle gift spread across everyone your age. You find meaning easily, give people the benefit of the doubt, and feel carried by something kind. It demands nothing, so it may stay a pleasant mood. Linked to your Sun, Moon, or an angle, it shows as real vision or a quiet spiritual ease.",
    opposition:
      "Midway through the thirteen-year cycle (1977, 1990, 2003, 2015) grand belief faces boundless dream. Those years produce people who meet gurus, rescuers, and too-good offers, and who sort inspiration from wishful thinking by way of others. If your Sun, Moon, or an angle lies on this axis, the sorting is personal and lifelong.",
    quincunx:
      "A slim band of birthdays around yours carries this slight misfit between conviction and fantasy. Your beliefs and your daydreams never quite describe the same world, so you keep editing one to suit the other. Mostly it hums in the background, louder when the Sun, Moon, or an angle takes part.",
  },
  "jupiter-pluto": {
    conjunction:
      "About every twelve or thirteen years (1968, 1981, 1994, 2007, 2020) growth meets raw power, and everyone born in that year shares a hunger to make a large mark. In you it is ambition with depth, faith that survives ruin, and a risk of zeal. It turns personal when it stands beside your Sun, Moon, or an angle.",
    sextile:
      "Your age group shares a constructive link between confidence and deep resolve. You reach it through effort: research, reform, rebuilding something that failed. Left unused it is only a hunch that you could do more. Contact with your Sun, Moon, rising sign, or the top of your chart makes it a working strength.",
    square:
      "Expansion strained against the drive for control when you were born, and your peers share the resulting all-or-nothing ambition. You push beliefs hard, resist being told the limits, and learn the ethics of influence by overstepping. It is felt most by those whose Sun, Moon, or chart angles are pulled into it.",
    trine:
      "An entire cohort gets this quiet alliance of optimism and power. For you, large efforts gather momentum without much strain, and you come back from loss with your faith intact. It may tempt you to assume success. When it reaches your Sun, Moon, or an angle, people notice a natural, unforced authority.",
    opposition:
      "Around six years after each meeting of growth and power (1975, 1988, 2000 to 2001, 2013 to 2014), the two pull apart. Arriving in one of those years, you run into people who preach, dominate, or tempt you with scale, and must decide what you believe when pressed. On the Sun, Moon, or an angle, this is a private contest.",
    quincunx:
      "Hope and compulsion sit slightly out of joint for anyone born in the same short span. You aim high and then feel driven by motives you did not choose, or the reverse. Honest review of why you want a thing keeps it useful. It rarely dominates unless your Sun, Moon, or an angle participates.",
  },
  "saturn-uranus": {
    conjunction:
      "Order and revolt met in 1942 and in 1988, the second opening a run of meetings among Saturn, Uranus and Neptune lasting to 1993. Born near either date, you belong to a group that rebuilds structures instead of obeying or smashing them. Privately it is duty straining against freedom, sharpest if your Sun, Moon, or an angle is close.",
    sextile:
      "Whoever was born in the same year or so (1996 and 2025 to 2026 are recent cases) shares this workable truce between tradition and innovation. You are able to modernize something without wrecking it, once you make the effort. It becomes a marked personal skill only in contact with your Sun, Moon, or the rising or highest point of your chart.",
    square:
      "Twice in each forty-five-year cycle (1952, 1976, 1999 to 2000, 2021) the old order and the new grind together. Coming from one of those years, you feel rules as a provocation and freedom as a risk, and break and rebuild until both get their due. Your Sun, Moon, or an angle in the mix makes it a daily struggle.",
    trine:
      "Certain birth years (1972 to 1973, 2002 to 2003, 2016 to 2017) hold discipline and originality in easy agreement. You find it natural to give a new idea a sturdy form, and to update a tradition without resentment. The comfort may hide the gift. Touching the Sun, Moon, or an angle, it turns into visible, practical inventiveness.",
    opposition:
      "In 1965 to 1967 and in 2008 to 2010, authority and rebellion stood face to face. You meet the conflict in other people: the rigid boss, the reckless friend, each holding half of you. Integration means being both reliable and free. It presses hardest where your Sun, Moon, or an angle falls on the line.",
    quincunx:
      "Structure and change sit at an uneasy angle for everyone born in your short window. You tighten up when you ought to experiment and experiment when you ought to commit, then readjust. For most it is faint. A link to the Sun, the Moon, or the rising or highest point of the chart brings it into everyday choices.",
  },
  "saturn-neptune": {
    conjunction:
      "Form met dream in 1952 to 1953, in 1989, and in 2026. Everyone born around those dates shares the task of making ideals real, and the ache when reality falls short. You may swing between devotion and disillusion, or quietly build something you hold sacred. It is yours in particular when the Sun, Moon, or an angle stands near it.",
    sextile:
      "Practicality and imagination assist each other for all who share your birth year. With effort you give a vision a schedule, or bring gentleness into hard work. It suits craft, music, and caregiving done well. By itself it stays in the background, and steps forward where your Sun, Moon, or an angle connects to it.",
    square:
      "Those who arrived around 1962 to 1963, 1979 to 1980, 1998 to 1999, or 2015 to 2016 share a quarrel between facts and faith. You doubt your dreams, or dodge your duties, and feel guilty either way. Over time it produces grounded compassion. How heavily it sits depends on whether it also grips your Sun, Moon, or an angle.",
    trine:
      "Realism and idealism cooperate in your year group. You know how to make a kindness practical and how to keep a discipline humane, and you rarely mistake fantasy for a plan. It is so undramatic you may overlook it. Joined to your Sun, Moon, or an angle, it shows as calm, usable wisdom.",
    opposition:
      "During 1971 to 1972 and 2006 to 2007, hard reality stood opposite the longing to dissolve it. In your life the pair turn up as people: the cynic and the dreamer, the drifter and the enforcer. Holding both keeps you sane and kind. Sitting across your Sun, Moon, or an angle, the tension is intimate, not historical.",
    quincunx:
      "Duty and dream are misaligned for a narrow set of birthdays that includes yours. You feel obliged where you hoped to be inspired, and vague where firmness was required, in small recurring ways. Naming which is which is the habit to keep. Expect it to matter mainly if the Sun, Moon, or an angle is engaged.",
  },
  "saturn-pluto": {
    conjunction:
      "Births near 1947, 1982, and 2020 share a rare meeting of endurance and upheaval, one that marks hard turns in history. Your cohort grows up serious, resilient, and wary of power. In you it reads as grim determination and a capacity to start again after loss. Pressed against your Sun, Moon, or an angle, it colors your whole character.",
    sextile:
      "Discipline and depth cooperate steadily for people born in the same year or two as you. When you apply yourself, you concentrate for long periods and rebuild what has broken down. It does not announce itself. Aimed at your Sun, Moon, or an angle, it becomes quiet, dependable toughness.",
    square:
      "Control and compulsion ground together in the mid 1950s, 1973 to 1974, 1993 to 1994, and 2009 to 2010. Born then, you know pressure early: fear of loss, strict inner rules, a need to stay in command. Hardship turns into strength you have earned. It runs your life only when the Sun, Moon, or an angle is bound to it.",
    trine:
      "Persistence and deep resolve work as unforced partners across your age group. You handle heavy responsibility without drama and are hard to frighten off a long task. Since it rarely creates trouble, it rarely gets noticed. Fastened to your Sun, Moon, or an angle, it gives you real authority in a crisis.",
    opposition:
      "The wish for security faced forces that tear things down in 1931, 1965 to 1966, and 2001 to 2002. Carrying this, you meet power struggles through institutions and strong-willed people, and learn where to yield and where to stand. Laid over your Sun, Moon, or an angle, the confrontation happens in your own house.",
    quincunx:
      "Caution and obsession sit at an awkward slant for those born within the same brief stretch. You clamp down on things that needed release and let go of things that needed guarding. Adjust in small steps. It stays faint unless the Sun, Moon, or the rising or highest point of your chart is a party to it.",
  },
  "uranus-neptune": {
    conjunction:
      "Anyone born between about 1989 and 1996 has this once-in-171-years meeting, exact in 1993. Your generation grew up while old certainties dissolved and networks rewired daily life. In one person it is a blend of idealism and restlessness about how things are done, vivid only where it touches your Sun, Moon, or an angle.",
    sextile:
      "Invention and imagination cooperated through the mid and late 1960s and are doing so again from 2025, so whole school years share this. You may find technology and vision easy to combine once you try. It is generational wallpaper unless your Sun, Moon, or an angle is linked.",
    square:
      "The mid 1950s set the urge to break free against the urge to believe, and everyone of that age carries it. Many questioned inherited faiths and invented their own. In you it shows as ideals repeatedly overturned and rebuilt. Your Sun, Moon, or an angle has to touch it before it describes you and not just your decade.",
    trine:
      "From the late 1930s to the mid 1940s, change and vision ran in step, even as the world was at war. That cohort got an instinctive faith in progress and in rebuilding. As an individual you hold it lightly, unless it meets your Sun, Moon, or the rising or highest point of your chart, where it becomes inspired adaptability.",
    opposition:
      "Last exact around 1908, this face-off between upheaval and dream belongs to almost nobody living and returns about 2080. It describes an era torn between revolution and nostalgia.",
    quincunx:
      "Very few living people carry this awkward angle between invention and imagination, formed in the mid 1920s and due again in the 2060s. Where it appears, progress and faith sit uneasily side by side and need continual small reconciliations. A close tie to the Sun, Moon, or an angle is what makes it a personal matter.",
  },
  "uranus-pluto": {
    conjunction:
      "If you were born between about 1962 and 1969, you share the meeting of revolution and deep transformation, exact in 1965 and 1966. Your generation arrived amid upheaval and carries an instinct to overhaul what no longer works. One person feels it as periodic urges to tear up and start clean, strongest near the Sun, Moon, or an angle.",
    sextile:
      "Two age groups carry this cooperative link, formed in the early 1940s and again in the mid 1990s. It lends an ease with radical change: you update your life without too much mourning, when you choose to. It becomes a noticeable trait where your Sun, Moon, or an angle joins in.",
    square:
      "Births in the early 1930s have this, as do children born from 2010 to 2017 (exact seven times between 2012 and 2015). It marks people formed while systems broke and were remade. In you it is a stubborn impatience with stale authority, and it reads as temperament only if your Sun, Moon, or an angle is struck by it.",
    trine:
      "Reinvention and deep renewal flowed together in the early 1920s and do so again from 2026 to 2028. Those born under it adapt to sweeping change as if it were ordinary weather. For one person it is resilience in transitions, most visible in charts where the Sun, Moon, or the rising or highest point shares the pattern.",
    opposition:
      "Exact in 1901 and 1902, this standoff between rebellion and buried power has no living carriers. It returns in the late 2040s, for children born amid contests over control.",
    quincunx:
      "Formed just before the First World War and due again in the mid 2030s, this uneasy angle ties sudden change to deep compulsion, with constant adjusting in between.",
  },
  "neptune-pluto": {
    conjunction:
      "This meeting comes about every 492 years, most recently in 1891 and 1892, so no one alive carries it. It seeds a civilization's new dreams and new fears together.",
    sextile:
      "Nearly everyone born since the 1940s has this, the longest-running pattern in modern charts, and it continues into the 2030s. It ties shared imagination to shared transformation, quietly, as a standing chance for renewal that each person has to take up. It says little about you alone, unless it forms a tight link with your Sun, Moon, or an angle.",
    square:
      "Not formed since the late 1810s and not due until the 2060s. It describes a generation whose ideals and compulsions grind together until its beliefs are rebuilt.",
    trine:
      "Held for much of the 1700s and absent since, this returns late this century. It gives an era easy traffic between its dreams and its power to remake itself.",
    opposition:
      "The last one fell in the mid 1600s, and the next lies well into the 2100s. It sets a world's visions directly against its drive to destroy and renew.",
    quincunx:
      "Unseen since the 1600s and far off in the future, this strained angle joins longing and upheaval that share no common language, leaving a generation to translate between them.",
  },
};
