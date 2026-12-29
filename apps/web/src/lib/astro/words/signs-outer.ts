/**
 * Birth chart words: the slower planets in the signs (Jupiter to Pluto), the
 * lunar nodes, Chiron, Black Moon Lilith, the decans and retrograde planets.
 *
 * Written for reflection, not prediction: temperament and tendencies only.
 * See STYLE.md in this folder for the rules these texts follow.
 */

export type Sign =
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

export interface Placement {
  core: string;
  gift: string;
  watch: string;
  practice: string;
}

/** Jupiter, Saturn, Uranus, Neptune and Pluto in each sign. */
export const SIGN_OUTER: Record<
  "jupiter" | "saturn" | "uranus" | "neptune" | "pluto",
  Record<Sign, Placement>
> = {
  jupiter: {
    aries: {
      core: "Faith arrives for you the moment something starts. A blank page, a first day, a dare nobody else took: these are where your confidence swells and where openings find you, because you say yes before the committee has met. You grow by going first and learning in motion. The excess is the same reflex overused: ten beginnings, few middles, and a belief that enthusiasm alone should settle an argument. Finishing a thing bores you long before it defeats you.",
      gift: "Your willingness to go first gives hesitant people a path to follow, and your optimism about fresh starts is usually contagious.",
      watch: "Promising more launches than one person could ever tend leaves a trail of half-built things that others quietly inherit.",
      practice: "Before starting anything new this month, name aloud the one unfinished project it would take hours from.",
    },
    taurus: {
      core: "Your trust in life is physical. It grows from a stocked pantry, a garden that comes back each spring, savings set aside, a body that is fed and rested. Good things reach you slowly and stay, often through patience other people could not manage: the thing you held, tended and did not sell. Excess, for you, is comfort turning into too much comfort: a second helping, a fuller closet, a reluctance to move once the chair is warm.",
      gift: "People relax around your steadiness, and your knack for making a little feel like plenty turns ordinary meals and rooms into generosity.",
      watch: "Mistaking accumulation for safety keeps you adding to a pile long after the pile has stopped making you feel secure.",
      practice: "Give away one thing you still like this week and watch whether the feeling of having enough shrinks or grows.",
    },
    gemini: {
      core: "Curiosity is your religion. You grow by asking, reading, overhearing and comparing notes, and luck usually reaches you through a chance remark, a neighbor, a sibling, a message you almost did not answer. Your faith is that there is always another angle worth hearing. The cost is breadth without depth: forty open tabs, a fact for every occasion, opinions borrowed from the last clever person you met. Big meaning gets chopped into interesting pieces that never quite assemble.",
      gift: "You connect people and ideas that would never have met, and your interest in everyone's story makes strangers feel worth hearing.",
      watch: "Talking around a question from six sides lets you avoid the plainer work of deciding which side you believe.",
      practice: "Pick one subject you only skim and read a single whole book on it before sampling anything else.",
    },
    cancer: {
      core: "Belonging is where your hope is kept. Faith, for you, has the shape of a kitchen table: people fed, someone remembered, a door left unlocked for whoever needs it. You grow by caring for things, and kindness shown to you early, or by you later, has a way of coming back with interest. The overflow is emotional: too much feeding, too much worry on others' behalf, and a loyalty to your own people so wide it leaves little room for outsiders.",
      gift: "Others feel sheltered in your company, and your instinct for who needs looking after often arrives before they have said a word.",
      watch: "Generosity that expects closeness in return starts to feel like a debt to the very people you meant to comfort.",
      practice: "Catch the next moment you offer food or help unasked, and pause to check whether it was wanted.",
    },
    leo: {
      core: "Confidence grows in you when you are seen giving something of yourself: a performance, a party, a wholehearted compliment, a gift chosen with flair. You trust life most while playing, creating or cheering someone on, and doors open for you where warmth and showmanship are welcome. The too-much is pride. Grand gestures replace quiet follow-through, advice becomes a speech, and a room that fails to applaud feels like a room that has turned against you.",
      gift: "Your encouragement is lavish and sincere, and people often do braver work simply because you believed loudly that they could.",
      watch: "Needing every generous act to be witnessed turns giving into a stage, and the audience eventually notices the difference.",
      practice: "Do one kind thing anonymously this week and tell no one, including the person who benefits.",
    },
    virgo: {
      core: "Meaning, for you, lives in the small and useful. You trust what has been tested: a method that works, a tidy ledger, a skill practiced until the hands know it. Growth comes through being of real help, and your breaks often arrive as a reward for work done properly when nobody was checking. The excess is refinement without end. You improve the plan a ninth time, doubt any hope that lacks evidence, and shrink a large dream to fit a checklist.",
      gift: "You make big ideals practical, turning someone's vague good intention into steps that a tired person could follow on a Tuesday.",
      watch: "Demanding proof before you permit yourself any optimism leaves you well prepared for a life you never quite let yourself enjoy.",
      practice: "Praise three people this week for something specific they did well, and add no suggestion for improvement.",
    },
    libra: {
      core: "Your optimism is about other people. You believe that most disagreements have a fair answer, that two heads beat one, that a graceful word opens what force could not. Help reaches you through partners, introductions and the goodwill you have banked by treating people evenly. The overdoing is agreeableness: yes to both sides, a calendar full of obligations made to keep everyone warm, and a habit of weighing a choice so long that somebody else makes it.",
      gift: "You see the reasonable part of each person's case, which makes you the one both parties trust to say what is fair.",
      watch: "Keeping every relationship pleasant costs you the honest disagreement that would have made a few of them real.",
      practice: "State your preference first, before asking what the other person wants, the next three times a shared choice comes up.",
    },
    scorpio: {
      core: "Depth is what you believe in. A conversation only feels worthwhile once the polite layer is gone, and your trust in life was likely built in hard places: a loss survived, a secret told, a bottom reached and left behind. You grow by investigating, and fortune finds you in what others overlook or fear to touch. The excess is intensity itself. You dig where no digging was needed, stake everything on one passion, and read motives into simple kindness.",
      gift: "People bring you the thing they have told no one, sensing correctly that you are neither shocked nor inclined to look away.",
      watch: "Treating every bond as all or nothing exhausts the people who would gladly have given you most of themselves.",
      practice: "Let one small mystery stay unsolved this month, a friend's odd mood or an unexplained silence, and resist asking.",
    },
    sagittarius: {
      core: "Hope comes to you almost unreasonably easily. You assume the road leads somewhere good, that the stranger is a friend, that a bigger explanation ties it all together, and often enough the assumption pays: help turns up, the long shot lands. You grow through distance, whether a border crossed or an idea far from where you were raised. The excess is certainty. You promise the moon, enlarge the story, and deliver a sermon to someone who only asked the time.",
      gift: "Your faith that things work out is sturdy enough to lend, and discouraged people leave your company seeing farther than when they arrived.",
      watch: "Believing in the big picture so firmly tempts you to skip the fine print, the budget and the listener's actual question.",
      practice: "Cut your next promise in half before making it, then deliver that smaller thing fully and on time.",
    },
    capricorn: {
      core: "Your faith has to be earned, and you would not respect it otherwise. You trust what has a track record: the slow promotion, the reputation built over decades, the rule that held under pressure. You expand by taking on weight, and your luck often looks like plain competence noticed by someone senior. The surplus goes into ambition. Work fills every evening, joy gets postponed until a milestone, and caution passes itself off as wisdom when it is only doubt.",
      gift: "You turn hope into structure, building the dull scaffolding that lets other people's bright ideas actually stand up.",
      watch: "Measuring your worth by what you have achieved makes rest feel like theft and makes luck feel undeserved.",
      practice: "Schedule an hour of something pointless and pleasant, and keep the appointment as strictly as a meeting with your boss.",
    },
    aquarius: {
      core: "You place your trust in people as a whole and in what they might yet invent. Progress is your creed: a better system, a fairer arrangement, a friend group wide enough to include the odd ones. Openings reach you through networks and unlikely allies, often from a direction your family would never have looked. The overreach is abstraction. You love humanity and forget a birthday, defend a principle past the point of kindness, and mistake being contrary for being right.",
      gift: "You make room for the person who does not fit, and groups become smarter and stranger, in a good way, when you join.",
      watch: "Caring about everyone equally gives the few who love you the sense that they are simply part of the crowd.",
      practice: "Choose one friend and learn a small private detail about their week, then remember to ask about it later.",
    },
    pisces: {
      core: "Faith in you needs no proof. You sense that something kind sits underneath the visible world, and you meet it in music, in water, in prayer or its secular cousins, in helping a person who has no way to repay you. Rescue has a habit of finding you at the last minute, which strengthens the belief. The flood side is real too: giving until you are empty, believing every sad story, drifting into sleep, screens or wine when a decision is due.",
      gift: "Your compassion does not check credentials first, and people who expected judgment find, with relief, that you offer none.",
      watch: "Trusting that the universe provides becomes a reason to leave the bill, the form and the hard talk for someone else.",
      practice: "Next time you want to rescue someone, work out what it costs you in hours and say the number aloud.",
    },
  },

  saturn: {
    aries: {
      core: "Somewhere early you learned that wanting something openly was risky. Maybe you were told to wait, or you pushed forward once and were slapped down for it. So the simple act of going first carries weight: you hesitate at the starting line, or you overcorrect and charge in with your jaw set. The long work is learning to act on your own say-so without apology and without a fight. By midlife you know more about real courage than the naturally bold ever have to learn.",
      gift: "Because initiative never came free, you have built a deliberate kind of nerve that holds steady when impulsive people have burned out.",
      watch: "Waiting for permission that nobody is going to give lets whole years pass in preparation for a first step.",
      practice: "Make one small decision each day in under a minute, such as where to eat, and do not revisit it.",
    },
    taurus: {
      core: "The fear underneath is of running out. Money, food, comfort, your own value: some part of you keeps counting, even in good years, as if the supply might stop without warning. You likely learned thrift young, or learned what happens without it. Your decades-long task is building security by hand, slowly, and then believing in it. With age you become the person others consult about what a thing is really worth, what lasts, and how to make resources stretch without living as though poor.",
      gift: "Your patience with slow, material work produces things that last, from a cleared debt to a well-made table.",
      watch: "Holding tightly to what you have gathered keeps you from spending it on the very life it was meant to support.",
      practice: "Write down the actual figure that would mean enough, then compare it honestly with what you already have.",
    },
    gemini: {
      core: "A worry about sounding foolish sits behind your words. Perhaps school was hard, a sibling was the clever one, or a careless remark once cost you. You rehearse sentences, check facts twice, and stay quiet when unsure, which makes some people read you as slow when you are being exact. What you study for years is language itself: how to think in order and say a thing plainly. Later in life you write, teach or explain with an authority that quick talkers never reach.",
      gift: "You weigh words before spending them, so when you do speak, listeners have learned that it is worth their attention.",
      watch: "Refusing to offer a thought until it is airtight means the conversation moves on without the thing only you noticed.",
      practice: "Say one half-formed idea aloud in your next meeting or chat, flagged as unfinished, and let others build on it.",
    },
    cancer: {
      core: "Needing anyone feels dangerous to you. Home, early on, may have required your strength before you had finished being small: a parent to look after, feelings that were inconvenient, a mood in the house you learned to manage. So you guard the soft parts and look after others in place of being looked after. Letting comfort in is slow work, learned a little at a time. In later years you often become the one the whole family leans on, builder of the safe household you wanted.",
      gift: "You take care seriously, showing love through reliability: the ride home, the kept promise, the light left on.",
      watch: "Armoring your tenderness so thoroughly convinces the people closest to you that you do not need them at all.",
      practice: "Ask one person for a small comfort this week, a hug or a listening ear, without first earning it by helping.",
    },
    leo: {
      core: "Being looked at makes you careful. As a child you may have performed for approval and felt it withheld, or learned that showing off was shameful. Either way, joy and self-display now come with a small internal critic holding a clipboard, and you work hard to deserve attention you could simply receive. You serve a long creative apprenticeship: making things, leading, playing, surviving imperfect results. Age gives you a dignity that is no act, and a gift for bringing out confidence in younger people.",
      gift: "You earn your place in the light through real craft, so your confidence, when it comes, has no bluff in it.",
      watch: "Dismissing praise before it lands trains people to stop offering it, which then confirms the very loneliness you feared.",
      practice: "Make something badly on purpose, a sketch or a song, and show it to one person without any disclaimer.",
    },
    virgo: {
      core: "Mistakes frighten you more than they should. You check the email three times, notice the one flaw in a good day's work, and carry a sense that you must be useful to justify taking up space. Worry disguises itself as diligence. Craft and proportion take you years to learn: which details matter, and which are only anxiety wearing a work uniform. Over decades you become the expert others bring the hard technical problem to, the one whose standards actually mean something.",
      gift: "Your care with detail protects other people from errors they never hear about, which is a quiet form of devotion.",
      watch: "Turning the same critical eye on yourself that you use on a spreadsheet leaves no version of you that passes inspection.",
      practice: "Keep a done list for a week, written each evening, to set against the list of flaws your mind supplies free.",
    },
    libra: {
      core: "Relationships feel like serious business to you, never casual. You fear being treated unfairly and, almost as much, being the one who was unfair. So you weigh commitments heavily, delay them, or stay in a bargain past its date because you gave your word. Loneliness and obligation both loom large. For years you study what two people really owe each other. Given time, you become a rare judge of fairness, someone who can draft the agreement, keep it, and say when it has been broken.",
      gift: "You honor your promises to people long after the mood that made them has passed, which makes your word unusually solid.",
      watch: "Keeping the peace by rule, with scorecards and silent ledgers, replaces the messy generosity that closeness runs on.",
      practice: "Raise one small unfairness the same day you notice it, in a single calm sentence, before it joins the ledger.",
    },
    scorpio: {
      core: "Trust is the thing you ration. Some early brush with betrayal, loss or a family secret taught you that closeness gives another person power, so you keep the controls: you reveal little, test loyalty, and prepare for the worst while saying nothing. Intimacy and shared money both feel like exposure. Learning to let someone see what you guard is a long, private training. In time you become the steady presence others want beside them in a crisis, unshockable and discreet.",
      gift: "You stay calm in the rooms most people flee, the hospital corridor or the ugly truth, and your composure steadies everyone else.",
      watch: "Testing people's loyalty in secret sets exams they do not know they are taking and cannot reasonably pass.",
      practice: "Tell one trusted person a true thing you normally withhold, something small, and observe that nothing collapses.",
    },
    sagittarius: {
      core: "Doubt and dogma wrestle in you. You want a belief you can stand on, and you fear both having none and holding one that turns out false. Perhaps the certainties you grew up with were strict, or absent. So you test every creed, study hard, and distrust easy optimism, sometimes hardening into rules of your own. Slowly you assemble a philosophy from experience instead of inheritance. Eventually you teach it well, as someone whose convictions have plainly survived real questions.",
      gift: "Your beliefs have been examined plank by plank, so you can explain what you hold and why without borrowing anyone's slogans.",
      watch: "Needing certainty before you set out keeps you studying the map while the trip you wanted goes untaken.",
      practice: "Take a short trip with no itinerary, even an afternoon in an unfamiliar neighborhood, and let it stay unplanned.",
    },
    capricorn: {
      core: "You were probably old when you were young. Responsibility found you early, and with it a fear of failing in public, of ending up with nothing to show. So you climb: carefully, without shortcuts, measuring yourself against a standard that keeps moving. Play feels unearned. What you are really learning is authority itself, and how to hold it without becoming hard. By your fifties you tend to lighten, and people find in you a real elder: capable, dry-humored, and trustworthy with the keys.",
      gift: "You finish what you take on and carry weight without complaint, which is why institutions and families hand you the difficult jobs.",
      watch: "Living for the summit turns the people beside you into scenery, noticed mainly when they slow the climb.",
      practice: "Ask someone you love what they wish you did less of, and hear the whole answer without defending yourself.",
    },
    aquarius: {
      core: "The old ache here is standing at the edge of the group, unsure whether you want in. You may have been the odd one in class, or felt like a visitor among your own friends. In defense you made a virtue of distance: few close ties, firm principles, feelings handled like data. The slow task is belonging without disappearing. As you age you often become the person who builds the structure others gather in: the organizer, the fair-minded chair, the keeper of the group's rules.",
      gift: "You stay loyal to principles and to old friends alike, and your clear head keeps a group honest when emotions run high.",
      watch: "Standing apart in order to stay objective slowly becomes a habit of watching your own life from the bleachers.",
      practice: "Join one recurring gathering, a class or a club, and attend six times before judging whether you fit.",
    },
    pisces: {
      core: "Your fear has no clear outline, which is the trouble with it. A vague dread, a guilt with no crime attached, a sense that the ground might dissolve: these visit you, and you cope by overcontrolling or by quietly giving up. Other people's pain weighs on you as if you had caused it. Your training is to give shape to the shapeless through a daily practice, an art, a faith with bones. The older you get, the better you sit calmly beside suffering without drowning in it.",
      gift: "You bring patience and form to the things others find too misty to handle: grief, imagination, the spiritual life.",
      watch: "Carrying sorrow that was never yours to carry leaves you too tired to tend the troubles that actually are.",
      practice: "Spend ten minutes each morning on one quiet discipline, such as sitting, sketching or prayer, at the same hour daily.",
    },
  },

  uranus: {
    aries: {
      core: "Seven or so years of births carry this together, whether around 1927 to 1935, the age of solo flights and daredevils, or 2010 to 2019, the years of startups, street uprisings and the self as a broadcast. The shared mood is impatience with waiting your turn. Your own share of it is a jolt of independence: a sudden refusal, a need to do the thing your own way first, a temper that flares at being managed and passes just as fast.",
      gift: "You break a stale pattern in one move, and your refusal to wait shows quieter people that the rule was optional.",
      watch: "Rebelling by reflex against any instruction hands your choices to whoever is giving the orders, only in reverse.",
      practice: "When an order irritates you, wait one full breath and decide whether you would have chosen it anyway.",
    },
    taurus: {
      core: "A whole seven-year cohort carries this with you: those born from about 1934 to 1942, amid bank reform, rationing and scarcity, and those born from 2018 to 2026, as money turned digital and the climate made land and food uncertain. The common thread is that the supposedly solid things moved. Personally, you hold unusual ideas about worth and ownership. You may earn oddly, want less than you are supposed to, or stay stubbornly put and then upend everything in a single week.",
      gift: "You find practical, durable forms for ideas that sounded impossible, making the new thing sturdy enough to live in.",
      watch: "Resisting every small change until pressure builds means your changes arrive as earthquakes, startling you as much as anyone.",
      practice: "Change one tiny fixed habit monthly, a route or a breakfast, to keep your tolerance for change in shape.",
    },
    gemini: {
      core: "People born across the same seven years share this, both the 1941 to 1949 group, who arrived alongside codebreaking, the transistor and the first computers, and children born from 2025 on, growing up with machines that converse. Each time, the way humans trade information is rewired. What you inherit from that is a restless, electric mind: you think in leaps, bore quickly, change your opinion mid-sentence, and pick up new tools or slang before your peers have noticed them.",
      gift: "You make startling connections between unrelated ideas, and your questions shake loose assumptions nobody else thought to test.",
      watch: "Skipping from one bright notion to the next leaves a string of insights that nobody, including you, follows through.",
      practice: "For one day, finish each sentence before starting the next, and count how often you interrupt yourself.",
    },
    cancer: {
      core: "This belongs to everyone born from roughly 1948 to 1956, seven years of children raised in new suburbs with the first televisions glowing in the living room. As a group they grew up inside a carefully arranged picture of family and then rearranged it: leaving home early, divorcing more freely, inventing households their parents had no word for. In your own life it appears as restlessness about roots. You love home and need an exit, parent in unconventional ways, and feel moods arrive like weather fronts.",
      gift: "You offer belonging without the usual strings, treating friends as kin and giving your actual kin room to differ.",
      watch: "Bolting whenever closeness starts to feel confining trains the people who love you to keep a bag packed too.",
      practice: "When the urge to leave a gathering hits, stay ten more minutes and name the feeling underneath it.",
    },
    leo: {
      core: "Shared by all who were born between about 1955 and 1962, this is the stamp of a seven-year group raised on rock and roll and the brand-new idea of the teenager. Their collective project was making self-expression a form of rebellion: louder music, wilder clothes, the right to be an individual. For you personally it means a creative streak that refuses instruction. You perform best unscripted, love dramatically and unpredictably, and bristle when anyone tries to direct your particular kind of shine.",
      gift: "You give other people permission to be unmistakably themselves, mostly by doing it first and enjoying it visibly.",
      watch: "Insisting on being the exception in every room makes ordinary cooperation feel like an insult to your originality.",
      practice: "Collaborate on one creative project where someone else has the final say, and study what the constraint produces.",
    },
    virgo: {
      core: "Everyone born from about 1961 to 1969 has this in common, a span of roughly seven years. They arrived during the sixties, when the pill, the office mainframe and the early ecology movement were quietly reorganizing daily life. This cohort went on to rewire how work gets done, questioning the office, the diet, the doctor's word. Your private version is an inventive, impatient relationship with routine. You redesign systems for fun, spot the inefficiency instantly, and grow twitchy under any procedure that exists only because it always has.",
      gift: "You improve the humble machinery of life, the workflow, the recipe, the checklist, in ways that save everyone hours.",
      watch: "Tinkering nervously with a process that already works keeps you busy fixing things and never quite at rest.",
      practice: "Notice where your body holds tension during a workday, and stand up for two minutes each time you catch it.",
    },
    libra: {
      core: "Those born between about 1968 and 1975 share this with you, a seven-year group whose childhoods ran alongside no-fault divorce, women's liberation and loud public argument about what marriage was for. Many grew up watching the old relationship contract get torn up and rewritten. In your life the theme is freedom within partnership. You want closeness on original terms, resist the roles a couple is handed, and may swing between craving a partner and craving the door.",
      gift: "You treat partners as equals by instinct, and you invent fair arrangements where the traditional script never fit.",
      watch: "Keeping one foot outside every commitment protects your freedom and denies you the depth that only staying provides.",
      practice: "Write out, with a partner or close friend, the unspoken rules between you, and rewrite one together.",
    },
    scorpio: {
      core: "This is common to everyone born from roughly 1974 to 1981, about seven years of births. Their early years coincided with punk, the first test-tube baby, and a culture starting to say aloud what had been unspeakable about sex, power and death. As adults this group is hard to shock. You carry it as a fierce private honesty. You change through crisis more than through planning, cut off what is dead without ceremony, and sense immediately when someone is concealing the real story.",
      gift: "You name the forbidden thing in the room calmly, and the relief on other faces shows it needed saying.",
      watch: "Burning a situation down when a repair was possible leaves you starting from ashes more often than necessary.",
      practice: "Before ending anything abruptly, sleep on it for three nights and write the reasons down each morning.",
    },
    sagittarius: {
      core: "Those born from about 1981 to 1988 all carry this, a seven-year cohort that grew up as satellite television, cheap flights and home computers shrank the planet. Collectively they treat borders, religions and career paths as less fixed than their parents did. One person's portion of that is a freedom-loving mind that will not accept a belief secondhand. You change philosophies the way others change jobs, learn best by wandering, and feel trapped by any single version of the truth.",
      gift: "You hold your worldview loosely enough to keep learning, and you make foreign ideas feel friendly to cautious people.",
      watch: "Leaving each belief system the moment it demands something hard leaves you wide open and committed to nothing.",
      practice: "Ask an elder from a tradition unlike yours what they believe, and listen for an hour without debating.",
    },
    capricorn: {
      core: "This marks everyone born between about 1988 and 1996, some seven years of children who arrived as the Berlin Wall fell, the Soviet Union dissolved and lifelong company jobs began to vanish. The cohort learned early that institutions are less permanent than they look, and many have rebuilt careers on their own terms. It makes you a practical rebel. You respect competence and distrust rank, want to reform the system from a desk inside it, and may quit a secure post with startling calm.",
      gift: "You modernize old structures without wrecking them, because you know which rules are load-bearing and which are only habit.",
      watch: "Dismissing every authority as outdated leaves you rebuilding from scratch what an older hand could have shown you.",
      practice: "Find one rule you resent at work and trace why it was made before deciding whether to break it.",
    },
    aquarius: {
      core: "Everybody born from roughly 1995 to 2003 holds this in common, a seven-year group. They are the first with no memory of life before the internet, raised as chat rooms, search engines and mobile phones remade friendship itself. Together they organize sideways, through networks, with little patience for gatekeepers. Up close, in a single life, this is a cool, original independence. You find your people online or in odd corners, defend anyone's right to be different, and detach quickly when a group demands conformity.",
      gift: "You imagine how things could work for everyone, and you gather unlikely allies around an idea with surprising speed.",
      watch: "Living mostly in ideas and group chats lets real, awkward, in-person closeness wither from simple lack of use.",
      practice: "Put the phone in another room for one evening a week and spend it with a single person, face to face.",
    },
    pisces: {
      core: "A seven-year wave of people shares this: those born from about 2003 to 2011, as social media, streaming and the smartphone dissolved the wall between private and public, and before them the children of the 1920s, raised on radio, jazz and the new dream palace of cinema. Both groups absorbed a flood of images early. As an individual you get sudden intuition. You know things without knowing how, create in bursts, and slip away from any reality that feels too rigid.",
      gift: "You sense the mood of a room or an era before it has words, and you turn that into art or kindness.",
      watch: "Vanishing without notice whenever a plan hardens into obligation leaves others unable to rely on your considerable gifts.",
      practice: "Record the hunches you get for a month, then check which ones proved right, to learn your own signal.",
    },
  },

  neptune: {
    aries: {
      core: "Roughly fourteen years of births share this, most recently beginning in 2025, and before that in the 1860s and early 1870s, when crusading causes and the image of the lone hero gripped the imagination. The collective dream is of a fresh start: a self or a nation reborn through one brave act. Your version is idealism about your own courage. You long to fight for something pure, picture yourself as a rescuer, and feel lost when no cause presents itself.",
      gift: "You inspire by acting on a vision before it is safe or sensible, and your faith in new beginnings spreads.",
      watch: "Chasing the feeling of a noble fight draws you into battles chosen for their glow more than their merit.",
      practice: "Name the cause you would defend, then list three dull tasks it requires, and do the first.",
    },
    taurus: {
      core: "Held in common by about fourteen years of people, this signature belonged to the era of roughly 1874 to 1889, when Impressionist painters dissolved the solid world into light and a gilded age dreamed of limitless wealth. It returns late in the 2030s. The shared longing is for heaven on earth: beauty you can touch, security that feels sacred. On a personal scale that means a romance with the physical world, soil, fabric, music, food, and a hazy relationship with money's hard arithmetic.",
      gift: "You find the holy in ordinary matter, and what you make with your hands carries a calm that people feel.",
      watch: "Dreaming that comfort or beautiful possessions bring lasting peace sets you up to keep on buying a feeling.",
      practice: "Before a nonessential purchase, sit outdoors for fifteen minutes and see whether the wanting has changed shape.",
    },
    gemini: {
      core: "About fourteen years of births carry this together, including those from roughly 1887 to 1902, the age when voices first traveled by wire and wave, moving pictures flickered to life and newspapers learned how easily a story sways a crowd. The collective enchantment is with messages. You, individually, have a poetic, impressionable mind. You think in images, absorb the speech of whoever you are near, hear what is meant under what is said, and sometimes lose a fact in the fog.",
      gift: "You translate feeling into language, finding the phrase or image that lets others recognize what they could not say.",
      watch: "Believing a thing because it was beautifully put leaves you open to charming talkers and to your own stories.",
      practice: "After an important conversation, write down exactly what was agreed and send it to confirm you both heard the same thing.",
    },
    cancer: {
      core: "Everyone born in a span of about fourteen years shares this, as did the children of roughly 1901 to 1915, raised on sentimental songs about mother and homeland while millions crossed oceans and left both behind. Their shared dream was the perfect home, and devotion to it later carried many through war. What reaches you from it is a tender, tidal feeling for family and the past. You idealize where you came from, absorb the moods of a household, and grieve places as others grieve people.",
      gift: "You make people feel they have come home, offering a kind of shelter that has nothing to do with walls.",
      watch: "Longing for a family or a past that never quite existed keeps the imperfect, living one at a distance.",
      practice: "Look through old photographs with a relative and ask for the true story behind one you have always romanticized.",
    },
    leo: {
      core: "A fourteen-year band of people holds this in common, notably those born from about 1914 to 1929, who grew up as Hollywood invented the movie star and the jazz age made glamor a public religion. The collective dream was of romance, greatness and the larger-than-life personality, for good and ill. In one life it becomes a theatrical imagination. You fall in love with love, see the hero in people, long to create something magnificent, and feel real pain when life turns out merely ordinary.",
      gift: "You lend glamor and heart to whatever you touch, and children and artists flourish under your wholehearted belief in them.",
      watch: "Loving the idea of a person more than the person leaves both of you stranded when the costume comes off.",
      practice: "Describe someone you admire using only plain facts, no adjectives, and see who is standing there afterward.",
    },
    virgo: {
      core: "This is shared by all those born across about fourteen years, roughly 1928 to 1942, children of the Depression who watched work itself evaporate and learned to treasure a steady job and a paid bill. Their generation idealized duty, modest service and getting the small things right. Your inheritance is a conscience about usefulness. You feel vaguely guilty when idle, sense what is slightly off in a routine or a system, and blur the line between helping and self-sacrifice.",
      gift: "You serve without needing notice, and your gentle attention to practical detail eases burdens people did not know how to name.",
      watch: "Worrying over imperfections too faint to fix drains the calm you need for the problems that are real.",
      practice: "Choose one chore to do slowly and attentively each day, treating it as rest and not as penance.",
    },
    libra: {
      core: "Fourteen years of births, from about 1942 to 1957, share this with you: people born into or just after a world war, while the United Nations was founded and popular culture sold a dream of perfect married happiness. As young adults they sang about peace and love and meant it. Inside you it is an ideal of harmony between people. You believe the right relationship could heal you, smooth over discord by instinct, and feel others' quarrels as a personal hurt.",
      gift: "You carry a real vision of fairness and peace, and your grace in company makes cooperation feel natural.",
      watch: "Expecting a partner to be the answer to an inner longing puts a weight on love that no person bears well.",
      practice: "Spend one weekend entirely alone and keep a note of what you enjoy when nobody else's wishes are present.",
    },
    scorpio: {
      core: "Born from roughly 1955 to 1970, a fourteen-year group shares this with you: people who came of age amid the sexual revolution, psychedelic drugs and a new public fascination with the occult and the unconscious. The shared pull was toward forbidden depths, with transcendence sought through intensity. The personal form is a magnetic attraction to mystery. You sense hidden motives, long to merge completely with a lover or an experience, and find darkness more seductive than is always wise.",
      gift: "You are unafraid of the depths in other people, and your acceptance lets them bring shame into daylight.",
      watch: "Seeking escape through sheer intensity, whether a consuming affair or a substance, mistakes being overwhelmed for being truly transformed.",
      practice: "When a strong attraction arrives, tell a level-headed friend about it early, before secrecy adds to its spell.",
    },
    sagittarius: {
      core: "Every person born within about fourteen years of you shares this, from 1970 to 1984, the era of gurus, backpackers, new religions and a space saga that gave a secular age its myths. The generation dreamed of freedom and of a truth larger than any one church, and learned through a few grim cults how that longing gets exploited. Yours is a wide-open kind of seeking. You sense meaning everywhere, idealize far places and wise teachers, and drift when no horizon calls.",
      gift: "You keep a sense of wonder about what life means, and your open-handed faith welcomes people of every creed.",
      watch: "Handing your judgment to a charismatic teacher or a grand theory saves you the harder work of thinking it through.",
      practice: "Write your own creed in ten plain sentences, and mark which ones you have actually tested in experience.",
    },
    capricorn: {
      core: "This is held in common by everyone born from 1984 to 1998, about fourteen years of people who were small while the Berlin Wall came down, an empire dissolved, and business culture promised that ambition would be rewarded. Many reached adulthood to find the ladder missing rungs. You hold it as mixed feelings about success. You want work that means something, idealize or distrust authority by turns, and feel a quiet grief about structures that were supposed to hold.",
      gift: "You bring conscience into practical life, insisting that a career or an organization should serve something beyond itself.",
      watch: "Waiting for the perfect vocation, the one worthy of your ideals, keeps you from the imperfect work at hand.",
      practice: "List what success meant to your parents, then cross out every item you never actually agreed to.",
    },
    aquarius: {
      core: "From 1998 to 2012, about fourteen years of children were born with this mark, the children of the early internet, when search engines, a free encyclopedia and social networks promised to join all of humanity in one conversation. The generation dreams of a connected world and knows its counterfeit: the crowded feed that leaves a person lonely. Privately it gives you idealism about community. You feel kinship with strangers, imagine better futures easily, and sometimes dissolve your own view into the group's.",
      gift: "You sense what a whole community is feeling, and your vision of a kinder shared future pulls people together.",
      watch: "Belonging to everyone a little, through screens and causes, hides how seldom you are fully known by anyone.",
      practice: "Before sharing a group's opinion, write your own first, privately, and notice where the two differ.",
    },
    pisces: {
      core: "Everyone born across about fourteen years carries this together, from 2012 to early 2026, a childhood of endless streams, immersive games, and images that might be real or might be generated. A pandemic also showed this generation early how one body's fate is tied to everyone's. The shared condition is porousness. For a single person the result is deep sensitivity. You soak up atmosphere, feel compassion without being told to, create from somewhere wordless, and need time alone to find where you end.",
      gift: "You offer a mercy that excludes no one, and your imagination reaches places that argument and analysis never get to.",
      watch: "Dissolving into whatever surrounds you, a mood, a screen, another person's need, leaves no one home to steer.",
      practice: "After time in a crowd or online, take a shower or a walk and ask which feelings were yours.",
    },
  },

  pluto: {
    aries: {
      core: "Pluto lingers in a sign anywhere from twelve to thirty years, so this belongs to a whole generation, such as those born between 1822 and 1853, the age of pioneers, uprisings and the self-made individual, and to those arriving when it returns in the late 2060s. Such a generation remakes what it means to act alone. At the scale of one person it is a will that goes to the root. You start over from nothing if you must, compete to survive, and meet any attempt to dominate you with total refusal.",
      gift: "You possess raw courage to begin again after total loss, and your example tells others that a clean start is survivable.",
      watch: "Meeting a mild disagreement with the force meant for a mortal threat scorches people who never intended you any harm.",
      practice: "In your next conflict, ask what you are afraid of losing, and say that fear plainly before arguing the point.",
    },
    taurus: {
      core: "A full generation shares this, since it lasts close to thirty years, as it did from about 1851 to 1884, the decades of gold rushes, railroad fortunes, and a moral reckoning over whether one human being could own another. Generations like this transform the meaning of property and worth. Your piece of this is an iron attachment to what sustains you. You build slowly and immovably, endure hardship that would break others, and face your hardest changes when something you own begins to own you.",
      gift: "You have staying power on a scale few people comprehend, and what you build is made to outlast you.",
      watch: "Gripping possessions, positions or people as if survival depended on them turns security into a kind of siege.",
      practice: "Go without one daily comfort for a single day, such as coffee, and write down exactly what fear surfaces.",
    },
    gemini: {
      core: "This is generational, lasting some thirty years, and it marked everyone born from about 1882 to 1914, who watched the telephone, the wireless, the motorcar and the airplane abolish distance while new theories overturned what a mind was thought to be. A generation so marked learns that information is power. It leaves you with a probing intelligence that cannot leave a surface alone. You interrogate, research obsessively, wield words like instruments, and periodically tear down your whole way of thinking to build another.",
      gift: "You get to the bottom of a question, and your words carry a force that changes how listeners see things.",
      watch: "Using your quickness to win, corner or manipulate leaves you clever and alone at the end of the argument.",
      practice: "For one conversation a day, ask only questions and offer no conclusions, then note what you learned.",
    },
    cancer: {
      core: "Two world wars and a depression fell inside the twenty-five years or so, roughly 1912 to 1939, when this generational stamp was laid down, and millions of families were uprooted or destroyed in the name of homeland. People formed then protected home and kin with a ferocity their children found hard to understand. Within you it burns as emotional intensity around belonging. You bond for life, remember every hurt to the family, and guard those you love as if danger were always near.",
      gift: "You protect your own with total commitment, and people in your care know someone would cross any distance for them.",
      watch: "Holding the family close through guilt or worry binds them to you without letting them love you freely.",
      practice: "Let someone you protect handle one difficulty alone this month, and watch your own worry without acting on it.",
    },
    leo: {
      core: "Twenty years of births, from about 1937 to 1958, share this generational signature, a span that opened with dictators and the atomic bomb and closed with a baby boom raised to believe each child was special. That generation made self-expression a life purpose and personal power a preoccupation. Personally you feel it as an intense need to matter. You create as if your life depended on it, lead by force of presence, and take being ignored as something close to annihilation.",
      gift: "You pour your whole self into what you make and whom you love, and that full commitment is rare and moving.",
      watch: "Needing to be the central figure in every story quietly turns the people around you into supporting cast.",
      practice: "Spend an evening celebrating someone else's achievement and count how often you steer the talk back to yourself.",
    },
    virgo: {
      core: "A generation shares this with you, everyone born across roughly sixteen years from 1956 to 1972, when computers entered offices, the pill changed the body's rules, and the first warnings about a poisoned environment were sounded. People born then often believe that fixing the system, the diet or the self is a moral duty. It shows up in you as a compulsion to improve. You analyze relentlessly, purge what is inefficient, work past exhaustion, and find your power in becoming indispensable at something difficult.",
      gift: "You diagnose precisely what is broken, and you have the stamina to repair it piece by careful piece.",
      watch: "Trying to perfect yourself into safety makes every flaw feel like a threat and every rest feel like negligence.",
      practice: "Leave one small imperfection deliberately unfixed for a week, a crooked picture or a typo, and watch your reaction.",
    },
    libra: {
      core: "Born from late 1971 to 1984, you belong to a generation marked by this, about twelve years of children who lived through soaring divorce rates, new laws on equality between the sexes, and two superpowers balancing on mutual threat. They grew up knowing that a partnership could end and that fairness had to be fought for. Your own life concentrates it into intensity about relationship itself. You seek a bond that changes you, notice every imbalance of power between two people, and refuse to stay in a polite arrangement gone hollow.",
      gift: "You insist on honesty and equality in love, and relationships with you become deeper than either person planned.",
      watch: "Managing a partner through charm, guilt or strategic niceness wins the moment and corrodes the trust beneath it.",
      practice: "Notice who holds the deciding vote in your closest relationship on money, time and plans, and trade one role.",
    },
    scorpio: {
      core: "You share this with a generation, everyone born from late 1983 to 1995, a short twelve-year span shadowed by the AIDS epidemic, Chernobyl, and a new willingness to speak publicly about abuse, addiction and death. Children of those years grew up with fewer illusions about what lies underneath. What it gives you is an unsentimental depth. You want the truth even when it is ugly, form bonds that are total or absent, come back from what should have flattened you, and keep your real self well hidden.",
      gift: "You face what others deny and come out changed, which makes you a steady guide for anyone in their own dark stretch.",
      watch: "Guarding against betrayal by controlling what people know of you ensures that no one can ever fully choose you.",
      practice: "Each time you catch yourself checking, probing or testing someone, stop and ask directly for the reassurance you want.",
    },
    sagittarius: {
      core: "This is the mark of a generation, those born from 1995 to 2008, some thirteen years in which the internet put the whole world's beliefs on one screen, travel became cheap, and religious extremism showed what a conviction held absolutely could do. Raised amid that, many treat truth as contested ground. The individual result is a hunger for meaning that will not accept a comfortable answer. You dismantle belief systems, your own included, and hold your eventual convictions with an almost missionary force.",
      gift: "You search for truth with total seriousness, and your honesty about the hard questions frees others from pretending.",
      watch: "Becoming so sure of your hard-won truth that you preach it repeats the dogmatism you set out to escape.",
      practice: "Read one long article each month from a viewpoint you oppose, and summarize it so its author would agree.",
    },
    capricorn: {
      core: "Sixteen years of children, born from 2008 to 2024, carry this as a generation. Their era began with a global financial collapse and went on to expose rot in banks, governments and churches alike, so they have watched grown-up institutions fail at their own rules. You personally have a serious, early-ripening relationship with power. You see how systems really work, want real authority more than its trappings, and feel responsible for rebuilding what your elders let crumble.",
      gift: "You have the patience and realism to rebuild structures from the foundation, and you do not confuse titles with competence.",
      watch: "Believing that you must control everything to stay safe turns ambition into a fortress with you alone inside.",
      practice: "Delegate one task you would do better yourself, and let the result stand without correcting it.",
    },
    aquarius: {
      core: "Two decades of births, from 2024 into the early 2040s, share this as a generation, an era opening with thinking machines and a struggle over who controls the networks that connect everyone. The last time it occurred, in the late 1700s, revolutions rewrote the rights of ordinary people. One life at a time, it means a fierce stake in the collective. You refuse inherited hierarchies, think of power as something groups hold, feel the future as a personal responsibility, and stand apart even from your own crowd.",
      gift: "You see how a whole society could be reorganized more fairly and have the nerve to say so.",
      watch: "Loyalty to an idea of humanity so pure that actual, inconsistent humans keep failing it breeds a cold contempt.",
      practice: "Notice when you say 'people' or 'everyone' in an argument, and replace the word with one real name.",
    },
    pisces: {
      core: "Shared by an entire generation, since it lasts over twenty years, this last appeared from about 1797 to 1823, the age of Romantic poets, great religious revivals and a continent exhausted by war, and it begins again in the 2040s. Generations born under it dissolve old certainties and feel the suffering of the whole world as their own. In a single person this is a bottomless inner life. You are changed by dreams, art and grief, surrender more readily than you fight, and carry sorrows whose source you cannot name.",
      gift: "You have a depth of compassion that reaches people beyond the help of advice, simply by staying with them.",
      watch: "Giving yourself up completely to a savior, a sorrow or an escape erases the person who was meant to do the feeling.",
      practice: "Choose one sorrow you carry and ask whose it originally was, then write that person a letter you never send.",
    },
  },
};

