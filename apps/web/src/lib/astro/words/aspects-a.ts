/**
 * Aspect texts, part A: the Sun, Moon and Mercury with each planet after them.
 * Keys are "<planet>-<planet>" in the usual planet order. One text per aspect type.
 * Sun-Mercury can only be conjunct, Sun-Venus only conjunct, Mercury-Venus only conjunct
 * or sextile: the other texts for those pairs are short and are never shown.
 */
export type AspectText = {
  conjunction: string;
  sextile: string;
  square: string;
  trine: string;
  opposition: string;
  quincunx: string;
};

export const ASPECTS_A: Record<string, AspectText> = {
  "sun-moon": {
    conjunction:
      "What you want and what you need are the same thing to you, so you act in one piece, with very little inner debate. People find you wholehearted and hard to distract. Your blind spot is yourself: you rarely stand outside your own view, and other people's quite different feelings may take you by surprise. Make a practice of asking how a thing looks from across the room.",
    sextile:
      "Purpose and mood cooperate once you give them a reason to. A little planning lets your days match what you care about, and people sense that you mean what you say. The opening is small and practical: check how you feel before you commit, and your plans start to hold.",
    square:
      "One part of you wants to get somewhere and another wants to feel safe, and they rarely pick the same evening. You push ahead and feel oddly homesick, or settle in and grow restless. Often this echoes parents who wanted different things. The friction makes you a doer, because unease gets things built. What helps is letting ambition and comfort take turns instead of undermining each other.",
    trine:
      "Head and heart were introduced early and got along. What you aim for rarely offends what you feel, so you move through ordinary life with less self-argument than most, and others relax around you. The risk is coasting: since nothing inside chafes, you may settle for a pleasant life when a larger one was available. Choose a goal that costs you something.",
    opposition:
      "Born near a full Moon, you see yourself most clearly in other people. Half of you wants to shine and decide, the other half wants to belong and respond, and you often hand one half to a partner and then argue with it. Relationships feel both essential and exposing. You gain an unusually objective view of yourself this way. Own both halves instead of casting someone else in the missing part.",
    quincunx:
      "Your sense of direction and your comfort habits speak different dialects. You set a course, then soothe a mood with something unrelated: snacking through a deadline, tidying when you meant to rest. Neither side is wrong. Small repeated adjustments work better than one grand fix, so build routines that feed both.",
  },
  "sun-mercury": {
    conjunction:
      "Thinking and being yourself happen in the same breath. When the two sit very close, your opinions feel like your identity, so a challenge to an idea lands as a challenge to you, and seeing yourself from outside takes real effort. A wider gap gives your mind some room to step back and report. Either way you speak with conviction, in your own voice. Practice saying, I could be wrong.",
    sextile:
      "Mind and sense of self always travel close together, so what you think and who you are stay in steady conversation.",
    square:
      "Mercury never strays far from the Sun, which keeps thought and identity in each other's company for everyone, you included.",
    trine:
      "The mind stays near the center of the self in every chart, lending your voice a personal stamp others recognize.",
    opposition:
      "Thinking never gets far enough from identity to stand against it, so your ideas always carry a little of you.",
    quincunx:
      "Because these two keep so close, how you reason and how you see yourself share the same small neighborhood.",
  },
  "sun-venus": {
    conjunction:
      "Being liked is woven into being you. Charm arrives before you have decided to use it, and you have an eye for what pleases: a room, an outfit, a well-chosen word. People warm to you quickly. Disapproval stings more than it should, though, and you smooth things over when you ought to hold your ground. The real test is valuing yourself on a day when nobody applauds.",
    sextile:
      "Venus keeps close to the Sun in the sky, so affection and taste always color how a person shines, yours included.",
    square:
      "Love of pleasure and sense of self never drift far apart, which leaves charm and vanity as near neighbors in anyone.",
    trine:
      "Warmth and identity stay within reach of each other in every chart, so liking and being liked shape who you become.",
    opposition:
      "Affection cannot sit across the sky from the self, so what you love always says something about who you are.",
    quincunx:
      "Taste and identity remain close companions for everyone, which means your pleasures and your pride usually point the same way.",
  },
  "sun-mars": {
    conjunction:
      "Wanting and doing are nearly one motion in you. You decide and you are already moving, which makes you direct, competitive and hard to intimidate. Others see courage, and sometimes a bulldozer. Sitting still feels like losing. Because you identify with your drive, a blocked plan feels like a personal insult. Pause long enough to notice who else is standing in the road.",
    sextile:
      "Drive answers when you call it. You are not constantly fired up, yet once you pick a target, effort shows up on time and stays honest. Physical activity sharpens your confidence. Give yourself contests worth entering, because this knack for acting cleanly grows only when you use it.",
    square:
      "Picture a hot engine with a touchy clutch. You want to prove yourself, something gets in the way, and you push harder, snap, or pick a fight you did not need. Early on this looks like impatience and scraped knuckles. Over time the same friction turns into formidable stamina and nerve under pressure. The skill to build is aiming your force before you release it.",
    trine:
      "Action comes without drama. You know what you want, your body agrees, and you get on with it, which gives you an unforced confidence that others read as natural leadership. You rarely need to raise your voice. Since effort feels easy, you may never test how much you could do. Pick something hard enough to make you sweat, and this quiet vigor starts to accomplish things.",
    opposition:
      "Somebody seems ready to oppose you in every room you enter. You state who you are and somebody pushes back: a rival, a blunt boss, a partner who argues, and you rise to it every time. Some of that heat is your own assertiveness seen in a mirror. You are brave in a confrontation and good in a contest. Notice the moments when you provoke the very fight you say you are tired of.",
    quincunx:
      "Your effort arrives a beat early or a beat late for what you actually intend. You push at the wrong moment, or hold back and then overdo it, and end up irritated without a clear cause. It often shows as fidgeting. Adjust in small ways: check your timing first, then commit.",
  },
  "sun-jupiter": {
    conjunction:
      "Confidence arrives before the evidence does. You assume things will work out, think on a large scale, and walk into rooms expecting a welcome, which you usually get. Generosity and humor come easily. Inflation is the hazard: promising too much, taking up all the air, mistaking luck for skill. Faith in yourself is your great asset. Pair it with follow-through and a friend who says when you are overselling.",
    sextile:
      "A door opens a little wider for you whenever you reach toward something bigger: a teacher, a trip, a bolder version of the plan. Goodwill meets you halfway, never the whole way. Say yes to chances to learn and to mentor, and your trust in people keeps getting repaid.",
    square:
      "Enough is a hard word for you. You overestimate what fits in a week, a suitcase, or a promise, and then scramble when the bill for your enthusiasm comes due. Pride swells and judgment thins. Yet the same appetite carries you well past people who play it safe. Proportion is what you are learning: check the size of a plan before you announce it, and finish what you started.",
    trine:
      "Things go right for you often enough that you have come to expect it. You carry an easy good humor, trust life, and receive credit, goodwill and second chances from people. Meaning matters to you and you find it without much struggle. The trap is comfort, since luck that demands nothing breeds laziness. Spend your goodwill on something larger than your own ease, and it multiplies.",
    opposition:
      "Big promisers cross your path a lot: expansive bosses, grand talkers, teachers with a large philosophy. Sometimes you are that person for others. Either you feel small beside their certainty or you overreach to match it. Through these encounters you learn what you actually believe. People leave your company feeling larger. What needs sorting is generosity from showing off, in them and in yourself.",
    quincunx:
      "Who you are and how much you hope for are measured in different units. You say yes too widely, then feel vaguely fraudulent, or you shrink a plan that deserved room. The itch is a habit of slight exaggeration. Keep resizing your commitments until they fit the person making them.",
  },
  "sun-saturn": {
    conjunction:
      "As a child you probably felt older than your age, as if a serious adult were watching. Responsibility fuses with identity, so you measure yourself by what you have accomplished and distrust praise. Self-doubt is the cost, along with a stiff reluctance to play. What you get in exchange is patience and solid authority, earned slowly. Your confidence usually arrives late and then stays. Learn to approve of yourself before the work is finished.",
    sextile:
      "Routine does not frighten you, and steady effort toward a goal suits your temperament once you have chosen it. Older people and mentors help when asked. Nothing here happens by itself. Set a long-range aim, report to yourself weekly, and modest ability compounds into solid standing.",
    square:
      "An inner critic got installed early, often in the voice of a parent who was hard to please. You start, doubt, stall, and start again, and obstacles seem to appear exactly where you most want to shine. Fear of failing makes you either overwork or avoid. Each crisis builds competence, though. The skill is doing the work without needing the verdict first. Hard-won self-respect is the reward.",
    trine:
      "Self-discipline feels natural instead of punishing. You keep promises, pace yourself and take a quiet satisfaction in being reliable, so people hand you responsibility early. You respect limits without resenting them. Caution is the price: a life so sensible it never risks anything. Treat your steadiness as a foundation for one ambitious thing, since you are better equipped than most to finish it.",
    opposition:
      "Authority tends to arrive from outside: the demanding boss, the disapproving parent, the partner who says no. You feel judged, and either submit or rebel. In truth these people are carrying your own strict standards for you. You are capable of great dependability once you stop waiting for permission. Growing up, for you, means becoming your own authority, setting the limits yourself instead of meeting them in other people.",
    quincunx:
      "Whichever you choose, duty or pleasure, the other one tugs your sleeve. You feel guilty when you enjoy yourself and resentful when you buckle down, with a nagging sense of having picked the wrong one. Apologizing for existing may become a habit. Keep renegotiating: a little structure, a little freedom, adjusted week by week.",
  },
  "sun-uranus": {
    conjunction:
      "Doing things the usual way fails for you even when you try. Independence is not a preference, it is how you are built, and you feel most yourself when you are breaking a pattern. People find you original, electric, and sometimes impossible to pin down. You pay in restlessness, and in a reflex to bolt when anyone gets close to defining you. Commit to something you chose freely.",
    sextile:
      "New tools, odd friends and fresh ideas sit comfortably with you, and you feel no urge to shock anyone with them. Left idle, this stays a mild quirk. Put yourself where experiments are welcome, speak up with the unusual suggestion, and you become the person who finds the better way.",
    square:
      "Something in you jolts whenever life gets predictable. You upend a job, a plan, or a relationship just as it settles, partly to prove nobody owns you. Others experience you as contrary and exciting. The pattern often starts with a father figure who was erratic or absent. Real inventiveness lives here, and the courage to differ. Learn to tell freedom from a reflex of saying no.",
    trine:
      "Being different costs you little. You follow your own curiosity, change course without anguish, and stay friends with people from every camp. Insight arrives in quick flashes and you trust it. The catch is that independence this painless often stays casual: an interesting personality instead of a contribution. Apply your knack for the new to a problem that actually needs solving.",
    opposition:
      "Disruptive people have a way of finding you. Partners who need space, friends who vanish, colleagues who overturn the plan: they act out a wish for freedom you have not claimed for yourself. Or you play the rebel and cast others as jailers. Closeness and independence feel like a forced choice. The work is building relationships roomy enough that nobody has to escape.",
    quincunx:
      "A low electrical hum runs under your sense of self. You are settled, then suddenly impatient, and you tinker with your life in small disruptive ways: rearranging, quitting halfway, changing your mind at the door. The mismatch never fully resolves. Give the restlessness a regular outlet so it stops interrupting everything else.",
  },
  "sun-neptune": {
    conjunction:
      "The outline of who you are is drawn in watercolor. You absorb moods, imagine vividly, and feel drawn to music, film, faith, or anything that dissolves ordinary edges. People project onto you and you let them. Your own wants stay vague, and you have a taste for rescuing or being rescued. Your imagination is a talent, not a flaw. Give it a form, and keep a few plain facts about yourself in view.",
    sextile:
      "Atmospheres register with you: the mood of a room, a piece of music, someone's unspoken sadness. This feel for image and quiet service does not insist on itself, so it grows only with practice. Make regular time for something creative or contemplative, and faint sensitivity becomes dependable inspiration.",
    square:
      "Doubt about who you really are keeps fogging the glass. You chase an ideal version of yourself, or of a hero, a father, a cause, and feel let down when reality shows up. Evasion tempts you: drifting, pretending, hoping it sorts itself out. Out of that confusion come artistry and sympathy for the lost. Plain honesty about what is so, practiced daily, is the cure.",
    trine:
      "Grace notes come naturally to you. You are gentle, intuitive about people, and comfortable with art, music and the unseen, without losing your footing. Others find you soothing. Inspiration that costs nothing is easy to daydream away. Discipline is what this ease lacks. Put your imagination on a schedule and something lasting comes out of it, for you and for the people it reaches.",
    opposition:
      "The people who matter most to you are often the hardest to see clearly: the charming one who is not what they seemed, the fragile one who needs saving, the idol you put on a pedestal. The dreaminess you see in them is partly your own, unlived. You give generously and get disillusioned. You bring a rare tenderness toward human weakness. See others as they are before you decide what you owe them.",
    quincunx:
      "Somewhere there is a slow leak in your sense of purpose. You know what you intend, then drift, misplace the hour, or quietly give your place to someone needier. It amounts to a mild, chronic self-erasure. Keep correcting gently: write the intention down, and notice each time you apologize for wanting it.",
  },
  "sun-pluto": {
    conjunction:
      "Intensity is not something you do, it is where you live. You sense what is hidden in a room, want to get to the bottom of things, and reinvent yourself completely more than once. People feel your force even when you say little. Control is the temptation, of yourself and of others, born from an early sense that life is dangerous. Your power is real. Spend it on transforming things, not on dominating them.",
    sextile:
      "Under an ordinary surface you keep a reserve of concentration, and a knack for starting over after a setback. It stays latent until you go looking. Take on something that needs digging, research or honest self-examination, and you find more willpower than you knew you had.",
    square:
      "Power is the charged subject. At some point, often early, you felt controlled, and you decided never to be at anyone's mercy again. So you grip hard, test people, and brace for a struggle that then arrives. Now and then you tear down some part of your life and rebuild it from the ground. The force in you is extraordinary. Letting go on purpose, instead of by collapse, is the skill worth having.",
    trine:
      "Resilience runs deep and quiet in you. You recover from losses, see through pretense without making a show of it, and carry a calm authority people instinctively respect. Change does not terrify you. Strength like this is rarely tested to its limit, so much of it sits idle. Aim it at something that needs thorough renewal, a stuck institution or a hard truth, and it does lasting good.",
    opposition:
      "Somebody in your life is usually trying to run it. A controlling partner, a domineering boss, a rival who will not let go: you lock horns and neither yields. They are showing you your own will, which you may be slow to admit is just as fierce. You understand hidden motives better than most. Use your influence in the open, and walk away from contests that exist only to be won.",
    quincunx:
      "An undertow pulls at your confidence. You feel fine, then become convinced you must fix, purge or control something about yourself: a habit, a schedule, a secret. The compulsion is mild but persistent. Meet it with small honest changes instead of dramatic overhauls, and it settles into a steady urge to improve.",
  },
  "moon-mercury": {
    conjunction:
      "Feelings come out of you already in words. You think by talking, remember conversations in detail, and soothe yourself by explaining what happened. Others find you a quick, sympathetic listener. The trouble is that mood colors every judgment: a bad afternoon makes the facts look bad too. Chatter covers worry. Your gift is giving emotion a voice. Keep separating what you feel from what is true.",
    sextile:
      "Sitting down to talk about how you feel goes fairly well for you. You have a good ear, a memory for what people said, and common sense about everyday troubles. Writing things out helps. Use the knack on purpose, in a notebook or an honest conversation, and it sharpens.",
    square:
      "Head and gut interrupt each other in you. You reason your way to a calm position and then a mood knocks it over, or you talk fast to stay ahead of a feeling. Nerves run high, and you say something sharp or anxious that you take back an hour later. Out of the friction comes a lively, restless wit. Everything improves with a pause between the feeling and the sentence.",
    trine:
      "What you feel and what you say match without effort. You explain yourself clearly, listen well, and put people at ease in conversation, which makes you a natural at teaching, writing, or simply being good company. Common sense is your default. Watch for glibness: describing a feeling so neatly that you never have to sit in it. Let some things stay unsaid a while.",
    opposition:
      "Conversations are where your moods and your reasoning collide. Other people seem either too cold and logical or too emotional to listen, and you switch between those two roles yourself depending on who sits across the table. You argue about tone as much as content. You do see both the feeling and the fact, which few people manage. Try hearing criticism without treating it as a verdict on your heart.",
    quincunx:
      "What you say and how you sound are often two different reports. You say you are fine in a voice that says otherwise, or you fuss over details to avoid a feeling, biting a nail while answering mail. Notice the body first, then choose the words, and the static quiets.",
  },
  "moon-venus": {
    conjunction:
      "Comfort and affection are one need in you. You want pleasant rooms, good food and kind voices, and you give those things freely, so people feel cared for around you. Charm is instinctive. You pay for it with a strong dislike of unpleasantness: you keep the peace at your own expense, or reach for sweets, shopping or flattery when you feel low. Making others welcome is your art. Practice tolerating a necessary quarrel.",
    sextile:
      "Hospitality is where this shows: a nice touch with a table, a feel for what would please a guest, an easy way with small courtesies. The gift stays modest unless you use it. Offer warmth deliberately, a note, a meal, a compliment that is true, and your relationships steadily soften.",
    square:
      "Whatever makes you feel safe and whatever you find attractive do not agree. You want closeness, then feel crowded by it, or choose people who please the eye and leave the heart hungry. Indulgence is a common comfort: the extra dessert, the unneeded purchase. A fear of being unlovable sits underneath. You do have charm and sensitivity to spare. Ask plainly for affection instead of hinting.",
    trine:
      "Affection flows easily in both directions. You are comfortable giving and receiving care, your manners are natural, and your home is usually a place where people linger. Taste comes without study. Life may feel so agreeable that you avoid anything rough or demanding. Use your grace for more than pleasantness: it has the power to settle a tense room and mend a quarrel.",
    opposition:
      "You look to other people to tell you whether you are lovable. A partner's mood becomes your weather, and you bend to please, then resent the bending. One side of you wants to be mothered, the other wants to be admired, and no single person supplies both on demand. You are warm, sociable and generous. Learn to soothe yourself before asking someone else to do it.",
    quincunx:
      "Comforts and pleasures are slightly mismatched in you. What you crave does not quite satisfy, so you nibble, rearrange, or buy a small treat and still feel a little off. In affection you give what you would want, not what was requested. Keep adjusting toward what actually nourishes.",
  },
  "moon-mars": {
    conjunction:
      "Feelings hit you as impulses to act. You react first and understand later, defend your people fiercely, and cannot hide irritation for long. There is courage in this, and honesty: nobody wonders where they stand with you. A short fuse is part of the package, along with a habit of taking things personally, especially at home. Movement settles you better than talk. Learn to count the seconds between a flare of feeling and a deed.",
    sextile:
      "Standing up for yourself, or for family, costs you less nerve than it costs most people, and a brisk walk reliably lifts your mood. The ability goes dormant when you sit on your feelings. Act on what you care about while it is still warm, and you gain a clean, direct confidence.",
    square:
      "Tempers flare where you most want peace. You feel slighted quickly, hit back or stew, and domestic life gets loud: slammed doors, sharp words, sudden tears. If you grew up around anger, you learned to brace for it, and you still do. The same heat makes you passionate, protective and hard to push around. The skill is saying that you are hurt before the hurt comes out as an attack.",
    trine:
      "Instinct and will pull in the same direction, so you act on a feeling and usually land well. You are warm, frank and physically confident, with hearty appetites and little patience for sulking. People trust your reactions because nothing is hidden. Passion that meets no obstacle never has to learn restraint. Aim your vitality at something worth defending, and you make a formidable ally.",
    opposition:
      "Somehow you draw people who make you angry, or who seem angry at you. Partners and housemates push your buttons, and you swing between appeasing them and exploding. Part of that aggression is your own, carried by someone else because you prefer to feel like the injured party. You are passionate and loyal underneath. Admit what you want openly, and it stops arriving as a fight.",
    quincunx:
      "Irritation leaks out sideways. You feel one thing and do another: stay sweet all evening, then scrub the kitchen furiously at midnight. Appetite and mood jostle, and small frustrations pile up as restlessness or snapping at the wrong person. Catch the annoyance while it is small, name it, and move your body.",
  },
  "moon-jupiter": {
    conjunction:
      "Your feelings come in a large size. You are generous, hospitable, quick to laugh and quick to forgive, and people feel better after an hour in your kitchen. Faith that things will turn out is almost bodily in you. Excess is the shadow: too much food, too many promises, emotions exaggerated in the telling. You hate to disappoint. Buoyancy is what you give people. A smaller, truer response often comforts more.",
    sextile:
      "Kindness offered usually comes back to you, and you take quiet pleasure in travel, learning and a full table. None of it arrives without a small push. Extend the invitation, share what you know, forgive first, and your emotional life widens in a way that feels like luck.",
    square:
      "Feelings swell past the facts. A good mood becomes a spending spree or a sweeping promise, a bad one becomes a catastrophe, and you eat, give, or talk your way past what you actually feel. Restlessness at home is common: always a bigger plan, a better place. Your heart is truly kind. Moderation is the thing to practice, feeling something fully without having to enlarge it.",
    trine:
      "Emotional good fortune is your baseline. You expect kindness and mostly meet it, recover quickly from upsets, and carry a contentment that draws people in. Tolerance comes naturally, and you are a soft touch and a welcoming host. The danger is complacency, a comfortable life that never stretches. Put your easy faith to work for people who have less of it, and it stops being luck and becomes generosity.",
    opposition:
      "Others seem to promise you more comfort than they deliver, or you do the overpromising. You swing between giving lavishly and feeling taken for granted, and a partner's enthusiasm or preaching may carry you away from your own feelings. Moods inflate in company. You are warm and big-hearted. Check what you actually feel before agreeing to someone else's grand plan.",
    quincunx:
      "A little too much is your usual portion. You offer more than you have, take a second helping you did not want, or cheer yourself up with a plan too large to keep. A faint letdown follows. The correction is small and constant: pause, decide what would truly be enough, and stop there.",
  },
  "moon-saturn": {
    conjunction:
      "Somewhere early you concluded that needing things was a burden, so you stopped asking. You are self-contained, dutiful, and hard on your own feelings, which you treat as items to manage. Others rely on your steadiness and rarely see the loneliness under it. Melancholy and a sense of being unwanted are the cost. In return you have emotional maturity and a loyalty that lasts decades. Let someone look after you, awkward as it feels.",
    sextile:
      "In family matters you cope sensibly and keep your commitments, and you find comfort in order and tradition. This steadiness stays plain until you put weight on it. Take responsibility for someone's wellbeing, or for a household routine, and you discover how dependable your feelings are.",
    square:
      "A cold draft blows through your feelings. You expect rejection, so you hold back, and people read you as distant, which confirms the fear. Many people with this pattern had a mother who was strict, burdened or simply busy. You work when you want comfort and feel guilty resting. Each bout of isolation pushes you to grow up further. The skill to build is asking for warmth directly and believing it when it comes.",
    trine:
      "Calm is your natural emotional setting. You handle trouble without theatrics, keep a tidy inner house, and people lean on you in a crisis. Loyalty and thrift come easily, and you respect your elders and your past. The cost is a certain reserve: feelings filed away so neatly they never get shown. Your steadiness is a shelter for others. Let them see what moves you, too.",
    opposition:
      "Cold or critical people seem drawn into your private life: the partner who withholds, the parent who disapproves, the boss who expects you to cope. You feel torn between your needs and your obligations, and duty usually wins. Their coldness echoes a verdict you passed on your own feelings long ago. You are deeply responsible. The work is treating your needs as legitimate, not as a failure of discipline.",
    quincunx:
      "Need and duty never fit on the same calendar. You tidy when you should cry, work late when you are lonely, and feel a small guilt whenever you rest. Little comforts are the first thing you deny yourself. Loosen it bit by bit: schedule the comfort, and keep the appointment.",
  },
  "moon-uranus": {
    conjunction:
      "Moods change in you like weather on a mountain. You need emotional freedom the way others need security, and routine at home makes you jumpy. Friends find you exciting, unconventional, and not always reachable. Often your early home was unpredictable, so you learned to stay ready to leave. Intuition comes in flashes. Settling into closeness is the hard part. You offer emotional honesty without clinging. Stay through one restless hour.",
    sextile:
      "Unusual people, new living arrangements and sudden changes of plan rarely frighten you at home. Unused, that openness is only a taste for novelty. Try an unconventional answer to a family or domestic problem, trust the quick hunch, and your instincts prove more inventive than you assumed.",
    square:
      "Just when someone gets close, you need air. You crave comfort and then find it suffocating, so your home life runs on sudden changes: moves, breakups, abrupt silences. Part of you treats every settled arrangement as a door about to lock. Nerves are taut. You are also vivid, original and impossible to bore. Announce your need for space before you bolt, and most of the damage never happens.",
    trine:
      "Change feels like fresh air to you. You adapt quickly, enjoy unusual people, and keep your feelings uncluttered by possessiveness, so friends find you easy and stimulating. Your intuition is quick and usually right. The price of all this ease is skimming: emotional depth passed over, intimacy treated as an interesting visit. Stay long enough for something to matter. Lightness that has learned to stay is rare company.",
    opposition:
      "The ones you love have a habit of not staying put. Partners who blow hot and cold, friends who cancel, a family member who shocks everyone: they act out your own unadmitted wish to break free. Or you are the one leaving while others cling. Closeness and freedom keep trading places. You are refreshingly unpossessive. Look for a rhythm of nearness and distance that you choose together.",
    quincunx:
      "A twitch of restlessness interrupts your comfort. You settle on the sofa and immediately need to get up, change the plan, check something. Meals and bedtimes keep odd hours. Emotional needs and the urge for freedom never line up. Build variety into your routines so the jolts have somewhere to go.",
  },
  "moon-neptune": {
    conjunction:
      "You feel what the room feels, often before anyone speaks. Your boundaries are thin, your imagination enormous, and you are moved to tears by music, strangers, old films. People bring you their sorrows. You lose track of which feelings are yours, and feel a pull toward escape: sleep, fantasy, a glass of something. Your gift is compassion without judgment. Protect it with solitude and a firm no.",
    sextile:
      "Music, water and other people's moods all reach you easily, and you have a soft spot for anyone vulnerable. These are quiet resources that reward gentle use. Spend time near art or a contemplative practice, and your empathy grows wiser instead of merely tender. Left alone, it stays a pleasant wistfulness.",
    square:
      "Longing is your background music. You idealize home, mother, or a perfect closeness, and actual people fall short. You absorb others' pain and then need to vanish, into daydreams, sleep, or comforting habits. Playing the victim or the savior tempts you. From the same sensitivity come artistic feeling and a merciful heart. Check the facts before you trust a mood, and say what you need plainly.",
    trine:
      "Imagination and feeling blend gracefully in you. You sense what people need, forgive easily, and find refuge in music, nature, or prayer without getting lost there. Others feel soothed in your company. Drifting is the thing to watch: a gentle, dreamy passivity that lets life happen to you. Give your sensitivity a craft, a song, a caring profession, a garden, and it nourishes many people besides yourself.",
    opposition:
      "Other people's needs wash over you until you cannot find your own. You draw the lost, the charming, the ones who need saving, and you believe their stories. Or someone idealizes you and then feels betrayed when you turn out to be human. Deception and disappointment in close quarters are the cost. Your tenderness is real. Ask, each time, whose feeling this is.",
    quincunx:
      "Feelings get slightly misfiled in you. You feel tired when you are actually sad, hungry when you are lonely, and you drift into small escapes without deciding to. A vague sense of obligation to everyone hums in the background. Sort it gently and often: name the feeling precisely, then tend that one.",
  },
  "moon-pluto": {
    conjunction:
      "Nothing you feel is lukewarm. Your attachments are total, your memory for hurt is long, and you sense undercurrents in a family the way others hear noise. Often the bond with your mother was consuming, loving and controlling at once. You hide vulnerability behind composure. Possessiveness and brooding come with the territory. Other people's darkness does not scare you, which is rare. Let a feeling pass through without needing to control where it goes.",
    sextile:
      "Hard feelings, yours or someone else's, are something you are able to face and come away from steadier. The talent sleeps until needed. Sit with a friend in serious trouble, or look honestly at an old family pattern, and you find you have unusual staying power.",
    square:
      "Emotion arrives with a force that frightens you, so you clamp down, and then it erupts. Jealousy, grudges, and tests of loyalty complicate your closest bonds. Somewhere you learned that intimacy means handing someone power over you, perhaps from love that came with strings. Periodic upheavals clear the ground. You have great depth and courage. The skill is revealing a need without making it a demand.",
    trine:
      "Deep feeling does not unsettle you. You go to the bottom of an emotion and come back, sit calmly beside grief or rage, and people confide what they have told nobody else. Your instincts about motives are sharp. Because this strength works quietly, you may use it only for yourself. Offer it: you are well suited to helping others through the changes they fear.",
    opposition:
      "Your own intensity meets you in the people closest to you. A possessive lover, a manipulative relative, a friend who wants all of you: they pull, and you resist or pull back harder. Trust becomes a negotiation. Some of that hunger for control is yours, disowned. You are capable of profound loyalty. Give up emotional leverage, yours as much as theirs, and risk plain trust.",
    quincunx:
      "Some feeling is always being quietly managed. You purge a closet, cut off a friend, or go silent to regain control over something you cannot name. Old resentments resurface on a schedule of their own. The fix is modest and repeated: admit the feeling early, before it needs a dramatic exit.",
  },
  "mercury-venus": {
    conjunction:
      "Words leave you already polished. You have a pleasant voice, a diplomatic turn of phrase, and a talent for saying a hard thing kindly, so people enjoy talking with you. Taste shapes your thinking: you like ideas that are elegant and conversations that stay friendly. You may dodge blunt truths and think lightly to keep things agreeable. Writing, design and negotiation suit you. Dare to be clear before you are charming.",
    sextile:
      "A graceful way with words is yours to develop. You have tact, an ear for a well-made sentence, and a light social touch that smooths introductions and letters. The talent stays modest until practiced. Write, sing, compliment people accurately, and your mind learns to make what it says beautiful as well as true.",
    square:
      "Mind and affection never sit far enough apart to clash, so taste and thought usually keep friendly company in a person.",
    trine:
      "Thought and taste travel within sight of each other, giving most people some pleasure in a well-turned phrase.",
    opposition:
      "Speech and affection cannot face off across the sky, so how you talk and what you like stay on speaking terms.",
    quincunx:
      "Reasoning and liking remain near neighbors in every chart, which keeps a little sweetness in ordinary conversation for everyone.",
  },
  "mercury-mars": {
    conjunction:
      "Think of your mind as a quick blade. You think fast, speak faster, and enjoy an argument the way others enjoy a game, cutting straight to the weak point. Decisions come instantly. People value your candor and flinch at your sarcasm. You lose patience with slower thinkers, and your words are sometimes fired before they are aimed. You shine at debate, mechanics and troubleshooting. The work is listening to the end of the sentence.",
    sextile:
      "Arguing a case, making a quick decision, turning an idea into action without dithering: all of this is within your range, provided you exercise it. Take up puzzles, debate, or hands-on technical work. Used regularly, your thinking gains speed and nerve. Neglected, it settles for being merely sensible.",
    square:
      "Your tongue gets ahead of your judgment. You interrupt, contradict, and hear disagreement as an attack, so ordinary talks turn into quarrels you did not plan. Nervous irritability runs through your thinking, and you rush decisions to end the suspense. Used well, the same edge makes a fearless critic and a tireless solver of problems. Take a breath before replying, and argue to learn instead of to win.",
    trine:
      "Thought turns into action with no gap. You speak plainly, decide briskly, and have a practical intelligence that fixes the thing while others discuss it. Your arguments are forceful without cruelty, and your hands are often as clever as your head. Quickness tempts you to skip the slow labor of depth. Give your mind a hard, sustained project and it grows formidable.",
    opposition:
      "Arguments find you. People challenge what you say, finish your sentences wrongly, or provoke you until you snap back, and you carry a reputation for bluntness you do not entirely deserve. You sharpen your ideas against opponents and secretly enjoy it. A trail of bruised listeners follows. You are a superb debater. Treat the other speaker as a partner in thinking, not a target.",
    quincunx:
      "Hand and head run on different clocks. You act before the thought is finished, or plan in detail and then do something else, drumming your fingers the whole time. Sharp remarks slip out at odd moments. Slow one of the two down: finish the sentence, then pick up the tool.",
  },
  "mercury-jupiter": {
    conjunction:
      "Big pictures suit your mind. You think in principles, speak with enthusiasm, and make a subject sound exciting to anyone, which marks you as a born teacher, storyteller or salesperson. Optimism shapes your reasoning. Details bore you, and you promise more than the facts support or talk past the point. Learning is a lifelong appetite. Your gift is breadth of understanding. Read the small print anyway.",
    sextile:
      "Languages, philosophies and foreign customs come to you readily, and you explain what you learn in an encouraging way. Curiosity has to be fed, though. Read widely, travel when possible, teach something to a beginner, and your judgment grows generous and sound instead of merely well informed.",
    square:
      "Ideas outrun your facts. You talk at length, generalize from one example, and commit to plans your calendar cannot hold, then lose the thread in the details. Others find you opinionated or careless with promises. Scattered effort is the recurring crisis. Still, your mind is fertile and your vision large. The skill is editing: one idea followed through, one claim checked, before the next arrives.",
    trine:
      "Understanding comes to you easily and widely. You grasp the gist of a subject fast, see how ideas connect, and express yourself with humor and goodwill, so people enjoy learning from you. Your judgment is usually sound and tolerant. The easy road from here leads to being a pleasant generalist. Choose one field and go deep, and your natural breadth gains authority.",
    opposition:
      "In conversation you run into people who overstate things, or you play that part for them. Talks turn into debates about belief, with one side preaching and the other nitpicking. You say yes to too many invitations and forget what you agreed to. You are equipped to see both the detail and the whole. Let facts and faith correct each other, without either one shouting.",
    quincunx:
      "Scale is the recurring problem in how you think. You explain at length and miss the question, or fixate on a small point while the larger plan drifts. You round things up without noticing. Keep adjusting the scale: say the main thing in one sentence, then add only what is needed.",
  },
  "mercury-saturn": {
    conjunction:
      "You think slowly and thoroughly, and you do not speak until you are sure. As a child you may have felt stupid or been hushed, and it left you careful with words. Your mind is orderly, skeptical, and good at structure: plans, proofs, anything requiring patience. Worry shadows you, and a fear of saying the wrong thing. People trust your judgment. Try speaking before the thought is perfect.",
    sextile:
      "Dull tasks do not defeat you. You concentrate, organize material and stay with a job until it is done, better than most, once you decide to. The skill grows with use. Set yourself a course of study or a long piece of careful work, and your thinking becomes precise and dependable.",
    square:
      "A stern examiner sits inside your head. You doubt your intelligence, rehearse sentences before saying them, and fall silent when you most want to speak. School may have been hard, or a critical adult made you afraid to be wrong. Pessimism narrows your view. Each struggle to express yourself builds rigor, though, and in time you become the careful, exact thinker others consult. Risk a rough draft.",
    trine:
      "Clear, methodical thinking comes naturally. You remember accurately, plan realistically, and have patience for detail, which makes you reliable with anything technical, contractual or long-term. Your word is good and you do not exaggerate. The cost is a mind that prefers the proven to the new, and humor that runs dry. Use your steadiness to master something difficult, then leave a window open for imagination.",
    opposition:
      "Somebody always seems to be grading what you say. You meet critics, strict teachers, and partners who correct you, and you either defer to them or dig in stubbornly. Talking with authority figures feels heavy. Their red pencil only repeats your own demand to get everything right. You are capable of very exact, responsible thought. Trust your own conclusions without needing someone senior to sign off.",
    quincunx:
      "Second-guessing follows most things you say. You speak, then fret over how it sounded, or delay a simple message until it becomes a chore. Small worries loop. The habit is over-checking. Set a limit: read it once, send it, and let an imperfect sentence stand.",
  },
  "mercury-uranus": {
    conjunction:
      "Insight strikes you like a camera flash. You leap to conclusions that turn out right, think in patterns nobody taught you, and get bored the moment a subject is explained twice. People call you brilliant, eccentric, or exhausting. Your speech is quick and startling. Your nerves pay for it: tension, scattered attention, and impatience with ordinary logic. Technology, science and reform give this mind a home. Slow down enough to show others the steps.",
    sextile:
      "Fresh ideas please you, technology makes sense quickly, and viewpoints your family would find odd do not alarm you. This inventive streak needs stimulation to wake up. Seek out unusual thinkers and unfamiliar subjects, and your mind begins producing original solutions of its own.",
    square:
      "Rebellion is your mind's first reflex. You contradict the teacher, change opinions overnight, and blurt the thing nobody wanted said. Thoughts race, and finishing one before the next arrives is a struggle. Others see brilliance mixed with tactlessness. Plans collapse from sudden changes of mind. The flashes of insight are genuine. What you need is patience: test the shocking idea before announcing it, and hear the dull person out.",
    trine:
      "Original thinking is effortless for you. You see connections quickly, absorb new systems without fuss, and express unusual ideas so clearly that people accept them. Your mind is free of prejudice and comfortable with the future. Ideas come so readily that you toss them off and move on. Stay with one long enough to build it, and your quickness produces something that works.",
    opposition:
      "Your train of thought rarely reaches the station undisturbed. Someone contradicts you, a conversation swerves, a plan gets overturned by news, and you thrive on the stimulation while complaining about it. Or you are the provocateur and others play the conventional bore. A quiet hour afterward does you good. You are a lively, unpredictable talker. The work is letting a different view enlarge yours instead of simply arguing the opposite.",
    quincunx:
      "An erratic signal runs through your thinking. You lose the thread mid-sentence, jump to another tab, or have your best idea when you were supposed to be doing something else. Concentration and inspiration keep different hours. Jot the flashes down immediately, then return to the task at hand.",
  },
  "mercury-neptune": {
    conjunction:
      "Images, not arguments, are how you think. Your mind soaks up impressions, drifts into reverie, and returns with a line of poetry or an uncanny hunch about someone. Facts blur at the edges: you forget names, misremember dates, and tell a story better than it happened. Others find you imaginative and hard to pin down. Your natural languages are music, fiction and pictures. Write things down, and say plainly what you mean.",
    sextile:
      "Subtleties of tone reach you: a feel for metaphor, a sense of what was left unsaid. It stays faint without practice. Try poetry, photography, music, or quiet reflection, and your ordinary reasoning acquires color and intuition, while your imagination learns to explain itself.",
    square:
      "Fog rolls in between what you mean and what gets said. You misunderstand and are misunderstood, lose track of details, and sometimes shade the truth to avoid a hard moment. Daydreaming steals your attention. School might have missed how bright you are. The confusion forces you to develop your true talent, which is imagination. Precision rescues you: confirm the facts, repeat back what you heard, write it down.",
    trine:
      "Reason and imagination cooperate beautifully in your mind. You put subtle feelings into words, read between the lines, and have an instinct for what an audience wants. Stories, images and melodies come easily. People find your voice gentle and persuasive. Pleasant vagueness creeps in when precision is called for. Apply some craft, and your inspiration turns into finished work that other people get to keep.",
    opposition:
      "Conversations go misty on you. Others seem evasive, tell you half the story, or hear something you never said, and you are left wondering what was real. Sometimes the vagueness is yours and they are the literal ones. Gullibility is the risk. You have a poet's ear for other people. Ask the plain question, and get agreements in clear words.",
    quincunx:
      "Knowing and explaining rarely happen together for you. You sense something without being able to say why, or lay it out perfectly and no longer believe it. Small lapses follow: lost keys, a forgotten reply. Build modest systems, a list, a hook by the door, to catch what drifts.",
  },
  "mercury-pluto": {
    conjunction:
      "Straight under the surface is where your mind goes. Small talk bores you. You want the motive, the secret, the real reason, and you read people with unnerving accuracy. You dig at a question until nothing is left. Words carry weight when you speak, and you know how to persuade. The cost is suspicion, obsessive thoughts, and a need to win every argument. Research and detective work feel like play. Share what you find.",
    sextile:
      "Thorough research, a kept confidence, a sense of what lies behind a remark: your mind is capable of great depth when it has a subject worthy of it. Study psychology, a mystery, or a difficult problem, and you develop a quiet, persuasive way of getting to the bottom of things.",
    square:
      "Thoughts grip you and will not let go. You fix on an idea, a suspicion, a sentence someone said, and turn it over for days. In argument you go for the kill, and you assume hidden motives where there may be none. Early on, perhaps, speaking the truth was dangerous at home. Your mind is powerful and unafraid of dark material. Practice releasing a thought, and persuading without forcing.",
    trine:
      "Seeing beneath appearances comes easily to you. You concentrate deeply, sort out complicated problems, and understand motives without having to pry. People listen when you speak because you say what is actually going on. Your mind recovers well from shocks. Unforced insight like this often stays private. Put it to work in research, counsel or writing, where depth of understanding changes things.",
    opposition:
      "Talk turns into a contest of wills more often than you would like. Someone tries to change your mind, pry into your thoughts, or win you over by pressure, and you answer in kind. You suspect manipulation and sometimes practice it. Secrets and silences become weapons. You see through people remarkably well. Say what you know without using it as leverage, and let another person think differently.",
    quincunx:
      "A probing habit never quite switches off. You reread the message for hidden meaning, pick at a puzzle past bedtime, or ask one question too many. The mind and the urge to dig are slightly out of tune. Notice when curiosity has turned into compulsion, and deliberately leave one thing unexamined.",
  },
};
