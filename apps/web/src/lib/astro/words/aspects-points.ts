/**
 * Birth chart library: aspects to the chart's points (Ascendant, Midheaven, North Node,
 * Chiron, Black Moon Lilith), the aspect kinds themselves, orbs, fixed stars, and the
 * first, last and border degrees of a sign.
 *
 * Written for reflection, not prediction: temperament and tendencies, never events.
 * In every Trio, `blend` is the conjunction, `ease` the trine or sextile, and
 * `friction` the square, opposition or quincunx.
 */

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

export type Trio = { blend: string; ease: string; friction: string };

/** A planet in aspect to one of the chart's points. */
export const POINT_ASPECTS: Record<"asc" | "mc" | "node" | "chiron" | "lilith", Record<Planet, Trio>> = {
  asc: {
    sun: {
      blend:
        "What you are and how you come across are nearly the same thing. People read you correctly within minutes, because nothing is held back for later, and you take up visible room. The cost is having little cover: a bad day shows, and being overlooked stings more than it should.",
      ease:
        "Introductions cost you little. You do not have to perform a personality to be taken as who you are, so confidence looks natural and first meetings go your way. Because it comes cheaply, you may not notice how much goodwill plain presence buys you in a room.",
      friction:
        "The person others meet and the person you know yourself to be do not quite match. You may look shyer, tougher or lighter than you feel, or keep choosing partners who do the shining for you. Closing the gap takes deliberate effort: letting your real aims show in face and voice.",
    },
    moon: {
      blend:
        "Feelings sit on your face. Before you have decided what to say, people have read the weather in you, and many respond by confiding or by wanting to feed you. You adapt quickly to the mood of a room. Privacy is the price: hiding a hurt takes effort you rarely manage.",
      ease:
        "A soft, approachable manner is simply how you arrive. Strangers find you easy to settle near, children and animals included, and you sense what a newcomer needs before they ask. Mood and behavior line up well enough that people trust what they see, though you may play caretaker by reflex.",
      friction:
        "Inner weather and outward expression pull apart, so others misjudge your mood, or you look composed while churning inside. Close partners end up holding the feelings you do not display, mothering you or needing mothering. Naming your state out loud, early, saves a great deal of confusion.",
    },
    mercury: {
      blend:
        "You meet the world talking. A quick eye, busy hands and a ready question are the first things people notice, and you look younger than your age for a long time. Curiosity opens doors everywhere. Nerves show too: fidgeting, over-explaining, filling a silence that would have done fine alone.",
      ease:
        "Words arrive when you need them in company. You introduce people well, pick up names, accents and local customs fast, and put a stranger at ease with one well-placed remark. Since conversation costs you so little, the risk is staying at the level of pleasant chat when more was possible.",
      friction:
        "Thought outruns delivery, or lags behind it. You say it too fast, too bluntly or a beat late, and get misread, or you land with partners who talk over you and argue every point. Slowing down, and checking what was actually heard, fixes more than new arguments do.",
    },
    venus: {
      blend:
        "Charm is worn where everyone can see it. You soften a room by entering it, dress and move with an eye for effect, and people want to do you favors. Under the grace sits a strong wish to be liked, which makes saying no, or looking unkempt, harder than it ought to be.",
      ease:
        "People warm to you without knowing why. A pleasant voice, good manners and an instinct for what flatters make first meetings smooth, and you rarely have to push to be included. The danger is coasting on likability, smiling through a disagreement that deserved your plain opinion.",
      friction:
        "Affection and appearance get tangled. You may dress or behave to please and then resent it, doubt your attractiveness against all evidence, or attract partners who are lovely and a little spoiled. Learning what you find beautiful, as opposed to what wins approval, steadies both your mirror and your relationships.",
    },
    mars: {
      blend:
        "You lead with force. A direct stare, fast walk and competitive streak announce you before any words, and people either rally to your initiative or brace against it. You start what others only discuss. Impatience shows just as plainly: interrupting, pushing through doors, a temper that flashes and is forgotten.",
      ease:
        "Physical confidence comes readily. You act on a decision the moment it is made, hold your ground in a dispute and keep it from turning ugly, and others quietly rely on you to go first. Courage this available is easy to waste on small contests, so choosing which fights matter is the real skill.",
      friction:
        "Assertion comes out sideways. You may seem more combative than you intend, or so mild that the fight lands in your partnerships instead, with lovers and rivals who push until you push back. Owning your drive, saying what you want first, cools the people around you.",
    },
    jupiter: {
      blend:
        "A large, hopeful manner goes ahead of you. You enter expecting welcome and usually get it, laugh easily, promise generously and make others feel the day might go well. People remember your warmth and your stories. They also remember the overbooked calendar and the promise bigger than its delivery.",
      ease:
        "Goodwill finds you. A relaxed, tolerant way of meeting strangers makes them generous in return, and you have a knack for being in the room when an opening appears. Luck this steady breeds complacency, and you may assume things work out whether or not you prepare.",
      friction:
        "Too much is the recurring note. You overstate, overcommit or overdo, and present more certainty than you have, or you pair up with big personalities who preach and spend while you play audience. Scaling a promise down to what you can deliver makes your natural generosity believable.",
    },
    saturn: {
      blend:
        "Caution walks in first. A serious face, careful posture and slow warm-up make you seem older than your years when young, and oddly younger later. Others trust you with responsibility on sight. Underneath runs self-consciousness, a feeling of being graded each time you enter a room.",
      ease:
        "Steadiness reads on you, and it sits lightly. You look reliable, keep your word about small things, and older or senior people take you seriously early. You pace yourself well in unfamiliar situations. A little too much composure may keep others from seeing when you could use a hand.",
      friction:
        "Reserve gets mistaken for coldness. Shyness, a fear of looking foolish, or a habit of expecting rejection stiffens your approach, and you may choose partners who are older, critical or distant, as if earning approval were the point. Time is on your side: ease with people grows each decade.",
    },
    uranus: {
      blend:
        "Something about you says 'not like the others' on sight: an odd style, restless movements, a refusal to fit the room. You change your look and direction abruptly, and you wake people up. Independence is nonnegotiable. Consistency suffers, and friends learn not to assume next year's version of you.",
      ease:
        "A streak of originality comes across as fresh, not threatening. You are quick to try a new approach, comfortable with unusual people, and able to stay yourself in a crowd without making a show of it. Friends count on you to say what nobody else thought of.",
      friction:
        "Restlessness disrupts your dealings with people. You bolt when crowded, provoke to test a rule, or fall for people who are erratic, unavailable or far away, and then call yourself the stable one. The freedom you keep chasing and fleeing in others is yours to claim directly.",
    },
    neptune: {
      blend:
        "Your outline is soft. People project onto you, seeing the artist, the saint or the lost soul they hoped to find, and you absorb the mood of whoever stands near. A dreamy glamour and real compassion come through. So does vagueness: lateness, drifting, trouble saying where you stop.",
      ease:
        "A gentle, imaginative quality colors your first impression. You sense atmospheres, put shy people at ease, and carry a little music or poetry into ordinary dealings. Adapting costs you nothing, which is the catch: you may go along with a plan you never actually agreed to.",
      friction:
        "Who you seem to be and who is actually there blur. You may present a mask, play helpless, or fall for partners you idealize, rescue or cannot quite see. Disappointment follows the fog. Plain facts are your friend: what was said, what was done, what you want.",
    },
    pluto: {
      blend:
        "Intensity arrives with you. A penetrating look and a controlled, watchful manner tell people there is more under the surface, and they either confide everything or keep their distance. You remake yourself completely more than once in life. Trusting others enough to drop the armor is slow, deliberate work.",
      ease:
        "Quiet strength shows through, and nobody feels threatened by it. You read motives quickly, stay calm in a crisis, and have a talent for starting over when a chapter ends. Others sense they cannot easily fool you. Use that x-ray sparingly, since not every casual meeting needs to be seen through.",
      friction:
        "Power struggles shadow your close encounters. You may control how you are seen down to the detail, distrust first impressions, or draw partners who are jealous, magnetic and hard to leave. Each bout strips away a false front. Sharing control, in small tested doses, loosens the grip.",
    },
  },

  mc: {
    sun: {
      blend:
        "Being seen for what you do matters more than you may admit. You aim at a visible position, identify strongly with your work, and often end up as the name on the door. Recognition feeds you. Without it you wilt, and a setback at work feels like a verdict on your worth.",
      ease:
        "Suitable work finds you with less wandering than most people endure. Your sense of purpose and your public role back each other, and bosses and mentors generally give you room. Since the path opens readily, the test is ambition: choosing a goal that actually stretches you.",
      friction:
        "Feeling miscast in your job is a familiar discomfort. You may clash with a father or a boss over the direction of your life, or pour yourself into home while a career waits. Neither side gives way. The task is building a calling with room for the whole person.",
    },
    moon: {
      blend:
        "Your feelings go to work with you. The public sees your caring, changeable side, and you are drawn to roles that feed, house, soothe or speak for ordinary people. A mother's ambitions often echo in yours. Reputation rises and falls with your moods, and strangers' criticism lands like family disapproval.",
      ease:
        "Instinct serves your career. You sense what a public, a client or a team needs and respond before being asked, which makes you well liked in your field. Home life and working life feed one another fairly peacefully. Comfort may keep you in a familiar post past its season.",
      friction:
        "Home worries ride with you to the office, and office worries come back to the kitchen table. You may feel torn between a parent's wishes and your own direction, and your mood on a given morning decides too much. A dependable private base makes the public role bearable.",
    },
    mercury: {
      blend:
        "You are known for what you say, write or know. Your working life runs on words, figures, messages and quick thinking, and your name travels through talks, bylines or being the one who explains. Two careers at once would surprise nobody. Neither would a reputation for changing your mind.",
      ease:
        "Communication skills smooth your professional path. You interview well, write a clear memo, learn a new system quickly and translate between departments. People in authority find you easy to talk to. The temptation is remaining a clever generalist, never committing to a subject long enough to master it.",
      friction:
        "What you think and what your position permits you to say grate on each other. You may talk yourself into trouble with superiors, scatter effort across too many projects, or carry a family's opinions about suitable work in your head. Finishing one line of thought publicly settles the nerves.",
    },
    venus: {
      blend:
        "Likability is part of your public standing. You may work with beauty, art, hospitality, diplomacy or money, or simply be the pleasant face of whatever you do, and doors open because people enjoy you. Wanting professional approval is the weak point: you underprice, flatter, or avoid a needed confrontation.",
      ease:
        "Grace helps your career along. Colleagues like working with you, clients return, and you have taste that improves whatever you present. Advancement often comes through friendships and good manners. Because being agreeable pays so reliably, you may let it stand in for a harder-won professional conviction.",
      friction:
        "Love and ambition bargain with each other. You may soften your goals to keep the peace at home, mix romance with work unwisely, or feel that being admired and being taken seriously are different jobs. Deciding what you value enough to be known for ends most of the back and forth.",
    },
    mars: {
      blend:
        "Ambition is out in the open. You compete for position, work hardest when there is something to win, and are known as the one who gets things moving. Independent or physically demanding roles suit you. Bosses meet your temper early, and you do better running the project than taking daily orders.",
      ease:
        "Effort lands where it counts in your career. You enjoy a deadline and act decisively when an opening appears, so progress comes in confident bursts. Superiors respect your initiative. Having never had to fight very hard for a foothold, you may underestimate the stamina a long campaign needs.",
      friction:
        "Your will runs into authority. Arguments with bosses, a father figure or the rules of a profession flare up, or anger at home leaks into work and back again. You push hard, sometimes in the wrong direction. Aimed at a goal you chose yourself, the same heat builds a career.",
    },
    jupiter: {
      blend:
        "Opportunity gathers around your public life. You think big about what you might become, attract sponsors and good press, and are often promoted on promise. Teaching, law, publishing, travel or anything with wide reach fits. The hazard is reputation outrunning substance, a title that arrived before the craft did.",
      ease:
        "Doors open for you professionally with little forcing. Mentors appear, your timing with applications is fortunate, and you keep faith in your prospects through dry spells. People assume you are capable and treat you so. Relying on that assumption, you might skip the dull preparation that keeps a success.",
      friction:
        "Aspirations exceed the available hours. You promise your profession more than you can deliver, expand too fast, or feel a restless certainty that the real calling is elsewhere, perhaps against a family's more modest expectations. Enthusiasm is not the problem. Follow-through, on one large aim, is the missing piece.",
    },
    saturn: {
      blend:
        "Career is serious business for you, and slow. You feel the weight of expectation early, often a parent's, and climb by endurance, earning authority that arrives late and lasts. Responsibility finds you in every job. Public failure is your great dread, which makes you careful, thorough, and sometimes joyless about success.",
      ease:
        "Apprenticeship suits you. You respect the structure of a field, put in the unglamorous years, and build a record that speaks for itself. Older figures back you. Your patience is real, though it sometimes shades into waiting for a permission slip nobody is going to issue.",
      friction:
        "A vocation ripens late. Early on you meet blocking bosses, a parent's fixed idea of success, or your own fear of not measuring up, and duty at home and duty at work claim the same hours. What you build under that pressure, step by tested step, tends to hold.",
    },
    uranus: {
      blend:
        "Your public path refuses the usual shape. Sudden changes of career, unconventional work, technology, reform, or simply being the odd one in your profession mark you out. You need autonomy more than a title. Employers find you brilliant and hard to manage, and your work history reads like several different people.",
      ease:
        "Originality helps your reputation. You are quick to adopt new methods, comfortable in fields that did not exist a decade ago, and known for a fresh angle. Change at work excites you. Since reinvention costs you little, staying long enough to see an innovation through takes a conscious decision.",
      friction:
        "Rebellion keeps upsetting your professional life. You quit abruptly, bristle at supervision, or have a home situation that changes overnight and pulls the career with it. Authority feels like a cage. The break you keep making with bosses works better as a break with stale ways of working.",
    },
    neptune: {
      blend:
        "Your calling is hard to pin down. Art, healing, film, music, faith or service pull at you, anything where an image or an ideal matters more than a job description, and the public sees in you what it wishes. Glamour and confusion both come easily. A clear goal does not.",
      ease:
        "Imagination enriches your work. You have a feel for what moves an audience, bring compassion into a profession, and trust a quiet sense of vocation even when it pays little at first. People credit you with good intentions. Drifting is the danger, waiting for inspiration to supply a plan.",
      friction:
        "Fog surrounds your direction. You may idealize a career and feel let down by its reality, sacrifice ambitions for a family member, be misrepresented in public, or simply not know what you are aiming at. Small concrete commitments, kept one after another, give the dream a place to land.",
    },
    pluto: {
      blend:
        "You want real influence, not just a position. Your career goes through endings and fresh starts, you gravitate to work that deals with power, crisis, secrets or deep change, and people sense your determination from far off. You leave a mark. Controlling your public image becomes a preoccupation worth watching.",
      ease:
        "Staying power backs your ambitions. You handle pressure, investigate thoroughly, and rebuild after a professional setback with more authority than before. Others hand you the difficult assignments. Your skill with leverage is considerable, so being honest about why you want a thing keeps it clean.",
      friction:
        "Struggles over control mark your working life. You meet domineering superiors, institutional politics, or a family legacy that dictates what you must become, and you answer with stubborn will. Upheavals at home and at work arrive together. Each one clears away an ambition that was never truly yours.",
    },
  },

  node: {
    sun: {
      blend:
        "Becoming fully yourself is the direction your life points. Stepping forward, taking authorship and letting yourself be seen feel unpracticed, even presumptuous, when you are young. Each time you choose your own purpose over the comfortable background, something clicks. Hiding in a group is the old habit that loses its appeal.",
      ease:
        "Knowing who you are supports where you are headed. Confidence is available when a new chapter opens, and father figures or leaders often give you a useful push. Growth rarely requires betraying your nature. You could afford to lean in further than you usually do.",
      friction:
        "Pride and personal habit stand across your path of growth. Either you rest on an identity that once worked, the star, the one in charge, or you never quite claim a center of your own. A crossroads keeps returning. What moves you on is using your will for something beyond applause.",
    },
    moon: {
      blend:
        "Growth for you runs through feeling. Learning to need people, to make a home, to be cared for and to care in return is the unfamiliar territory, and family or the wider public often draws you along. Old self-sufficiency has to soften. Emotional honesty is the muscle to build.",
      ease:
        "Instinct is a reliable guide to your development. You feel when a situation is right for you, family ties help more than they hinder, and your habits bend to new circumstances. Comfort and progress are not enemies in your life. Trusting your gut a little sooner saves time.",
      friction:
        "Old emotional reflexes hold you in place. Retreating to the familiar, to mother, to a mood, to the sofa, feels safe and keeps the next chapter waiting, or else a real base never gets built and nothing quite settles. Comfort is the anchor. Lift it on purpose, gently.",
    },
    mercury: {
      blend:
        "Your direction lies in learning to think and speak for yourself. Asking the basic question, gathering facts, writing it down, and talking with neighbors, siblings and strangers all move you forward. Staying quiet, or borrowing someone else's opinion, is the old shelter. Curiosity, not certainty, opens the next door.",
      ease:
        "A flexible mind helps you grow. You pick up the skills a new stage requires, find the right words in the right meeting, and hear useful advice when it is offered. Conversations change your course for the better. Write down what you learn, since it compounds.",
      friction:
        "Mental habits snag your progress. You argue yourself out of the leap, lean on cleverness and chatter where commitment is wanted, or miss the plain facts you should have checked. Opinions formed long ago do the steering. Listening as carefully as you talk is the overdue correction.",
    },
    venus: {
      blend:
        "Learning to love and be loved, to enjoy, to make peace and to value yourself is where growth lies. Pleasure and partnership feel undeserved or frivolous early on. Yet each real act of affection, each thing made beautiful, moves you toward the life that fits. Receiving is the unpracticed half.",
      ease:
        "Relationships carry you in a good direction. Friends, lovers and allies turn up at the turning points, your tastes lead you toward the right company, and kindness comes back to you. Take none of it for granted. A talent for attracting help works best alongside your own effort.",
      friction:
        "A pleasant arrangement holds you past its usefulness. You smooth things over instead of choosing, lean on charm, or repeat an old pattern in love that you could recite by heart. The fork in the road concerns values. Decide what is worth some discomfort.",
    },
    mars: {
      blend:
        "Your path forward demands nerve. Acting on your own desire, competing, saying no and starting before you feel ready are the unpracticed skills, and they feel selfish to someone raised on accommodation. Each bold act shows you more than a year of waiting. Anger, used cleanly, becomes a compass.",
      ease:
        "Initiative serves your growth. When a chance to develop appears you move on it, and effort spent usually lands in the right place. You recover quickly from a wrong turn. Channel the surplus into one sustained push and you cover remarkable ground.",
      friction:
        "Impulse and old battles pull you off course. You fight when the moment wanted patience, fall back on going it alone because cooperation feels slow, or pass over the moment that called for standing up for yourself. Choosing your contests by what they build changes everything.",
    },
    jupiter: {
      blend:
        "Faith is your direction. Growth comes by reaching for the bigger picture: study, travel, teaching, a philosophy you have tested yourself, a generous guess about what is possible. Caution and small horizons are the familiar ground you leave. Luck tends to appear when you say yes to the larger map.",
      ease:
        "Good fortune attends your development. Teachers, sponsors and timely openings arrive near the moments you are ready to change, and optimism carries you across gaps. You grow by enjoying yourself. Gratitude keeps this from turning into the belief that you were simply owed it.",
      friction:
        "Overconfidence or inherited belief complicates your way forward. You may preach what you once learned and stop learning, chase every horizon and never land, or skip the step of questioning a creed. Plenty is offered and little is digested. Pick one teaching and live it in detail.",
    },
    saturn: {
      blend:
        "Maturity itself is your assignment. You grow by accepting responsibility, building slowly, keeping commitments and becoming an authority you would trust, and none of it comes naturally at first. It feels like a burden others escaped. Later it feels like a spine. Shortcuts and dependence belong to the past.",
      ease:
        "Patience steadies your growth. You accept that worthwhile change takes years, older mentors give sound counsel, and your sense of duty generally points the right way. Structure helps you. A regular practice, kept quietly, carries you further than any burst of inspiration.",
      friction:
        "Fear, duty or an old rigid role blocks the next step. You cling to rules that once kept you safe, shoulder burdens that are not yours, or skip the hard foundation work and wonder why things wobble. The delays usually point at what is missing. Do the required thing, then move.",
    },
    uranus: {
      blend:
        "Your growth lies in breaking from the script. Experimenting, joining unlikely groups, trusting a sudden insight and living by your own lights all pull you forward, and they feel risky to the part of you that wants applause or safety. Turning points come as jolts. Say yes to the strange offer.",
      ease:
        "Change tends to arrive on schedule in your life. Unusual friends, new ideas and fortunate disruptions nudge you where you needed to go, and you adapt with little grief. Freedom and progress coincide. Keep some room in your plans for the invitation you could not have predicted.",
      friction:
        "Restless rebellion scrambles your direction. You overturn things just as they begin to work, keep the detached stance of the outsider, or dodge the awkward business of truly belonging somewhere. Shocks reroute you more than choices do. Decide what you are for, not only what you refuse.",
    },
    neptune: {
      blend:
        "Surrender is the unfamiliar skill your life steers toward. Compassion, imagination, prayer or art, trust in what cannot be measured: these pull you forward and unsettle your wish for a tidy system. You grow by releasing the need to fix and sort everything.",
      ease:
        "Intuition quietly assists your path. Dreams, music and unplanned kindnesses often show you the next step, and you forgive your own detours. Meaning arrives unforced. Give the inner prompting a practical outlet, a daily hour or a finished piece, so it does not evaporate.",
      friction:
        "Escape blurs your direction. An old habit of drifting, rescuing, or waiting to be rescued draws you backward, or a beautiful illusion substitutes for the step you keep avoiding. Disappointment is often the signpost. Where the fantasy failed, the real work of growing usually begins.",
    },
    pluto: {
      blend:
        "Your path runs through what most people avoid: power, loss, desire, the truth under a polite surface. You grow by letting whole chapters end and by wielding influence honestly. It is not a light road, and it remakes you. Clinging to comfort and possessions is the habit to shed.",
      ease:
        "A capacity for renewal backs your development. When something must end you let it, and crises usually leave you better placed than before. You find allies with real clout. Depth finds you unasked, so remember that lighter days count as progress too.",
      friction:
        "Control stands between you and growth. You grip an old source of power, replay a consuming obsession, or resist the purge that would free you, and life answers with pressure until something gives. Whatever you refuse to release is the knot. Let the grip open by degrees.",
    },
  },

  chiron: {
    sun: {
      blend:
        "Somewhere early, being yourself did not feel welcome, and a father or other authority is often in the story. You doubt your right to take center stage and overwork to prove a worth nobody questioned. From that sore place grows a rare talent for helping other people believe in themselves.",
      ease:
        "Old hurts and your sense of self have made a working peace. You speak about your difficulties without drama, and people find your confidence trustworthy because it has clearly been tested. Mentoring comes naturally. You do not need to be flawless to lead, and you know it.",
      friction:
        "Self-doubt keeps picking a fight with your pride. A slight to your competence stings for days, you overcompensate with bravado or shrink from visibility, and praise never quite lands. The tension eases once you stop treating the sore spot as a secret and let it inform how you lead.",
    },
    moon: {
      blend:
        "The tender spot is in feeling itself: comfort that was unreliable, a mother who was hurt or hurting, needs that seemed like too much. You became an expert reader of other people's distress. Caring for everyone comes easily. Letting yourself be cared for is the unfinished part.",
      ease:
        "People may fall apart safely in your kitchen. You comfort without drowning, remember what once helped you, and treat old pain, yours or theirs, as an ordinary part of the household. Your own moods rarely frighten you. Offer yourself the patience you extend so freely.",
      friction:
        "Needing comfort and expecting to be hurt arrive together. You bristle when someone gets close, or mother everyone to avoid being the vulnerable one, and small rejections reopen something old. Family patterns press on it. Soothing yourself in simple, physical, daily ways slowly changes the reflex.",
    },
    mercury: {
      blend:
        "A sore point lives in your mind or your speech. Perhaps you were called slow, talked over, mocked for an accent, or schooled in a way that did not fit how you learn. You weigh words carefully as a result, and you explain hard things with unusual kindness.",
      ease:
        "You have a way of putting painful things into words. Listening well, naming what others cannot, teaching, counseling or writing about difficulty all come readily. Your own old embarrassments have become material. People leave a conversation with you feeling understood, and somewhat clearer.",
      friction:
        "Doubts about your intelligence nag at you. You over-prepare, go blank under pressure, hear criticism where a question was meant, or use a sharp tongue to wound first. School or sibling memories feed it. Saying 'I do not know yet' without shame is the turning point.",
    },
    venus: {
      blend:
        "Love is where it hurts. Rejection, comparison or feeling plain left a mark early, and you may doubt that anyone could want you as you are. You know the ache of longing from the inside. That knowledge makes you a tender, clear-eyed friend to anyone whose heart is bruised.",
      ease:
        "Affection, coming from you, has a healing quality. You make people feel attractive and worth keeping, forgive readily, and have turned old heartbreak into taste, tact and kindness. Relationships often mend you a little. Let yourself receive as gracefully as you give.",
      friction:
        "You reach for closeness while bracing for rejection. So you choose people who cannot quite choose you back, give too much to earn your place, or feel unlovely on days the mirror disagrees. Old romances ache longest. Your worth was never the thing in question.",
    },
    mars: {
      blend:
        "The wound is to your will. Somewhere your anger, your body or your right to go after what you wanted was shamed or overpowered, and asserting yourself still brings a flinch. You know what defeat feels like. Coaching others toward their courage is second nature, and gradually strengthens your own.",
      ease:
        "You fight for people who cannot fight for themselves. Having known weakness, you push through difficulty and admit that it hurts, and you use physical effort to work old pain out. Your courage has a gentle quality. Others feel safe near your force.",
      friction:
        "Rage and hurt set each other off. You lash out when you feel weak, or swallow fury until it turns on you, and competition stirs an old fear of losing or of winning. Any hint of being overpowered is intolerable. Learning to act while still afraid changes the pattern.",
    },
    jupiter: {
      blend:
        "Meaning is where you ache. Perhaps a faith failed you, a teacher let you down, life promised more than it gave, or you feel foreign wherever you go. You keep looking for a philosophy large enough to include suffering. Finding it, you become a generous guide for other seekers.",
      ease:
        "Hope survives your hard experiences. You find the larger meaning in a setback, cheer people without lying to them, and have a teacher's touch with those who are struggling. Luck often comes disguised as a wound mended. Your optimism has earned its keep.",
      friction:
        "Big hopes and bitter disillusion take turns in you. You preach a cure you have not taken, promise too easily, or feel your troubles are larger than anyone's. Faith keeps getting tested where it is sorest. A modest, proven belief serves better than a sweeping one.",
    },
    saturn: {
      blend:
        "Authority, duty and the fear of failing are fused with an old hurt. A stern or absent parent, early responsibility, or the sense of never being enough left a mark, and you set bars nobody could clear. What grows from it, given time, is a patient elder who knows precisely how hard it is.",
      ease:
        "Endurance has made something useful of your difficulties. You carry burdens with dignity, set kind limits, and offer the struggling a steady, unsentimental sort of help. Experience gives your advice weight. You accept that some things mend slowly, and work with the schedule.",
      friction:
        "Harsh self-judgment leans on the sore spot. Blocked, unqualified, late: the verdicts come quickly, authority looks punishing, and you build walls that keep out help along with harm. Rules become a defense. Each small thing you finish anyway is evidence against the inner critic.",
    },
    uranus: {
      blend:
        "Being different is the wound and the gift. You felt like an outsider early, too strange or too sudden for your surroundings, and you still expect to be dropped by the group. That experience makes you a natural ally of misfits and a pioneer of unconventional ways to mend.",
      ease:
        "Oddness has turned out to be medicine. You experiment with fresh approaches to old problems, feel comfortable among outsiders, and help people accept the strange parts of themselves. Sudden insight often arrives where it used to hurt. Freedom, for you, has a healing use.",
      friction:
        "The urge to break free keeps jarring an old injury. You feel alienated, rebel against help, or change everything abruptly to outrun a discomfort that travels with you. People born across several decades share this. Belonging without surrendering your oddness is the experiment worth running.",
    },
    neptune: {
      blend:
        "Your sensitivity has few walls. You feel the world's sorrow as if it were personal, long for an ideal love or a lost paradise, and may drift when it all gets too much. That same porousness gives you a healer's or an artist's touch with pain nobody else notices.",
      ease:
        "Compassion flows through your sore places and does not flood them. You sense what hurts in others, find solace in music, water, prayer or quiet, and forgive, keeping no score. Imagination mends you. Keep one foot on the ground and the gift stays usable.",
      friction:
        "Numbing out is the reflex when feelings rise. You play the martyr or the rescuer, feel vaguely guilty for existing, and meet disillusion in the same tender place again and again. Clear boundaries seem unkind to you. They are, in fact, what lets your empathy last.",
    },
    pluto: {
      blend:
        "Something in you was hurt at the root, perhaps through loss, betrayal or an encounter with power far beyond your size. You do not take suffering lightly and you do not look away from it. Having gone down into the dark and returned, you are able to accompany others there.",
      ease:
        "Turning damage into strength is a talent of yours. Crises bring out your depth, you face hard truths about yourself and stay standing, and people in real trouble sense you can bear to hear it. Renewal follows your losses. Use that power to free, never to bind.",
      friction:
        "Guarding the wound has become a contest of control. You test people's loyalty, return compulsively to a grievance, and each power struggle presses the same bruise. Letting a thing be finished feels like defeat. It is closer to release, though it takes real nerve.",
    },
  },

  lilith: {
    sun: {
      blend:
        "Your identity includes a part that others tried to tame. Pride, will and a refusal to play second are raw in you. Somebody probably called you too much once, or shamed you for wanting the spotlight. Reclaimed, this becomes an unapologetic self. Disowned, it leaks out as defiance toward every authority.",
      ease:
        "An unforced, slightly dangerous charm comes with you. Instinct and appetite are resources to you, not threats to who you are, and being told to behave has little effect. Shame slides off. Use that freedom to make room for others who were not so lucky.",
      friction:
        "What you were told not to be keeps attracting you. You sabotage a role just as it becomes respectable, or meet people who shame your confidence, and fathers and bosses catch the heat. Pride and the banished self wrestle. Admitting the desire you were taught to hide ends the standoff.",
    },
    moon: {
      blend:
        "Need and rage share a root in you. Something about mothering, the body or raw emotional hunger was treated as shameful, and your feelings run fierce and unedited as a result. You refuse to be the nice one on command. Tending that wild feeling, without apology, is how it settles.",
      ease:
        "You know what your body wants and say so plainly. The messier emotions, in yourself and other people, do not alarm you, and women who refuse to behave usually like you. Your home has room for the unvarnished. Not everyone is ready for that much candor.",
      friction:
        "Closeness draws you in, then you bolt. Being needed stirs resentment, or you feel shame over appetites that are perfectly human, and tension with a mother often sits underneath. Moods turn stormy fast. Neither the good child nor the outlaw is the whole of you.",
    },
    mercury: {
      blend:
        "You say the unsayable. Your mind goes straight to the taboo, the thing everyone knows and nobody mentions, and a sharp tongue probably got you punished, or silenced, early. Words are your wild territory. Used with care they cut through pretense. Used in anger they simply cut.",
      ease:
        "A frank mind serves you well. You speak about sex, anger, power and other forbidden subjects without flinching, and people find that a relief. Dark humor comes easily. Others tell you what they have told no one, so guard those confidences as carefully as your own.",
      friction:
        "Out it comes, the thing that should have waited. Or you censor yourself until the words emerge twisted, and arguments turn on who is allowed to say what. Being misquoted infuriates you. Writing first, speaking second, gives the raw thought a fair shape.",
    },
    venus: {
      blend:
        "Desire in you refuses to be made polite. Your style of loving and attracting has a raw, magnetic edge, and wanting too much, or simply being wanted, may have brought you shame you did not earn. You are not a decoration. Pleasure on your own terms, freely chosen, is the reclaimed ground.",
      ease:
        "Being attractive costs you none of your independence. You set your own terms in love, enjoy your body as it is, and help friends unlearn shame about theirs. Charm with teeth is the effect. Kindness keeps it from becoming a game you play on people.",
      friction:
        "Love's rules chafe. You fall for the forbidden or the lopsided attraction, feel torn between being pleasing and being free, or get cast as the temptress or the rival. Jealousy comes up. Relationships improve once you stop bargaining away your wildness for approval.",
    },
    mars: {
      blend:
        "Temper and desire run close to the surface and take no orders. Your drive has a feral quality, sexual and combative, and it has probably frightened people who preferred you tame. You do not submit. Directed, this is formidable courage. Undirected, it burns down things you wanted to keep.",
      ease:
        "Nobody mistakes you for a pushover. You act on desire and skip the apology, defend your territory cleanly, and carry a physical confidence that does not wait for permission. That fierce streak is well spent on someone else's behalf now and then.",
      friction:
        "Rage at being controlled keeps igniting. You fight dirty when cornered, attract contests of dominance, or turn desire into a battleground, and old humiliations fuel it. Being told what to do is unbearable. Finding where the fury began lets you choose the battle instead of being chosen by it.",
    },
    jupiter: {
      blend:
        "Your refusal has a philosophy. You question the moral codes you were handed, especially around sex, freedom and who gets to judge, and you may have been cast out of a faith or a school of thought. Excess tempts you. A belief that makes room for the body is your creed.",
      ease:
        "Taboo subjects are a country you travel with curiosity and good humor. You teach without moralizing, give people permission by example, and find that your bolder choices usually turn out well. Stay honest about where liberty shades into mere indulgence.",
      friction:
        "Appetite and principle quarrel. You overdo what was forbidden, rail at hypocrites while preaching yourself, or feel judged by teachers and institutions. Moderation feels like surrender. A code you wrote yourself, and keep, serves you better than either obedience or revolt.",
    },
    saturn: {
      blend:
        "Rules sat hard on your instincts early. Shame and fear of punishment bound up the wild part of you, and you may police yourself more harshly than anyone else ever did. It waits behind a wall. Giving it a disciplined outlet makes you remarkably self-possessed.",
      ease:
        "You break rules only on purpose. Desire is something you hold, not something that runs you, and you carry your darker knowledge with dignity. Age improves you. People trust your boundaries because they are clearly chosen, not imposed, and they sense the heat behind the calm.",
      friction:
        "Somebody always seems to be playing warden. You feel judged, denied or punished for natural wants, and alternate between rigid control and sudden defiance. Guilt is heavy. Examine whose rule it actually was before you obey it or break it.",
    },
    uranus: {
      blend:
        "Rebellion in you is instinctive and electric. You break taboos to feel free, live outside the expected roles of your sex or your class, and may have been cast as the scandal of the family. Shock is a tool you reach for. Liberation that includes other people outlasts the thrill.",
      ease:
        "Unconventional choices about love, body and way of life cause you little inner conflict. You find your people at the margins, and change excites more than it frightens. Nobody owns you, and nobody is asked to. Your example quietly frees those around you.",
      friction:
        "Defiance sparks without warning. You blow up arrangements that felt confining, court exile, or swing between cool detachment and raw outburst, and others never know which version is coming. Freedom is the cry. Tell being unbound apart from merely being unreachable.",
    },
    neptune: {
      blend:
        "Longing and the forbidden melt together in you. Your fantasies are potent, your sense of the sacred includes the body, and you may be idealized as a muse or blamed as a seducer with little cause. Shame arrives as fog. Art, dance or devotion give the wild thing a form.",
      ease:
        "Raw feeling turns to image or song in your hands. You sense the unspoken desires in a room and treat what others call sinful with compassion. A quiet enchantment surrounds you. Keep your eyes open, since glamour hides motives, yours included.",
      friction:
        "Obsession is the trap. You lose yourself in a charged attraction, play victim or redeemer in it, or feel a shame you cannot trace to any act. Others project freely onto you. Naming what you actually want, in plain words, breaks the spell.",
    },
    pluto: {
      blend:
        "Power and taboo meet at full strength. You carry an intensity around sex, control and survival that others feel at once, and an early brush with coercion or shaming may have left you determined never to be owned. Nothing in you is casual. Used consciously, this is profound, uncompromising self-possession.",
      ease:
        "Dark corners of desire and power do not frighten you. You enter them and come back whole, recover from betrayal with your instincts intact, and recognize manipulation quickly. People sense you cannot be shamed. Hold that strength lightly around the less armored.",
      friction:
        "A struggle over who controls whom runs through your most charged ties. Obsession, jealousy and revenge fantasies flare, you test a lover's limits or have yours tested, and old betrayals echo. All-or-nothing is the temptation. Power you keep over yourself matters more than any you win over another.",
    },
  },
};

