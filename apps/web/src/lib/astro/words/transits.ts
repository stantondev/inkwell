/**
 * Inkwell's words for transits: where a planet is in the sky now, compared with
 * where a planet stood at a person's birth.
 *
 * Written for reflection, not prediction. Each text describes what a period tends
 * to feel like and what it is good for. None of them says what happens.
 *
 * TRANSITS is keyed by the moving planet, then the birth planet or point it
 * touches, then the kind of contact: blend (conjunction), ease (trine or sextile),
 * friction (square or opposition).
 */

type Planet = "sun" | "moon" | "mercury" | "venus" | "mars" | "jupiter" | "saturn" | "uranus" | "neptune" | "pluto";
type Target = Planet | "asc" | "mc";
export type Trio = { blend: string; ease: string; friction: string };

export const TRANSITS: Record<"jupiter" | "saturn" | "uranus" | "neptune" | "pluto", Record<Target, Trio>> = {
  jupiter: {
    sun: {
      blend: "Once every twelve years your sense of self gets more room. Confidence comes without effort, people seem readier to say yes, and plans look possible. Start the thing you have postponed. The cost is overreach: promising more than one person can carry.",
      ease: "Life seems to lean your way for a few weeks, with little pushing. You like yourself a little more, and others respond to it. Ask, apply, show your work. Because nothing resists, the whole stretch slips by unnoticed unless you spend it.",
      friction: "Confidence outruns judgment for a while. Your circumstances look small beside you, which helps you attempt things and tempts you to overstate, overbook, and overdraw on goodwill. Useful for breaking a too-small pattern, provided someone you trust checks your math.",
    },
    moon: {
      blend: "Feelings run generous and close to the surface. Home, family, and food all want more of you, and comfort is easy to give and to take. A warm season for hosting or mending a rift. Moods swell too, the tender ones included.",
      ease: "A contented few weeks, emotionally. Being looked after comes naturally, as does looking after others, and small domestic pleasures land well. Visit family, nest, rest without guilt. Comfort makes you a bit lazy, and that is the worst of it.",
      friction: "Emotions get bigger than the occasion. You overfeed, overgive, or take a passing mood for the whole truth, and family matters balloon. Still, something long held in finally gets said, and the kindness underneath it is sincere.",
    },
    mercury: {
      blend: "Your mind opens its windows. Ideas arrive in bunches, you talk more, read more, and see how small facts fit a larger picture. Excellent weeks for learning, writing, planning, and pitching. Details slip, so reread before you send.",
      ease: "Conversation flows and learning comes without strain. You find the right words, understand a subject you had been circling, and feel curious about distant places. Spend it on study, travel plans, or the letter you keep meaning to write.",
      friction: "Big talk is the hazard of these weeks. You think in sweeping terms, agree to too many plans, and skip the step where facts get checked. Your thinking does get bolder, which has value. Write promises down before you make them.",
    },
    venus: {
      blend: "Sweetness is easy to come by. You feel more attractive, more sociable, and readier to enjoy what is in front of you, and people warm to you in return. Plan the date or the party, and make something beautiful. Indulgence is the only catch.",
      ease: "An easy, sociable stretch that favors enjoying people. Affection flows without negotiation, company appeals, and your taste is sure. Nothing dramatic happens, which is the point. Say yes to company, and let someone treat you without keeping score.",
      friction: "Pleasure gets greedy. You want more affection, more treats, more praise than the moment offers, and may promise devotion or splurge to get it. Enjoy the appetite. Notice where you are being lavish to avoid a plainer conversation.",
    },
    mars: {
      blend: "Drive and optimism meet, and you feel equal to twice your usual load. Courage is cheap right now, which suits a bold start, a physical challenge, or a hard ask. Swagger comes with it: winning matters a little too much.",
      ease: "Effort comes more readily than usual. You have stamina, good timing, and a cheerful sort of nerve, so tasks that needed a push get one. Compete, launch, or simply clear a backlog while the wind is behind you.",
      friction: "Raring to go, and not inclined to measure first. Impatience and a taste for risk run high, so you pick fights or projects bigger than they looked. Pour it into one demanding goal, and let somebody tell you to slow down.",
    },
    jupiter: {
      blend: "Hope refills. The planet of growth is back where it stood at your birth, as happens every twelve years, and you sense what you want next and feel entitled to reach for it. Choose a direction now. Discipline belongs to later years.",
      ease: "Belief and circumstance are on speaking terms. What you already trusted about life gets a small confirmation, and openings fit the person you have become since your last growth spurt. Pleasant weeks, easily wasted by coasting.",
      friction: "A growth cycle reaches its checkpoint. Something you expanded into three or six years ago now feels too big, too thin, or not big enough, and you itch to adjust it. Trim an overgrown commitment, or stretch a cramped one.",
    },
    saturn: {
      blend: "Relief arrives where you have felt most burdened. A duty sits lighter, a long effort seems more worthwhile, or you simply view your limits with more humor. Careful growth is favored: adding to something already built instead of starting from nothing.",
      ease: "Patience is rewarded in small, practical ways. Structures you set up hold their shape and let you do a bit more inside them. Sensible plans find footing, an elder's advice is worth seeking, and a commitment bears enlarging by one notch.",
      friction: "Part of you wants out and part of you knows the rules. Restlessness presses against obligation, leaving you either hemmed in or guilty for wanting more. Use the tension to renegotiate one duty honestly. Storming off wastes it.",
    },
    uranus: {
      blend: "A jolt of freedom, and for once little holds you back. You want to do the thing nobody expects, and sudden interests, odd friends, and bright ideas show up together. Say yes to the experiment. Keep your old life within walking distance.",
      ease: "Change comes in a friendly form. An unusual interest, a new tool, or a different crowd makes your life a little wider without upending it. Curiosity is well served. Try the unfamiliar route while trying costs you almost nothing.",
      friction: "You itch to break something loose. Routine feels insulting, and a sudden urge to quit, leap, or reinvent yourself seems wiser than it is. The impulse points at an actual cage. Loosen one bar deliberately before restlessness chooses for you.",
    },
    neptune: {
      blend: "Faith swells. Compassion comes quicker, imagination runs richer, and you are surer that things mean something, which is lovely for art, prayer, music, and giving. Realism thins out, though. Enjoy the vision, and save large promises for a clearer week.",
      ease: "Goodwill and imagination run together gently. Music, strangers, and stories move you more than usual, and your hopes seem backed by something larger. Give the weeks to creative work, a retreat, or generosity that expects nothing back.",
      friction: "Rose-colored weeks. You want to believe the best version of a person, a scheme, or yourself, and inconvenient facts go blurry. The idealism shows what you long for, so it is worth noting. Hold off on rescuing anyone.",
    },
    pluto: {
      blend: "Ambition catches a strong tailwind. You want real influence over something and have the nerve to dig for it, whether that means standing at work or a thorough change in yourself. Reform and rebuilding are what it serves. Watch the urge to win at any cost.",
      ease: "Leverage is yours for a few weeks. Efforts to improve, repair, or take charge of a situation meet less resistance, and people sense you mean it. Clear out what is finished, and put yourself behind what has roots.",
      friction: "Wanting more turns into wanting control. You push hard for your view, bristle at authority, or fix on one big prize. Enough force is on hand to shift a stuck situation. Aim it at the problem, not at whoever stands in the way.",
    },
    asc: {
      blend: "You come across as larger, warmer, and more relaxed, and people respond in kind. A fresh twelve-year round of self-presentation starts here. Meet strangers, change your look, go first. You take up more room, for better and worse.",
      ease: "People find you easy to like right now. Your manner is generous, first meetings feel natural, and accepting help comes easier. Introduce yourself, travel, or let a partner's good mood carry you both for a while.",
      friction: "Your whole manner promises a little too much. Enthusiasm reads as overselling, or a partner's big plans crowd yours and you say yes to be agreeable. Fine weeks for widening your circle. Keep your calendar honest while you do.",
    },
    mc: {
      blend: "Your public side gets a lift. You feel ready for more visibility, more responsibility, or a bigger definition of your work, and others are inclined to see you that way. Ask for the larger role. Be sure you want what comes with it.",
      ease: "Work and reputation run smoothly for a few weeks. Superiors seem receptive, your effort is easier to show, and home life sits comfortably behind what you are doing out in the world. Put your name forward. No forcing is required.",
      friction: "Ambition and the rest of your life compete for room. You take on too much at work, or feel that home and family hold back a bigger plan. The appetite is sound. The task is choosing which growth you can actually house.",
    },
  },

  saturn: {
    sun: {
      blend: "Life gets serious about who you are. You feel older, more alone with your choices, and less able to coast on charm or habit. It wears you out and clears your sight. What you build on purpose in these months has weight, and what was only for show stops mattering.",
      ease: "Steady, unglamorous competence. You know what your job is and you do it, and discipline costs less than usual. Nobody applauds, but foundations get poured. Give these months to the long project that needs attendance more than inspiration.",
      friction: "Resistance meets you at every turn, or seems to. Confidence dips, recognition is slow, and you feel judged by bosses, by a father figure, or by yourself. It tests what you really want. Do less, do it properly, and drop what was only for approval.",
    },
    moon: {
      blend: "A sober, sometimes lonely season of growing up emotionally. Comfort is harder to find in the usual places, and old family feelings want plain facing. You learn to look after yourself as an adult would. What it builds is the ability to steady your own heart.",
      ease: "Feelings are manageable and routines hold. In this calm, somewhat plain stretch, home life gets organized, a habit finally sticks, and carrying what you carry seems within your strength. Not exciting. Restful in the way order is restful.",
      friction: "Duty sits on your chest. Support seems far off, you are more guarded than you want to be, and you read coldness into other people's silence. Needs you have neglected start complaining. Name one of them in these months and tend it without apology.",
    },
    mercury: {
      blend: "Thinking slows down and gets exact. Small talk loses its appeal, worries look larger, and you would sooner say one true thing than ten clever ones. Your mood pays for it, while study, editing, and any writing that has to hold up all benefit.",
      ease: "Concentration comes easily. You can sit with a dense subject, organize your notes, and finish the dull middle of a mental task. Conversations turn practical and plans come out realistic. Learn a skill step by step while this lasts.",
      friction: "Words come hard. You second-guess what you say, hear criticism in neutral remarks, and feel every delay and form as a personal obstacle. The gloom is partly a trick of the light. Check facts, simplify the message, and postpone only what truly needs more thought.",
    },
    venus: {
      blend: "Affection gets weighed. You look at your relationships and pleasures with a cool eye, notice where you give more than you get, and feel the distance in any bond running on habit. Lonely at moments. Clarifying about who and what you value enough to commit to.",
      ease: "Love takes a practical form. Loyalty, reliability, and showing up count for more than romance, and a relationship or friendship feels solid under your feet. Suits commitments made with open eyes, and the careful finishing of creative work.",
      friction: "Feeling unloved comes more easily than usual, or unlovely. Obligations crowd out pleasure, and a partner or friend seems distant, critical, or simply busy. Some of it is a true imbalance that deserves a frank talk. Some is only a cold mood.",
    },
    mars: {
      blend: "Drive meets a brake. Effort feels like pushing a loaded cart, anger has nowhere to go, and results come slowly. Used well, this is how endurance gets built: one hard, measured task after another. Forcing matters mostly produces frustration.",
      ease: "Disciplined effort is available on demand. You work methodically, pace yourself, and stay with a tough job long after enthusiasm would have quit. Ideal for training, building, repairing, and anything that rewards patient strength over speed.",
      friction: "Blocked and irritable describes it. You want to act and something says no: a rule, a superior, a lack of means, your own caution. Tempers run cold and stubborn. Pick the single obstacle you can move and lean on it steadily.",
    },
    jupiter: {
      blend: "Optimism meets an auditor. Plans that were mostly hope shrink to workable size, and beliefs you have repeated for years have to earn their place. Deflating at first, then practical: you find out which ambitions you are willing to work for.",
      ease: "Vision and patience cooperate. You see a way to grow that is also realistic, and you are willing to take it in stages. Plan long range, teach, study, or give an old dream a schedule.",
      friction: "Growth feels stalled, or earlier expansion now has to be paid for in effort. You swing between wanting more and doubting you deserve it. Cut one goal down to something you would actually do weekly, then do it.",
    },
    saturn: {
      blend: "Around 29 and again near 58, the timekeeper completes a lap. You take stock of what you have built and how much of it you chose. Arrangements made to please others chafe badly. The ones that are truly yours firm up under the pressure.",
      ease: "You and your responsibilities are on good terms. Structures you chose some years back are working, and keeping them up feels like competence instead of burden. A settled period that favors consolidating, mentoring, and modest long-term commitments.",
      friction: "Some structure in your life is under strain, and you feel it as pressure, weariness, or a nagging sense of being behind. These checkpoints recur about every seven years. Reinforce it, renegotiate it, or put it down so the rest stands.",
    },
    uranus: {
      blend: "Your wild streak gets a job. The part of you that insists on freedom has to prove it can build something, and rebellion without a plan starts looking thin. Uncomfortable, productive months for turning an odd idea into a working thing.",
      ease: "Change and stability are, for once, allies. You can update a part of your life in an orderly way, keeping what works and replacing what does not. Modernize a routine, a tool, or a long-held position while both sides agree.",
      friction: "The old way and the new way both have a grip on you. One day you are caged, the next frightened of your own restlessness, and authority seems to block each exit. Small, deliberate reforms relieve more pressure than a dramatic break.",
    },
    neptune: {
      blend: "Dreams meet the facts. Illusions you have leaned on lose their glow, which feels like disenchantment, and a vague longing demands a form. Sad in places. It is also when an ideal becomes a practice: the song written down, the faith lived daily.",
      ease: "Imagination gets a spine. You give a dream practical shape without killing it, and spiritual or creative habits are easier to keep. These months belong to craft, service, and commitments nobody else needs to see.",
      friction: "Doubt seeps into what you believed in. Discouragement sets in, along with shapeless guilt or fear, and you cannot tell which hopes were ever sound. Nothing here is a verdict. Sort the ideals worth keeping from the fog you used to hide in.",
    },
    pluto: {
      blend: "Pressure goes deep. You feel the weight of forces you do not control, and a compulsion, fear, or power struggle you have managed around now demands serious work. It gets grim. It also builds a toughness and self-command that lighter seasons never do.",
      ease: "Unusual staying power is on hand. Hard, thorough work on a stubborn problem becomes possible, whether a habit, a backlog, or a neglected corner of your psyche. Anyone rebuilding from the ground up is well served.",
      friction: "Control is the sore point. Circumstances or someone with more power squeeze you, and your own urge to clamp down grows in response. Endurance serves better than force. Release what is already gone and guard what matters.",
    },
    asc: {
      blend: "The mirror shows someone more serious. A long cycle of building yourself in public begins, usually with a pared-down feeling: fewer masks, more responsibility, a wish for less clutter. Others notice your gravity. Lightness has to be chosen on purpose.",
      ease: "You carry yourself with quiet authority. People find you reliable, commitments to partners feel workable, and self-discipline in how you present yourself takes little effort. Formalize an agreement, or settle into a role you mean to keep.",
      friction: "Other people feel like work. A partner, a rival, or a demanding collaborator holds up a standard, and you see where you have dodged your half of a bargain. You may come across as stiff. Honest terms, plainly stated, ease most of it.",
    },
    mc: {
      blend: "Working life reaches a summit of responsibility. What you have built over many years is on view, and you answer for it to bosses, to the public, or to your own standards. Heavy and dignifying. You find out what your name stands for.",
      ease: "Vocation moves at a steady walk. You know your role, people in charge find you dependable, and patient effort is what counts. Take on a duty you can keep, tidy your professional house, and strengthen the private base underneath it.",
      friction: "Ambition and private life pull in opposite directions. Work demands more than feels fair, or home and family duties limit what you are free to pursue, and you feel judged on both fronts. Decide what is actually yours to carry, and shoulder that squarely.",
    },
  },

  uranus: {
    sun: {
      blend: "Something in you refuses to keep playing the old part. For a couple of years you feel restless, electric, and unwilling to live by anyone's script, your own included. The excitement and the instability come as a pair. You are finding out who you are when nobody assigns the role.",
      ease: "Freedom comes without a fight. You are more yourself, try new things with little fear, and find that others accept the changes. A bright, inventive period for updating your life while you can do it calmly.",
      friction: "Restlessness turns into revolt. You chafe at authority, routine, and any identity that feels like a costume, and you jolt people who thought they knew you. The urge for freedom is legitimate. The skill is changing course without burning the map.",
    },
    moon: {
      blend: "Emotional ground shifts under you. Moods flip quickly, old comforts stop comforting, and you crave distance from family patterns you have lived inside for decades. Home feels unsettled. Feelings that had gone stale come free, along with habits that only resembled safety.",
      ease: "Feelings loosen up pleasantly. You are willing to change a domestic routine, try a different way of looking after yourself, or let family members surprise you. A fresh breeze through the house, with nobody slamming doors.",
      friction: "Jumpy and hard to soothe: that is the mood. Closeness seems smothering one day and its absence stings the next, and you stir up scenes at home just to feel air move. Name the freedom you want before breaking a comfort you still rely on.",
    },
    mercury: {
      blend: "Your mind rewires itself. Thoughts come fast and sideways, old opinions stop convincing you, and you say things that surprise even you. Brilliant for invention, new studies, and seeing a problem fresh. Sleep on anything you feel compelled to announce.",
      ease: "Insight shows up unbidden. You pick up new technology, languages, or ideas with unusual speed, and conversations spark in directions you had not planned. Learn the thing that once seemed too strange or too technical for you.",
      friction: "Nerves hum. Your attention scatters, you interrupt, and you lose patience with anyone who thinks slower or more conventionally. Some original thinking is trying to get through. Catch it in a notebook and argue less with the people nearby.",
    },
    venus: {
      blend: "What you find attractive changes, sometimes overnight. You want more room in love, are drawn to unusual people and styles, and grow bored with affection that runs on routine. Thrilling and unreliable. Be honest about desire, and let your taste refresh itself.",
      ease: "Novelty sweetens your pleasures. You notice people outside your usual type, experiment with how you dress or what you make, and existing relationships take a little surprise well. Light, flirtatious, and low on drama, as these things go.",
      friction: "Closeness and freedom argue. A relationship fences you in, or someone exciting and unavailable draws you, and your tastes swing in ways that puzzle you. The restlessness is right about what has gone flat. It is a poor judge of replacements.",
    },
    mars: {
      blend: "A live wire runs through everything you do. You act on impulse, resent every restraint, and have sudden bursts of courage or temper. It breaks inertia and gets you doing what you feared to try. Haste trips you up, so build a pause into big moves.",
      ease: "Action comes quick and inventive. You find new ways to do physical or competitive things, take initiative without overthinking, and enjoy a clean sense of independence. Start something on your own terms while the mood is this lively.",
      friction: "Patience is in short supply. Thwarted and touchy, you snap at being told what to do and want to force a change this minute. Underneath is a fair demand to run your own life. Burn off the charge, then decide what you are rebelling for.",
    },
    jupiter: {
      blend: "Horizons blow open. A sudden chance, belief, or wanderlust makes your old plans look timid, and you feel bold enough to leap at it. Wonderful for growth you could never have scheduled. Keep one foot on a floor you have tested.",
      ease: "Good surprises fit into your life with little fuss. A new idea, a trip, or an unfamiliar crowd widens your outlook, and you are willing to follow it. Notice which door opened, since openings this gentle are easy to walk past.",
      friction: "Too much freedom, too fast, is what you want. Grand schemes, sudden conversions, and impatience with every limit run high, and restlessness passes for vision. Part of it is true: your beliefs need airing. Test the big idea small before rearranging your life around it.",
    },
    saturn: {
      blend: "The walls you built take a shaking. Rules, routines, and defenses that kept you safe start to feel like a cell, and your own impatience rattles them. Frightening for the cautious part of you. It lets air into a life that had gone rigid.",
      ease: "Renovation without demolition is possible. Old commitments take new methods well, and you are free to drop a rule that no longer serves while keeping the discipline behind it. Practical innovation is the gift of this year or two.",
      friction: "Security and freedom are at odds. One part of you clings to the known arrangement while another would happily knock it over, and the strain shows as friction with authority. Loosen the structure on purpose, a joint at a time, so it bends.",
    },
    uranus: {
      blend: "Only at the very start of life and again around 84 does this planet stand where it stood at your birth. The later meeting has an unburdened quality: you have lived one full round of your own originality and owe nobody a performance.",
      ease: "Change fits your age. Around 28, and again in your mid-fifties, you feel free to update yourself without a crisis, trying a new field, look, or way of living because it interests you. Low stakes, high curiosity. Worth using.",
      friction: "A generational alarm clock. Near 21, near 42, and again in your sixties, you compare the life you have with the one you wanted and want, sharply, to change it. The midlife version is famous. The wish beneath it is to feel awake.",
    },
    neptune: {
      blend: "Something stirs your inner world. Dreams turn vivid, intuition flickers on, and beliefs you absorbed from your generation come loose. You lose your bearings and find inspiration in the same week. Fertile years for art, spiritual curiosity, and questioning what you took on faith.",
      ease: "Imagination picks up new signals gently. You are drawn toward ideas, music, or practices that widen your sense of what counts as possible, and nothing forces the issue. More a hum of inspiration behind your days than a felt event.",
      friction: "Ideals and sudden insights collide in odd ways. A belief disappoints you, or a new vision sweeps you up before you have examined it. Stay curious and slow. The confusion is old certainty being reshuffled.",
    },
    pluto: {
      blend: "Deep, buried pressure breaks the surface. An urgent wish to overhaul something fundamental takes hold, and what you kept under control no longer stays put. Few passages are this intense. It favors radical honesty with yourself about power, desire, and what you have outgrown.",
      ease: "Renewal comes with less struggle than usual. You find you can drop an old compulsion or take back some say over your circumstances, helped along by changing times. Mostly felt in the background, as a loosening.",
      friction: "Something long suppressed wants out, and wants out abruptly. Power struggles, obsessive ideas, or a fierce impatience with being controlled mark this stretch. The force is genuine and partly generational. Use it to free yourself, not to blow up the room.",
    },
    asc: {
      blend: "You stop looking like yourself, in the old sense. Over a year or two your style, manner, and first impression change, often radically, as you insist on being met as who you are now. Liberating, and startling to people who liked the earlier edition.",
      ease: "A lighter, freer way of presenting yourself comes naturally. You try a new look or a new social circle and it suits you, and you ask partners for room without guilt. Easy experiments in being seen differently, with little to lose.",
      friction: "Relationships shake because you do. You need more space than your closest bonds were built for, or a partner's independence unsettles you. Say plainly what kind of freedom you want. Unspoken, it comes out as provocation.",
    },
    mc: {
      blend: "Direction in life takes a sharp turn in feeling, if not in fact. A career or public role that fit for years now seems confining, and you want work that reflects who you have become. You surprise yourself often. Experiment before you walk away from anything.",
      ease: "Work welcomes a fresh approach. You can bring in new methods, shift your role, or gain independence on the job without a fight, and home life flexes enough to support it. A fine window for modernizing how you make your name.",
      friction: "Restlessness hits your public and private foundations at once. Your job, your boss, or your family's expectations box you in, and sudden urges to move or quit flare up. Something does need changing. Decide which part, and do it awake.",
    },
  },

  neptune: {
    sun: {
      blend: "The outline of who you are goes soft. Ambitions that drove you lose their grip, you feel porous and dreamy, and confidence comes and goes like a tide. Decisiveness suffers. Imagination and compassion gain, along with the wish to serve something beyond yourself.",
      ease: "A gentler, more imaginative sense of self emerges. Creative work flows, you are kinder toward your own flaws, and a quiet faith holds you up. A graceful few years for art, music, and helping without needing credit.",
      friction: "You lose track of what you want, or whom you are doing it for. Drive leaks away, others' expectations blur into your own, and you may idealize someone or feel let down by a figure you admired. Wait out the fog before redefining yourself.",
    },
    moon: {
      blend: "Your feelings have no skin. You absorb the moods of rooms and people, long for a home or a mothering you may never have had, and cry at small things. It is tender, and it muddles you. Protect your quiet, and let the longing speak through art or prayer.",
      ease: "Sensitivity is a pleasure right now. Music, water, and gentle company soothe you, and you sense what the people close to you need without being told. A soft season for rest, caretaking, and making your home a refuge.",
      friction: "Moods drift without a clear cause. You feel homesick for something unnamed, take on other people's sorrows, and are tempted to numb out with sleep, screens, or sweets. The feeling is real even when its story is not. Keep simple routines as an anchor.",
    },
    mercury: {
      blend: "Thought turns poetic and less exact. Images, hunches, and half-remembered songs crowd out lists and logic, and you misplace keys and facts alike. Fiction, lyrics, and reading between the lines all thrive. Have someone else proof the important message.",
      ease: "Intuition and words cooperate. You find language for subtle things, pick up what goes unsaid, and enjoy stories, film, and music more keenly. Gentle years for creative writing, or for learning a language or an instrument by feel.",
      friction: "Clear thinking takes extra effort. You misread messages, forget what was agreed, and are easier to mislead, your own wishful version of events included. Imagination is strong, so use it on purpose. For practical matters, write it down and confirm.",
    },
    venus: {
      blend: "Romance turns into a dream. You long for a perfect love or perfect beauty, see the divine in someone ordinary, and are easily moved by art. Exquisite to live inside, and no basis for decisions. Let it feed your creative life, and get to know the actual person slowly.",
      ease: "Tenderness is close at hand. Your affections are forgiving, your taste turns toward the subtle and lovely, and small kindnesses between you and others carry meaning. Romance, design, and music get a sweeter backdrop, and generosity goes unannounced.",
      friction: "You see what you wish were there. A person or a pleasure glows with promise, and you feel let down when the glow fades. Sacrifice in love may look noble and be lopsided. Admire freely, and keep one clear-eyed friend on call.",
    },
    mars: {
      blend: "Drive goes quiet and strange. Ordinary ambitions feel pointless, effort scatters, and you are unsure what you are fighting for. Frustrating if you push. Left alone, your will slowly re-aims toward something you care about more than winning.",
      ease: "Action is guided by feel. You move with good instinct, put effort into creative or compassionate aims, and find that fighting is seldom needed. Dance, swimming, music, and work done for others all suit these years.",
      friction: "Motivation slips through your fingers. You start and stall, avoid direct conflict, and act in roundabout ways you do not fully admit to yourself. Anger turns to discouragement. Pick small, concrete tasks and be scrupulously straight about what you want.",
    },
    jupiter: {
      blend: "Faith and fantasy both expand. A big belief, a teacher, or a vision of how good life could be sweeps you along, and generosity overflows. Inspiring. Also the classic season for overtrusting, so keep practical counsel within reach.",
      ease: "Hope has a gentle glow. You feel spiritually supported, charitable, and drawn to travel or study that feeds the soul. Little is demanded of you. Deepen a practice, or give time to a cause you believe in.",
      friction: "Idealism floats free of the ground. Promises sound truer than they are, you overestimate what goodwill covers, and a cause or guru looks flawless. Your longing for meaning is sincere. Give it a slow, skeptical friend.",
    },
    saturn: {
      blend: "Certainties dissolve at the edges. Rules, ambitions, and defenses you built with effort feel less solid, and you wonder what the striving was for. Unnerving for the controlling part of you. It softens a rigid life and makes room for mercy.",
      ease: "Discipline grows a heart. You bring more compassion to your duties and more patience to your ideals, and a long-held structure makes room for imagination. Volunteer work, a meditation habit, or a patient art form takes root in years like these.",
      friction: "The ground under your responsibilities turns marshy. Carrying things wearies you, you are unsure which obligations are yours, and vague dread or guilt creeps in. Do not decide your worth in this weather. Keep modest commitments and let the grander ones wait.",
    },
    uranus: {
      blend: "A slow tide reaches your rebel streak, and it reaches everyone your age at once. The ways you insist on being different grow less sharp and more visionary. You notice it mainly as a change in what freedom means to you.",
      ease: "Originality and imagination blend without strain. You are open to inspired ideas, humane causes, and new ways of seeing that arrive through your generation's art and inventions. Hard to notice day to day, and gently widening.",
      friction: "Your independence loses its outline. You are unsure what you are rebelling against, drawn to utopian ideas, and unsettled by drift in the wider world. People your age feel it too. A slow unease more than a crisis, best met with skepticism and curiosity together.",
    },
    neptune: {
      blend: "Only an infant lives under this one, since the planet needs about 164 years to come back to where it stood at birth. The boundless, dreaming world of a baby, with no line yet between self and surroundings, is its truest picture.",
      ease: "Faith and imagination deepen in your late twenties and again in your mid-fifties. You feel more in tune with your own ideals and with what moves you spiritually or artistically. Nothing presses. It rewards attention more than effort.",
      friction: "Around 41, and again in your early eighties, the dreams you set out with come up for review. A mist of doubt settles over what you believed life would be. Part of midlife. Mourn the fantasy, and keep the ideal worth serving.",
    },
    pluto: {
      blend: "Something very deep in you thaws. Old compulsions and private fears lose definition, and you feel a strange grief or release with no obvious cause. Few people meet it, and it moves slowly. Inner work, spiritual practice, and forgiving what you once needed to control all fit.",
      ease: "Deep change is eased by compassion. You find it possible to release an old grip, on a person, a hurt, or a habit, without a battle. A slow support for making peace with the past and trusting what you cannot manage.",
      friction: "What you buried gets foggy and restless. Unnamed fears, guilt, or a fascination with dark subjects surface, and it is hard to tell intuition from projection. Go gently and in good company. The aim is to stop fearing your own depths.",
    },
    asc: {
      blend: "People have trouble seeing you clearly, and so do you. Your manner softens, you become more impressionable and more magnetic, and old ways of presenting yourself dissolve. You drift a little. A long period for letting a truer, gentler self-image form.",
      ease: "Kind, graceful, and a little otherworldly is how you come across. Others open up to you, artistic self-expression flows, and relationships take on a forgiving tone. Subtle years that favor empathy and charm over assertion.",
      friction: "Mist settles over your partnerships. You idealize someone, or find yourself rescuing or being rescued, and are unsure where you end and they begin. Your image feels unreliable too. Ask direct questions, state your limits aloud, and believe what people do.",
    },
    mc: {
      blend: "Your sense of vocation dissolves and reforms. The career or reputation you worked toward loses meaning, and you long for work that serves something larger or more beautiful. Directionless at times. Give the new calling years, not weeks, to come into focus.",
      ease: "Inspiration enters your work without fanfare. You bring more imagination and compassion to your public role, and feel supported at home in following a subtler ambition. Creative, helping, and spiritual vocations ripen at their own pace now.",
      friction: "Direction is hard to read. Goals feel hollow, your public image seems to belong to someone else, and home or family life is clouded by something unspoken. Avoid grand professional reinventions on a hunch. Tend what is solid and let the picture sharpen.",
    },
  },

  pluto: {
    sun: {
      blend: "The person you have been is taken apart and rebuilt. Over several years you feel stripped of old props, confronted with your own will to power, and unable to pretend. Nothing about it is light. It is often when people learn what they are for.",
      ease: "More command of yourself is available. Purpose deepens, you shed a habit or role that held you back, and your influence grows without force. A strong, undramatic period for any change that needs sustained will.",
      friction: "A contest of wills marks these years, with a boss, a parent figure, or your own compulsions. Pressure to change meets your determination not to be pushed. What is at stake is honest use of your power. Let outworn pride go and keep your spine.",
    },
    moon: {
      blend: "Emotional life goes down to the basement. Old family material, buried grief, and needs you were ashamed of rise with force, and surface comforts stop working. Heavy going. This is when people finally feel what they have carried and set some of it down.",
      ease: "Feelings run deep and steady. You can look at old hurts without flinching, your bonds with family or home grow more honest, and you trust your instincts more. Mending years, with little drama attached and a good deal settled.",
      friction: "Intense moods take over the house. Jealousy, possessiveness, old resentment toward family, or an urge to control your surroundings flare up, and you feel exposed. The feelings carry news about a much older hurt. Find a safe place to say them whole.",
    },
    mercury: {
      blend: "Your mind turns detective. You dig under surfaces, cannot stand half-truths, and think obsessively about one or two subjects until you reach bottom. Powerful for research, psychology, and persuasive writing. Hard on small talk and on letting things drop.",
      ease: "Thinking has depth and reach. You concentrate hard, see motives clearly, your own among them, and speak with a conviction that persuades. Put these years toward serious study, investigation, or saying the one thing you have long needed to say.",
      friction: "Thoughts harden and turn combative. You are sure you are right, suspicious of what others hide, and tempted to win arguments by pressure. Some of your old ideas are on their way out, which is why you defend them so hard. Let your mind change.",
    },
    venus: {
      blend: "Love and desire become all or nothing. You are drawn intensely, feel jealous or possessed, and see every power imbalance in your relationships. Shallow pleasures bore you. A demanding passage that shows what you truly value, and what you have bargained away to be loved.",
      ease: "Affection deepens. You are capable of true intimacy, your attractions feel meaningful, and a relationship or creative love renews itself from within. Rich, private years in which loyalty comes from depth more than from duty.",
      friction: "Desire tangles with control. Jealousy, fear of abandonment, or a compelling attraction pulls at you, and old patterns in love replay at full volume. Painful and revealing. Watch for manipulation, yours included, and name the fear under the grip.",
    },
    mars: {
      blend: "Your will becomes formidable. You have enormous drive, little tolerance for obstruction, and a capacity for rage that may surprise you. Hard physical work, ambitious projects, and overdue endings all draw on it. Ruthlessness is the risk. Decide what the force is for.",
      ease: "Deep reserves are there to draw on. Effort is concentrated, you stay with a demanding goal, and you act with unforced authority. Training, rebuilding, and any task that takes courage over a long haul suit these years.",
      friction: "Power struggles find you, or you find them. Provoked or cornered, you want to force an outcome, and anger runs hotter than the situation explains. You do have the strength. Aim it at an honest goal and leave fights that are only about dominance.",
    },
    jupiter: {
      blend: "Ambitions grow teeth. You want to succeed in a big way, hold a near-religious conviction about your aims, and have the persistence to pursue them. This is the kind of drive that rebuilds a life or a belief system. Fanaticism and grandiosity are the shadow to watch.",
      ease: "Growth has depth behind it. You are drawn to chances that have substance, whether to improve your situation or your understanding, and your faith in life renews itself. Good years for study, leadership, and enlarging what you have already put work into.",
      friction: "Conviction hardens into a crusade. You push your beliefs, chase a big win, or overestimate how much power you hold. What is changing is your idea of success itself. Want less, mean it more, and check your motives for zeal.",
    },
    saturn: {
      blend: "The structures you rely on are tested to their foundations. Fears about security, failure, and control press hard, and defenses that once protected you feel like a prison. Severe, slow work. What you keep afterward rests on fact instead of dread.",
      ease: "Slow rebuilding, done for keeps, is within reach. Discipline has depth, long-standing fears loosen their hold, and the structural changes you make go all the way down. Unshowy years of consolidation, the kind a person appreciates only later.",
      friction: "Pressure builds against something rigid in you. A rule you live by, an authority you answer to, or a fear you have organized your life around is being forced to give. You resist, hard. Yielding dead weight is different from losing.",
    },
    uranus: {
      blend: "Your urge for freedom turns radical. What was a quirk becomes a necessity, and you are compelled to live more truthfully than your circumstances have allowed. A whole age group feels this at once. Use it for deep, deliberate reinvention.",
      ease: "Change you want is backed by deeper currents. You find the courage to be more yourself, and long-term reforms in your life take hold. Shared with your peers, it works as support from below, steadier than it is dramatic.",
      friction: "Rebellion meets compulsion. You are driven to overthrow something, impatient with every constraint, and unsure whether you are freeing yourself or just breaking things. Your generation shares it. Work out what you want to be free for.",
    },
    neptune: {
      blend: "Dreams and beliefs are composted. Illusions you cherished decay, and a more searching spirituality or imagination grows from what is left. Very slow, largely unconscious, and shared with people your age. It shows as a change in what you find holy.",
      ease: "Imagination and depth support each other out of sight. With your generation, you are drawn toward a more honest idealism and find meaning in looking beneath surfaces. You rarely feel it directly. It lends weight to creative and spiritual work.",
      friction: "Faith is put through fire. Ideals you inherited ring hollow, what you avoided knowing haunts you, or you reach for escapes that no longer work. Slow, and shared by your peers. Trade the comforting fantasy for a belief that survives the facts.",
    },
    pluto: {
      blend: "No one meets this as an adult. The planet takes about 248 years to circle, so it sits on its birth position only in infancy. The total dependence and raw will to survive of a newborn are its image.",
      ease: "Empowerment without fanfare, arriving at a different age for each generation. You feel more in command of your own depths, less afraid of change, and able to use hard-won experience. Subtle. It rewards anyone doing serious inner work.",
      friction: "Somewhere in midlife, earlier for some generations than for others, you run into your own limits and your own buried force. Ambitions, compulsions, and fears about aging get an unsparing look. Dark and bracing. It concerns what to do with the power you have.",
    },
    asc: {
      blend: "You are remade in how you meet the world. Over years your presence grows more intense, old personas fall off, and you cannot keep up an image that is not true. People react strongly to you. A profound time to claim your own authority.",
      ease: "Presence is the word. Changes you make to your appearance, habits, or closest relationships go deep and stay, and others take you seriously without being told to. A fitting time to step into your own power, minus the theatrics.",
      friction: "Intensity arrives through other people. A partner, opponent, or close ally brings out power struggles, and you see how you control or let yourself be controlled. Uncomfortable mirrors everywhere. Own your part, hold your ground, and refuse games of dominance.",
    },
    mc: {
      blend: "Your place in the world is transformed from the roots. Career, reputation, and life direction are stripped of what is false, and you are driven toward work of consequence. Power and its misuse are the test. Aim to matter, not to dominate.",
      ease: "Vocation deepens. Purpose in your work renews itself, influence comes from substance, and you are willing to rearrange private life around the larger aim. Strong years for building authority that lasts because it was not grabbed.",
      friction: "Deep pressure hits the foundations of your life. Family history, home, or your standing at work feel like sites of struggle, and you clash with authority or with your own ambition. Something old there needs clearing out. Dig, and rebuild on what is true.",
    },
  },
};

