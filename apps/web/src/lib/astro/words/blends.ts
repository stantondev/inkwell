/**
 * How the big pieces of a chart blend: the Sun with the Moon, the Sun with the
 * rising sign, and the element of one light with the element of the other.
 *
 * Like the rest of the library, every text here was written ahead of time and is
 * picked by placement. They describe temperament and tendencies, never events.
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

/**
 * The two lights together: SUN_MOON[sunSign][moonSign]. The Sun is what a person
 * is trying to become, the Moon is what they need and how they react first.
 */
export const SUN_MOON: Record<Sign, Record<Sign, string>> = {
  aries: {
    aries:
      "Nothing in you waits for a second opinion. What you want and what you need are the same thing, so the impulse arrives and you are already moving. People born near a new moon are single-minded like this. Others find you refreshingly direct and now and then exhausting. The cost is a blind spot where second thoughts should be. Privately you bruise more easily than the bravado suggests, and you recover by starting something new.",
    taurus:
      "The surprise about you is how much you like your comforts. In public you push, start, and argue for the fast route. Then you go home to the same meal, the same chair, the same few people, and guard them stubbornly. Your two sides are neighbors with little in common: one bolts, one digs in. It makes you a starter who also stays, provided nobody hurries your feelings. Anger comes quickly. Forgiveness takes its time.",
    gemini:
      "Boredom is the only thing you are truly afraid of. You act fast and talk faster, and the two habits feed each other: a new idea becomes a plan before the sentence is finished. Friends rely on you to get things started and to keep the room awake. Feelings get the same treatment, spoken aloud and then dropped. What suffers is the middle of any project, and the quiet hour your nerves keep requesting.",
    cancer:
      "Out front you are the one who charges. Behind the door you are soft, watchful, and far more attached to home than anyone at work would guess. These two pull against each other, and the friction keeps you busy: you fight hardest when someone you love is threatened, and you snap when your own feelings are hurt. Then guilt arrives. People who see only the armor miss that the mood underneath is steering it.",
    leo:
      "Confidence comes to you without effort, and it is mostly real. The drive to go first and the wish to be admired for it agree with each other, so you rarely second-guess yourself in public. You lead warmly, give generously, and forgive fast. The private truth is that you sulk when nobody claps. Pride makes it hard to listen, to apologize, or to let another person have the good idea.",
    virgo:
      "First you leap, then you audit the leap. The part of you that shows is bold and impatient, and the part that reacts is a careful, fretful checker who arrives a minute later with a list of what went wrong. They fit awkwardly, yet the pairing is useful: you are brave enough to begin and fussy enough to finish properly. The price is self-reproach, and a sharp tongue when small things are sloppy.",
    libra:
      "You announce a position and then, almost at once, see the other person's side of it. Born near a full moon, you live in the pull between going your own way and keeping good company. You look fiercely independent, yet you feel safest with someone across the table to argue with, charm, and answer to. Strong partners attract you. Peace matters more to you than your opening move ever lets on.",
    scorpio:
      "People think they know where they stand with you, because you say what you think so plainly. What you feel is another matter. Under the open fighter is a strategist who watches, remembers, and decides slowly whom to trust. The two share a taste for intensity and little else, so you are blunt and secretive at once. Loyalty runs fierce. So does the grudge you claim not to be holding.",
    sagittarius:
      "Give you an open road and an honest argument and you are content. Wanting and needing point the same way here, toward freedom, movement, and the next big idea, so you carry yourself with an easy, unforced optimism. Enthusiasm is your gift to any group. Tact is not. You promise more than a calendar allows, and anything that feels like a fence, including a tender conversation, makes you look for the gate.",
    capricorn:
      "Ambition in a hurry describes you well. One side wants to act now. The other feels safe only when the work is solid and the result earns respect, so you live with a steady inner friction that gets a great deal done. Colleagues see drive. Few see how strictly you grade yourself, or how rarely you rest without guilt. Feelings are kept under management, and they leak out as impatience.",
    aquarius:
      "Independence is the point you never negotiate. You push ahead on your own terms, and what steadies you is distance, a clear head, and a cause larger than your own mood. The mix works smoothly, making you a natural champion of new ideas and a loyal, undemanding friend. Closeness is harder. When a conversation turns personal you go cool and reasonable, which the other person may read as not caring.",
    pisces:
      "Behind the brave face is someone who cries at songs. You meet the world head-on, quick and competitive, while your inner life is soft, impressionable, and tuned to everybody else's pain. They are an odd pair, so people are startled when the fighter turns out to be the gentlest person in the room. You take up arms for underdogs. You also need to disappear regularly, and moods sometimes dissolve your resolve.",
  },
  taurus: {
    aries:
      "The line at the post office tests you more than any crisis does. You are unhurried and steady by temperament, yet a delay or an insult sets off a flash of heat that passes in a minute. The reacting part of you is impatient and wants to win, while the rest wants a quiet life. Neither gives way. So you build slowly and get restless inside what you have built.",
    taurus:
      "Once you have decided what you like, the matter is closed. Yours was a new-moon birth, which gives you one steady appetite instead of two competing ones: your aims and your comforts are the same good bread, the same loyal people, the same patch of ground. You are restful company and nearly impossible to push. You stay too long in what is familiar, because change feels to you like loss.",
    gemini:
      "A still body and a busy head. You strike people as settled, even slow, the person who orders the same thing every time. Inside, your reactions are quick and curious, hungry for news, jokes, and a second conversation running beside the first. Others are surprised to find you so well informed and so easily distracted. The steadiness is your anchor. The chatter is how you calm down, and it frays your nerves when overdone.",
    cancer:
      "Home is your masterpiece. The provider and the nurturer in you are on the best of terms: one stocks the pantry, the other notices who needs feeding, and people come to your table to be looked after. You are patient, affectionate, and hard to rattle. Your weak point is letting go. Old hurts, old furniture, and outgrown habits all get held a little longer than is good for anyone.",
    leo:
      "Stubbornness here comes with a flourish. You want a solid, comfortable life, and some part of you also wants that life admired, so you work restlessly to build something worth showing. Both sides hold their ground, which makes you loyal beyond reason and very hard to move once pride is involved. Friends enjoy your warmth and your generous table. They learn not to tell you that you are wrong in front of company.",
    virgo:
      "Capable hands and a quiet manner make you the person others ask when something needs doing properly. Nothing in you fights this. Your patience and your eye for detail belong to the same practical family, so you feel comfortable in your own skin, especially with a task in front of you. The trouble is small: routines harden, a crooked picture ruins your evening, and you underrate your own good work.",
    libra:
      "Two kinds of good taste live in you. One loves things: fabric, food, a well-made table. The other loves pleasantness itself, the easy evening where nobody raises a voice. They fit imperfectly. You want your own way, and you also dislike any scene, so you agree charmingly and then do what you intended all along. People call you easygoing. Those who live with you know how firm the velvet is.",
    scorpio:
      "Still water, and a long way down. The Moon stood full on the night of your birth, so your life is worked out through other people: what is yours and what is shared, how much to hold and how much to risk. The visible you wants simple pleasures and no fuss. The private you feels everything at full strength and trusts almost nobody completely. Devotion is your gift. Jealousy and a long memory come with it.",
    sagittarius:
      "You put down roots and then stare out the window. The settled side of you wants a solid house and a full pantry. Your instincts want a ticket somewhere, a big conversation, room to roam. These two never quite line up, so you keep adjusting, planting and then planning a trip. People enjoy your hearty appetite and your generosity. Cabin fever is your regular complaint, and overdoing things is your usual cure.",
    capricorn:
      "Reliability is so natural to you that you forget it is a virtue. Patience and self-discipline sit together without strain, and you are happiest building something that lasts, one sensible step at a time. People lean on you early in life. What they rarely see is need, because you would sooner carry a load than admit it is heavy. Pleasure gets postponed until the work is done, and the work is never done.",
    aquarius:
      "Conventional on the surface, contrary underneath. You like your comforts and your settled ways, yet something in you bristles the moment anyone expects you to belong, conform, or need them. Both sides are immovable, and the tension makes you unusually self-reliant and inventive about how to live. Friends find you loyal and oddly hard to hold. You resist being changed, and you equally resist being too attached to what you refuse to change.",
    pisces:
      "Gentleness with a shape to it: that is the impression you leave. Your dreamy, tender instincts get a steady pair of hands to work with, so feelings turn into songs, gardens, meals, and rooms people do not want to leave. You are kind without making a show of it. The risk lies in how pleasant drifting is for you. Comfort becomes a hiding place, and you take a long time to rouse.",
  },
  gemini: {
    aries:
      "Your thoughts are quick, and your reactions get there first. You finish other people's sentences, change the plan mid-stride, and enjoy an argument the way some people enjoy a sport. The mind and the instincts cooperate nicely, so ideas become action with almost no delay. The speed makes you funny, fearless, and good in a crisis. It also leaves half-said things, unfinished errands, and a patience that lasts about as long as a match.",
    taurus:
      "Conversation with you ranges everywhere, and supper is exactly what it was last Tuesday. The curious, changeable part is the one people meet. The part that reacts wants things to stay put: familiar food, a known bed, friends of twenty years. They have little to say to each other, and the pairing serves you well, because the chatter has ballast under it. Your opinions shift easily. Your habits and attachments hardly move at all.",
    gemini:
      "Talking is how you think, and also how you feel. The Moon was new when you arrived, and one restless curiosity runs the whole house, upstairs and down. You are quick, funny, and interested in nearly everything for about a week. The drawback is that emotions get turned into commentary before you have really had them. Stillness is difficult. So is choosing one road and staying on it.",
    cancer:
      "Wit is your shell. You seem light, quick, and amused, while a sentimental heart keeps careful track of who said what and how it landed. You remember birthdays, old jokes, and slights from years ago. The clever side and the tender side are next-door strangers, so people are surprised when a passing remark wounds you. Family stories are your specialty. Moods arrive without knocking.",
    leo:
      "An audience brings out the best storyteller in you. The quick mind supplies the material and a warm, proud heart supplies the delivery, and the two get along famously. You are playful, generous with attention, and good at making others feel clever too. Underneath is a wish to be the most interesting person present. When a room ignores you, the hurt is larger than you admit, and the jokes get louder.",
    virgo:
      "Your mind has two speeds, and both are fast. One part gathers everything, skimming, asking, connecting. The other sorts and corrects, and cannot rest until the facts are straight. They irritate each other productively, which is why you make a sharp editor, researcher, or fixer of muddles. The same friction keeps you awake at night. You talk easily to anyone, then lie there reviewing what you said and how it could have been better.",
    libra:
      "Good company is your natural habitat. Curiosity and a love of harmony blend so easily in you that social life takes no effort: you ask the right question, see every side, and leave people feeling liked. You are at peace with yourself in a light, breezy way. Decisions are the hard part, along with anything ugly or heavy. You would sooner change the subject than sit in a real disagreement.",
    scorpio:
      "You ask a great many questions and answer very few. The sociable, curious manner is genuine, but it sits on top of an inner life that is private, intense, and slow to trust. The fit between them is awkward. Light talk is how you gather what you need to know, and people leave feeling they told you everything and learned nothing. Suspicion is the cost. So is a loneliness your chatter hides well.",
    sagittarius:
      "Every fact you collect makes you wonder what it all means. With the two lights on opposite sides of the sky at your birth, you think best in dialogue: the student in you needs a teacher, and the teacher needs someone to question it. You see both sides of most arguments and enjoy switching. Restlessness is constant. You scatter yourself across too many interests and promise more enthusiasm than you have hours.",
    capricorn:
      "The jokes are real, and so is the seriousness they cover. People meet someone light and quick. What they find later is an emotionally older person who feels secure only when responsibilities are handled and competence is recognized. The two sides keep having to adjust to each other, the playful mind and the dutiful gut. You get a lot done with a dry remark. You also worry in private, and rarely feel you have earned the fun.",
    aquarius:
      "Ideas are where you live, and you are happy there. The curious mind and the detached, friendly instincts speak the same language, so you move through rooms, subjects, and group chats with real ease. People value your fairness and your refusal to make a drama of things. Intimacy is the foreign country. A feeling tends to become a topic for discussion, and those close to you sometimes want less analysis and more presence.",
    pisces:
      "Words come easily to you, and they never quite reach what you feel. A narrating mind sits over a heart that soaks up every atmosphere, and the two keep interrupting each other. The result is a mimic, a poet, a teller of stories who is rarely still. It also makes you hard to pin down. You say one thing, then its opposite, while feeling a third thing that has no name yet.",
  },
  cancer: {
    aries:
      "Protective is the kind word for it. You care deeply and quietly, and when that care is threatened your reactions are fast, hot, and not quiet at all. You are gentle and home-loving, and your reflexes want to act alone and act now. The rub between them keeps you on your feet. You defend your people like a small army. You also flare at them, withdraw, and then wonder why the house is tense.",
    taurus:
      "Few people are as easy to come home to. Your feeling nature has a calm, well-fed animal for a companion, so the moods that might swamp another sensitive person settle in you after a good meal and a night's sleep. You make places comfortable and people secure. Loyalty is total. Change is the difficulty: you hold on to houses, habits, and people with both arms, and call it love when it is partly fear.",
    gemini:
      "When something upsets you, you pick up the phone. You are a feeling person through and through, sensitive and private, yet your first reflex is to put it into words, compare notes, and find the funny side. The pairing is odd and useful. Talking keeps you from brooding. It also lets you skate over the hurt, so that people who hear the bright version never learn how much the thing mattered.",
    cancer:
      "Feeling is not one part of you. It is the whole climate. Sun and Moon stood together at your birth, leaving no cooler second self to consult, so one thing serves as both your aim and your shelter: a home, a family of some kind, and people to look after. Your memory is long and your kindness practical. On hard days you go into the shell, take everything personally, and set the weather for everyone indoors.",
    leo:
      "You give generously, and you would like that noticed. The caretaker is who you are trying to be. The one who reacts is prouder, sunnier, and wants a little applause for the casserole. These two live side by side without really knowing each other, which is why you fuss over people and then feel oddly flat when no thanks come. Your warmth fills a house. So, on occasion, does your sense of drama.",
    virgo:
      "Love, for you, is a matter of remembering the allergy and booking the appointment. Tenderness and practicality cooperate smoothly, so your care arrives as soup, lists, and quiet help that nobody had to request. People feel safe around you without always knowing why. You pay in worry. Small risks to those you love loom large, you fuss, and you find it far easier to tend others than to say what you need.",
    libra:
      "Keeping everyone comfortable is work you never clock out of. You want closeness, real and a little needy, and your reflex under pressure is to smooth things over, agree, and be gracious. The two wants collide. So you host beautifully, give way politely, and then feel overlooked and go quiet in a manner the whole house can hear. The restlessness is useful when it finally makes you say the plain thing.",
    scorpio:
      "You know what people are feeling before they do. Sensitivity and emotional depth run together in you like two streams joining, so you are comfortable in waters that frighten others: grief, secrets, loyalty tested hard. Those you love get a protector who would do anything for them. Those who hurt you get remembered. Letting go is the hard discipline, and you prefer to keep the wound private and the door locked.",
    sagittarius:
      "Half of you is unpacking and half is checking flights. Nesting is your nature: you are loyal to family and to the past, while your gut reactions are breezy, hopeful, and impatient with anything cramped. The two never fully agree, and you spend years adjusting the ratio of home to away. People love your humor and your open door. You sometimes say a blunt thing cheerfully and then lie awake regretting it.",
    capricorn:
      "The tender parent and the strict one both live in you. A full moon lit the sky when you were born, and so your life swings between care and duty, the kitchen and the office, comforting someone and telling them to stand up straight. To others you seem soft. With yourself you are stern, and you feel safest when useful. You understand both sides of that old argument because you are both sides.",
    aquarius:
      "First comes the warmth, and people are right to trust it. The surprise arrives when emotions run high and you step back, cool and observant, as if watching from the next room. You are devoted to your people, and your instincts still insist on space, on friendship over fuss, on thinking a feeling through before having it. The mismatch takes managing. You mother a wide circle of friends and guard a small private distance from each.",
    pisces:
      "Other people's feelings reach you like weather through an open window. Both sides of your nature are gentle, imaginative, and receptive, and they flow together so easily that you rarely question your own tenderness. Kindness is instinct. So is knowing who in the room is sad. Hard edges are what you lack: you dodge confrontation, absorb more than your share, and sometimes prefer a daydream or a sacrifice to an honest no.",
  },
  leo: {
    aries:
      "Life seems to suit you. Warmth, nerve, and a quick, honest temper all pull in one direction, so you act on your feelings and feel good about your actions. You are the friend who says let's go and means now. Anger blows through and leaves no residue. What you find hard is coming second, waiting your turn, or hearing that the plan has a flaw. Pride speaks up before the rest of you has a chance.",
    taurus:
      "Royalty needs a comfortable throne. You want to shine, and you want good sheets, good food, and a life that stays where you put it. The two wants are equally stubborn and not always compatible, which keeps you working to make something both splendid and secure. You are loyal to the end and lavish with those you love. You are also possessive, slow to budge, and certain you were right.",
    gemini:
      "You are lighter on your feet than your big presence suggests. The generous, proud heart is the part people notice. What keeps you steady is talk: news, banter, three conversations before lunch. They cooperate happily, giving you the entertainer's gift of holding a room and reading it at once. Attention wanders, though. You need variety the way others need rest, and a serious feeling often gets joked away before it is felt.",
    cancer:
      "The lion needs a den, and yours is everything to you. Out in the world you are proud, sunny, and sure of yourself. At home you are tender, moody, and quick to feel left out. The two sides are close neighbors who rarely compare notes, so few admirers guess how easily a careless word gets through. You lead by looking after people. Family comes first, and criticism from family cuts deepest.",
    leo:
      "There is no backstage version of you. Both lights sat in one sign when you were born, so wanting to shine and wanting to be loved are the same wish, steady and wholehearted. You give lavishly, stand by your people, and make an occasion of ordinary days. The difficulty is that everything becomes personal. Without appreciation you wilt, pride hardens, and you find it nearly impossible to laugh at yourself.",
    virgo:
      "Applause reaches you, and a voice inside immediately lists what went wrong in the second act. Warm and visible, you were built to perform, and a private critic rehearses you, checks the details, and never quite signs off. The showman and the proofreader barely know each other. Together they make your work both generous and exact. Alone at night the critic wins, and you underrate what everyone else enjoyed.",
    libra:
      "Nobody leaves your table feeling plain. Your big, warm personality comes with a host's reflexes, a wish for everyone to be at ease, and the two cooperate so gracefully that people simply feel better in your company. You flatter sincerely and lead without bruising anyone. The cost hides in how much you need to be liked. Unpleasant truths get postponed, disapproval stings for days, and your own preference sometimes goes unspoken to keep the evening lovely.",
    scorpio:
      "People sense two things about you at once: the warmth and the warning. You carry yourself openly, with pride and good humor, while your private feelings are intense, guarded, and absolute. Neither side yields, and the strain gives you unusual force of will. You command a room and trust very few in it. Slights are not forgotten. Under the generous manner is someone who needs control more than applause.",
    sagittarius:
      "Your laugh arrives before you do. A big heart and a roaming, hopeful spirit agree on nearly everything, so you live at ease with yourself and assume things will work out. You inspire people simply by enjoying yourself in front of them. Details bore you. So do limits, and you tell a story a little larger each time. Staying put through a dull stretch is the test you would rather skip.",
    capricorn:
      "You want the applause and do not quite trust it. On the surface you are warm and expansive, built for center stage. Deep down sits a sober manager who believes only in results and keeps asking what was actually achieved. They make an awkward team. You carry yourself with real gravity and work harder than showier people guess. Enjoying a success is the difficulty, along with letting anyone see you unsure.",
    aquarius:
      "Being special and being one of the crowd both matter to you, and they take turns winning. The full moon of your birth set the heart against the head: one side wants to be adored, the other wants to be an equal among friends and slightly out of reach. So you learn yourself through other people. You are warm on stage and cool afterward, and you understand both the star and the audience.",
    pisces:
      "The showman in you has skin as thin as paper. You present with color and confidence, yet your feelings are porous, romantic, and swayed by whatever mood is in the air. It is an odd pairing that needs constant adjusting. Art, music, and grand gestures are where the two meet. Elsewhere you give away too much, take hurts silently, and slip into fantasy when the real audience disappoints you.",
  },
  virgo: {
    aries:
      "Careful people are not supposed to have a temper like yours. You work precisely and think before you speak, and then some inefficiency lights a fuse and you say exactly what is wrong with it. The methodical side and the impatient side do not match, so you are forever correcting course between them. It makes you a brave critic and a fast fixer. Sometimes it turns on you, as sharp, sudden self-blame.",
    taurus:
      "Good tools, good bread, a job done right: your pleasures are plain and you know them well. Skill and steadiness support each other in you with no strain, so you move through practical life with a calm that anxious people envy. You are modest, dependable, and quietly sensual. The danger is the rut. Methods become sacred, and you defend the way it has always been done long after a better way appears.",
    gemini:
      "Switching off is the one skill you have not mastered. The analyst who wants things exact shares a head with a restless collector of trivia, opinions, and overheard remarks, and they keep each other busy all day. You learn anything fast and explain it well. The friction shows as nerves: loops of worry, a phone checked too often, a body that would like the mind to stop narrating for an hour.",
    cancer:
      "You notice who has not eaten. A useful, observant nature is paired with soft, protective instincts, and they work hand in hand: you help in small exact ways and remember the details of other people's lives. Modesty keeps you in the background. What you hide is how personally you take things. A mild criticism sits with you for days, and worry about loved ones turns into fussing they did not request.",
    leo:
      "Praise embarrasses you, and you want it badly. The self you show is modest, exact, and happiest being useful. The heart behind it is proud and warm, and it keeps score of whether the quiet work was noticed. These near neighbors rarely speak, so you do a great deal, ask for nothing, and feel hurt when nothing is offered. Among close friends the generous, playful side finally gets its turn.",
    virgo:
      "Getting it right is both your ambition and your comfort. A new moon marked your birth, so the worker and the worrier are one person, and nobody inside argues for leaving the dishes. You are skilled, humble, and observant to an unusual degree, and you relax only once the list is done. It rarely is. Your inner editor works on you hardest of all, and rest feels like something that must first be earned.",
    libra:
      "You spot the flaw at once and then spend a minute working out how to mention it kindly. A discerning, exacting nature lives beside instincts that want peace, pretty surroundings, and everyone getting along. The two keep different manners. You make a tactful adviser and a pleasant colleague. You also swallow honest opinions to keep the mood sweet, weigh small choices far too long, and resent the mess others leave.",
    scorpio:
      "Very little gets past you. The eye for detail and the nose for motive work together, so you see both the error in the spreadsheet and the reason someone hoped you would miss it. You help quietly and loyally, and you are superb in a crisis. Trust comes slowly. Feelings stay behind a composed face, and your judgments of yourself and of others are sometimes harsher than the facts require.",
    sagittarius:
      "Part of you alphabetizes the shelf while another part wonders what the books are for. You are diligent, exact, and devoted to doing things properly. Your instincts want horizons, big questions, and a door left open. Each finds the other maddening, and between them you get a great deal learned and taught. The routine chafes. You swing between nitpicking and preaching, and you feel better the moment a trip is on the calendar.",
    capricorn:
      "Responsibility fits you like a well-worn coat. The careful worker and the self-contained, ambitious heart want the same things, so competence comes naturally and so does calm under pressure. People trust you with the keys. Because work is both your identity and your comfort, though, you turn to it when you are sad, tired, or lonely. Play feels faintly wasteful. Affection is shown in errands, and spoken aloud only rarely.",
    aquarius:
      "Your help comes with a diagram. You are methodical and modest, and you react like an engineer: detached, original, more interested in systems than in sentiment. The match is not obvious, and it produces a first-rate troubleshooter who cares about people in general and fixes their problems in particular. Warmth is where you fall short. A friend in tears gets a solution, when what was wanted was company.",
    pisces:
      "Order and overflow face each other in you. You arrived under a full moon, and the tidy, discerning person you mean to be is always in conversation with a heart that has no fences and feels for everyone. You understand both the nurse and the patient. Helping is how you live. The strain shows as worry soaked in sympathy: you take on other people's troubles and then criticize yourself for sinking.",
  },
  libra: {
    aries:
      "Your manners are lovely and your temper is quick. Fairness, tact, and a wish to please are what you aim for, while the reflex underneath is to act first and on your own. With Sun and Moon opposed at your birth, every relationship becomes the place where you work this out. You weigh both sides gracefully in public. In private you have already chosen, and you get impatient waiting for others to catch up.",
    taurus:
      "Ease is what you offer and what you insist on. You are sociable, fair, and attentive to others, and your needs are simple and physical: good food, soft light, no rushing. Both sides love beauty, though they want different things from it, and you are always trimming one to suit the other. People find you agreeable. They discover later that you cannot be hurried, and that quiet refusal is your firmest answer.",
    gemini:
      "Conversation is where you feel most yourself. Charm and curiosity run together without friction, so you are well liked, well informed, and seldom at a loss for a graceful thing to say. You see the merit in every position. That gift is also the trouble: you put off choosing, keep things pleasant when they ought to get serious, and know many people a little more easily than you know one person well.",
    cancer:
      "You are gracious until your feelings are hurt, and then you are gracious and silent. The reasonable, fair-minded person you present has a moody, tender heart that wants to be chosen and looked after. The two rub constantly. You keep score of kindnesses while insisting nothing is wrong. The same tension makes you an attentive partner and host, someone who works hard at closeness and seldom takes it for granted.",
    leo:
      "Rooms brighten a little when you come in, and you know it. Diplomacy on the outside and a sunny, proud heart within make an easy alliance, so you charm without trying and love with a certain ceremony. Romance, style, and generosity come naturally. So does a hunger for admiration. You fish for compliments more than you realize, and a partner who forgets to notice you is committing, in your eyes, a real offense.",
    virgo:
      "Guests see poise. Behind it someone is checking the seating plan for the third time. You aim to be gracious, balanced, and easy to be with, and your nerves belong to a worrier who notices every flaw and wants to be useful. They live next door to each other and seldom agree. The combination gives you taste with standards. The worrier, though, keeps you anxious over things nobody else would notice.",
    libra:
      "Alone, you are not quite sure what you want for dinner. Purpose and comfort both lie, for you, in partnership, in balance, in a room where everyone is getting along, and no rougher instinct pulls the other way. You are graceful, fair, and a real pleasure to be around. The single-mindedness has a cost. You mirror the person in front of you, postpone every quarrel, and then surprise everyone when the scales finally tip.",
    scorpio:
      "Behind the courtesy, a great deal is going on. You are pleasant, even-handed, and easy to talk to, while underneath your feelings run deep, private, and uncompromising. The polite surface and the intense interior are neighbors who share nothing, which makes you far harder to read than you look. You sense what people want. You remember what they did. Attachments are total under the light touch, and resentment is filed quietly instead of spoken.",
    sagittarius:
      "You like people, and it shows. A fair, sociable nature teams up with cheerful, roaming instincts, and together they make you the friend who knows someone in every city. Ideas, travel, and good talk keep you content. The seam between the two shows in conversation: you start out tactful and end up saying the blunt true thing with a grin. Commitments feel fine until they begin to feel like walls.",
    capricorn:
      "Charm, in your hands, is a serious instrument. You aim for harmony and good relations, and you feel secure only when you are in control and well regarded. These pull in different directions, and the pull makes you effective: a diplomat with a plan. You treat relationships as responsibilities and keep your promises. Softness is guarded, though. Appearances matter to you more than you like, and pleasing people competes with getting ahead.",
    aquarius:
      "Everyone is welcome at your table, and nobody gets too close. Fairness and friendliness are your nature twice over, once as an ideal and once as an instinct, so you are relaxed with people and comfortable with yourself. Groups love you. One person at midnight, wanting to know how you really feel, has a harder time. You retreat to principle, speak reasonably, and keep the messier emotions at arm's length.",
    pisces:
      "No is the hardest word you know. A nature built to accommodate is joined to a boundless, impressionable heart, and since they do not truly match, each makes the other's softness softer. You are romantic, artistic, and able to sense what a person needs before they ask. You also take on their moods as your own. Decisions blur. Whoever spoke to you last tends to be the one you agree with.",
  },
  scorpio: {
    aries:
      "Control is your habit, and it does not always hold. You watch, wait, and reveal little, and then something provokes you and the reaction is out before the strategy has been consulted. Both sides are fighters, one patient and one headlong, and they are poorly matched. You have real courage and no fear of confrontation. Afterward you regret the outburst, mostly because it showed people something you meant to keep.",
    taurus:
      "Crisis draws you and comfort holds you. You came into the world at a full moon, with a searching, intense nature facing a heart that wants peace, good food, and things that stay the same. They meet in other people. You probe, then you soothe. You are possessive in love and steady in trouble, and you know from the inside both the urge to tear down and the wish to keep.",
    gemini:
      "For a private person, you talk a good deal. Your core is guarded and intense, and your nerves want chatter, novelty, and a quick exchange of news. The two are mismatched and keep adjusting. Mostly the talk serves the watcher: you joke, ask, and listen for what is not said, which makes you a natural detective. Now and then the tongue runs ahead, and you spend the evening wishing you had said less.",
    cancer:
      "Anyone you love is under your protection for life. Intensity and tenderness spring from one source in you, so strong feeling does not scare you and you rarely doubt your own heart. You read a face in a second. Your loyalty is fierce and a bit tribal: there are your people, and there is everyone else. Injuries are kept, replayed, and guarded, and you let outsiders in by inches.",
    leo:
      "You would hate to be ignored, and you would hate even more to be seen through. A secretive, searching nature wrestles with a heart that wants recognition, warmth, and a bit of grandeur. Neither backs down. The struggle produces remarkable staying power and a presence people do not forget. In love you are devoted and theatrical. When pride is hurt you go cold, say nothing, and wait for the apology you consider owed.",
    virgo:
      "Quiet competence is your disguise and your pleasure. Depth and precision work side by side in you: one senses what is really going on, the other gets on with fixing it. You are the person to call at three in the morning. Little is said about your own feelings, which you analyze privately and keep on a short leash. The watchfulness turns sour at times, into fault-finding and unvoiced worry.",
    libra:
      "Peace at the table matters to you more than your reputation suggests. You are deep, wary, and hard to fool. Your reflexes, though, are sociable and conciliatory, wanting pleasant company and a calm room. The two sit side by side like strangers on a train. Charm softens your stare and makes people trust you. The price is ambivalence: you long for the real, hard conversation and then smooth it over.",
    scorpio:
      "Half measures do not exist for you. You were born with the Moon hidden beside the Sun, and nothing lighter in you dilutes the intensity: you want the truth, the whole bond, the full commitment, or nothing. Your perception is unnerving and your loyalty complete. Relief is what is missing. Trust is rationed, suspicion comes easily, and even those closest to you sense a room they have never been shown.",
    sagittarius:
      "Dark humor is the bridge between your two selves. One is brooding, private, and thorough. The other, the one that reacts, is buoyant and restless and wants a window open. They are next-door opposites. People who expect heaviness get a laugh, and people who expect lightness get a searching question. You make things intense and then need to escape the intensity, which confuses anyone trying to stay close.",
    capricorn:
      "Formidable is the word people use when you leave the room. Emotional depth is backed by self-command, and the two cooperate closely: you feel strongly, show little, and convert the pressure into patient, strategic effort. Setbacks do not finish you. People bring you their hardest problems. What it costs is access. Your feelings are shared on a need-to-know basis, tenderness wears armor, and you would rather be respected than comforted.",
    aquarius:
      "You run hot and cold, and you are sincere both times. A passionate, possessive nature is locked in a standoff with instincts that prize distance, principle, and not needing anyone. Each is immovable. From the outside it looks like intensity followed by sudden absence. From the inside it is a fierce, productive argument about how close to let life come. Your convictions are original and held to the last ditch.",
    pisces:
      "What others hide, you feel in your own chest. A penetrating nature and a porous, compassionate heart flow together naturally, so the unseen side of life is familiar ground to you. You sit with people in their worst hours without flinching. The ease has a shadow. Boundaries thin out, other people's sorrow lodges in you, and withdrawal into sleep, music, or sacrifice starts to look like the only shelter.",
  },
  sagittarius: {
    aries:
      "Yes is your favorite word, and you say it on the way out the door. Belief and impulse agree in you completely, so there is little gap between holding a conviction and acting on it. You are frank, brave, and fun to follow. Feelings are simple and quickly spent. What gets left behind is patience: for slower people, for fine print, and for the long middle stretch after the thrill has gone.",
    taurus:
      "You talk about traveling light and then pack the good pillow. The seeker in you wants distance, ideas, and no fixed address, while your body wants regular meals and a bed it knows. The two are forever bargaining. What comes of it is a philosopher with an appetite, generous and warm, who needs a solid base to wander from. Inertia and restlessness take turns spoiling each other's plans.",
    gemini:
      "A grand theory forms in your head, and then you need someone to tell it to. Sun and Moon faced each other on the day you arrived, which is why you veer between the long view and the nearest interesting detail, the sermon and the gossip. Company completes your thinking. You argue either side for the pleasure of it and learn your own mind by hearing it aloud. Nervous restlessness is the tax on all that motion.",
    cancer:
      "Wherever you go, you call home. The free spirit is genuine: you want to roam, learn, and laugh at solemn things. Your feelings are another creature, sentimental, protective, and easily bruised. They adjust to each other with effort. Friends see the joker and miss the one who kept every postcard. You leave, feel guilty, come back, feel hemmed in, and slowly work out how to carry a home along with you.",
    leo:
      "Enjoyment is something you do in public, and it is contagious. The adventurer and the big-hearted showman in you are natural allies, so whatever you do is done with confidence and a certain flourish. You are generous, funny, and loyal to your friends. What you want back is an appreciative audience for the tale. Facts stretch in the telling. Being overlooked, or having your good intentions doubted, wounds you more than you would admit.",
    virgo:
      "Your inner explorer travels with a bookkeeper. You aim wide, trusting luck and good intentions, and then a small anxious voice asks about the receipts, the schedule, the detail your optimism skipped. They annoy each other into usefulness: you are one of the few dreamers who can plan the expedition. You fidget, and you fault yourself more than anyone else does. You preach the big picture and privately sweat the footnotes.",
    libra:
      "Nobody is a stranger to you for long. An open, questing nature and a sweet-tempered, sociable heart help each other along, so you collect friends, invitations, and interesting arguments wherever you land. You are fair even when you are frank. Company on the road matters more than you expected. Discord sends you elsewhere, and you agree to more plans than one person could keep, out of a real wish to please.",
    scorpio:
      "The easygoing manner is true, and it is not the whole truth. On first meeting you seem cheerful, candid, and hard to offend. Just behind that, where you actually react, feelings are intense, private, and all or nothing. The two are neighbors who keep different hours. Your jokes cover real depth, and your search for meaning goes into dark corners. Publicly you shrug things off. Privately you remember.",
    sagittarius:
      "The horizon is your home address. With both lights in one sign, nothing in you argues for staying put: the open road is your ambition and your lullaby, and so is the hunt for a reason behind things. You are hopeful, honest, and generous with what you know. The weakness is the mirror image. Routine feels like a cage, heavy feelings get outrun, and your word is given more freely than your time.",
    capricorn:
      "Even your adventures have a budget. Optimism is your native tongue, expansive and fond of freedom, and your instincts are those of a realist who feels safe only when things are under control and duties are met. They are adjoining rooms with different furniture. Together they give your big ideas a spine. They also have you checking messages on the mountain and feeling guilty about an idle afternoon.",
    aquarius:
      "Nobody tells you what to think, and you return the courtesy. Your love of freedom has friendly, cool, future-minded reflexes to back it up, so your independence feels natural instead of defiant. You make friends across every boundary and treat them as equals. Emotional demands find you less generous. Tears, jealousy, and long talks about the relationship make you reach for a principle, a joke, or your coat.",
    pisces:
      "Something larger than you is out there, and you have never doubted it. The seeker and the dreamer share an expansive, generous spirit but want opposite things: one wants to go and find, the other to drift and merge. The quarrel keeps you moving and makes you unusually kind. It also doubles your talent for escape. You overextend, promise from the heart, and vanish, on the road or into a mood, when things close in.",
  },
  capricorn: {
    aries:
      "Patience is the virtue you practice through gritted teeth. You plan for the long term and carry responsibility well, and yet your gut wants results today and takes delay as a personal insult. The clash makes you formidable at getting things started and finished both. It is hard on those around you, and harder on you. Anger at obstacles is quick. Rest feels like falling behind, so you seldom take any.",
    taurus:
      "Solid is how people describe you, and they mean it as praise. Ambition and contentment make peace in you, which is rarer than it sounds: you work steadily toward something real and enjoy a good dinner along the way. You are patient, sensible, and loyal over decades. Change is not your friend. You judge by what lasts and what it is worth, and you dig in when asked to try the untested.",
    gemini:
      "The serious one at the meeting is also the one with the best gossip afterward. You are disciplined and reserved by temperament, while your nerves crave talk, novelty, and a quick laugh. They do not line up neatly, so you keep adjusting between gravity and play. Your dry wit comes from that seam. So does a habit of discussing your feelings instead of having them, and a restlessness you rarely show.",
    cancer:
      "Authority is what the world sees. What your family sees is someone who worries, remembers, and needs to be held. Born when the Moon was full, you carry the boss and the caretaker as two people facing each other, and close relationships are where they negotiate. You know what duty costs a home and what tenderness costs a career. Behind the composed face, moods rise and fall like a tide.",
    leo:
      "Asking for praise is beneath you, and you notice exactly when it fails to arrive. Reserve and hard work define the outer person. Inside is a sunnier creature who wants to be celebrated, not merely relied upon. The fit is uneasy and needs tending. It gives you presence, a sense of occasion, and real generosity toward those under your wing. Status matters. Being taken for granted is the injury you nurse longest.",
    virgo:
      "A problem and a deadline are your idea of peace. Discipline and diligence are close cousins, so the planner and the careful worker in you cooperate without a word. You are modest about a great deal of competence. The comfort you take in tasks has a cost, since any unstructured hour fills up with worry. You notice what is unfinished first, in the work and in yourself.",
    libra:
      "Polish is part of your strategy. You are ambitious and self-reliant, and you also need to be liked, to have things pleasant, to hear that everyone approves. These two aims jostle. The jostling makes you skilled at working with people toward a goal, the colleague who is both gracious and effective. It makes you anxious about appearances too. You compromise, then regret it, or push ahead and miss the warmth.",
    scorpio:
      "People do not get to see you rattled. Discipline on the surface rests on depth below, a pairing that works smoothly and gives you unusual endurance. You commit completely, to a goal or a person, and you finish what you begin. Privacy is absolute. Vulnerability is shown perhaps twice a decade, to someone who has passed many tests, and old injuries are kept in a drawer you check now and then.",
    sagittarius:
      "Somewhere behind the sensible plan is a person who would love to quit and see the world. You present as serious, measured, and responsible. Your reactions are buoyant, restless, and blunt, and they belong to a different temperament entirely. These two share a wall and little else. Humor and big ideas keep your ambition from going gray. A sudden truthful remark, or a sudden urge to leave, gives the inner optimist away.",
    capricorn:
      "You were the responsible one early, and you still are. Sun and Moon rose and set together on the day you were born, so ambition and security are a single need: to be competent, self-sufficient, and respected for what you have built. Your humor is dry and your word is good. Softness is what you withhold from yourself. Work becomes the only place you feel safe, and the summit is quieter than you expected.",
    aquarius:
      "Respectable on paper, and privately your own person. You climb the proper ladder and keep the rules, yet you are happiest with some distance, odd friends, and ideas nobody at the office shares. Both sides are cool and self-contained, though one honors tradition and the other questions it. They sit next to each other warily. The result is principled and reliable. It is also remote, and closeness is granted on terms you set.",
    pisces:
      "The builder goes home and weeps at a film. Your public self is practical, steady, and good at structures, and almost nobody guesses how permeable you are in private, how a stranger's trouble or a piece of music gets under your skin. The two cooperate well. Sympathy gives your ambition a purpose, and discipline gives your feelings somewhere to go. On tired days you judge your own softness as weakness.",
  },
  aquarius: {
    aries:
      "You back the new idea, and you would like to start on it immediately. Independent thinking gets fast, fearless instincts to carry it out, so you are the reformer who actually does something. You fight cheerfully and without malice. Your emotions are brief and straightforward, a flare and then onward. Slower people try your patience, and anyone hoping for a long tender talk finds that you have already moved on to the next thing.",
    taurus:
      "In theory you welcome change. In your own kitchen you want things left exactly where they are. An original, questioning mind is yoked to a body that loves habit, comfort, and what it already owns, and neither will give an inch. The tension keeps you honest and productive: your ideals have to work in real life. Others notice the contradiction before you do. You argue for the future from a very comfortable chair.",
    gemini:
      "Your friends are scattered across a dozen circles, and you keep up with all of them. Thought and instinct are made of the same quick stuff in you, so your own head is good company and any conversation an easy one. Curiosity is your comfort. The life of the mind is so pleasant that the body and the heart get overlooked. When feelings press, you talk about them brilliantly and stay just outside.",
    cancer:
      "The detached observer has a soft spot the size of a house. You think in terms of groups, ideas, and what is fair for everyone, and then your feelings turn out to be private, clinging, and devoted to a few particular people. They do not match. You keep rearranging them, the humanitarian and the homebody. Friends are surprised by your sentiment. You are surprised by your moods, which the cool part of you tends to disown.",
    leo:
      "Equality is your creed, and your heart would still like a standing ovation. You were a full-moon baby, which leaves you to live out the old question of the one and the many in every friendship and romance. You champion the group and need to be its favorite. The contradiction makes you warm where others of your kind are chilly, and you can see a spotlight from both sides.",
    virgo:
      "You would like to improve the world, starting with this drawer. Your mind reforms on the grand scale, while your nerves fret over particulars and want to be of practical use. The fit takes work, and it makes you a rare thing: an idealist who shows up with tools. You are modest and precise. You are also critical, prone to worry, and more comfortable repairing someone's problem than sitting beside their feelings.",
    libra:
      "People of every sort feel comfortable around you. Your ideals and your instincts both favor fairness, friendliness, and civilized conversation, so the public person and the private one are nearly the same. It gives you grace and leaves you with no appetite for ugliness: you postpone the hard talk, lean on others to keep things harmonious, and think your way around an emotion that needed to be felt.",
    scorpio:
      "That famous calm of yours is a lid. On top is the reasonable, friendly, slightly distant person everyone knows. Underneath are passions you show almost no one: jealousy, devotion, a will that does not bend. Each side is fixed in place, and the standoff gives you force and insight into what drives people. It also confuses them. You withdraw without warning, return without comment, and hold an opinion long after the evidence has changed.",
    sagittarius:
      "Tomorrow interests you more than yesterday ever did. An inventive, independent nature and a hopeful, roaming heart get along like old traveling companions. You are frank, friendly, and generous with ideas, and you assume the best of strangers. Being tied down is the one thing you dread. Promises of closeness get made in good faith and then outrun, and your opinions, freely offered, sometimes arrive as a lecture.",
    capricorn:
      "The rebel keeps surprisingly regular hours. You question authority, favor the new, and go your own way, while your gut wants order, achievement, and to be taken seriously. They eye each other with suspicion. Still, the arrangement works: your unconventional ideas arrive with a timetable attached. Emotionally you are strict with yourself. Need is rationed, and feelings wait their turn behind the task.",
    aquarius:
      "You watch your own feelings with interest, as if they belonged to someone else. At a new moon the two lights merge, and in you the thinker and the one who reacts are the same cool, curious, independent person. You are a friend to nearly everyone and truly known by a handful. Originality comes naturally. So does stubbornness about your conclusions. Emotion gets filed as information, and solitude is chosen so often it starts to choose you.",
    pisces:
      "The cool head is a kind of sea wall. You think clearly, keep your distance, and care about humanity in the abstract. Right behind that, your feelings are borderless, tender, and moved by one particular stray dog. They share a border and no language. Compassion makes your ideals humane. But the mind cannot sort what the heart takes in, and when the flood rises you vanish for a while to be alone with it.",
  },
  pisces: {
    aries:
      "Mild is what people expect, and mostly what they get. Then someone is cruel to a waiter and you are on your feet. A dreamy, yielding nature has, right beside it, reactions that are hot, quick, and brave. The pairing startles everyone, you included. It gives your compassion teeth. The same surge of feeling leaves you remorseful afterward, apologizing more than the occasion needed.",
    taurus:
      "Your sympathy comes with a blanket and something warm to eat. Imagination and tenderness are steadied in you by plain, physical instincts, and the two work together kindly. You make art out of ordinary pleasures, stay faithful to those you love, and calm a room by sitting in it. Getting moving is your trouble. A soft chair and a soft heart together make it very hard to get up and insist on anything.",
    gemini:
      "You tell the story three ways, and each version is sincere. An impressionable, feeling nature is crossed with a quick, verbal one, and they pull at each other all day long. Imagination pours into words, voices, and jokes. You are a natural actor and a restless listener. The trouble is that you slip away. Pressed for a plain answer, you offer a charming one, and later cannot say which of your moods was speaking.",
    cancer:
      "Tenderness is simply how you are made. Compassion and imagination meet a heart that nurtures, remembers, and protects, so you feel no quarrel inside about being soft. You sense trouble in a voice on the phone. Home and the people in it are your sanctuary. The outside world is harder. You take things to heart, retreat when hurt, and carry sorrows that were never yours to carry.",
    leo:
      "Shy in the doorway, radiant once invited in. You go through life gently, without elbows, while your heart keeps hoping to be noticed, cherished, and given the good part. The two are an awkward fit and need frequent adjusting. Creative work is where they meet best, since a stage or a page lets the hidden pride speak. When the notice does not come, you say nothing and withdraw into a hurt, lofty silence.",
    virgo:
      "A to-do list hides under your daydreams, and you feel bad about how little is crossed off. Your birth fell at a full moon, setting a boundless, sympathetic nature opposite a heart that calms itself by sorting, fixing, and being useful. Other people draw out both. You understand suffering and you bring the practical remedy. On bad days the two turn on each other, and you worry that your gentleness is just disorder.",
    libra:
      "You tell people that whatever they want is fine, and you mean it, which is the problem. You yield by temperament, and what you need on top of that is harmony and a partner to lean toward. Since neither supplies a firm edge, you keep readjusting to whoever is near. You are gracious, artistic, and soothing company. Choosing is agony. Resentment builds quietly behind the sweetness, in someone who never learned to say what they would prefer.",
    scorpio:
      "Gentle is not the same as naive, and you are proof. Your sympathy has X-ray eyes behind it: you see straight through people and feel everything at full depth. The two run together like one current. You forgive a great deal because you understand a great deal. What you keep is hidden completely. You are drawn to other people's darkness, absorb it, and love in a way that leaves no exit.",
    sagittarius:
      "Staying is harder for you than believing. Your two halves are equally generous and far-seeing, yet one dissolves into things while the other gallops off toward the next vista. The friction between them sends you through many lives: spiritual, artistic, nomadic. You give freely and trust easily. You also have two escape routes where most people have one. Narrow circumstances make you leave, in body or in mind.",
    capricorn:
      "A dreamer with a backbone is what you turn out to be. Softness and imagination are held up by instincts that want order, competence, and a job to do, and the two help each other. The novel gets finished. The grieving friend gets a visit every week, on time. The cost is paid inwardly: you are stern with your own tender side, ration comfort, and feel safest when you are needed.",
    aquarius:
      "You feel for everyone and, in close quarters, need a surprising amount of air. A compassionate, boundless nature is the one you grow into. What you do first is stand back, observe, and keep company without strings. They are adjoining and unlike. So you are deeply kind and a little unavailable, the listener who understands perfectly and then goes home alone. Detachment protects you from drowning. It also keeps your own needs unspoken.",
    pisces:
      "Where you end and others begin has never been obvious to you. The Moon was dark and close to the Sun at your birth, and your whole self faces one way: toward feeling, imagination, and whatever lies beyond the practical. You are kind to a fault and often artistic. With no firmer side to push back, you drift. Your own wishes are hard to locate, and escape is always within easy reach.",
  },
};