/** Two points in aspect to each other. */
export const POINT_PAIRS: Record<
  | "asc-node"
  | "asc-chiron"
  | "asc-lilith"
  | "mc-node"
  | "mc-chiron"
  | "mc-lilith"
  | "node-chiron"
  | "node-lilith"
  | "chiron-lilith",
  Trio
> = {
  "asc-node": {
    blend:
      "Your manner itself points where you are growing. Simply showing up in your own body and style moves you along, and self-reliance is the direction. Leaning on a partner's lead is the habit to leave behind.",
    ease:
      "The way you walk into a room helps your development. It opens the right doors, your natural style suits the direction you are growing in, and new acquaintances often turn out to matter. Accept the introductions.",
    friction:
      "The familiar way you handle yourself works against your direction of growth. Often the old reflex is doing everything alone, when the growing edge lies in real partnership, or a choice between home and career keeps interrupting. Let someone else go first sometimes.",
  },
  "asc-chiron": {
    blend:
      "A sensitivity shows in your bearing. Something about your body, looks or early reception in the world left you self-conscious, and people sense both the hurt and the gentleness. Strangers bring you their troubles. Inhabiting yourself fully, visibly, is what mends it.",
    ease:
      "Hard-won tact softens your manner. You put the awkward and the injured at ease, and carry your own history neither hidden nor on display. People relax around you quickly and could not say why.",
    friction:
      "Meeting people stirs something tender. You may armor up, expect to be judged on sight, or find yourself with companions who are wounded themselves, or who press on your sore places. Letting yourself be seen imperfect, by one trusted person, starts the mending.",
  },
  "asc-lilith": {
    blend:
      "The untamed is written on your face. Something raw, magnetic and unbiddable in your presence attracts some people and unnerves others, and judgment often arrived before you had spoken a word. Demure is not available. Own the effect.",
    ease:
      "A touch of wildness comes through in your manner and serves you. You seem unbossed, comfortable in your skin and hard to shame, which draws people who are tired of pretending. Directness about desire costs you little.",
    friction:
      "Your instinctive side and your public manner disagree. You hide the raw part and it shows anyway, or you meet it in partners who are provocative, defiant or hard to hold. Stop apologizing for what was never shameful.",
  },
  "mc-node": {
    blend:
      "Vocation and direction coincide. You grow by stepping into public responsibility, by having a calling the world can see, and it feels exposed after the shelter of family. Reputation is the frontier. Staying small at home is the outworn comfort.",
    ease:
      "Work brings the people and the tests you need. Your ambitions run roughly in the direction life is nudging you, so career moves made for good reasons pay twice. Notice which colleagues keep widening your world.",
    friction:
      "Chasing status is often the well-worn groove, while growth lies in roots, family and inner life. Or the career leaves out something you still owe to yourself or a partner. Ask what the title is for.",
  },
  "mc-chiron": {
    blend:
      "In public view stands a sore spot. Doubts about your competence, a painful history with authority, or a parent's unhealed ambition shadow your career, and yet people see a mentor in you. Your vocation often grows directly out of what hurt.",
    ease:
      "Hard experience lends weight to your work. You bring understanding to your profession, guide juniors kindly, and have made a useful peace with early struggles. Part of your reputation is being someone safe to come to.",
    friction:
      "Professional life presses on an old bruise. You feel like an impostor, clash with bosses who echo a critical parent, or carry family pain that undercuts your confidence in public. A career built around the wound, not on top of it, holds.",
  },
  "mc-lilith": {
    blend:
      "What you refuse to tame becomes part of your reputation. You may be known as the provocateur, the one who would not behave, or work openly with taboo subjects. Institutions are wary of you. A calling that needs your edge is worth holding out for.",
    ease:
      "An independent, unvarnished streak helps your public role. You bring frankness into your profession and keep your standing, and people respect that you cannot be bought cheaply. Ambition and instinct are on speaking terms.",
    friction:
      "Respectable roles chafe. You attract gossip, or keep a raw private life far from the office, where it festers, and a domineering parent may figure in the story. Success that requires disowning yourself is priced too high.",
  },
  "node-chiron": {
    blend:
      "The way forward goes straight through the sore place. What hurts most is bound up with what you are here to develop, so avoiding it stalls everything. Each time you tend the wound honestly, your direction gets clearer.",
    ease:
      "Little of what you suffered is wasted. Skills drawn from pain turn up as exactly what a new chapter requires, and mentors who have been through it appear at useful moments. Your scars double as credentials.",
    friction:
      "A familiar hurt keeps you circling. Either you identify with the wound, as an old habit, or you step around it and find it waiting at each turning point. Sympathy for yourself is fine. Staying there is the detour.",
  },
  "node-lilith": {
    blend:
      "Growing means reclaiming what was banished. The instinctive, defiant, shamed part of you lies directly ahead, and becoming whole requires walking toward it. Good behavior is the comfortable past. Expect some disapproval, and count it as progress.",
    ease:
      "Trust the part of you that refuses to be managed. Instinct often knows the next step before reason does, and breaking a small taboo now and then opens the right door. Your wild side and your development cooperate.",
    friction:
      "Saying no to everything keeps you where you were. Old defiance, or old shame about it, is a familiar rut that crosses your direction of growth. Something specific is waiting to be said yes to. Find it.",
  },
  "chiron-lilith": {
    blend:
      "Shame and hurt occupy the same ground. Where you were wounded is also where you were told your instincts were wrong, especially around body and desire. Fierce and tender together, you mend by reclaiming the banished part.",
    ease:
      "Your wildness and your wound understand each other. Instinct helps you mend, and what you have suffered keeps your fierce side compassionate. You are unshockable company for people carrying bodily shame. Dark humor helps.",
    friction:
      "You rage to cover hurt, or collapse into hurt to avoid your own anger, and rejection strikes both places at once. Tenderness feels like submission. Being soft and unowned at the same time is possible, and worth the practice.",
  },
};