/**
 * The lunar nodes, keyed by the NORTH node's sign. `toward` is the North Node
 * (what the person grows into); `from` is the South Node in the opposite sign
 * (the familiar skill they over-rely on).
 */
export const NODE_SIGN: Record<Sign, { toward: string; from: string }> = {
  aries: {
    toward: "Growth lies in acting on your own wants without first taking a vote. The pull is toward directness: choosing the restaurant, starting the project alone, saying no and letting the other person be displeased. Each time you move on instinct and survive someone's disapproval, you become more solidly yourself. Courage, for you, is mostly a matter of going first.",
    from: "Harmony is the skill you arrived with. You read a room in seconds, smooth every edge, and know what each person hopes to hear. Overused, it has you agreeing to things you dislike, waiting for a partner's opinion before forming your own, and calling avoidance tact.",
  },
  taurus: {
    toward: "Peace is the direction of travel. The work is building a simple, steady life: money you earned yourself, a body you look after, pleasures that need no drama to feel real. Learning to trust what is calm, to stay when nothing is wrong, and to value what you already hold is slower than crisis and worth more.",
    from: "Intensity comes easily. You know how to survive an emergency, read hidden motives, and live entangled in other people's secrets, debts and passions. Leaned on too hard, that old expertise stirs up crises to feel alive and distrusts any happiness that arrives quietly.",
  },
  gemini: {
    toward: "Your development runs through curiosity about what is close at hand. Ask the question instead of delivering the answer. Listen to the neighbor, read the opposing view, learn the facts before the theory, enjoy small talk as a real exchange. You grow each time you let someone else's perspective complicate a truth you thought was finished.",
    from: "Certainty is where you retreat. You have a philosophy ready, a moral for every story, and an urge to leave town when things get petty. The cost shows when you preach, generalize from a single case, and miss what the person in front of you is actually saying.",
  },
  cancer: {
    toward: "The growth edge is tenderness. You move forward by letting feelings count as information, by making a home that is more than a place to sleep, by needing people and saying so. Cooking for someone, crying when it is called for, tending a family of blood or choice: these stretch you more than any promotion.",
    from: "Competence is second nature. You manage, plan, shoulder the load and keep your composure when others fall apart. Taken too far, that control has you treating life as a job, measuring love by usefulness, and hiding behind duty whenever something soft and unscheduled is required.",
  },
  leo: {
    toward: "You are growing toward the center of your own life. That means creating something with your name on it, taking the compliment, falling in love without irony, letting yourself want applause. Following what delights you personally, and risking being seen caring about it, is the stretch. Your heart has opinions, and they deserve the microphone.",
    from: "Detachment is the familiar skill. You blend into the group, see every side, stay cool, and prefer being one voice among friends. As a hiding place, it keeps you observing from the back row, deferring to consensus, and explaining feelings you could simply have.",
  },
  virgo: {
    toward: "What develops you is the practical and the precise. Keep the appointment, learn the skill properly, sort the drawer, notice exactly what helps and do that. Bring your compassion down to earth as useful service, choose routine over rescue, and you discover that order steadies a sensitive nature instead of caging it.",
    from: "Drifting is what comes naturally. You go with the current, absorb everyone's sorrow, trust that things sort themselves out, and escape into fantasy when pressed. Left unchecked, the habit leaves you vague and late, cast as victim or martyr, waiting for a rescue you could organize yourself.",
  },
  libra: {
    toward: "Partnership is where you are headed. The stretch is to pause before acting and ask what the other person needs, to negotiate, to share credit, to stay in the conversation when you would rather win it. Cooperation turns out to be a strength, and being met by another person turns out to be better than being first.",
    from: "Self-reliance is the old reflex. You act fast, decide alone, compete without thinking, and trust nobody to do it properly. The price is impatience and a quick temper, and real puzzlement that people feel run over by someone who was only being efficient.",
  },
  scorpio: {
    toward: "Your path leads into deeper water. You grow by letting go: of possessions, of fixed positions, of the wish for things to stay put. Sharing your resources, telling an uncomfortable truth, allowing another person to affect and change you, going through an ending and out the far side, all build a strength comfort never could.",
    from: "Comfort is your inherited talent. Settling in, holding your ground, accumulating, keeping life pleasant and predictable: all of it comes without effort. Past a certain point it becomes stubbornness and stagnation, clinging to what you own and staying long after a situation has stopped feeding you.",
  },
  sagittarius: {
    toward: "You are meant to find what you actually believe. Pick a direction and follow it past the point of mere interest: a long trip, a course of study, a faith, a conviction you would defend. Trust your intuition about the whole picture. Speaking one truth plainly serves you better than reciting ten clever facts.",
    from: "Gathering information is your comfort zone. You see both sides, keep options open, chat with anyone, and always have another question. The trap is indecision and trivia: saying what suits the listener, staying busy with errands while the larger question waits.",
  },
  capricorn: {
    toward: "Standing on your own feet is the direction of growth. You develop by setting a goal and carrying it through, taking responsibility in public, keeping your word when your mood disagrees. Becoming the adult in the room, the one who is counted on and who earns respect through work, satisfies something that being cared for cannot.",
    from: "Feeling is your native tongue. Nurturing, retreating home, sensing a mood and waiting to be looked after all come to you unprompted. Carried too long into adulthood, they keep you dependent, ruled by passing emotions, hiding in family roles, and treating hurt feelings as a reason not to try.",
  },
  aquarius: {
    toward: "The group and the larger cause are calling you. Your work is to contribute without needing credit, to treat friends as equals, to care about an idea more than your standing in it. You become more yourself by stepping back, seeing the pattern from above, and discovering that being one among many is freedom.",
    from: "Specialness is what you know best. You command a room, take things personally, lead by charm and expect loyalty. When you fall back on it, you perform for approval, dramatize small slights, and need to be the favorite before you join in.",
  },
  pisces: {
    toward: "You grow by loosening your grip. Faith, imagination and compassion are the muscles to build: trusting what cannot be measured, forgiving the flaw, letting a day unfold unplanned. Time spent in music, prayer, water or quiet service with no result to show for it is progress, even when your inner manager calls it wasted.",
    from: "Fixing is what you already do well. You analyze, sort, correct, worry over details and keep everything in working order. Pushed too far, it makes you anxious, critical of yourself and others, unable to rest until the list is finished, and blind to grace because it follows no procedure.",
  },
};

