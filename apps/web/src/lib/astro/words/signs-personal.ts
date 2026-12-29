/**
 * Birth chart library: the personal planets (Sun, Moon, Mercury, Venus, Mars), the rising
 * sign and the midheaven, each by sign.
 *
 * Every placement has four parts: `core` (what it is like to live with), `gift` (the
 * particular strength), `watch` (the particular trap) and `practice` (one concrete thing
 * to try or notice). The texts describe temperament and tendencies, never events, and are
 * written for reflection, not prediction. See STYLE.md in this folder.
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

export const SIGN_PERSONAL: Record<
  "sun" | "moon" | "mercury" | "venus" | "mars",
  Record<Sign, Placement>
> = {
  sun: {
    aries: {
      core: "The first ten minutes of anything are where you come alive: the new job, the cold lake, the argument nobody else wanted to start. Wanting a thing and moving toward it happen almost at once, and waiting for permission feels like being held underwater. Your face announces your mood before you speak, so people always know where they stand. Tempers flare and are gone by lunch, with no grudge kept. The hard stretch is the middle of a project, after the thrill has left and only the work remains.",
      gift: "Courage arrives in you as a reflex, which is why you take the first step others are circling and why your plainness lets them stop pretending.",
      watch: "Mistaking speed for strength, you leave behind half-built things and people who only needed one more minute of your patience.",
      practice: "Choose one stalled project and carry it to the very end, noticing where in your body the boredom sits.",
    },
    taurus: {
      core: "Something in you settles when your hands are in bread dough, garden soil, or the grain of a table you are sanding. You take your time deciding, and once you have decided, the matter is closed for years. Friends rely on you as they rely on a good wall. You know what you like to eat, wear and hear, and you return to it without apology. Change that someone else schedules for you meets a quiet, total refusal, even when part of you suspects they are right.",
      gift: "Whatever you commit to gets built to last, because you keep showing up long after more excitable people have wandered off.",
      watch: "On a stubborn day you defend a job, a habit or a grudge for no better reason than that it is already yours.",
      practice: "Change one small fixed routine for a week, perhaps your route to work, and listen to what the resistance says.",
    },
    gemini: {
      core: "There are usually three books open beside your bed and a fourth in your bag. You brighten when a stranger says something you did not know, or when you introduce two friends who ought to have met years ago. Your mind runs like a switchboard, and a day with nothing new in it leaves you flat. People love your quickness and sometimes wonder which version of you is the real one. You wonder too, on the quiet evenings when nobody is asking questions.",
      gift: "Few people link ideas, or introduce strangers, as deftly as you, and you explain hard things in words a tired commuter would follow.",
      watch: "A clever sentence lets you slip past a feeling, and a life spread across twelve interests never requires you to go deep on one.",
      practice: "Stay with a single subject for a full month before opening another. What appears after the novelty fades is the point.",
    },
    cancer: {
      core: "You know who takes sugar in their coffee and who has not called their mother. Feeling like yourself depends on having people to look after and a door you can close behind you. Your moods come in like weather, and those close to you learn to read the sky. When hurt, you go quiet and back into your shell instead of saying so. Old photographs, your grandmother's recipes and the house you grew up in stay vivid in you long after others have forgotten theirs.",
      gift: "People feel sheltered around you, since you remember what matters to them and defend your own with a fierceness that surprises anyone who thought you soft.",
      watch: "Needing to be needed keeps you tending people who have outgrown it, while unspoken hurt sours into a silence they are left to decode.",
      practice: "Notice whom you are still looking after out of habit, and ask one of them whether they still want it.",
    },
    leo: {
      core: "A room warms up when you walk in, and you notice when it does not. You feel most alive making something with your name on it, throwing the party, telling the story well, or standing up for a friend in public. Your loyalty is large and so is your pride. Praise lands in you like sunlight on a cat, and being overlooked hurts more than you let on. Children and animals trust you quickly, because you still know how to play without embarrassment.",
      gift: "Your warmth makes other people braver, because you praise out loud, give without counting, and treat those you love as plainly remarkable.",
      watch: "When applause becomes the measure of whether a thing was worth doing, a day without notice leaves you sulking or performing harder.",
      practice: "Do one generous thing this week that no one could ever trace back to you, and tell nobody, including the person helped.",
    },
    virgo: {
      core: "You spot the typo on the menu, the loose hinge, the step everyone else skipped. Life feels right when you are useful: untangling a spreadsheet, getting a recipe exact, working out why the plant keeps dying. You would sooner do a job properly than be praised for it, and you often hand the credit away. The same eye that improves everything it touches turns on you late at night, listing what you got wrong. Your routines are not fussiness. They are how you keep a noisy world workable.",
      gift: "Things work better after you have touched them, and those who depend on you rarely learn how many problems you solved before they noticed any.",
      watch: "Because the search for flaws never switches off, finished work feels unfinished to you, and you weigh your own worth by what is still wrong.",
      practice: "Each evening this week, name three things that went right before you permit yourself the other list.",
    },
    libra: {
      core: "You understand yourself best in conversation, with another face across the table to think against. Alone with a decision, you see the merits of every option and the hour gets late. A harsh word in the room lands on you almost physically, so you become the one who smooths it over, finds the fair split, remembers to thank the host. You have real taste and real manners. Knowing what you alone want, without checking it against someone else's wishes first, takes longer and matters more.",
      gift: "Opposed people move toward agreement in your company without feeling beaten, because you honestly see what is reasonable in each and say it gracefully.",
      watch: "Keeping the peace costs you your own preference so often that resentment gathers behind the pleasantness, unseen by everyone, yourself included.",
      practice: "Order first at the restaurant, before hearing what anyone else is having, and stay with your choice.",
    },
    scorpio: {
      core: "Small talk tires you, and a real confession wakes you up. You feel most yourself close to the bone: in a crisis, in a conversation at two in the morning, in work that goes all the way down. You read motives as other people read headlines, and you keep your own behind a calm face. Loyalty from you is total, and so is the door closing when trust is broken. Given the choice, you take the worst truth over a comforting lie, every time.",
      gift: "Nothing frightens you off, so people bring you what they cannot say elsewhere, and you stay steady while everything around you is coming apart.",
      watch: "You test loyalty so quietly that people fail exams they never knew they were sitting, which is how guarding yourself grows into managing everyone.",
      practice: "Tell one trusted person something true about yourself before they have earned it, and notice the urge to take it back.",
    },
    sagittarius: {
      core: "Your pulse picks up at an airport gate, a trailhead, or the first page of a book that might change your mind. You need to feel that life is going somewhere and means something, and you argue cheerfully about what. You laugh easily, promise generously and say the blunt thing before considering how it lands. Being fenced in, by a schedule or a small-minded rule, makes you restless within days. Your optimism is real, and it sometimes skips the part where details get checked.",
      gift: "Hope spreads from you the way laughter does, and you widen any discussion by asking the larger question nobody had thought to raise.",
      watch: "In a generous mood you promise more than your calendar holds, and a truth tossed off carelessly leaves a bruise you are too far away to see.",
      practice: "Before agreeing to anything new, open your calendar first, then offer half of what you were about to.",
    },
    capricorn: {
      core: "You were probably the child who seemed forty, and you may be the sixty-year-old who finally seems young. Feeling alive, for you, is earning something slowly: the qualification, the finished building, the respect of people who do not give it lightly. You carry responsibility without being asked and joke about it dryly. Rest feels suspicious unless the list is done, and the list is never done. Under the composure sits a private worry that you are only worth what you have accomplished.",
      gift: "Where others only plan, you finish, because you accept that worthwhile things take years and you keep climbing on days when nobody is watching.",
      watch: "If achievement is the only proof of your value that you accept, those who love you get whatever hours are left over.",
      practice: "Block one afternoon with no purpose at all, and keep it as strictly as you would a meeting.",
    },
    aquarius: {
      core: "You stand a half step outside every group you belong to, watching how it works. What lights you up is an idea that could make things fairer, a room of odd and interesting friends, a plan for how life might be arranged differently. You dislike being singled out for fuss, and prefer to matter as one member of something larger. Your principles are firm to the point of stubbornness. Friends number in the dozens, while the people who have seen you cry number two or three.",
      gift: "Thinking for yourself while the crowd is wrong, and still caring about the crowd, makes you the friend who treats every person as an equal.",
      watch: "From your usual half step back, you explain feelings instead of having them, which leaves close people unsure they have ever reached you.",
      practice: "Let one friend see you on a rough day for which you have no theory, and offer no analysis.",
    },
    pisces: {
      core: "The edges of you are thin. Walk into a room where two people have quarreled and you feel it before anyone speaks. Music restores you, and so does water, a long story, or an afternoon beside someone others have given up on. Asked to describe yourself, you hesitate, because you have been so many moods that belonged to other people. You forgive easily and drift easily. Solitude is where you wring yourself out and discover what is left when nobody else is in the room.",
      gift: "Your compassion asks no explanation from the person receiving it, and your imagination finds meaning in places practical minds walk straight past.",
      watch: "Lacking a firm outline of your own, you dissolve into whoever needs you most, or slip off into sleep, screens and daydreams when life presses.",
      practice: "After time in a crowd, sort through the day's feelings and ask which ones were yours before you arrived.",
    },
  },

  moon: {
    aries: {
      core: "Feelings hit you fast and want somewhere to go. On a bad day you need to move: a hard run, a slammed cupboard, a problem you can attack with your hands. Being fussed over makes you bristle, and sitting still with sadness feels like wearing a coat two sizes too small. You say what you feel while you are feeling it, loudly, and twenty minutes later you are fine and puzzled that others are not. Home, to you, is a base camp where nobody tells you what to do.",
      gift: "Nobody near you is left guessing, and nobody is made to pay later, because your feelings come out as they happen and then are finished.",
      watch: "Wanting comfort strikes you as weakness, so you pick a fight or start a project when what you needed was to be held.",
      practice: "Notice the next urge to start an argument, and check first whether you are hungry, tired or hurt.",
    },
    taurus: {
      core: "A proper meal, clean sheets, the same chipped mug, a hand resting on your back: these settle you more reliably than any amount of talk. Your feelings move slowly and stay level, which makes you the calm one when others are spinning. It takes a great deal to upset you and about as long to stop being upset. Home should be stocked, quiet and yours, and sudden changes to it feel like someone moving the floor. You keep people as you keep a favorite chair, for good.",
      gift: "Other people rest in your steadiness, and you enjoy an ordinary evening so fully that contentment looks easy.",
      watch: "Soothing yourself with food, small purchases or plain sameness postpones a change you already know is due, sometimes by years.",
      practice: "Notice what you reach for when something has to change, and whether it restores you or only delays the day.",
    },
    gemini: {
      core: "You find out what you feel by saying it aloud. A long call with a sibling, a scribbled page, a walk with a podcast in your ears: words and motion are how you digest a day. Two contrary feelings often arrive together, and both are genuine. Silence at home makes you uneasy, so there is usually a radio on, a tab open, a text half written. Explaining an emotion sometimes stands in for having it, and the feeling waits, patient, until the talking stops.",
      gift: "Having words for nearly everything, you lighten a heavy room with one well-timed remark and help others name what they feel.",
      watch: "Narrating a feeling keeps it at arm's length, and your quick changes of subject leave sorrow circling without ever touching down.",
      practice: "Catch yourself mid-explanation, stop the sentence, and find where the feeling sits in your chest or stomach.",
    },
    cancer: {
      core: "Your feelings rise and fall like a tide, and everyone in the house knows the water level. Safety means a kitchen that smells of something cooking, a blanket with history, a person who asks how you slept. You mother whoever is near, including people older than you. A careless comment stays with you for days, turned over like a stone in a pocket. When the world is too much you go home, shut the door and wait, and you come back out when the feeling has passed through.",
      gift: "Before anyone asks, you sense what they need, and you turn any room, borrowed or owned, into somewhere a person could rest.",
      watch: "You keep old hurts on file for decades because you took them personally, and looking after others turns into a way of holding on to them.",
      practice: "Cook one proper meal this week for yourself alone, set the table, and receive it as a guest would.",
    },
    leo: {
      core: "What comforts you is being delighted in. A friend's face lighting up when you arrive, a birthday remembered properly, someone laughing at your story: these fill a tank that nothing else reaches. Your feelings are large, warm and visible, and you love with gifts, hugs and loud loyalty. Being ignored wounds you more than being opposed, and hurt pride makes you go grandly silent. Home is where you host, a place you are proud to show people, with at least one corner that is frankly a stage.",
      gift: "Those you love feel celebrated, thanks to a generosity and playfulness in you that keeps a household or a friendship from growing dull.",
      watch: "Your mood leans on an audience, so a partner's distracted evening reads as rejection and you raise the drama to be seen.",
      practice: "Give yourself the applause first: finish something this week and enjoy it for a full hour before showing anyone.",
    },
    virgo: {
      core: "When you are anxious, you clean the refrigerator. Order calms you: a list crossed off, a drawer sorted, a problem broken into steps. You show love by doing, so the people you care about find their bikes fixed and their forms filled in. Feelings get examined before they get felt, and worry keeps you company at three in the morning. Your home runs as a system, whatever it looks like to visitors. Accepting care is harder than giving it, since a small voice insists you have not yet earned it.",
      gift: "Your care is practical and exact, the kind that notices a person's actual problem and solves it without a speech.",
      watch: "At the moments you feel least safe, fretting passes for caring, and you criticize the people you love, and yourself, most sharply.",
      practice: "Let someone do a chore for you their way, and leave the result exactly as they left it.",
    },
    libra: {
      core: "Discord in a room gets under your skin, and you cannot relax until it is mended. You feel safest in pleasant company, in a home where the colors agree with each other, with one particular person to talk the day over. Your feelings get weighed before they are shown, and the harsher ones are edited out. It often takes a friend asking twice before you admit you are upset. Being alone for long stretches leaves you unsure of your own mood, as if you needed a mirror to check.",
      gift: "Some instinct tells you what would make a moment gentler, so people calm down near you without noticing you did anything.",
      watch: "Anger gets filed under bad manners, so it leaks out as coolness, lateness or a sudden verdict that the whole relationship is unfair.",
      practice: "Before smoothing over the next disagreement, write privately what you feel about it, in the rudest honest words you have.",
    },
    scorpio: {
      core: "You feel everything at full strength and show perhaps a tenth of it. Safety, for you, is knowing the truth, unpleasant parts included, and controlling who sees your soft side. Where you live is guarded ground, and few people are invited all the way in. You watch a newcomer for a long time before trusting them, and you remember exactly who was there when things were bad. Asking outright for comfort feels dangerous, so you hint, or test, or go silent and wait to see who follows.",
      gift: "Grief, rage and shame do not scare you, your own or anyone's, so a person in real trouble never finds you squeamish.",
      watch: "Fear of being left makes you suspicious and controlling, to the point of wounding first so that the hurt is at least on your terms.",
      practice: "Ask for comfort once in a plain sentence, from one person, with no test hidden inside it.",
    },
    sagittarius: {
      core: "Open space is what settles you. When feelings crowd in, you want a long drive, a hillside, a joke, or a plan to be somewhere else by spring. You recover quickly because you turn pain into a story with a point, sometimes before you have finished hurting. Heavy moods and clinging people make you edge toward the door. Home is wherever your boots are, ideally with a map on the wall and friends dropping by. You need to believe things are getting better to feel safe at all.",
      gift: "Good humor in you survives bad weeks, and you remind discouraged people that a wider world exists outside the room they are stuck in.",
      watch: "Reaching for the bright side too fast skips the grief itself, and whoever needed you to stay sad with them feels abandoned.",
      practice: "When the urge to plan an escape arrives, stay home with the sadness for one evening before booking anything.",
    },
    capricorn: {
      core: "Somewhere early you learned to be the capable one, and feelings became something to handle after the work was done. You steady yourself by getting things in order: bills paid, plans made, nobody who depends on you left waiting. A home, to you, is something earned and kept up, a duty as much as a refuge. Asking for help sticks in your throat. Your love takes the form of providing and of turning up on time, and you hope that speaks for itself. The dry jokes are a clue to how much you feel.",
      gift: "In a crisis you are the adult in the room, calm and dependable, and your love shows up as years of quiet reliability.",
      watch: "By treating your needs as a burden, you end up self-sufficient and unreachable, respected by people who never get to comfort you.",
      practice: "Tell someone you are tired while the job is still unfinished, and let them see it on your face.",
    },
    aquarius: {
      core: "Your first response to a strong feeling is to step back and look at it. Understanding why you are upset calms you more than a hug does. You need room, the freedom to come and go, and friends who do not ask where you were. Neediness, yours or anyone's, makes you uneasy. In an emergency you are oddly cool and useful. Home might be a shared house, a studio full of projects, or anywhere your oddness is simply accepted. You love people in general with surprising tenderness.",
      gift: "You offer friendship without possessiveness, keeping a level head that lets you help someone in distress without being swept into the storm.",
      watch: "Detaching the moment feelings get messy protects you and leaves a partner talking to someone who has politely left the building.",
      practice: "When a friend is upset, sit beside them for ten minutes without offering a single explanation or solution.",
    },
    pisces: {
      core: "You soak up the mood of whoever is nearby, and by evening you are carrying feelings you cannot trace. A sad song, a stranger's bad news, a stray dog: all of it gets in. What restores you is quiet, sleep, a bath, music, prayer, or an hour of daydreaming with the door closed. You forgive almost anything and cry at advertisements. You want a sanctuary more than a showplace to live in, soft and perhaps untidy. Saying no feels like cruelty to you, so you say yes and then quietly disappear.",
      gift: "Tenderness from you reaches people who have stopped expecting any, since you comfort without judging how someone got into their trouble.",
      watch: "Once the sorrow you have absorbed grows too heavy, you numb it instead of handing it back, and rescuing people becomes how you avoid yourself.",
      practice: "Choose one evening a week that belongs to nobody, and keep the door closed even when the phone lights up.",
    },
  },

  mercury: {
    aries: {
      core: "You have finished the other person's sentence, disagreed with it and proposed a fix before they reach the verb. Your mind works by lunging. You learn by trying the thing instead of reading the manual, and long preambles make your knee bounce. In argument you are fast, frank and oddly cheerful, treating debate as a sport with no hard feelings afterward. Details bore you once the main idea is clear. People value your candor and sometimes wish it came with a five-second delay.",
      gift: "Dithering ends when you offer a clear first opinion, and you say the uncomfortable true thing while everyone else is still composing it.",
      watch: "Interrupting costs you the second half of sentences that held what you needed to hear, all for the sake of winning the exchange.",
      practice: "Count to three before replying in your next disagreement, and notice what the other person adds in the gap.",
    },
    taurus: {
      core: "Your thoughts take their time, like bread rising. Asked a question, you pause, and the answer that comes is plain, sensible and usually right. You learn through your hands and through repetition, and what you learn stays for decades. Abstract theory slides off unless someone gives you an example you could touch. Being hurried toward an opinion makes you dig in. Once your mind is settled it is very settled, and the person hoping to change it had better bring evidence and a packed lunch.",
      gift: "Common sense is your public service: when you finally speak, in that unhurried voice, people believe you because you never exaggerate.",
      watch: "A conclusion reached years ago goes unexamined, because the comfort of a familiar opinion feels to you like proof that it remains correct.",
      practice: "Take a belief you have held for ten years and look for one solid piece of evidence against it.",
    },
    gemini: {
      core: "Your mind is a quick, bright bird that lands on everything. You read the cereal box, the footnotes and the stranger's newspaper over their shoulder. Words come easily, in speech and on the page, and you argue either side of a question well enough to worry yourself. You learn by asking, by talking it through and by looking it up at once. The risk is knowing the opening paragraph of a thousand subjects. Stillness is hard, and your thoughts keep chattering after the light is out.",
      gift: "You translate between people who do not understand each other, and you pick up a new skill or vocabulary while others are still dreading it.",
      watch: "Cleverness outruns conviction when you talk your way around a matter so nimbly that you never find out what you actually believe.",
      practice: "Write one full page by hand about a single idea, without looking anything up or stopping to check.",
    },
    cancer: {
      core: "You think with your memory. A fact stays with you when it is attached to a face, a kitchen, a tone of voice, and you recall what was said at a dinner twelve years ago and how everyone felt. You listen closely and speak carefully, circling toward a sensitive point instead of naming it. Your reasoning shifts with your mood, so the same plan looks wise on Tuesday and foolish on Thursday. Criticism of your ideas lands as criticism of you, and you go quiet.",
      gift: "You hear what a person means underneath what they said, and your stories carry feeling so truly that listeners remember them for years.",
      watch: "On a low day a neutral remark sounds like a slight, and you rehearse old conversations until the memory is more mood than fact.",
      practice: "After a conversation that upset you, write down the words actually spoken, then compare them with the version you remember.",
    },
    leo: {
      core: "You speak the way some people enter a room. Your opinions come out whole, warm and certain, with a story attached, and listeners lean in. You think in bold outlines and learn best when you get to present, perform or teach the material to someone else. An idea of yours is a little piece of you, so backing down from one costs something. You are generous with encouragement and have a knack for making a dull subject vivid. Being contradicted in public stings, though you rarely show it.",
      gift: "Simply by how you describe a thing, you convince people it is possible, and your praise is specific enough to change someone's week.",
      watch: "Certainty arrives before the facts do, and you hear honest disagreement as disrespect, which trains people to stop offering it.",
      practice: "In your next meeting, ask a question whose answer you truly do not know, and wait through the silence.",
    },
    virgo: {
      core: "You read the terms and conditions. Your mind sorts, labels and checks, and an error on a page jumps out at you like a stain on a white shirt. You explain things clearly, in order, choosing the right word over the impressive one. Method and practice are how you learn, and you trust what you have verified yourself. In a dispute you correct the record point by point. The same precision keeps you awake rehearsing an email. Every tree is perfectly clear to you, and the forest takes effort.",
      gift: "You catch the mistake before it causes trouble, then turn the muddle into clear steps that a tired stranger could follow.",
      watch: "Corrections you meant as help arrive sounding like a verdict on the whole person, especially once analysis has outrun its usefulness.",
      practice: "Read your next message through once, send it, and do not open the sent folder to check.",
    },
    libra: {
      core: "You think by holding two things up against each other. Every question has another side, and you feel bound to give it a fair hearing, often aloud, with a friend. Your sentences are well made and your manners in argument are excellent. You would never say the crude thing when a graceful one exists. Decisions take a while, because the scales keep moving. You learn best in dialogue, and you sometimes report the opinion that suits your company instead of the one you hold.",
      gift: "You state the other side's case so fairly that its owner feels understood, which makes you rare and valuable in any dispute.",
      watch: "Tact shades into saying what pleases, just as weighing every option turns into a polite way of never committing to one.",
      practice: "Argue one side only for a whole conversation, the side you actually favor, and leave the other undefended.",
    },
    scorpio: {
      core: "You listen for what is not being said. A pause, a changed subject, a too-quick laugh: your mind collects these and builds a case. You research as a detective does, past the point where others stop, and you keep what you learn to yourself until it is useful. You speak little and with aim. Sarcasm is your sharpest instrument, and you know precisely where it cuts. Being lied to offends you more than almost anything, and you often know before the liar has finished.",
      gift: "You get to the bottom of things without broadcasting what you find, which is why people trust you with their secrets.",
      watch: "Suspicion fills every silence with the worst reading, and words you chose to wound in a hurt moment stay in someone's memory for years.",
      practice: "Next time a tone of voice sets you deducing, ask the plain question instead and take the answer at face value.",
    },
    sagittarius: {
      core: "Your thinking goes straight to the big picture and waves at the details on the way past. You get excited about ideas, talk with your hands and tell a story a little larger than it happened. Roaming is how you learn: travel, wide reading, a teacher with a grand theory. The gist is usually right and the date is usually wrong. Arguing, you slide into preaching. A thought leaves your mouth the moment it forms, which people find refreshing until it is about them. Fine print makes your eyes glaze.",
      gift: "While others count the parts, you see where the whole thing is heading, and your excitement makes people want to learn what you are learning.",
      watch: "You generalize confidently past the edge of what you know, and candor without tact leaves others cleaning up after a remark you have forgotten.",
      practice: "Look up one fact before repeating it at dinner. The story often changes, and is usually better for it.",
    },
    capricorn: {
      core: "You think like someone building a staircase: one sound step, then the next. Before you speak you have checked whether the idea would hold weight, and your sentences come out spare, dry and to the point. You learn what is useful, in order, toward a goal, and have little patience for speculation that goes nowhere. Your first instinct with any plan is to find where it fails. People consult you for that. Your humor, when it surfaces, is so deadpan that half the room misses it.",
      gift: "Give you a vague ambition and you return a workable plan with dates on it, one people trust because you never oversell.",
      watch: "Expecting the worst passes for realism until, tired of having untested ideas dismissed, nobody brings you anything new.",
      practice: "List ten deliberately bad ideas before judging any of them, and see which one refuses to stay bad.",
    },
    aquarius: {
      core: "You understand a thing by standing back until the pattern shows. You care how systems behave: a traffic network, a voting rule, a group of friends. You reach conclusions in sudden jumps and then defend them with surprising stubbornness for someone so open to strange ideas. In debate you address the argument and forget there is a person attached to it. You enjoy being the one who disagrees. Your interests are odd and specific, and you assume everyone would find them fascinating if they only listened.",
      gift: "You think thoughts nobody around you has had yet, judging each idea on its merits, whoever happens to be saying it.",
      watch: "A theory you are fond of gets defended long after the facts have moved out, and being original stiffens into being contrary.",
      practice: "Ask someone how one of your ideas affects them personally, and listen without building a rebuttal.",
    },
    pisces: {
      core: "You take in a conversation the way a sponge takes in water: the mood, the image, what was meant, and not always the figures. Your thinking moves by picture and hunch, and you frequently know something without being able to show your work. You speak in comparisons and stories and trail off when a thought turns to mist. Names, times and where you parked slip away. You are a poor witness and a fine poet. In an argument you are hard to pin down, partly because you see everyone's point.",
      gift: "You understand what people cannot put into words, and you find the image or phrase that makes a feeling suddenly clear to them.",
      watch: "Impressions get remembered as facts, while vagueness turns into a hiding place whenever someone needs a straight answer from you.",
      practice: "Carry a small notebook and write down names, times and numbers the moment you hear them.",
    },
  },

  venus: {
    aries: {
      core: "You fall for people the way you might jump into a pool, all at once and happily. Attraction makes you bold: you say it, you call, you cross the room. The chase thrills you, and a little friction keeps your interest better than agreement does. Once someone is won, the calm afterward sometimes feels like a letdown you did not expect. You like things bright, simple and immediate, buy on impulse and regret rarely. In love you need a partner who pushes back and still lets you lead.",
      gift: "Nobody has to guess whether you are interested, and you keep a long relationship awake with dares, teasing and honest appetite.",
      watch: "Getting your own way comes first, and the quiet middle years of love, where nothing needs conquering, strike you as something gone wrong.",
      practice: "Past the third month with anyone, ask a question about them you have never asked, and wait for the whole answer.",
    },
    taurus: {
      core: "Love, for you, is something you do with your hands and your time. You cook for people, sit close, remember their favorite chair. You are slow to commit and then nearly immovable, and your affection has a calm physical certainty. Beauty means texture and substance: good wool, ripe fruit, a garden after rain, a voice with warmth in it. You spend on what lasts and feels wonderful, and prefer one fine thing to five passable ones. Sharing a person you love does not come naturally.",
      gift: "Affection as steady as yours is something to build a life on, and a simple supper or a Sunday morning becomes real pleasure in your company.",
      watch: "You stay in arrangements long after the warmth has gone because they are comfortable, and loving someone slides toward owning them.",
      practice: "Give away one object you love and never use, and see what the letting go stirs up.",
    },
    gemini: {
      core: "Your heart is reached through your ears. A quick reply, a private joke, a message that makes you laugh on the train: these do more for you than roses. You flirt almost without meaning to, because people interest you. What you want is someone to talk with for forty years and still be surprised by. Heavy scenes make you fidget. Your taste runs to the clever and the new, and your money goes on books, tickets and small delights. Being adored without being understood leaves you cold.",
      gift: "Curiosity keeps your affection light and alive, so that whoever sits across from you feels like the most interesting person in the building.",
      watch: "Interest scatters among several charming people, the more so when love calls for staying through a dull or painful patch.",
      practice: "Leave your phone in another room for one whole evening and give a single person your undivided, unhurried attention.",
    },
    cancer: {
      core: "You love by taking someone in. Soup when they are sick, a drawer cleared for their things, a memory of what they said they wanted last March. You approach attraction cautiously, testing whether it is safe, and once you attach you attach with your whole household. You keep ticket stubs and old letters, and you spend most freely on the house and the people in it. What you find beautiful is familiar and worn in: a quilt, a family table, a song from childhood. A partner's thoughtless moment hurts for days.",
      gift: "A person loved by you belongs somewhere, and your devotion shows in a thousand remembered details nobody else would bother to keep.",
      watch: "When a loved one needs distance that has nothing to do with you, you smother or sulk, turning care into a claim.",
      practice: "Do one kind thing for a loved one this week without checking afterward whether it was noticed.",
    },
    leo: {
      core: "When you love someone, the whole street knows. You court with flowers, reservations and declarations, and you want the same grand treatment back. Being adored is not vanity to you so much as oxygen, and a partner who forgets to say you look wonderful has made a real mistake. You are loyal, proud of the people you choose and lavish with gifts. Your eye goes to gold, velvet, a stage curtain, anything with a sense of occasion. You weather a quarrel well enough, and it is indifference that cuts.",
      gift: "Love feels like an event in your hands, with an open-handed loyalty that tells a partner daily they were chosen on purpose.",
      watch: "Affection turns into a performance that requires applause once you start measuring a partner's devotion by how visibly they display it.",
      practice: "Praise someone you love in private, where no one else hears, and ask for nothing in return.",
    },
    virgo: {
      core: "Your love letter is a repaired zipper. You notice that someone's tire is low, that they take the crust off, that they have a deadline Friday, and you quietly handle it. Saying tender things aloud makes you shy. You watch a person closely before giving your heart, and you see their faults with unhelpful clarity, along with your own. You find beauty in what is clean, well made and exactly enough. You spend carefully. Receiving affection is the hard part, since you suspect you should have earned it first.",
      gift: "You love in the particulars, paying a kind of attention most people never receive, with a devotion that proves itself on ordinary weekdays.",
      watch: "Improving a partner stands in for enjoying them, and you hold yourself back from love until you are finally good enough for it.",
      practice: "Accept the next compliment with only a thank you, and resist adding a correction or a discount.",
    },
    libra: {
      core: "You are in love with the art of being together. Courtesy, candlelight, a well-chosen gift, a conversation where each person gives way a little: this is your native country. You are charming without effort and you meet people more than halfway. Your taste is sure, and an ugly room or a rude remark jars you. Beautiful things take a good share of what you earn, and you consider that reasonable. Partnership feels like the natural state of affairs, so you sometimes stay agreeable when a harder truth is what the moment needs.",
      gift: "Being with you, people feel considered, and your real talent is for the fairness and give-and-take that keep two lives pleasantly joined.",
      watch: "Wanting to be liked leads you to promise harmony you do not feel, so a relationship stays lovely on top while a grievance grows.",
      practice: "Have the small disagreement on the day it comes up, while it is still small enough to laugh about.",
    },
    scorpio: {
      core: "You do not date, you bond. Affection that stays on the surface bores you, and you want to know a lover's fears, history and the thing they have told nobody. You give yourself completely and expect the same, which is thrilling and a great deal to ask. Jealousy visits you. So does a memory for every broken promise. What is dark, strange and a little dangerous attracts you, in people and in art. With money and with secrets you keep your own counsel, and trust comes slowly.",
      gift: "Your loyalty runs to the root, so being loved by you means being fully seen, flaws included, and not left.",
      watch: "Closeness becomes surveillance, and you punish a small disloyalty with a coldness far larger than the offense deserved.",
      practice: "Allow someone you love one closed door, an evening or a message, and do not ask what was behind it.",
    },
    sagittarius: {
      core: "Whoever makes the world feel bigger wins your heart. A traveler, a teacher, someone from a different country or creed: difference attracts you, and so does a person who laughs easily. You love generously and frankly and need the windows open. Too many questions about where you were make you plan your exit. You spend on plane tickets, dinners for the whole table and whatever caught your eye that afternoon. You mean your promises when you make them. The romance you want is a shared adventure with a best friend.",
      gift: "Fun, honesty and a sense of possibility come with your love, and you never try to make a partner smaller than they are.",
      watch: "You offer the grand gesture more readily than the plain Tuesday presence love runs on, having confused freedom with never being needed.",
      practice: "Plan an unremarkable weeknight with someone you love as carefully as you would plan a trip.",
    },
    capricorn: {
      core: "You take love seriously, which is why you are careful with it. You hold back at first, watching whether a person is reliable, and you show feeling through commitment: being on time, paying your share, staying when it is hard. Public displays embarrass you. You are attracted to competence and to people who have earned their place. You like what is classic and built to last, a good watch, a stone house, and you spend with a plan. Fear of looking foolish keeps some tenderness locked up.",
      gift: "Your love bears a person's full weight without giving way, deepening and warming the longer it is given.",
      watch: "Guarding against rejection makes you formal and withholding, so a partner goes hungry for words while you are busy being dependable.",
      practice: "Say the affectionate thing aloud instead of fixing something, even if your voice goes stiff.",
    },
    aquarius: {
      core: "Your ideal love starts as friendship and keeps its freedom. The person at the edge of the party, with the unusual job and the strong opinions, is the one who catches your eye. You are loyal without being possessive, and scenes of jealousy puzzle you. Affection from you is cool, steady and expressed as interest: you send the article, remember the theory, defend their right to be odd. What you find beautiful is modern and a bit strange, and your spare cash goes to gadgets, causes and friends in a tight spot.",
      gift: "You love people as they are, without trying to own or reform them, which gives a partner unusual room to grow.",
      watch: "Emotional requests feel like demands on your liberty, and treating everyone alike leaves the one closest to you feeling like one of many.",
      practice: "Tell one person, in detail, exactly how they differ to you from everybody else you know.",
    },
    pisces: {
      core: "Like water finding the low places, your love goes to whoever needs it most. You are quickly moved, by a sad story, a shy person, a piece of music in a minor key. You see the best possible version of someone and love that, sometimes before checking it against the facts. You forgive, you give, you lend what you cannot spare. Beauty for you is wistful: fog, old film, a voice breaking on a high note. Romance is close to a faith, and you bring to it real devotion.",
      gift: "No conditions come attached to your tenderness, and people loved by you feel accepted in a way that softens their whole character.",
      watch: "Loving a person's potential keeps you loyal to someone who is not there, while giving without limit trains others to take.",
      practice: "Before lending time, money or a spare room, sleep on the request for one night and decide in daylight.",
    },
  },

  mars: {
    aries: {
      core: "You see what you want and you are already walking toward it. Your drive is physical and immediate, and it needs somewhere to go daily, or it turns into picking fights. Anger arrives hot, says exactly what it thinks, and is finished in minutes. You compete with everyone, including yourself on the stairs. In desire you are frank, and you prefer a direct yes or no. Starting comes easily. The discipline is in staying after the starting gun, when the race has become merely long.",
      gift: "While others deliberate, you act, and your clean, face-to-face way of fighting means nobody ever wonders what you are plotting.",
      watch: "Force gets applied before thought, flattening slower people who might have agreed with you if given until Thursday.",
      practice: "Put anger into your legs first, on stairs or a sprint, then decide whether the message still needs sending.",
    },
    taurus: {
      core: "You are hard to start and impossible to stop. Your effort is slow, even and enormous, the kind that lays a stone wall across a field. Rushing you does not work. You get angry rarely and by degrees, absorbing a great deal, and then one day the patience runs out and nothing in the room is safe. You fight mostly by refusing to move. Desire for you is unhurried and thoroughly physical. You work for things you can hold, and you do not let go of them.",
      gift: "Stamina like yours outlasts everyone's enthusiasm, so what you set your shoulder to gets finished, however many seasons it takes.",
      watch: "Anger stored for months comes out all at once, bigger than its cause, and inertia keeps you seated when you should have left.",
      practice: "Begin the task you are avoiding for five minutes only, and let momentum argue for the sixth.",
    },
    gemini: {
      core: "You go after things with your mouth and your hands at once. Words are your weapon of choice, and in a quarrel you are fast, funny and able to quote what the other person said in April. Your effort runs on interest, so you work in bursts on four projects and tidy none of them away. Annoyance shows as sarcasm or a drumming foot. You are stirred by wit, and good talk is half of desire for you. Sitting through one long task feels like being tied to a chair.",
      gift: "Nobody thinks on their feet faster, and you get a remarkable amount done by keeping several things moving together.",
      watch: "Effort scatters across too many starts, and a sharp tongue wins by cleverness arguments it would have lost on the merits.",
      practice: "For one morning, finish each task completely before touching the next, and note when your attention tries to leave.",
    },
    cancer: {
      core: "You move like a crab, toward the goal by way of the side. You act when you feel safe and hold back when you do not, and your effort is strongest on behalf of family, home and whoever you have taken under your wing. Threaten those and you are ferocious. For yourself, you find it harder to push. Anger gets swallowed, turns into mood, and comes out later as a slammed door or tears. Desire needs trust first. Once you have a grip on something, you do not release it.",
      gift: "Threats to the people you love meet startling ferocity, and your tenacity carries you through long difficulties that would exhaust a showier fighter.",
      watch: "Unspoken resentment steers from below whenever you punish with moods and withdrawal instead of saying outright what made you angry.",
      practice: "Say the words 'I am angry about this' on the same day it happens, to the person involved.",
    },
    leo: {
      core: "You do things in a way that is visible from the back row. Your will is strong and steady, and it runs on pride: you work hardest on what bears your signature. You lead naturally and expect to be followed. Slights to your dignity make you roar, though you fight honorably and forgive anyone who apologizes properly. Your wanting is warm and romantic, and likes to be told it is wonderful. Effort that goes unnoticed drains you, and you have trouble taking direction from someone you do not admire.",
      gift: "Whatever you undertake gets your whole heart, with a confidence that persuades a hesitant group the thing is achievable.",
      watch: "Pride picks your battles, so you spend real force defending your standing when the actual goal needed only a small concession.",
      practice: "Hand the lead on a project you care about to someone else, and back them as loudly as you would want.",
    },
    virgo: {
      core: "Your drive goes into getting it right. You work with your sleeves rolled, in careful steps, and you have skilled hands and a low tolerance for sloppiness. You prepare so thoroughly that beginning is sometimes delayed by one more check. Anger shows up as irritation: a tight jaw, a correction, a list of exactly what was done wrong. You fight with facts. As a lover you are attentive and particular, and you notice everything. A wasted afternoon bothers you more than a lost argument, and you relax only once the job is truly done.",
      gift: "Without complaint you do difficult, exacting work so efficiently that hard tasks end up looking smaller than they really were.",
      watch: "Perfecting the plan replaces acting on it, and picking at small faults wears down people who were on your side.",
      practice: "Use your hands for something with no standard to meet, clay or bread or a garden bed, and stop when the fun stops.",
    },
    libra: {
      core: "You would rather win someone over than run them down. Your drive wakes up in partnership, and you often act best on another person's behalf or with a teammate beside you. Before moving you weigh, consult and weigh again, which looks like hesitation and sometimes is. Outright anger feels ugly to you, so you argue about fairness instead, coolly, or agree now and resent later. You fight hard for a principle or a friend. Charm is your strategy in pursuit, and you want to be chosen back.",
      gift: "Persuasion, not force, is how you fight for what is fair, and you draw better effort out of anyone you team up with.",
      watch: "Dodging a direct clash leaves your anger nowhere honest to go, and waiting for agreement delays action until the chance has passed.",
      practice: "Make one small decision in under a minute today, alone, with nobody asked to confirm it.",
    },
    scorpio: {
      core: "When you want something, nobody notices, and nothing stops you. Your will works underground: patient, strategic and total. You commit all the way or not at all. Anger in you goes cold instead of loud. You remember, you wait, and you know exactly where an opponent is weak. What you desire, you desire completely and in private. When things go badly wrong you are frighteningly calm and effective. You are unafraid of what makes others flinch, and you choose a brutal fact tonight over a surprise later.",
      gift: "Willpower in you holds under pressure that breaks other people, and once you decide to change something in yourself, it changes.",
      watch: "Getting even feels like justice, which lets you pour your considerable force into a grudge that harms you longer than it harms its target.",
      practice: "Write down one grudge and what carrying it costs you each week, then decide whether to keep paying.",
    },
    sagittarius: {
      core: "You act on belief. Give you a cause, a distant goal or a dare, and you are out the door with half a plan and high spirits. Your body needs room: long walks, open roads, a sport that lets you run. Anger with you is loud, righteous and brief, a lecture delivered at volume and then forgotten. You fight for your opinions as if they were territory. You keep desire playful and want a fellow traveler. You aim at many targets at once, and following through on the last few takes real effort.",
      gift: "Big things get off the ground on your enthusiasm, and you fight in the open, honestly, without holding it against anyone.",
      watch: "Zeal promises more than stamina delivers, and being certain you are right turns a disagreement into a sermon.",
      practice: "Choose one aim for this season, write it down, and tape it where you see it every morning.",
    },
    capricorn: {
      core: "You want things the way a mountaineer wants a summit: with a map, a schedule and no illusions. Your effort is disciplined and economical, and you are prepared to work for years toward a result. You keep anger under control and convert it into output, so the person who insulted you finds, some time later, that you have simply outdone them. You respect competence and want the same respect returned. Beneath the reserve your appetites are steady and physical. You are hardest of all on yourself.",
      gift: "Ambition joined to patience and self-command lets you carry heavy responsibility calmly and deliver precisely what you said you would.",
      watch: "You drive yourself and those around you like equipment that is not allowed to break, on the theory that the goal justifies the cost.",
      practice: "Ask one person who works beside you whether your pace is fair to them, and take the answer seriously.",
    },
    aquarius: {
      core: "Tell you that you must, and you have already decided against it. Ideas and principles are what set you in motion, and you work best for a cause, a team or an experiment nobody has tried. Your methods are your own. You work in unpredictable surges, with stretches of cool indifference between. When angry you go icy and logical, and argue the principle of the thing. Attraction, for you, is curious and friendly and needs air. You hold a position with a stubbornness that surprises people who took you for easygoing.",
      gift: "Authority that is wrong hears about it from you, and you bring inventive, untested approaches to efforts that had gone stale.",
      watch: "Rebellion becomes automatic, while your retreat into cold reason during a conflict reads to the other person as contempt.",
      practice: "When you next resist a rule, check whether you object to the rule itself or to being told.",
    },
    pisces: {
      core: "Effort comes to you in tides. On an inspired day you work for twelve hours without noticing, and on a flat one you cannot find the on switch. You pursue things indirectly, by feel, and you fight harder for a stray animal or a wronged friend than for your own interests. Open confrontation makes you want to evaporate. Anger turns inward and becomes guilt, tears or a quiet refusal to cooperate. Your desire is romantic, fed more by imagination than by pursuit. Swimming, dancing or making art moves your force better than a plan does.",
      gift: "Compassion and imagination move you to act, guided by a sense of the right moment that comes long before you could explain it.",
      watch: "Avoiding a fight leaves others to decide for you, and resentment you never voiced comes out as lateness, forgetting and vanishing.",
      practice: "Practice a plain no on something small, a favor or an invitation, with no apology attached.",
    },
  },
};

export const RISING: Record<Sign, Placement> = {
  aries: {
    core: "You come through a door as if you had somewhere to be. Your walk is brisk, your handshake is quick, and your eyes go straight to whoever is in charge. The impression you leave is energetic, candid and a little impatient, and people often assume you are more certain than you feel. Your way of starting is to start, with the instructions still in the box. In a new group you speak up early, volunteer, compete. Waiting in line is a small daily trial that shows on your face.",
    gift: "By simply starting, you break the ice for everyone, and your unguarded manner tells people at once that you have no hidden agenda.",
    watch: "Leading with your chin makes you seem pushy before you have listened, and you commit to a course before seeing the whole room.",
    practice: "At the next gathering, let three other people speak before you do. The room has information you usually miss.",
  },
  taurus: {
    core: "Nothing about your arrival is hurried, and your presence lowers the temperature of a room by a few pleasant degrees. Your voice is even, your movements economical, and you look comfortable in clothes that feel good to wear. First impressions of you are of someone solid, patient and hard to rattle. You do not begin a thing until you have looked it over, and no amount of pushing speeds you up. New people and new places get a long, calm assessment before you offer more than a nod.",
    gift: "Nervous people steady at the sight of your calm, and you give an impression of reliability that you then spend years quietly confirming.",
    watch: "Good openings pass you by because they arrived faster than you like, and your slowness to engage gets read as indifference.",
    practice: "Say yes to one last-minute invitation this month, and go before you have finished weighing it.",
  },
  gemini: {
    core: "You enter mid-sentence. Your hands talk, your eyes move around the room, and within five minutes you have asked three people what they do and remembered all of it. Others meet you as quick, friendly, young for your age and slightly hard to hold still. Anything new starts, for you, with gathering information and trying two approaches at once. You adjust your manner to whoever you are facing, almost without noticing. Silence in an elevator or a waiting room is a gap you feel responsible for filling.",
    gift: "Strangers relax into easy talk with you, which is how you find your feet in an unfamiliar setting faster than anyone you know.",
    watch: "Restless attention gives an impression of flightiness, as you skim the surface of an encounter that deserved your full presence.",
    practice: "Hold one topic and steady eye contact with one person for five full minutes, and feel the restlessness pass.",
  },
  cancer: {
    core: "Your way into a room is along its edge. Before you say much, you have sensed who is tense, who is kind and where the exit is. Your face gives your mood away, and your first manner is gentle, careful and a touch shy. Once you feel safe, you are the one refilling glasses and asking after people's mothers. New things get a cautious start from you, one foot testing the ice. Strangers often tell you their troubles within an hour, drawn by something sheltering in how you listen.",
    gift: "Newcomers feel looked after by you from the first minute, and your read on the mood of a gathering is almost never wrong.",
    watch: "Braced for hurt at each beginning, you stay behind your guard so long that people take you for distant.",
    practice: "Introduce yourself to one stranger at the next gathering before they approach you. The ice nearly always holds.",
  },
  leo: {
    core: "People look up when you arrive, and some part of you has arranged for that. You carry yourself well, dress with intention and greet a room as though it were your own party. The first impression is warm, confident and generous, with a hint of royalty. You open with a flourish and expect a good reception. Under the shine sits a surprising self-consciousness about how you are coming across. You are quick to compliment, quick to laugh, and visibly deflated when nobody notices the effort.",
    gift: "An occasion lifts when you appear, because you extend such open warmth on first meeting that people feel honored to have been noticed.",
    watch: "You fill a room so completely that quieter people go unheard, and you take a cool reception as a personal affront.",
    practice: "Spend one whole party asking questions and telling no stories. Somebody quiet has been waiting for the space.",
  },
  virgo: {
    core: "You come in quietly and notice the crooked picture. Your manner is modest, neat and observant, and you are more likely to ask how you might help than to announce yourself. People first see someone careful, capable and a little reserved, perhaps anxious around the eyes. You start a new thing by preparing for it: reading ahead, packing the right bag, arriving early. Your clothes are clean-lined and your desk has a system. You often look younger than you are and apologize more than you need to.",
    gift: "Within minutes of arriving anywhere you have made yourself useful, and your attentiveness tells people their small concerns are being taken seriously.",
    watch: "A critical eye is visible before you have spoken, and worry about doing it wrong keeps you rehearsing instead of entering.",
    practice: "Leave the house once with something visibly imperfect, a creased shirt perhaps, and count who notices.",
  },
  libra: {
    core: "Smiling and already tuned to everyone else, you step inside and the room relaxes a little. You are gracious, your appearance is considered, and you have an instinct for the remark that puts a stranger at ease. You strike people as pleasant, attractive and fair-minded, and they come away liking you without knowing much about you. Your first move in anything is to ask what others think. In a doorway you step back to let someone through. The agreeableness is sincere, and it also makes your own preferences surprisingly hard to read.",
    gift: "Social life runs smoothly for everybody present when you are there, by way of a natural tact that opens doors shut to blunter people.",
    watch: "You mirror whoever is in front of you, so beginnings stall while you wait for someone else to say what they would like.",
    practice: "Catch the instant you start nodding along to something you do not think, and stop nodding.",
  },
  scorpio: {
    core: "You say little at first and miss nothing. Your gaze is steady enough that people check whether they have something to hide. What comes across is intensity held in reserve: private, self-possessed and slightly intimidating, though you may be doing nothing but standing there. You enter new situations as a scout would, learning the ground before showing yourself. Some people confide in you within minutes and others keep their distance. You control what your face reveals, and you prefer knowing to being known.",
    gift: "Composure and perceptiveness make people take you seriously at once, and you are very hard to fool on a first meeting.",
    watch: "By revealing nothing you invite others to imagine something worse than the truth, since guardedness so easily passes for coldness.",
    practice: "Soften your gaze on purpose when meeting someone new, and watch how quickly their shoulders drop.",
  },
  sagittarius: {
    core: "Laughing, usually a little late, you arrive with a story about what happened on the way. Your stride is long, your gestures are wide and you have knocked over at least one glass in your time. New acquaintances find you open, cheerful and refreshingly frank. You treat strangers as friends you have not asked enough questions yet. You start things on a wave of enthusiasm and work out the logistics in transit. There is something about you that always seems half packed for a trip.",
    gift: "Your friendliness is instant and sincere enough to make any new undertaking feel like an adventure worth joining.",
    watch: "You promise your presence to everyone and overlook the practical step, and your frankness seems careless to people still getting to know you.",
    practice: "Read the instructions, the itinerary or the room before setting off, just once, as an experiment.",
  },
  capricorn: {
    core: "Every room is a little like a meeting to you, and you enter it composed, appropriately dressed and aware of who holds authority. You are reserved and courteous, and you say less than you know. People first see maturity and competence, and sometimes coolness. You probably looked older than your classmates and may look younger than your peers later on. You begin nothing without a plan and a sense of what it costs. The dry wit and real warmth appear once you have decided someone is worth the investment.",
    gift: "Confidence in you forms before you have said ten words, so people hand you responsibility you plainly know how to carry.",
    watch: "Formality keeps people at a distance, and you treat each fresh start as a test you might fail instead of something to enjoy.",
    practice: "Make the joke you were saving until people knew you better. A room warms faster than you expect.",
  },
  aquarius: {
    core: "Friendly and slightly apart, you move through a gathering like a visiting researcher. Something about you is distinctive: the glasses, the haircut, the unexpected opinion delivered in a level voice. You register as bright, original and hard to categorize, pleasant to everyone and close to no one in the first hour. You set about things your own way and dislike being shown the usual method. You are curious about how people work and treat the janitor and the director exactly alike. Warmth is there, at a small remove.",
    gift: "On first meeting you accept people without fuss, and your independence gives others permission to drop their own act.",
    watch: "Observing a gathering from outside it keeps you from ever quite arriving, because friendly distance looks to others like aloofness.",
    practice: "Ask a new person one question about their life, then follow it with a second about their answer.",
  },
  pisces: {
    core: "You drift into a room more than enter it, and take on some of its color as you go. Your eyes are soft, your manner gentle and a little vague, and you seem to be listening to something just out of earshot. People find you kind, sympathetic and hard to bring into focus. Many see in you whatever they were hoping to find. New things you approach by feel, without a clear line, and you are often late. Loud, sharp places wear you down quickly.",
    gift: "Gentleness is how you disarm people, and you adapt so naturally to any company that almost everyone feels comfortable with you.",
    watch: "You absorb the mood around you until your own purpose blurs, at which point others mistake your pliancy for agreement.",
    practice: "Arrive five minutes early somewhere, and choose your seat before the room chooses one for you.",
  },
};

export const MIDHEAVEN: Record<Sign, Placement> = {
  aries: {
    core: "In public you are seen as the one who goes first. You are pulled toward work with a contest in it, a clock running, or a patch of ground nobody has claimed, and you prefer to answer for your own results. Colleagues know you as direct, quick to volunteer and restless under supervision. You like your working life to feel like a series of launches. A reputation for nerve pleases you. The role that suits you has room to take initiative and something concrete to beat.",
    gift: "Nerve and momentum come with you into whatever you represent, along with a willingness to put your name on an untested idea.",
    watch: "Chafing at authority earns you a name for being difficult, and you leave a post the moment it stops feeling like a fight.",
    practice: "Before leaving a role that has gone quiet, consider whether it is finished or has merely stopped being a fight.",
  },
  taurus: {
    core: "A reputation like yours is built the way a dry stone wall is built, slowly and to stand. Work with something real in it suits you: materials, food, land, sound, money as a craft, things that grow or get made. People in your field describe you as dependable and patient, with good taste and firm opinions. You want your work to produce something you can point to. A steady role matters to you more than a glamorous one, and you change direction rarely and reluctantly.",
    gift: "Trust in you is earned by the same quality delivered year after year, and what you build in the world is made to be used.",
    watch: "Loyalty to a secure position outlasts its usefulness when you resist a change in your field until it has already happened.",
    practice: "Name the one skill you would keep practicing even if nobody paid you, and check how much room it gets.",
  },
  gemini: {
    core: "People know you for what you say and how quickly you learn. Work that pulls you involves words, information, teaching, trading or carrying a message between groups that would not otherwise meet. Variety draws you, and holding two roles side by side seems perfectly normal. To the public you come across as clever, informed and adaptable. A single narrow job title makes you itch. Recognition for your mind is what you are after, and you need a role that changes shape often enough to stay interesting.",
    gift: "Outsiders understand your field once you have explained it, often better than from the specialists, and you move easily among roles that would confuse a narrower person.",
    watch: "Spread across many interests, you leave others unsure what you actually do, known for cleverness more than for depth.",
    practice: "Write down every kind of work you have done and look for the single thread running through all of it.",
  },
  cancer: {
    core: "The world casts you as a caretaker. You gravitate toward roles that feed, house, protect or remember: looking after people, a family enterprise, a place with history, a team you treat as kin. Your reputation rests on sincerity, and the public senses when you mean it. Your ambitions rise and fall with your feelings, and you work best where you feel you belong. The line between your working life and your private one is thin, and colleagues often lean on you like relatives.",
    gift: "The people you serve feel personally cared for, which builds a loyalty in any workplace that outlasts the contract.",
    watch: "You carry everyone's troubles home until work has swallowed your private life, and professional criticism goes straight to your heart.",
    practice: "Set one hour each working day when you are off duty for everyone else's needs, and guard it.",
  },
  leo: {
    core: "Your work wants an audience. The roles that draw you have a stage, a creative signature or a group that needs someone at the front, and you bring to them warmth and a feeling for ceremony. Publicly you read as confident, generous and proud of your craft. Recognition matters to you as much as the fee does. You hold yourself to a standard of excellence, and a lukewarm reception to something you put your heart into stings for a long while.",
    gift: "A public role gains dignity and heart when you hold it, and you lead so that others are proud to be associated with the work.",
    watch: "Your sense of worth rides on applause, which makes it hard to share a stage or to do good work that goes uncredited.",
    practice: "Give the credit away in public, by name, at your next chance, and notice what your pride does.",
  },
  virgo: {
    core: "Your name, professionally, stands for getting it right. The work that calls you improves, repairs, analyzes or looks after something: a text, a body of data, a process, a patient, a workshop. You prefer mastering a craft to holding a title, and you are often found one step behind the spotlight making the whole thing function. People rely on your accuracy and your usefulness. You hold your public work to a standard so exacting that you rarely feel it is ready to be seen.",
    gift: "Your competence is real and tested, so those who rely on your work know it was checked more carefully than they would have asked.",
    watch: "Modesty keeps you in the assistant's chair, waiting to be perfect before claiming a role you could already do well.",
    practice: "Say in a single plain sentence, to one person who could use it, what you are truly good at.",
  },
  libra: {
    core: "Your public self is gracious, and people remember dealing with you as pleasant. You lean toward work done with or between people: negotiating, advising, designing, representing, making things look and feel right. Your reputation is for tact, fairness and taste, and much of what you achieve comes through partnerships and good relations. An ugly or hostile workplace wears you down fast. You care how your work appears as well as what it is, and you hope to be remembered as someone who treated everyone justly.",
    gift: "Opposing camps trust you at once, and you bring a polish and sense of proportion that raise the standing of anything you front.",
    watch: "Wanting everyone's approval stops you from taking a stand in public, until a likable image becomes the thing you are protecting.",
    practice: "Take a clear position on one professional question where your colleagues disagree, and say it where they can hear.",
  },
  scorpio: {
    core: "You are drawn to the work other people look away from. Research, investigation, crisis, the psyche, endings, other people's resources: anything that requires going beneath the surface and staying composed there. Seen from outside you are private and formidable, and people sense you know more than you say. You want real influence over how things turn out, and care little for being seen holding it. Reinvention appeals to you, the idea of closing one chapter of work and emerging as someone different.",
    gift: "Sensitive matters are safe with you, handled with discretion and nerve, and you are most capable exactly when a situation is at its worst.",
    watch: "Needing control draws you into power struggles, and keeping your methods secret makes colleagues wary of someone they would otherwise trust.",
    practice: "Hand over one task you would normally control, and do not check on it until it is finished.",
  },
  sagittarius: {
    core: "Opinions and optimism are what the world knows you for. Work that suits you lets you teach, publish, advise, travel or argue for something you believe: a classroom, a courtroom, a pulpit, a guidebook, a far-flung office. People see you publicly as a person with a philosophy, inspiring on good days and preachy on tired ones. You need your work to mean something and to leave the horizon open. A role with no room to grow, or no larger purpose behind it, loses you quickly.",
    gift: "Listeners come away believing in the larger point of the work, carried by a public confidence that opens doors far from where you started.",
    watch: "You commit your name to more than you deliver, and restlessness pulls you off a path just when it was asking for patience.",
    practice: "Finish one course, chapter or credential completely before announcing the next grand plan to anyone.",
  },
  capricorn: {
    core: "Out in the world you take up responsibility as if it had been waiting for you. You are pulled toward positions of authority, toward institutions, long apprenticeships and work whose results are measured in years. People see you as serious, capable and in charge even when you are not. You want to be respected, and you are prepared to earn it the slow way. Underneath the steady climb sits a question worth asking: whether the summit is yours or one you were told to want.",
    gift: "Heavy responsibility sits well on you, backed by a reliability of the kind that institutions get built around.",
    watch: "Status becomes the scoreboard for your whole life, and you go on up a ladder without asking whether you like the view.",
    practice: "Picture the work you would do if no title or audience came with it, and compare it to this week.",
  },
  aquarius: {
    core: "You are known as the one who does it differently. Your kind of work looks ahead or serves a group: technology, research, reform, community organizing, any field where the old way is due for replacement. You need a great deal of autonomy, and you are willing to make sudden turns that puzzle more conventional colleagues. Publicly you seem independent, principled and a little detached. You would sooner be respected for an original contribution than promoted for fitting in, and you say so.",
    gift: "You see where your field is going before it gets there, and you work for the common good without needing your name on it.",
    watch: "Opposing convention on reflex isolates you from people whose help you need, including institutions that might have carried your ideas further.",
    practice: "Find one tradition in your field worth keeping, and learn the reason behind it before proposing a replacement.",
  },
  pisces: {
    core: "Your calling is easier to feel than to name. Work that heals, imagines or consoles is what you lean toward: music, film, care, faith, the sea, service to people the world overlooks. Others experience your public self as kind and somehow hard to define, and they often project their own hopes onto you. You follow a pull more than a plan, so your path looks meandering to people who like straight lines. Work has to matter to the soul for you, and a merely practical role leaves you feeling absent.",
    gift: "Into public life you bring compassion and imagination, through work that moves people in ways they find difficult to explain.",
    watch: "Without a defined direction you drift between roles or give your labor away, leaving others to decide what you stand for.",
    practice: "Describe your work in one line and try it on a stranger, adjusting until they understand it.",
  },
};