/** The six angles read in the chart. `plain` fits "Your Sun ___ your Pluto". */
export const ASPECT_KINDS: Record<
  "conjunction" | "sextile" | "square" | "trine" | "opposition" | "quincunx",
  { name: string; angle: string; plain: string; about: string; feels: string }
> = {
  conjunction: {
    name: "Conjunction",
    angle: "0°",
    plain: "acts as one with",
    about:
      "Two planets stand in the same part of the sky, usually in the same sign, so they share one style and one set of concerns. Astrologers treat them as a single blended force: neither acts without the other. Whether that is comfortable depends on how well the two natures agree.",
    feels:
      "From inside it hardly registers as two things. The pair is so merged that you assume everyone works this way, and it takes an outside observer to point out the blend.",
  },
  sextile: {
    name: "Sextile",
    angle: "60°",
    plain: "works in easy partnership with",
    about:
      "Planets sixty degrees apart sit two signs from each other, in elements that get along: fire with air, earth with water. They differ enough to have something to trade and agree enough to trade it. Tradition calls this a mild helper, an opening that pays off if you take it.",
    feels:
      "A knack you notice only when you use it. Nothing forces the issue. Reach for it deliberately and things click into place, ignore it and the chance drifts quietly past.",
  },
  square: {
    name: "Square",
    angle: "90°",
    plain: "is at odds with",
    about:
      "A quarter of the circle apart, the two planets occupy signs of the same mode (both cardinal, both fixed or both mutable) but clashing elements. They move in the same manner toward different ends. Astrologers read this as friction that demands action, the classic source of both drive and stress.",
    feels:
      "An itch, a pressure that does not let you rest. One part of you keeps bumping into another, and the discomfort pushes you to do something about it, usually something useful.",
  },
  trine: {
    name: "Trine",
    angle: "120°",
    plain: "flows naturally and easily with",
    about:
      "At one hundred twenty degrees, a third of the circle, planets fall in signs of the same element: both fire, both earth, both air or both water. They speak one language without translation. The tradition counts this the most fortunate angle, a talent present from the start and sometimes left idle for that reason.",
    feels:
      "Nothing in particular, which is the point. Things in this area simply work, so you rarely notice the gift, seldom get credit for it, and may never bother to develop it.",
  },
  opposition: {
    name: "Opposition",
    angle: "180°",
    plain: "is in a tug-of-war with",
    about:
      "Half the circle apart, the planets face each other from opposite signs. Opposite signs share a mode and have compatible elements, so they are natural partners that see everything from reversed positions. Astrologers read a seesaw: awareness through contrast, often lived out with other people until both ends are owned.",
    feels:
      "Being pulled two ways, or meeting the same kind of person again and again. First one side wins, then the other, until you learn to hold both ends at once.",
  },
  quincunx: {
    name: "Quincunx",
    angle: "150°",
    plain: "has to keep adjusting to",
    about:
      "One hundred fifty degrees separates the planets, placing them in signs that share neither element nor mode. Ancient astrologers said such signs cannot see each other. Modern readers treat the angle as a blind spot between two parts of life, one that calls for repeated small adjustments instead of a single resolution.",
    feels:
      "Two rooms with no door between them. You attend to one and neglect the other, sense vaguely that something is off, and keep making small corrections that never quite finish.",
  },
};