/** Chiron: the tender place, and what that sensitivity lets a person offer. */
export const CHIRON_SIGN: Record<Sign, { wound: string; medicine: string }> = {
  aries: {
    wound: "The sore spot is your basic right to be here and take up room. You may hesitate before saying 'I want', apologize for standing in a doorway, or push too hard to prove you count. Being overlooked stings more than it should, and starting something purely for yourself stirs an old doubt about whether you are allowed.",
    medicine: "Because selfhood never felt automatic, you recognize the person shrinking at the edge of a room. Your encouragement helps others claim their own name, their own wants, their first brave step.",
  },
  taurus: {
    wound: "Tenderness gathers around worth and security. However much you have, some part of you feels on the edge of not enough, and your own body or belongings may never seem quite acceptable. You might undercharge, overspend to soothe yourself, or flinch when someone asks what your time is worth.",
    medicine: "Knowing that ache from the inside, you help others feel their value apart from what they own or earn. Your presence says, in a way people believe, that they are enough as they stand.",
  },
  gemini: {
    wound: "The hurt lives in being heard. Maybe you were talked over, called slow, or misunderstood so often that words began to feel untrustworthy. Now you over-explain, or go quiet, or replay conversations at night hunting for the sentence that came out wrong. Doubt about your own intelligence shadows real ability.",
    medicine: "Having struggled to be understood, you listen with unusual patience and find words for people who have none. You teach, translate and explain in ways that make a nervous learner feel bright.",
  },
  cancer: {
    wound: "What aches is the question of home. Somewhere in your early life, comfort was unreliable, missing, or given with conditions, and you still feel like a guest in places where others seem to belong. You may mother everyone within reach while privately doubting that anyone would do the same for you.",
    medicine: "That unmet longing has made you expert at shelter. You notice who is left out, feed them, and give the uncared-for a taste of belonging you had to learn by hand.",
  },
  leo: {
    wound: "The bruise is around being seen and celebrated. As a child your natural show, the drawing held up, the song, the joke, may have met indifference or mockery, and so you learned to dim it. You crave recognition and squirm when it comes, and you watch freer people play with a pang.",
    medicine: "You know how fragile a first creative offering is, so you receive other people's with real delight. Under your attention, shy talent steps forward and children of every age feel worth applauding.",
  },
  virgo: {
    wound: "Sensitivity collects around getting things right. A small error feels like proof of something wrong at your core, and you may have been criticized closely when young, or needed to be flawless to be safe. You tidy, check and fret, helpful to everyone, privately convinced that your best is still slightly lacking.",
    medicine: "Having lived under that inner inspector, you are gentle with other people's mess. You offer practical, unjudging help, and you show the anxious that being useful and being imperfect sit together easily.",
  },
  libra: {
    wound: "The tender place is relationship itself. An early rejection, an unfair split, or a home where peace was always fragile left you wary of both conflict and closeness. You bend to keep people, feel any coolness as abandonment, and sometimes find that you are loneliest inside a partnership.",
    medicine: "You understand what goes wrong between two people from having felt it. That makes you a wise mediator and friend, able to help others find fairness and stay themselves while loving someone.",
  },
  scorpio: {
    wound: "Trust is where it hurts. A betrayal, a sudden loss, or an early encounter with something a child should not have had to face taught you that closeness can cost everything. You brace for abandonment, hold back the deepest part, and feel powerless in exactly the moments when you most want to open.",
    medicine: "Because you have stood in that darkness, you do not flinch from anyone else's. People in grief or crisis find you steady company, someone who can bear hearing the whole truth.",
  },
  sagittarius: {
    wound: "The injury is to faith. A belief, a teacher, a religion or a promised future let you down hard, and some part of you still wonders what the point is. You may chase one philosophy after another, or scorn them all, while envying people who seem simply sure that life means something.",
    medicine: "Your doubt makes you an honest guide. You never hand people easy answers, and you help them build a meaning of their own that has room for hard questions.",
  },
  capricorn: {
    wound: "Achievement is the sore point. However much you accomplish, it rarely feels like enough, and recognition slides off as though meant for someone more deserving. A parent's approval may have been tied to results, or simply out of reach. You carry heavy responsibility well and suspect, privately, that you are falling behind.",
    medicine: "You see effort that goes unrewarded because yours so often did. As a mentor you give people the acknowledgment and practical backing that let them believe their work counts.",
  },
  aquarius: {
    wound: "What smarts is not fitting in. At some point you were the strange one, the kid outside the circle, and the feeling never fully left. Even among friends you watch from a slight distance, unsure whether you were truly invited, half proud of your difference and half aching to be ordinary.",
    medicine: "You spot another outsider across any room. Your gift is making space where odd people belong as they are, and reminding groups that their misfits often see furthest.",
  },
  pisces: {
    wound: "The raw place is your openness to all of it. Other people's suffering comes straight in, and you may have felt abandoned by life, or by whatever you once prayed to, at a moment when you needed holding. You swing between giving yourself away entirely and withdrawing from a world that seems too harsh.",
    medicine: "Out of that porousness comes rare compassion. You sit with pain without trying to fix or flee it, and people feel forgiven in your company without knowing why.",
  },
};