/**
 * The Sun sign and the rising sign: who you are and how you come across.
 * Written generally, since the page names the two signs.
 */
export const SUN_RISING: Record<
  "same" | "same_element" | "compatible" | "square" | "opposite" | "adjacent" | "quincunx",
  string
> = {
  same:
    "What people see when you walk in is what they get after ten years. Your manner and your core share one style, so first impressions of you are accurate and strong. That makes you easy to read and hard to ignore. A little contrast would give you cover, and you have none.",
  same_element:
    "Your outward manner and your inner purpose are cut from the same cloth, though not the same piece. People sense your temperament on first meeting and learn the details later. Presenting yourself takes little effort, which is restful. The risk is leaning so far one way that other approaches never occur to you.",
  compatible:
    "Your manner is a good advocate for your core. The two differ in kind and agree in effect: one lends the other a little warmth, lightness, or steadiness it would lack alone. So you seem slightly livelier, or gentler, than you are underneath. People rarely feel misled once they know you better.",
  square:
    "People's first read of you is honestly wrong. Your manner works at cross purposes with your core, so strangers meet one person and slowly discover another, and you feel the gap each time you enter a room. The friction is tiring and useful, pushing you to develop both sides instead of resting in either.",
  opposite:
    "You come across as your own opposite. The style you lead with faces your Sun across the chart, so strangers meet the qualities your core lacks, and you often recognize your truer self in partners. Over time the mask and the core learn from each other, and you grow rounder for it.",
  adjacent:
    "How you come across is a half step off from who you are. The sign you show the world sits right beside the one you live in and shares neither its pace nor its priorities, so people misjudge you in small ways. Nothing clashes outright. You translate yourself a little at every introduction.",
  quincunx:
    "Something in how you present never quite lines up with who you are. The two signs share nothing: not pace, not temperament, not aim. People sense a puzzle. You handle it with constant small adjustments, which makes you adaptable and observant, and now and then leaves you feeling miscast.",
};