/** How tight the angle is. */
export const ORB_WORDS: { exact: string; close: string; moderate: string; wide: string } = {
  exact:
    "Less than one degree from exact, this is among the loudest things in your chart, a theme you meet almost daily.",
  close:
    "Within one to three degrees of exact, this is a strong, dependable feature of your character that people who know you would recognize.",
  moderate:
    "Three to six degrees apart, the connection is real but not insistent, showing clearly at some times and fading at others.",
  wide:
    "More than six degrees from exact, this is a background note, a faint coloring that other parts of the chart easily outweigh.",
};

/** Fixed stars a planet may stand with. */
export const STARS: Record<string, { name: string; about: string }> = {
  regulus: {
    name: "Regulus",
    about:
      "The Heart of the Lion was one of Persia's four royal stars, the Watcher of the North, and kings were said to be born under it. A planet of yours beside Regulus carries ambition and a taste for command. The old warning travels with the gift: success holds while you refuse revenge.",
  },
  spica: {
    name: "Spica",
    about:
      "Spica is the ear of wheat in the Virgin's hand, and nearly every tradition calls it fortunate. Ptolemy likened it to Venus with a touch of Mars. Whatever you have here shows a natural brilliance, a gift handed over ready-made. Its only hazard is assuming that talent excuses practice.",
  },
  aldebaran: {
    name: "Aldebaran",
    about:
      "Persia's Watcher of the East, the red Eye of the Bull, follows the Pleiades across the sky. Ptolemy gave it the nature of Mars. With a planet here, courage, eloquence and the will to succeed run strong in you. Bernadette Brady names the test plainly: integrity, since honors won by cutting corners do not last.",
  },
  antares: {
    name: "Antares",
    about:
      "Antares, 'rival of Mars', is the red heart of the Scorpion, the royal star that guarded Persia's western sky. Writers from Ptolemy to Vivian Robson call it warlike and headstrong. Any planet standing with it gains fierce focus and a willingness to go to extremes. The skill is knowing when the battle is over.",
  },
  fomalhaut: {
    name: "Fomalhaut",
    about:
      "The lonely bright star in the mouth of the Southern Fish kept the southern watch among Persia's royal stars. Its tradition is one of magic, fame and high ideals. When your chart puts a planet here, expect a dreamer's charisma and a longing for something pure. The dream holds only while its ideals stay noble.",
  },
  algol: {
    name: "Algol",
    about:
      "Algol, the winking 'demon star', marks the severed head of Medusa, and older authors feared it above all others. Read today, it speaks of raw, fierce power that refuses to be silenced, often a woman's. Your planet at this spot runs hot with passion. Aimed well, the intensity protects instead of consuming.",
  },
  sirius: {
    name: "Sirius",
    about:
      "Brightest of all stars, Sirius rose before the Sun to announce the Nile flood, and Egypt set its calendar by it. The Dog Star both scorches and blesses. Something of yours placed here burns for more than ordinary life, and small efforts swell into large results. Brilliance needs pacing, or it exhausts.",
  },
  alcyone: {
    name: "Alcyone (the Pleiades)",
    about:
      "Alcyone leads the Pleiades, the Seven Sisters whose rising told Greek farmers and sailors the season. Legends worldwide call them weeping sisters or lost girls. Ptolemy said the cluster acts like the Moon and Mars. Placed with them, a planet suggests inner vision and ambition tinged with sorrow. Harsh judgment of others is its shadow.",
  },
  vega: {
    name: "Vega",
    about:
      "Vega shines in the Lyre, the harp of Orpheus that charmed stones and beasts, and it was the pole star some fourteen thousand years ago. Ptolemy compared it to Venus and Mercury. A planet joined to Vega has artistic charisma, a spell-casting quality. Vivian Robson adds a fair warning about pretension.",
  },
  arcturus: {
    name: "Arcturus",
    about:
      "Arcturus, the Bear Guard, belongs to Bootes the herdsman, and Polynesian navigators sailed home to Hawaii beneath it. Tradition gives it the daring of Mars with Jupiter's fortune. Bernadette Brady calls it the pathfinder: your planet here tries the new method first. Patience with those who follow more slowly does not come built in.",
  },
  betelgeuse: {
    name: "Betelgeuse",
    about:
      "A red giant at Orion's shoulder, Betelgeuse takes its name from an Arabic phrase for the hunter's hand. Ptolemy saw Mars and Mercury in it. Bernadette Brady reads it simply: success that comes with few strings attached. Whatever planet you have here acts with confidence. Humble company keeps it honest.",
  },
  rigel: {
    name: "Rigel",
    about:
      "Orion's blue-white foot, Rigel, is planted at the edge of the celestial river. Old authors linked it with invention, honor and renown. In Bernadette Brady's reading it is the teacher's star: any planet at this point wants to pass knowledge on and to build. Lecturing those who never asked is the cost.",
  },
  capella: {
    name: "Capella",
    about:
      "Capella, the Little She-Goat, was Amalthea, who nursed the infant Zeus and was set among the stars in thanks. Its lore joins curiosity with care. Planets near it love learning, movement and independence, and look after others without smothering. Restlessness, and a weakness for novelty, come attached.",
  },
  procyon: {
    name: "Procyon",
    about:
      "Its name means 'before the dog', because Procyon rises just ahead of Sirius and is soon outshone. Vivian Robson saw quick activity and sudden advancement in it. In a chart, that means fast starts and early wins for the planet involved. Treat them as openings to build on, since this star does not favor resting.",
  },
  pollux: {
    name: "Pollux",
    about:
      "Pollux was the immortal twin, the boxer, who gave up half his eternity so his brother could live. Ptolemy called it a star of Mars. A planet keeping company with Pollux shows spirit, nerve and a fighter's craft. Bernadette Brady hears the harder note: insight earned through struggle, creativity that costs something.",
  },
  castor: {
    name: "Castor",
    about:
      "Castor, the mortal twin, was the horseman of the pair. Ptolemy gave this star to Mercury, and tradition ties it to quick wits, writing, law and travel, with fortunes that rise and dip. It gives the planet beside it a storyteller's mind. Two-sidedness, bright days and flat ones, comes with the tale.",
  },
  altair: {
    name: "Altair",
    about:
      "Altair is the eagle of Zeus in flight, and in Chinese and Japanese legend the Cowherd, parted from his Weaver Girl by the Milky Way. For Ptolemy its temper was Mars and Jupiter. A planet touching it turns bold, ambitious and quick to act. Vivian Robson's note: what daring wins, it also spends fast.",
  },
  deneb: {
    name: "Deneb Adige",
    about:
      "Deneb Adige marks the tail of Cygnus, the Swan that flies down the Milky Way. Vivian Robson credited it with an ingenious, quick-learning mind. Bernadette Brady stresses the swan itself: grace on the surface, a strong will paddling beneath. Your planet in its company has mystic leanings and should not be mistaken for meek.",
  },
  canopus: {
    name: "Canopus",
    about:
      "Second in brightness only to Sirius, Canopus sits in the keel of the ship Argo and bears the name of a legendary pilot. Desert travelers and modern spacecraft alike have steered by it. Joined to one of your planets it suggests the old navigator: wide knowledge, long voyages, steady command. Its shadow is unbending authority.",
  },
  achernar: {
    name: "Achernar",
    about:
      "Achernar means 'the river's end', the mouth of the long celestial river Eridanus. Vivian Robson linked it with public office and faith. Bernadette Brady pictures floods and fires: sudden situations that demand a fast response. Should a planet of yours fall here, you handle crisis well, and may find calm stretches harder than emergencies.",
  },
  zubenelgenubi: {
    name: "Zubenelgenubi",
    about:
      "The Southern Scale of Libra was once the southern claw of the Scorpion, and its reputation has two sides. Vivian Robson thought it harsh and unforgiving. Bernadette Brady sees the reformer who works for the group without personal reward. Your planet on this star cares about justice, sometimes at real cost to private comfort.",
  },
  zubeneschamali: {
    name: "Zubeneschamali",
    about:
      "The Northern Scale, formerly the Scorpion's northern claw, is the kindlier of Libra's pair. Tradition likens it to Jupiter and Mercury. Vivian Robson expected honor and good fortune. Something of yours stationed here wants to improve the social order and is usually thanked for it. Enjoying the credit too much is the risk.",
  },
  denebola: {
    name: "Denebola",
    about:
      "Far from the Lion's royal heart, Denebola marks his tail. Older writers mention swift judgments and regrets alongside nobility and daring. In Bernadette Brady's view it belongs to the one who stands outside the mainstream. Whatever stands here sees things differently from the establishment, and now and then pays for it.",
  },
  alphard: {
    name: "Alphard",
    about:
      "Alphard, 'the solitary one', glows orange in an empty stretch of sky as the heart of the Hydra. Tradition credits it with wisdom, musical feeling and knowledge of human nature, along with unruly passions. Whichever planet you have beside it feels things in the gut. Strong emotion, given form, is its art.",
  },
  markab: {
    name: "Markab",
    about:
      "On the winged horse Pegasus, Markab is the saddle, the place where a rider sits firm. Vivian Robson spoke of honors mixed with hazards. Bernadette Brady finds steadiness in it: whatever sits at Markab stays reliable under pressure and holds a position while others scatter. Stubbornness is the same quality on a bad day.",
  },
  scheat: {
    name: "Scheat",
    about:
      "Scheat marks a leg of Pegasus, and old texts treated it grimly, with tales of shipwreck. Bernadette Brady's modern reading is intellectual independence: thought that breaks from accepted opinion. Planets of yours near Scheat think against the current and love a free idea. The honest risk is swimming out too far alone.",
  },
  alpheratz: {
    name: "Alpheratz",
    about:
      "Alpheratz is shared between two figures, the head of chained Andromeda and the navel of the winged horse. Old sources class it with Jupiter and Venus. Freedom is its theme. The planet it touches craves open space and speed, wins affection easily, and kicks hard against anything resembling a chain.",
  },
  hamal: {
    name: "Hamal",
    about:
      "Hamal sits on the forehead of the Ram, and in antiquity the Sun stood near it at the spring equinox. Ptolemy found a rough Mars and Saturn nature in it, and old authors called it headstrong. Your planet with Hamal goes its own way and leads by charging. Butting at every obstacle wastes considerable strength.",
  },
  bellatrix: {
    name: "Bellatrix",
    about:
      "Bellatrix, 'the female warrior', is Orion's left shoulder, sometimes called the Amazon Star. Vivian Robson promised civil or military honors and quick decisions. Bernadette Brady adds that success here comes through meeting your own shadow. A planet in its light is fast, strategic and outspoken, and wins most after admitting a weakness.",
  },
  alnilam: {
    name: "Alnilam",
    about:
      "Alnilam, 'string of pearls', is the middle star of Orion's Belt, a line known to nearly every culture as kings, sisters or a measuring rod. Tradition speaks of strength, industry and public notice that may be brief. Any planet of yours aligned with it organizes well and shines. Build for what outlasts the applause.",
  },
  vindemiatrix: {
    name: "Vindemiatrix",
    about:
      "The 'grape gatherer' rose before dawn to tell Romans the vintage was near. Later astrologers gave it a somber reputation, linking it with loss and hasty acts. Bernadette Brady returns to the harvest: collecting, gathering in at the right moment. Planets of yours here do well by patience, and poorly by picking too soon.",
  },
  rasalhague: {
    name: "Rasalhague",
    about:
      "At the head of Ophiuchus, the serpent holder, shines Rasalhague, and the Greeks knew this figure as the physician Asclepius. Earlier writers distrusted it. Bernadette Brady describes a healer and teacher, someone trying to mend what is out of balance. Your planet beside it wants to repair things, and must take care not to meddle.",
  },
  toliman: {
    name: "Rigil Kentaurus",
    about:
      "Alpha Centauri, the Centaur's foot, is the nearest star system to our Sun. Ptolemy counted it kin to Venus and Jupiter, and Vivian Robson spoke of friends and refinement. The wisest centaur of myth taught heroes. With this star, a planet learns eagerly and attracts goodwill, usually at the price of a comfort or two.",
  },
  acrux: {
    name: "Acrux",
    about:
      "Below the equator, sailors find the pole by the Southern Cross, and several nations fly it on their flags. Acrux is its foot. Vivian Robson associated the star with ceremony, justice and a feel for mystery. Your planet under it wants spirit made tangible: belief built into ritual, craft or solid, visible work.",
  },
  alphecca: {
    name: "Alphecca",
    about:
      "Alphecca is the jewel of the Northern Crown, the wedding wreath of Ariadne that Dionysus threw into the sky. Astrologers since Ptolemy pair it with Venus and Mercury, promising dignity and artistic gifts. With a planet of yours here, achievement comes quietly, often through love. Bernadette Brady notes that the crown usually carries a thorn.",
  },
};

/** A planet at the very start or end of a sign, and a Sun born at the border. */
export const DEGREES: { first: string; last: string; cusp: string } = {
  first:
    "A planet in the opening degree of a sign has only just arrived. It shows that sign raw and undiluted, with a beginner's eagerness and none of the polish. You may overdo its traits here, or feel new at its business for years.",
  last:
    "The final degree of a sign, which astrologers call the anaretic degree, holds a planet that has been through everything the sign contains. Mastery mixes with urgency here: a pressure to finish something, and a restlessness, as if time were short.",
  cusp:
    "Born within a day of the Sun changing signs, you have probably been told you are both. A planet stands in one sign or the other, never both, and a birth time settles which. Still, people at the border often know the neighboring sign well.",
};