/** Black Moon Lilith (the mean lunar apogee): the raw, unbargained part. */
export const LILITH_SIGN: Record<Sign, string> = {
  aries: "Your anger was the thing they tried to train out of you. Too loud, too pushy, too hungry to win: you heard it early and learned to sit on a live wire. That wire is still there. The untamed part of you wants what it wants now, refuses to ask permission, and becomes whole when you reclaim your right to fight.",
  taurus: "Appetite is where you were shamed. For eating with relish, for wanting nice things, for a body that took up the space it took, for refusing to hurry. The wild part of you is slow, sensual and immovable. It cannot be rushed or bought cheaply, and it comes back to you as you reclaim pleasure without apology.",
  gemini: "A sharp tongue got you into trouble. You asked what should not be asked, repeated what you overheard, changed your mind and said so, and someone called you a liar or a chatterbox for it. The ungoverned part of you is a voice that refuses a script. Reclaiming it means saying the unsayable and letting your mind stay plural.",
  cancer: "They told you your feelings were too much, or that your care was owed on demand. Needy, moody, clingy, cold: whichever word was used, it taught you to hide a huge emotional hunger. The untamable part of you mothers fiercely or not at all, on its own terms. You reclaim it by refusing to nurture from guilt.",
  leo: "Wanting attention was the crime. Show-off, drama queen, too full of yourself: the phrases landed young and you learned to fake modesty. Underneath lives something regal that expects to be adored and does not intend to audition. Taking it back looks like creating boldly, accepting praise without deflection, and letting yourself be magnificent in plain sight.",
  virgo: "Shame attached itself to your body and your standards. You were called fussy, cold, prudish, or made to feel that your natural desires were unclean. The raw part of you belongs wholly to itself. It serves no one by obligation, says exactly what is wrong, and returns as you trust your own discernment about what and who may touch you.",
  libra: "Niceness was demanded of you, and you were punished for any lapse. Being pretty, agreeable and accommodating earned approval, and saying 'that is unfair' earned the label difficult. The unbargained part of you breaks any peace that rests on your silence. It wants a true equal or no one, and you reclaim it each time you choose honesty over being liked.",
  scorpio: "Your intensity frightened people. You were shamed for desire, for jealousy, for seeing what the adults were hiding, for a darkness that did not match the family photograph. This wild place in you is erotic, unforgiving and utterly loyal to the truth. It refuses to be made harmless, and it heals as you own your power instead of fearing it.",
  sagittarius: "Freedom was what they held against you. Too blunt, too restless, never satisfied, asking questions in the place of worship: you learned that your truth made people uncomfortable. The part of you that cannot be fenced leaves when lied to and laughs at false authority. Reclaiming it means trusting your own road and speaking your heresy aloud.",
  capricorn: "Ambition was unbecoming in you, or so you were told. Bossy, cold, calculating, too serious for a child: the message was to want less and smile more. What stays wild in you is a will to rule your own territory and answer to nobody unworthy. You take it back by claiming authority openly and refusing to apologize for competence.",
  aquarius: "Strangeness marked you out. Weird, aloof, contrary, impossible to categorize: the group pushed you to its margin and then blamed you for standing there. The untamed part of you refuses to conform in order to be loved and would sooner be exiled than edited. Its return comes when you treat your oddness as a signal worth broadcasting, never as a fault.",
  pisces: "Sensitivity got you labeled. Dreamer, crybaby, liar, too soft for the real world: people mocked what you perceived because they could not perceive it. The raw part of you is boundless and answers to no schedule or proof. It refuses to harden. You reclaim it by trusting your visions, guarding your solitude, and treating your tenderness as a kind of sight.",
};