export const TRANSIT_PLANETS: Record<"jupiter" | "saturn" | "uranus" | "neptune" | "pluto", { pace: string; about: string }> = {
  jupiter: {
    pace: "A few weeks per contact, stretching to months when it doubles back and passes twice more.",
    about: "Jupiter widens whatever it touches. Confidence, appetite, and opportunity grow, and so does the temptation to overdo. These are the easy passages to miss, because nothing forces you to make use of them.",
  },
  saturn: {
    pace: "Several months to about a year, usually as three passes with quieter spells between them.",
    about: "Saturn brings weight and reality. It slows things down, shows what is flimsy, and hands you responsibility. A Saturn season feels like work, often like loneliness, and it leaves standing the parts of your life that bear load.",
  },
  uranus: {
    pace: "About two years, on and off, as it crosses the same degree several times.",
    about: "Uranus disrupts in the service of freedom. Restlessness rises, routines crack, and you suddenly see what you had stopped noticing. The mood is electric and unstable while it shakes loose whatever had grown too fixed.",
  },
  neptune: {
    pace: "Two to three years, slow enough that you often recognize it only afterward.",
    about: "Neptune dissolves. Edges blur, certainty fades, and longing, imagination, and compassion come forward. You may experience it as fog or as grace, sometimes both at once, softening whatever you have been gripping too tightly.",
  },
  pluto: {
    pace: "Two to four years, the slowest of all, working mostly beneath your notice.",
    about: "Pluto takes things down to the root. Intensity arrives, along with confrontations over power and control and an end to what has outlived its use. The process is heavy and thorough, and what grows afterward is hard to fake.",
  },
};