/**
 * Temperament by element: the element of the Sun sign, then of the Moon sign
 * ("fire-water" is a fire Sun with a water Moon).
 */
export const ELEMENT_PAIR: Record<string, string> = {
  "fire-fire":
    "All flame, no damper. You run on enthusiasm, act on instinct, and recover from setbacks fast. Warmth and courage come easily. What comes hard is patience, listening, and noticing that you have burned through your own reserves.",
  "fire-earth":
    "A forge: heat put to practical use. Your spirit is bold and eager, while your instincts want something solid to show for it. You dream big, then quietly count the cost. Impatience and caution argue, and results follow.",
  "fire-air":
    "Wind on a bonfire. Ideas, talk, and company fan your spirited nature, so your enthusiasm spreads quickly to others. You are quick, sociable, seldom dull. Sitting still with a feeling is the hard part.",
  "fire-water":
    "Steam. You look confident and direct, yet what drives you is feeling: tender, private, easily stirred. Passion in you is emotional before it is active. Moods either power the engine or fog the windows.",
  "earth-fire":
    "A hearth: steady walls around a live fire. You are practical and patient in your aims, and warm, proud, and impulsive in your reactions. The quiet worker has a temper and a sense of fun that surprise people.",
  "earth-earth":
    "Ground all the way down. You trust what you can touch, build, and count on, and your feelings want the same proof. Dependable and realistic, you finish things. Imagination and spontaneity need an invitation, and change is taken slowly.",
  "earth-air":
    "Bricks with windows. You are practical and grounded, and curiosity keeps the place aired: you like company, talk, a second angle. You think about what you build. Sometimes the head races while the feet refuse to move.",
  "earth-water":
    "Good soil, well watered. Practical on the outside and tender within, you turn care into something people can use: a meal, a plan, a steady presence. Growth is slow and real. Too much feeling turns the ground to mud.",
  "air-fire":
    "A spark in a drafty room. You think first and prize reason, but your reactions are hot, eager, and immediate. Ideas catch quickly and become action. You talk yourself into adventures, and occasionally into arguments you did not need.",
  "air-earth":
    "A kite on a strong string. Your nature is mental and sociable, your comfort concrete: routines, results, things that work. You are steadier than you sound. Theories get tested against plain experience, sometimes flattened by it.",
  "air-air":
    "Weather without a landscape. Thought, talk, and connection are where you aim and where you hide, so you are bright, fair, and hard to offend. Feelings arrive as ideas about feelings. Body and heart must wave for your attention.",
  "air-water":
    "Mist. A clear, reasoning mind floats over feelings that are deep and wordless, and you are forever translating between them. You explain emotions well, your own included. Logic sometimes arrives to tidy up what only needed to be felt.",
  "water-fire":
    "A hot spring. You are sensitive and inward, yet your reactions come out fast, warm, and bold. Feeling turns to action before you have thought it over. People expecting shyness get a burst of courage, or of temper.",
  "water-earth":
    "A river with good banks. Your nature is emotional and intuitive, and your instincts are sensible, steady, and fond of routine. Feelings find a channel in practical care. You are less fragile than you look, and occasionally more stubborn.",
  "water-air":
    "Bubbles rising. A feeling nature comes with a need to talk, question, and step back for perspective. You sense first, analyze second, and chat your way out of a mood. The danger is explaining away what you already knew.",
  "water-water":
    "Sea in every direction. Depth is both what you look for and what soothes you: closeness, confidences, a rich inner life. Empathy is instant. Without some dry land, a fact or a routine, you are easily swamped.",
};