/**
 * Decans: each sign's three ten-degree thirds (0 to 10, 10 to 20, 20 to 30),
 * by the triplicity system. Written to fit any planet placed there.
 */
export const DECANS: Record<Sign, [string, string, string]> = {
  aries: [
    "The first ten degrees are the sign undiluted, with Mars ruling twice over. Anything placed here acts before thinking, wants a contest, and shows its hand at once: blunt, brave, quick to flare and quick to forgive.",
    "Through the middle third the Sun adds its warmth, lending Leo's pride and showmanship. What you have here still charges ahead, though with more heart, a wish to be admired for it, and steadier loyalty than the sign usually manages.",
    "Jupiter flavors the closing degrees, bringing Sagittarius's restlessness and big ideas. A planet here fights for a cause more than for itself, loves the adventure of beginning, and aims its impulsiveness at distant horizons.",
  ],
  taurus: [
    "Venus governs these opening degrees doubly, making this the most sensual stretch of the sign. Whatever sits here moves slowly, loves comfort and beauty for their own sake, and holds on with calm, immovable patience.",
    "Mercury lends a practical, Virgo-like turn to the central ten degrees. What you have here is handier and more particular than the sign's reputation suggests: skilled with tools and numbers, careful, a little anxious about getting value right.",
    "Saturn shapes the last ten degrees, adding Capricorn's ambition and endurance. Anything here builds for the long term, treats security as a serious project, and works with a stubborn discipline that the earlier degrees lack.",
  ],
  gemini: [
    "Mercury rules here twice, so the first third is quicksilver in its purest form. A planet in these degrees is curious about everything, talks to think, changes direction lightly, and bores faster than anywhere else in the zodiac.",
    "Venus softens the middle degrees with Libra's charm. What you have here uses its wit socially, to connect, flatter and mediate, and cares more about the person across the table than about winning the point.",
    "In the final third, Saturn and its modern partner Uranus bring an Aquarian coolness. Anything placed here thinks more abstractly and stubbornly, prefers ideas to gossip, and holds unusual opinions with surprising firmness for so changeable a sign.",
  ],
  cancer: [
    "Twice ruled by the Moon, these early degrees are the sign at its most tidal. Whatever falls here feels first and reasons after, clings to home and memory, and protects loved ones with a soft-looking, fierce devotion.",
    "Scorpio's rulers, Mars and Pluto, darken the middle third. What you have here feels with more intensity and secrecy, forgives slowly, and guards its vulnerable core with a sting the first degrees would not use.",
    "Toward the end of the sign, Jupiter and Neptune add a Piscean tide. A planet here is the most dreamy and compassionate of its kind, absorbing other people's moods and caring for strangers as readily as for family.",
  ],
  leo: [
    "Here the Sun rules without a partner, and the opening degrees blaze. Anything in this third is proud, generous and openly dramatic, expecting to be noticed and usually earning it through sheer warmth and nerve.",
    "Jupiter widens the central degrees with Sagittarian breadth. What you have here is more jovial and adventurous than regal, a teacher or storyteller at heart, generous to a fault and happier on the road than on a throne.",
    "Mars sharpens the final ten degrees, giving them an Aries edge. A planet placed here leads from the front, competes hard, and has a hotter temper and stronger will than the easygoing early part.",
  ],
  virgo: [
    "Mercury's double rule makes the first third the most analytical ground in the sign. Whatever sits here notices every detail, sorts and corrects by reflex, worries productively, and shows care by quietly making things work.",
    "Saturn steadies the middle of the sign with Capricorn's seriousness. What you have here is more ambitious and self-contained, turning skill into authority and treating duty as something close to a personal creed.",
    "Venus warms these last degrees, bringing a Taurean ease the rest of the sign rarely allows itself. Anything here is gentler and more sensual, patient with the body, and drawn to craft where usefulness and beauty meet.",
  ],
  libra: [
    "Under Venus alone, the opening third is the sign's most graceful stretch. A planet here seeks harmony above all, has refined taste and easy manners, and dislikes any decision that leaves someone unhappy.",
    "Saturn and Uranus, through Aquarius, cool the central degrees. What you have here cares about fairness as a principle more than about pleasing, keeps a friendly distance, and brings independent, sometimes unconventional thinking to relationships.",
    "Mercury quickens the closing third with a Gemini lightness. Anything placed here is the talker of the sign: witty, curious, persuasive, better at weighing arguments aloud than at sitting quietly with a partner's feelings.",
  ],
  scorpio: [
    "Mars and Pluto both claim the first ten degrees, the sign at full strength. Whatever falls here is intense, private and unflinching, wants all or nothing, and remembers a betrayal with remarkable precision.",
    "Jupiter and Neptune lend the middle third a Piscean softness. What you have here is more intuitive and merciful, drawn to mystery and healing, with a dreaminess that blurs the sign's hard edge of control.",
    "The Moon touches these final degrees, adding Cancer's protectiveness. A planet here feels its depths in a more personal, family-centered way, moody and tender beneath the armor, and fights hardest for those it has taken in.",
  ],
  sagittarius: [
    "Jupiter rules doubly at the start of the sign, and optimism runs highest here. Anything in these degrees is frank, restless and hungry for meaning, quick to pack a bag and quicker to share an opinion.",
    "Mars pushes the middle degrees with Aries drive. What you have here is the sign's daredevil: more physical, competitive and impatient, preferring to test a belief in action than to discuss it over dinner.",
    "The Sun crowns the last third with Leo's dignity. A planet placed here is prouder and more dramatic about its convictions, a natural performer or leader who wants its search for truth to inspire an audience.",
  ],
  capricorn: [
    "Saturn governs the opening degrees twice over, so this is the sign in its sternest form. Whatever sits here is disciplined, cautious and ambitious, old for its years, and willing to wait decades for a result.",
    "Venus eases the center of the sign with Taurean appetite. What you have here still works hard but enjoys the rewards, valuing comfort, good materials and steady affection alongside achievement.",
    "Mercury refines the closing ten degrees, lending Virgo's precision. Anything placed here is the planner and technician of the sign, attentive to procedure, modest about status, and exacting about the quality of its work.",
  ],
  aquarius: [
    "Shared between Saturn and Uranus, the first third is where the sign is most itself. A planet here is independent, principled and a little remote, loyal to ideas and friends, and immune to pressure to conform.",
    "Mercury enlivens the middle degrees with Gemini's chatter. What you have here is more sociable and mentally playful, trading the sign's fixed convictions for curiosity, humor and a wide circle of acquaintances.",
    "Venus graces these final degrees, bringing Libra's warmth toward individuals. Anything here is the most personable part of a detached sign, keen on partnership and beauty, and inclined to pursue its ideals through cooperation.",
  ],
  pisces: [
    "Boundless is the word for the opening degrees, ruled by Jupiter and Neptune together. Whatever falls here is impressionable, compassionate and dreamy, living by intuition and slipping easily out of ordinary time.",
    "The Moon gathers the central third into something more Cancerian. What you have here attaches its sympathy to particular people, a family, a home, and is more protective, sentimental and emotionally retentive than the early degrees.",
    "Deep at the end of the zodiac, Mars and Pluto give these last ten degrees a Scorpionic depth. A planet placed here has more will and intensity than the sign usually shows, feels everything powerfully, and transforms through endings.",
  ],
};