export const CHAPTERS: Record<
  | "jupiter_return"
  | "saturn_square"
  | "saturn_opposition"
  | "saturn_return"
  | "second_saturn_return"
  | "uranus_square"
  | "uranus_opposition"
  | "uranus_return"
  | "neptune_square"
  | "pluto_square"
  | "chiron_return"
  | "nodal_return"
  | "nodal_reversal"
  | "progressed_lunar_return",
  { name: string; age: string; about: string; ask: string }
> = {
  jupiter_return: {
    name: "Jupiter return",
    age: "about every 12 years: 12, 24, 36, 48, 60",
    about: "Jupiter takes twelve years to circle the sky, so around every twelfth birthday it stands where it stood when you were born. Astrologers read each return as the opening of a new round of growth: a year when hope refills and the matter of what you want next feels open again. People often describe it as a lighter year, with more appetite for study, travel, or a fresh field. It rewards picking a direction. Discipline is not its gift, so the vision needs a plan later.",
    ask: "What did you begin, or wish you had begun, the last time life felt this open?",
  },
  saturn_square: {
    name: "Saturn squares",
    age: "about 7, 21, 36, 51",
    about: "A quarter of the way around its 29-year circle, and again at three quarters, Saturn stands at a right angle to its birth position. Astrologers treat these as the stress tests between the big returns. The first comes near seven, with school and rules. The later ones find adults wondering whether a job, a partnership, or a way of living still holds weight. People describe feeling behind, hemmed in, or overworked. The usual task is to shore up one structure, or to admit it has stopped being yours.",
    ask: "Which commitment in your life feels heaviest right now, and is the weight worth carrying?",
  },
  saturn_opposition: {
    name: "Saturn opposition",
    age: "about 14 and 44",
    about: "Halfway through each 29-year lap, Saturn sits directly across from where it was at your birth. The first time is adolescence, when you push against parents and rules to learn which ones are yours. The second is the mid-forties, when you meet the results of choices made around thirty and see them from outside. Astrologers call it a reckoning with authority: other people's, then your own. It commonly feels like being measured. The useful response is to adjust course while the road ahead is still long.",
    ask: "Whose expectations are you still living by, and which of them would you choose again today?",
  },
  saturn_return: {
    name: "Saturn return",
    age: "about 29",
    about: "At about twenty-nine Saturn finishes its first full circuit and comes back to its birth position. This is astrology's best-known coming of age, the point where borrowed plans stop working and adult life has to be built on purpose. People commonly describe the two years around it as heavy and clarifying: time feels real, some doors seem to be closing, and the scripts of parents and friends no longer fit. Commitments made or dropped here usually reflect who you actually are. It is less a crisis than a first honest inventory.",
    ask: "What are you doing only because you once thought you should, and what would you build instead?",
  },
  second_saturn_return: {
    name: "Second Saturn return",
    age: "about 58",
    about: "Near fifty-eight Saturn comes around for the second time. Astrologers see it as the threshold of elderhood: the working structures of midlife are reviewed, and the emphasis shifts from what you might achieve to what you want to leave and how you want to spend your authority. People often feel a mix of weariness with old duties and a sharp appetite for meaning. Some simplify. Some take up a long-deferred vocation. The common thread is a wish to stop proving things and start handing something on.",
    ask: "What have you learned that is worth passing on, and who needs to hear it from you?",
  },
  uranus_square: {
    name: "Uranus square",
    age: "about 21",
    about: "Uranus needs 84 years to go around, so at about twenty-one it has traveled a quarter of the way and stands at a right angle to its birth place. Astrologers link this to the break into independence: leaving home in spirit if not in fact, trying on identities, and defying the expectations you were raised with. It often feels like impatience with every borrowed rule. Experiments from these years are not meant to be permanent. Their purpose is to prove to you that your life is your own.",
    ask: "Where did you first insist on doing things your own way, and what did it cost and give?",
  },
  uranus_opposition: {
    name: "Uranus opposition",
    age: "about 40 to 42",
    about: "Between forty and forty-two Uranus reaches the point opposite where it was at your birth. This is the astrological core of what gets called the midlife crisis. Whatever you set aside to become a responsible adult, the unlived talents and wilder wishes, comes knocking with urgency. People report restlessness, sudden boredom with a settled life, and an urge to do something drastic. Astrologers read it as a wake-up call more than a breakdown. The shelved parts of you want a place in the second half.",
    ask: "What part of yourself did you put away years ago that now wants to be let back in?",
  },
  uranus_return: {
    name: "Uranus return",
    age: "about 84",
    about: "At about eighty-four Uranus completes its only full circle in a human lifetime. Astrologers describe it as a second liberation. The roles and reputations that mattered for decades lose their hold, and what remains is the person, free to be eccentric, candid, and unimpressed by convention. People who reach it often speak of caring far less what others think and of seeing their life as one whole pattern. It is a time for telling the truth as you have found it, with nobody left to impress.",
    ask: "Looking at your whole life, where were you most truly yourself, and how do you honor that now?",
  },
  neptune_square: {
    name: "Neptune square",
    age: "about 41",
    about: "Neptune moves so slowly that it covers only a quarter of its circle by about forty-one, when it stands at a right angle to where it was at your birth. It arrives in the same years as Uranus's halfway mark and adds a softer note: disenchantment. Dreams you set out with at twenty are held up against what happened, and some turn out to have been fantasies. Astrologers see a spiritual task here. People often feel adrift, nostalgic, or unsure what they believe. Letting an illusion go makes room for an ideal you would actually live by.",
    ask: "Which early dream still deserves your faith, and which have you been keeping out of habit?",
  },
  pluto_square: {
    name: "Pluto square",
    age: "between about 36 and 48 for people born 1950 to 1995, in the fifties for those born later",
    about: "Pluto's orbit is lopsided, so the age at which it reaches a right angle to where it was at your birth depends on your generation: the late thirties for people born from the mid-1950s to about 1980, the forties for those born just before or after, the fifties for anyone born near 2000 or since. Astrologers count it among the midlife passages and give it the heaviest work: a confrontation with power, with limits, and with whatever you have kept buried. People describe intensity, a stripping away of pretense, and a hard-won honesty.",
    ask: "Where are you holding on through sheer control, and what would loosening your grip make possible?",
  },
  chiron_return: {
    name: "Chiron return",
    age: "about 50",
    about: "Chiron, a small body orbiting between Saturn and Uranus, returns to its birth position at about fifty. In modern astrology it stands for the hurt that never fully closes and the skill that grows around it. At the return, the old sore spot is often pressed again: a childhood injury to your confidence, a lifelong sense of not fitting. People commonly find they meet it with more kindness than before. Astrologers call this the making of the mentor, when what pained you becomes what you know how to help others with.",
    ask: "What old hurt has taught you something you could now offer to someone younger?",
  },
  nodal_return: {
    name: "Nodal return",
    age: "every 18.6 years: 18 to 19, 37, 56, 74",
    about: "The lunar nodes are the two points where the Moon's path crosses the Sun's, and they circle the chart backward every 18.6 years. When they come back to their birth positions, astrologers speak of a realignment with your direction: the North Node marks qualities to grow toward, the South Node the familiar ground you lean on. People often notice that meetings and choices in these years feel pointed, as if the road were reminding them where it leads. It is a good time to check whether your habits serve your aims.",
    ask: "If you trusted the direction that scares you a little, what is the first step you would take?",
  },
  nodal_reversal: {
    name: "Nodal reversal",
    age: "about 9, 28, 46, 65",
    about: "Midway between nodal returns, the Moon's nodes swap places: the moving North Node sits on your birth South Node, and the reverse. Astrologers read this as a pull back toward old ground. Familiar habits, people from earlier chapters, and skills you mastered long ago come forward again. It commonly feels like revisiting, and sometimes like being stuck in a rerun. The value lies in sorting what from the past is a resource to carry forward from what is merely comfortable. The reversal near 28 overlaps the Saturn return.",
    ask: "What from your past keeps returning, and is it something to reclaim or something to release?",
  },
  progressed_lunar_return: {
    name: "Progressed lunar return",
    age: "about 27 and 54",
    about: "Progressions are a second timing method, in which each day after birth stands for a year of life. By that slow clock the Moon needs about 27 years to pass through every sign and arrive back at its birth place. Astrologers treat the return as an emotional reset. Feelings and needs from early life resurface, and you get a chance to mother yourself differently. People describe a tender, inward year with strong pulls toward home and belonging, shortly before the first Saturn return and again in the mid-fifties.",
    ask: "As a child, what did you need that you are now able to give yourself?",
  },
};

export const TRANSIT_INTRO: string =
  "A transit compares where a planet is in the sky today with where the planets stood when you were born. When a moving planet lines up with one of yours, astrologers expect that part of your life to feel a certain pressure or ease for a while. Read these as weather, not fate: conditions to dress for, never a script for what happens.";