/** Being born while a planet appears to move backward through the sky. */
export const RETROGRADE: Record<
  "mercury" | "venus" | "mars" | "jupiter" | "saturn" | "uranus" | "neptune" | "pluto",
  string
> = {
  mercury: "Roughly one person in five, about 19 percent, is born while Mercury appears to travel backward. Your thinking runs inward before it runs out: you rehearse, reread, and understand a conversation fully an hour after it ended. Quick banter is not your game. Second drafts are, and so are the insights that arrive on review, when others have stopped looking.",
  venus: "Only about seven births in a hundred happen while Venus seems to reverse, so this is the rarest case. Affection and taste turn inward: you question what you value, feel love before you show it, and warm slowly. Old attachments get revisited. Your sense of beauty is distinctly your own because you built it by examination.",
  mars: "Around nine percent of people arrive during the weeks when Mars looks to be backing up. Drive, in you, consults itself first. Anger goes inward before it goes anywhere, action follows long deliberation, and you compete mostly against your own previous effort. Others may misread the pause as passivity. Once you commit, the push is sustained.",
  jupiter: "Nearly a third of all births, about 30 percent, share this, since Jupiter spends four months of each year in apparent reverse. Your sense of meaning grows from the inside. You distrust a philosophy handed over ready-made, test luck against conscience, and find faith by private reflection. Growth comes on your own timetable, often by returning to a road once abandoned.",
  saturn: "More than a third of people, about 36 percent, are born while Saturn appears to move backward. Authority lives inside you more than outside. You set your own rules, judge yourself harder than any boss would, and may have lacked a firm guide early on. Maturity means revising that inner rulebook until it is strict and also fair.",
  uranus: "About four births in ten fall while Uranus looks to be reversing, so this is ordinary company. Your rebellion is private first. You change your mind long before you change your life, question convention quietly, and seem conventional until a long-brewing break finally shows. Freedom, for you, begins as an inner fact others discover later.",
  neptune: "Close to forty percent of people are born during Neptune's yearly backward stretch. Imagination and longing face inward. You keep your spiritual life unadvertised, doubt ideals before trusting them, and revisit old dreams to see which still hold. Disillusionment happens in private, and so does devotion. Your compassion is real but seldom on display.",
  pluto: "Some forty percent of births occur in the five months each year when Pluto appears to retreat. Your deepest changes take place out of sight. You process loss and power alone, go over old ground until its grip loosens, and seldom show the upheaval while it is happening. People notice only afterward that you have become someone different.",
};
