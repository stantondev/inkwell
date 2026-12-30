/**
 * Words for the parts of a birth chart that come from how the planets relate to
 * the whole: where each house's ruler sits, the overall shape, day or night
 * birth, the strongest planet, crowded signs and houses, the balance of
 * elements and modes, the larger patterns, the Moon's phase and the chain of
 * sign rulers.
 *
 * Written ahead of time and picked by the chart. Temperament and tendencies,
 * never events.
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
 * HOUSE_RULER[i][j]: the planet ruling house i+1 sits in house j+1. The affairs
 * of the first house find their outlet in the matters of the second.
 */
export const HOUSE_RULER: string[][] = [
  // Ruler of the 1st house (self, body, direction of life)
  [
    "Your sense of direction comes from inside and stays there. You steer by your own instincts, look like what you are, and seldom wait for permission. The cost is self-reference: other people's needs register late, after you have set off.",
    "Much of who you are gets expressed through what you earn, own and count on. You measure yourself by self-sufficiency, and a paid bill or a full pantry steadies you. On thin days, your worth and your bank balance blur together.",
    "Life steers you toward talk, errands and the people next door. You come alive as a messenger: writing, explaining, carrying news between siblings or neighbors, always half on the move. Staying with one thought for long is the harder assignment.",
    "Home is where your identity actually lives. Family history, a particular house, or the part you play among relatives shapes you more than any job title. You guard your privacy well, and stepping out from under your origins takes real effort.",
    "Pleasure and making things are how you find out who you are. You pour yourself into romance, play, children or a creative project and want it to carry your signature. The applause matters more than you like to admit.",
    "You locate yourself in usefulness. The day's tasks, a craft practiced until it is right, the people or animals who depend on you: these define you more than status does. Rest feels unearned, and you sometimes vanish into your to-do list.",
    "Your path keeps running through other people. You understand yourself best in a pair, as partner, rival, adviser or client, and you instinctively turn to face whoever is across from you. Alone, your own outline grows harder to see.",
    "Something in you heads straight for the deep end. You gravitate toward shared money, closely held secrets, grief, and the kind of intimacy that leaves no one unchanged. Others sense the intensity quickly. Staying on the surface bores and unsettles you.",
    "You define yourself by where you are headed, in geography or in thought. Study, faith, foreign streets and big questions pull you out of the familiar, and you often feel most yourself far from where you started. Settling reads as shrinking.",
    "What you do in public and who you are sit very close together. You steer toward visible work, a title, a reputation worth protecting, and people know you by your role. Time off leaves you oddly unsure of yourself.",
    "You find yourself among friends and fellow travelers. Groups, causes and long-range hopes give your life its direction, and you often become the one who gathers people. The private self sometimes waits a long while for its turn.",
    "A good part of your real living happens out of sight. You recharge alone, work well behind the scenes, and keep an inner life few people are shown. The risk is disappearing: present in the room, yet hard for anyone to find.",
  ],
  // Ruler of the 2nd house (earning, possessions, worth)
  [
    "Your livelihood rides on you personally: your presence, your initiative, your own two hands. You prefer earning under your own name to drawing a faceless salary, and you spend on what expresses you. Money worries land squarely on your self-regard.",
    "Earning and keeping form a self-contained system for you. You know what things cost, what an hour of your time is worth, and what you refuse to sell. Resources stay close and well counted, which steadies you and makes generosity feel risky.",
    "Words, errands and local connections are your working capital. Income comes through writing, selling, teaching, driving, or knowing who nearby needs what. You prize a quick mind over a heavy wallet, and would sooner run several small ventures than one large one.",
    "What you have is bound up with family and home. Income often runs through the household, through property or a family trade, and you spend most willingly on the place you live. Security, to you, means walls of your own.",
    "You invest in joy. Money and talent flow toward creative work, children, entertainment, romance and the occasional gamble, and you would rather earn from something you love making. Thrift loses most of its arguments with delight in your household.",
    "You build an income the unglamorous way: by skill, service and showing up. You value competence, trade your labor carefully, and spend on tools, upkeep and the animals or colleagues in your care. Windfalls seem suspicious to you next to wages.",
    "Your resources are tangled up with other people. Earning often happens through partnership, clients, contracts or a spouse's affairs, and you spend freely on those close to you. You have to work out, on purpose, what is yours alone.",
    "Money seldom stays simply yours. Your material life mixes with joint accounts, loans, a partner's income, or the managing of assets that belong to others. You understand debt and trust unusually well, and financial independence is a complicated idea for you.",
    "Your earning power points toward the far horizon. You make your living, or wish to, through teaching, publishing, travel, faith or dealings with other countries, and you pay for tuition and tickets without regret. Belief guides your budget more than caution.",
    "Livelihood and reputation feed each other. You earn through a visible role, a profession, or standing with people in authority, and you treat income as a scoreboard for achievement. Being underpaid stings like a public slight.",
    "Friends and networks are part of your economy. Work arrives through who you know, the groups you belong to, or patrons who believe in you, and you gladly put money toward shared hopes. Lending to friends is your recurring temptation.",
    "Money is a private matter with you, even a hidden one. You may earn quietly behind the scenes, in institutions or in solitary work, and you give more away than anyone knows. Tracking where it all goes is not your habit.",
  ],
  // Ruler of the 3rd house (speech, siblings, neighborhood, learning)
  [
    "Your voice and your identity arrive together. You think out loud, introduce yourself through opinions and questions, and a brother, sister or neighbor likely left a strong mark on your manner. People remember what you said before what you did.",
    "Ideas, in your hands, want to pay their way. You talk about money, values and practical matters with ease, and you learn best when knowledge has a use. Siblings or neighbors may figure in your finances. Talk with no result tires you.",
    "Curiosity runs as a closed circuit in you. You read, text, visit, run errands and trade news for the plain pleasure of it, and your bond with siblings or with your own street runs strong. Depth sometimes loses out to variety.",
    "Conversation leads you back home. Your thinking circles family stories, your siblings stay tied to the household, and you study, write or do your best talking at the kitchen table. Your mind is private. Outsiders hear the edited version.",
    "Your words want to play. Speech turns into storytelling, flirting, games and performance, and you write or talk mainly for the fun of making something. With siblings and neighbors you are the entertainer. Dry facts lose you within a paragraph.",
    "Your mind goes to work every morning. Thinking turns practical: lists, methods, manuals, the right word in a careful email. You talk shop with coworkers, fuss over details, and treat daily errands as a system to refine. Worry is the overtime.",
    "You think best in dialogue. Ideas sharpen against a partner, a client or a worthy opponent, and you often speak on someone's behalf or negotiate between two sides. A sibling may act almost like a spouse. Deciding alone feels incomplete.",
    "Talk, with you, goes below the waterline. Small talk gives way to questions about motives, secrets, loss and the money people share, and others confide in you. You research like a detective. With siblings, some things stay pointedly unsaid.",
    "Short trips turn into long ones, and local questions into large ones. Your everyday curiosity keeps reaching for philosophy, languages, faith and far places, and you love to teach what you just learned. You sometimes preach when a chat was wanted.",
    "Anything you say goes on your public record. Speaking, writing, or being well informed feeds your career, and you communicate with one eye on how it reflects on you. A sibling often shapes your ambitions. Idle chat is not your strength.",
    "You are the one who starts the group thread. Your words travel through networks: you introduce friends to each other, turn neighbors into a community, and talk most eagerly about the future. In private, you sometimes sound as if addressing a room.",
    "Much of your thinking never gets said. You write in private, mull things over at night, and pick up what went unspoken in a room. Early schooling or a sibling bond often holds some sorrow. Speaking up quickly is not your reflex.",
  ],
  // Ruler of the 4th house (home, family, roots)
  [
    "You carry your home around in your body. Family traits show in your face and manner, your upbringing set your basic stance toward life, and you make any room feel lived in. Leaving your origins behind is harder than moving house.",
    "Home, for you, is a matter of resources. Family life revolves around earning, property, heirlooms and what was or was not provided, and you feel rooted when the pantry is stocked. Your family's attitude toward money became part of your foundation.",
    "Your roots are spread across a neighborhood. Family life is full of comings and goings, siblings count as much as parents, and you may have moved often or grown up in a talkative house. Wherever the conversation is, you feel settled.",
    "Family and private life make a world unto themselves for you. Ancestry, relatives and the place you live form a strong, enclosed foundation that needs little from outside. You know where you come from. Newcomers wait years to be let in.",
    "Your household is built around enjoyment. Home is where you create, host, play with children and stage small celebrations, and your family likely prized talent or fun. You decorate with flair. Privacy and performance have to share the living room.",
    "There is always something to fix, clean or tend at your house. Family life centers on duties, routines, pets or someone needing care, and you show love to relatives through chores. Truly resting under your own roof takes practice.",
    "Your foundation is another person. You make a home by pairing up, a partner quickly becomes family, and your parents' marriage left a deep print on how you relate. Living alone feels provisional, like a house with the furniture missing.",
    "Your family story has a basement. Shared property, old losses, or things nobody discussed run under your home life, and you feel your roots most keenly in a crisis. You renovate, literally or emotionally. Simple domestic ease is slow to arrive.",
    "The place you come from points beyond itself. Family life is tied to another country, a faith, a university or a strong set of beliefs, and you may settle far from your birthplace. Feeling local anywhere is the open problem.",
    "Private life and public life keep trading places for you. A parent's standing, a family business, or a home that doubles as an office ties your roots to your career. You bring ambition to the dinner table and family loyalty to work.",
    "Friends become family in your house. The door is open, the household runs like a small community, and your sense of belonging comes from chosen kin and shared ideals as much as blood. Purely private time at home is scarce.",
    "You need a retreat the world cannot reach, and home is it. Family background often holds something hidden, absent or quietly sad. You are generous to anyone without shelter, yet inviting people into your own is another matter.",
  ],
  // Ruler of the 5th house (play, creativity, romance, children)
  [
    "Your creative life wears your face. Play, romance and self-expression come out through your personal style, your body, your way of entering a room, and you stay youthful in manner. Children are drawn to you. Being ignored is your quiet dread.",
    "You like your pleasures tangible. Creativity turns toward things you can sell, collect, cook or hold, and you may earn from a talent or hobby. Romance, to you, includes gifts and good meals. Fun that costs nothing seems faintly unreal.",
    "Words and motion are your playground. You flirt by text, toy with ideas, tell stories to children, and get restless without puzzles, short outings or someone clever to banter with. Creative projects come in bursts. The long one rarely gets finished.",
    "Homegrown joys suit you best. Creativity happens in the kitchen, the garden or the spare room, romance means building a nest, and children sit near the center of your private world. Strangers rarely see you at play.",
    "Play is complete in itself for you. You create because creating is the point, love for the thrill of loving, and bring a performer's instinct to everything. Audiences respond. The risk is a life of rehearsals, all pleasure and no anchor.",
    "You turn play into practice. A hobby becomes a discipline, creativity shows up as craft, and you court people by doing useful things for them. Children get your careful attention. Pure idleness makes you fidget, so even vacations get a schedule.",
    "A partner doubles your delight. Creativity sparks in collaboration, romance moves swiftly toward commitment, and you prefer games with a worthy opponent. Children may bind you closely to another person. Solo hobbies hold your interest less than a shared stage.",
    "Pleasure, as you know it, has stakes. Romance runs intense and private, creative work digs into taboo or painful material, and a game is worth playing only with something real at risk. You love completely. Lightness for its own sake comes harder.",
    "An expedition is your idea of fun. Romance crosses borders or belief systems, creativity feeds on travel and study, and you play with ideas as others play cards. You teach children by taking them places. Amusing yourself at home is difficult.",
    "Your creative output wants an audience and a title. Talent gets steered into a career, play turns professional, and even your romances are somewhat public. A child may carry your ambitions. Doing something badly, just for fun, feels risky.",
    "Joy, in your book, is a group activity. Creativity thrives in ensembles, bands, teams and clubs, romances start as friendships, and you care about children in the plural, as a generation. Personal applause matters less than the group's good night.",
    "Nobody is watching when you are most playful. You create alone, often for no audience, love in secret or from a distance, and keep a rich imagination to yourself. Showing your work, or your heart, is where you hesitate.",
  ],
  // Ruler of the 6th house (daily work, routine, service)
  [
    "Work habits are written on your body. You handle daily labor personally, hands on, and your routines, meals and exercise are central to how you see yourself. People think of you as diligent. Delegating feels like giving away a limb.",
    "Your daily labor answers to the paycheck. You work steadily for tangible reward, keep careful accounts of hours and expenses, and judge a job by what it materially provides. Routine itself comforts you. Unpaid effort, however worthy, is hard to justify.",
    "Messages make up your working day. Tasks involve writing, calls, deliveries, paperwork and short drives, and you keep a routine by keeping in motion. Coworkers feel like siblings, squabbles included. One long quiet job wears on you more than ten small ones.",
    "Chores come home with you, or never leave. You work from the house, look after relatives, or pour your diligence into cooking, repairs and the garden. Routine and family duty merge. Clocking out is difficult when the workplace is your kitchen.",
    "You manage to enjoy the grind. Daily work involves creativity, children, entertainment or sport, and you bring a playful touch to routine. Coworkers become crushes or playmates. A job with no room for self-expression drains you by Tuesday.",
    "Your routines need no outside reason. You like the work for the work's sake: the checklist, the well-kept tool, the body maintained by steady habit. You are reliably useful and good with animals. Small flaws nag at you out of all proportion.",
    "Daily work gets done with and for another person. You serve clients one at a time, labor alongside a spouse, or find that relationships demand steady upkeep. You are an attentive partner. Affection and duty tangle when love means doing chores.",
    "Whatever other people avoid ends up on your desk. Daily tasks involve crises, debts, private records or grief, and you stay steady where most would flinch. You work in intense bursts. Ordinary routine, with nothing at stake, struggles to hold you.",
    "Your labor serves an idea. Daily work connects to teaching, travel, publishing, faith or foreign places, and you need to believe in a job to keep doing it. Your routines change with your itinerary. Detail work dulls your enthusiasm fast.",
    "You climb by doing the work. Diligence, reliability and plain competence are what your reputation gets built on, and your daily tasks sit in public view. Bosses rely on you first. Overwork passes for ambition in your calendar.",
    "Your work ethic belongs to the group. You volunteer, organize, staff the committee, and labor hardest for a cause or for friends. Coworkers become your social circle. Your own routine is the first thing sacrificed when the team needs something.",
    "Backstage is where your labor happens. You work in quiet rooms, hospitals, archives or night shifts, often serving people who cannot repay you, and you need solitude to recover from effort. Taking credit, or even being noticed, feels unnatural.",
  ],
  // Ruler of the 7th house (partnership, one-to-one bonds)
  [
    "Partners come to you. Relationships orbit your initiative and your personality, and you attract people who mirror, or challenge, how you present yourself. You set the terms more than you notice. A partner sometimes becomes an extension of your own plans.",
    "You look for a partner who adds to your security, shares your values, and pulls their weight materially. Love gets shown through providing. Arguments, when they come, are usually about spending or about what something is really worth.",
    "Your closest relationships begin in talk. You meet people through siblings, neighbors, classes or a long exchange of messages, and you need a partner you can talk with for hours. Banter is your courtship. Silence between you alarms you.",
    "Partnership heads straight for the front door. You want a relationship that makes a home, folds into family, and gives you roots, and your partner often resembles or reacts against a parent. Dating without building something seems pointless to you.",
    "You want a partner who is also a playmate. Relationships grow out of romance, shared creativity and fun, and children or artistic projects often hold a couple together. Courtship never quite ends. Dull stretches worry you more than they should.",
    "Your partnerships are working ones. You meet people on the job, team up over tasks, and show devotion through daily help: the packed lunch, the fixed faucet. Relationships improve under your care. Treating a partner as a project is the pitfall.",
    "One-to-one relationship stands on its own feet for you. You take such bonds seriously, know how to meet another person as an equal, and your partners are vivid, definite people. Your attention goes, by default, to the other person.",
    "Pairing up goes deep for you or does not happen. You bond through shared finances, shared secrets and crises weathered together, and you want a partner's whole truth. Trust, and who controls what, is the recurring negotiation.",
    "Whoever you pair with tends to come from somewhere else. You are drawn to people of a different country, faith or education, and relationships begin while traveling or studying. A partner is your teacher. Shared belief matters more than shared routine.",
    "Love and public standing are linked for you. You meet partners through work, pair up with ambitious or established people, and a relationship shapes how the world sees you. Couples become teams with goals. Private tenderness competes with the schedule.",
    "Friends first, partners second: that is your usual order. Relationships grow inside a social circle, rest on shared hopes, and keep a companionable, equal tone. A partner has to like your people. Warmth is steady, though passion sometimes runs cool.",
    "Something about your partnerships stays hidden. You may love privately, keep a relationship out of view, or be drawn to people who are elusive, wounded or far away. You give selflessly. Seeing a partner clearly, without projection, is slow work.",
  ],
  // Ruler of the 8th house (shared resources, intimacy, crisis, depth)
  [
    "You wear your depths on the outside. Whatever you have lost or survived shows in your character, and people hand you their secrets and their resources. In a crisis, a self appears that you trust more than the everyday one.",
    "Other people's money keeps mixing with your own. Shared funds, loans and inheritances are woven into how you earn, and you handle them in a practical spirit. What you privately fear losing shapes what you insist on owning.",
    "Heavy subjects get talked through. You process loss, debt and intimacy by naming them, writing them down, or confiding in a sibling, and you ask the question everyone else avoided. Your everyday speech has an undertow. Gossip tempts you.",
    "The deepest material in your life is kept at home. Family secrets, inherited property and old losses sit under the floorboards, and your household is where shared money and private grief get handled. Clearing out the attic is emotional work.",
    "Intensity feeds your creative and romantic life. What you have lost or feared becomes material for art, love affairs carry an all-or-nothing seriousness, and you take real risks for pleasure. Shared money may go toward children or play. Nothing stays merely light.",
    "You deal with heavy things by working on them. Debts get a repayment plan, grief gets a routine, and intimacy is expressed through practical care. Your job often deals in other people's money or emergencies. Worry gnaws in small daily bites.",
    "Whatever is shared gets shared with a partner. Joint finances, mutual secrets and your deepest trust are concentrated in one relationship, and a spouse's resources matter greatly to you. You merge thoroughly. Their upheavals become yours.",
    "The hidden side of life is its own complete territory for you. You are at ease with intimacy, shared resources and endings, and you investigate what others leave alone. People bring you their crises. Few ever learn much about yours.",
    "Loss sends you looking for meaning. Grief turns into philosophy, shared resources fund study or travel, and you are drawn to what different faiths say about mortality. You teach from hard experience. Explaining pain sometimes stands in for feeling it.",
    "Matters most people would not touch show up in your public role. Your career may run through finance, crisis work or research, and old losses feed your ambitions. You hold power carefully. Your reputation carries a certain gravity.",
    "Crises are what you and your friends go through together. Groups pool money or pain, alliances run intense, and your hopes for the future are forged by what you have lost. Casual acquaintance is not really your register.",
    "Alone is how you process the deepest things. Losses, debts and intimate matters stay out of sight, sometimes even from yourself, and they surface in dreams or solitude. You sense hidden suffering in others instantly. Asking for help is your last resort.",
  ],
  // Ruler of the 9th house (belief, study, travel, meaning)
  [
    "Your beliefs walk around in your shoes. You embody your philosophy, carry yourself like a traveler or teacher, and treat your own life as the main experiment. People consult you for perspective. You sometimes mistake a personal view for a universal law.",
    "Convictions have to earn their keep with you. Education, travel and belief get judged by practical worth, and you may earn from what you know or from distant places. Your values and your faith are one subject. Ideas without application rarely stick.",
    "Big ideas come out of you in small, daily doses. You translate philosophy into plain talk, write about what you study, and bring the wider world back to your neighborhood. Travel is short and frequent. Siblings shared or shaped your beliefs.",
    "The search for meaning circles back to where you began. Beliefs come from family, or from pushing against it, you study history and ancestry, and your home fills with books and souvenirs. The far country you seek may be the past.",
    "You hold your beliefs joyfully. Learning feels like play, travel is undertaken for pleasure and romance, and your philosophy comes out through art, performance or what you pass on to children. You gamble on your vision. Solemn doctrine makes you restless.",
    "An ordinary Wednesday is where your philosophy shows. Beliefs become practices: a discipline, a regimen, a way of working. You study to become useful, travel for the job, and distrust wisdom that skips the dishes. Dogma sometimes creeps into habit.",
    "Your worldview takes shape across the table from one other person. A partner broadens your horizons, shares or challenges your faith, and you travel or study as a pair. You learn by debating an equal. Belief untested by objection feels thin.",
    "Study takes you underground. You read psychology, mysteries, finance or the occult in preference to official doctrine, and crisis remakes your faith. Travel changes you in ways that are hard to report. You trust a truth only after it has cost something.",
    "Belief and exploration fuel themselves in you. You study for the love of it, travel because the horizon is there, and hold a philosophy that is truly your own. Teachers find you. You come down the mountain to ordinary particulars reluctantly.",
    "What you know becomes what you are known for. Education, travel or conviction is built into your career, and you may teach, publish, or work abroad in some visible way. Your ambitions have a moral dimension. You dislike being contradicted in public.",
    "Ideals look for company. You join movements, find friends through study or travel, and hold firm beliefs about how society should run. Your network spans countries. You sometimes love humanity more readily than the person disagreeing with you.",
    "Solitude is where your faith grows. Belief deepens in retreat, prayer or dreams, and you may travel in order to withdraw: the monastery, the empty coast. You know things you cannot argue for. Putting your philosophy into words costs it something.",
  ],
  // Ruler of the 10th house (career, reputation, calling)
  [
    "Your career is you. The work depends on your personal presence, name and initiative, and you would sooner build your own reputation than serve an institution's. People see your ambitions at a glance. Professional setbacks feel like verdicts on your character.",
    "A price tag hangs on your ambitions. Career choices follow earning potential and material security, and your public role may involve finance, goods or anything of tangible value. Success means something you can count. Prestige without pay does not impress you.",
    "Your public role is carried out in words. You are known for writing, speaking, selling, teaching or knowing everyone locally, and your career has many moving parts. Siblings sometimes work beside you. One grand title interests you less than staying in circulation.",
    "Calling and household point the same way for you. You may work from home, in a family enterprise, or with land, housing, food or heritage, and private life is the real aim of your ambition. Success that costs the home means little.",
    "A stage is what your career wants to be. Ambition flows into creative work, entertainment, children, sport or speculation, and you seek recognition for what is distinctly yours. You make achievement look like fun. A job without applause goes stale.",
    "Service is what your reputation rests on. Status is not the point: doing the job properly is. Your career runs through daily diligence, technical skill, care work or administration, and you rise by being indispensable. Leading from the front sits uneasily.",
    "Standing in the world comes to you with or through someone else. You build a career in partnership, in consulting or negotiation, or alongside a spouse whose status affects yours. Clients make your name. Your ambitions depend on choosing good allies.",
    "Your profession touches what most people keep hidden. Career may involve other people's money, research, crisis, psychology or endings, and your authority comes from having seen the depths. Ambition runs intense. You would sooner remake your working life entirely than adjust it.",
    "The vocation you want aims past the horizon. Teaching, publishing, travel, faith or work in another country draws you, and your reputation is built on what you know and believe. You need room to grow. Narrow office politics suffocate you.",
    "Vocation is a strong, self-standing pillar of your life. You mean to accomplish something visible, carry authority naturally, and your public role answers to no other department. The work is its own reward. Private life gets the hours left over.",
    "Your ambitions travel by network. You make your name through organizations, causes or work that looks toward the future, and friends open professional doors. You lead as first among equals. The mission statement matters more to you than the corner office.",
    "Out of sight is where your calling does its work. You may serve in institutions, retreats, studios or research, or simply prefer that your accomplishments stay anonymous. Public recognition feels uncomfortable. People seldom know what you actually do.",
  ],
  // Ruler of the 11th house (friends, groups, hopes)
  [
    "Friends gather around you personally. You are the hub of your circle, people join groups because you are in them, and your hopes for the future are tied to who you become. You sometimes forget that friends have agendas of their own.",
    "A practical streak runs through your friendships. Allies help you earn, the groups you join involve shared resources, and your long-term hopes are material and specific. As a friend you are loyal and generous, though you notice who picked up the check.",
    "Your community is the people within walking distance. Friends are neighbors, classmates and siblings, bonds are kept alive by constant small messages, and your hopes are spoken aloud often. You know everyone a little. Fewer people know you well.",
    "You bring your friends home. Your circle is small, treated like family, and often literally gathered around your table. Hopes for the future center on a house, land or household peace. Large impersonal groups leave you wishing you had stayed in.",
    "Fun is what your friendships are for. You gather to create, play, celebrate and flirt, your hopes center on love, children or artistic success, and friends are the audience for your best material. All agenda and no laughter, and you leave.",
    "Shared labor builds your friendships. Friends are coworkers, fellow volunteers and people you help, and your hopes are modest and practical: good work, steady habits. You show up with a casserole. Purely social gatherings, with no task, make you awkward.",
    "Your social world funnels toward one person. Friends become partners, a partner becomes your best friend, and you meet your circle through a spouse or close ally. Your hopes are for a relationship. Groups matter less than the pair inside them.",
    "You make few friends and keep them through anything. You bond in crisis, over shared money or mutual confidences, and your circle is small, loyal and intense. Your hopes involve profound change. A friend's betrayal is what you never quite forgive.",
    "A map of your friendships would cover several countries. You find your people through travel, study, faith or shared philosophy, and your circle includes teachers and foreigners. Your hopes are large and idealistic. Friends nearby sometimes get less of you.",
    "Friends and career overlap for you. Allies are colleagues, mentors and influential people, your social life has a professional edge, and your hopes are ambitions. Help comes from above. You sometimes wonder which friendships would outlast a change of job.",
    "Friendship thrives on its own terms with you. You belong easily, keep wide and lasting circles, and hold truly communal hopes. Groups run better with you in them. Being one of many comes so naturally that intimacy gets less practice.",
    "Quiet allegiances are your kind. Friendships are few, private or hidden from one another, and you may join groups that work behind the scenes or serve the forgotten. Your dearest hopes stay unspoken. Crowds leave you lonely, and solitude keeps you company.",
  ],
  // Ruler of the 12th house (solitude, the hidden, the inner life)
  [
    "Your hidden side sits on the surface. The private, dreamy, unguarded part of you shows in your face and manner, intended or not, and solitude is essential to you. You absorb moods. People project freely onto you.",
    "What is hidden in you gets bound up with what you own. Secret anxieties attach to money and security, you may earn from solitary or behind-the-scenes work, and you give quietly. Old unexamined fears do a good deal of your spending.",
    "Your inner life leaks into your speech. Dreams, private sorrows and intuitions find words in journals, poems or late conversations with a sibling, and your thinking has a wandering, imaginative quality. The plain thing, said plainly, eludes you.",
    "Solitude lives at home for you. The hidden parts of you trace back to family, to something unspoken or absent in the household, and you retreat behind your door to recover. It is a sanctuary. Old family sorrows visit there too.",
    "Your unconscious comes out to play. Hidden feelings surface through art, fiction, romance and games, and your creative work draws on dreams and private grief. You may love secretly. Pleasure is sometimes an escape hatch from what you would rather not feel.",
    "Private worries get put to work in your daily round. They become routines, you serve in quiet or institutional settings, and solitude takes the form of solo labor. You look after the overlooked. Anxieties with nowhere else to go settle into habit.",
    "Partners show you the self you keep hidden. What you cannot see in yourself, you meet in a spouse, an adversary or a client, and relationships carry a fated, hard-to-explain quality. You sacrifice for the other. Telling person from projection is slow.",
    "Secrets keep company with other secrets in you. Solitude draws you toward loss, intimacy and what lies under ordinary life, and your unconscious is active and deep. People confess to you. Fears compound in the dark, and some need daylight.",
    "When you withdraw, you go a long way off. Retreat means pilgrimage, study or prayer, and the hidden part of you is a seeker who suspects the answer lies elsewhere. Sorrow leads you to faith. Flight and quest look alike.",
    "The life you keep private ends up in public. Hidden gifts become a vocation, you may work for institutions or behind-the-scenes causes, and your reputation holds a hint of mystery. Solitude has to be defended against your duties.",
    "Among friends is where your private sorrows ease. Groups that serve people at the margins attract you, and your secret hopes are for the collective. You dream for everyone. Disappointment in friends is where you come undone.",
    "Your inner world is sealed and sufficient. Solitude, dreams and the spiritual life form a deep, well-kept chamber that you enter easily and others rarely reach. You know how to be alone. Hidden matters stay hidden, even those better aired.",
  ],
];

/** The overall shape the planets make around the wheel (after Marc Edmund Jones). */
export const SHAPES: Record<
  "bundle" | "bowl" | "bucket" | "locomotive" | "seesaw" | "splay" | "splash",
  { name: string; about: string }
> = {
  bundle: {
    name: "Bundle",
    about:
      "Every planet is packed into about a third of your sky, leaving the rest empty. This is the specialist's shape: a life that draws from a narrow band of experience and goes remarkably far with it. You concentrate naturally and waste little. What lies outside your chosen territory, you may simply not see, or care to.",
  },
  bowl: {
    name: "Bowl",
    about:
      "Your planets fill one half of the circle and leave the other half bare, like a bowl tipped on its side. People with this shape feel they carry something, an experience or conviction, that the empty half is waiting for. You are self-contained and purposeful. You also feel the missing half keenly, as something to be faced or won over.",
  },
  bucket: {
    name: "Bucket",
    about:
      "Nearly all your planets gather on one side of the chart, and one stands alone opposite, like the handle of a bucket. Everything the crowded side collects pours out through that one planet, so its concerns become your lever on the world. You apply yourself with unusual aim. The handle is also a pressure point that rarely gets time off.",
  },
  locomotive: {
    name: "Locomotive",
    about:
      "The planets spread around two thirds of your wheel and leave one third open, a shape the astrologer Marc Edmund Jones compared to a locomotive. The empty stretch works like a missing piece that the rest of you keeps driving toward. You have momentum, stamina and a knack for hard problems. Stopping is the difficulty, since the engine idles badly.",
  },
  seesaw: {
    name: "Seesaw",
    about:
      "Two camps of planets face each other across your chart, with empty sky between them. Life is felt as a pair of opposing pulls, and you weigh one against the other before you act. You see both sides of nearly anything and make a fair mediator. Decisions come slowly, and you sometimes swing between two lives instead of blending them.",
  },
  splay: {
    name: "Splay",
    about:
      "A few uneven clusters of planets stand around your wheel, like the legs of a tripod set down wherever they please. It marks a person with several firm anchor points and no interest in being classified. You pursue your own handful of purposes stubbornly and well. Fitting into someone else's system, or schedule, goes against your grain.",
  },
  splash: {
    name: "Splash",
    about:
      "Scattered around the whole circle, hardly any of your planets sit side by side. Interests come to you from every direction, and you have some feeling for nearly every department of life. You are versatile, widely curious and difficult to surprise. The cost of having a hand in everything is that few things get the full weight of both hands.",
  },
};

/** Day birth or night birth. */
export const SECT: Record<"day" | "night", { name: string; about: string }> = {
  day: {
    name: "Day chart",
    about:
      "The Sun was above the horizon at your birth, which makes this a day chart. Ancient astrologers divided the planets into two teams, and by day the Sun, Jupiter and Saturn take the lead. Your strongest tools are the visible ones: reason, principle, structure, a role in the world. You handle outer life with some confidence. The night side, feeling and instinct, takes longer to trust.",
  },
  night: {
    name: "Night chart",
    about:
      "Yours is a night chart: the Sun had set, or not yet risen, when you were born. In the old two-team scheme, the Moon, Venus and Mars lead after dark. You operate from the inside out: by mood, memory, desire and gut sense, and you read people before you read rules. Private life is where you are most capable. Daylight matters, such as rank and public explanation, cost more effort.",
  },
};

/** The planet with the strongest voice in the whole chart. */
export const DOMINANT: Record<Planet, string> = {
  sun: "Your chart is organized around its center. The light that stands for identity and vitality outweighs every planet, so you need to be the author of your own life, visibly, and you bring warmth and conviction into any room. People look to you unasked. When you go unseen, or have no purpose to shine on, you dim quickly, and pride does much of your flinching.",
  moon: "Feeling runs the show. Mood, memory and belonging carry the loudest voice in your chart, so you respond before you reason, remember everything, and know at once whether a place is safe. You look after people almost by reflex. Your tides are strong, though: you change with your surroundings, and old hurts keep their freshness longer than you would like.",
  mercury:
    "Your mind is the busiest thing about you. With the planet of thought and exchange in charge, you meet life by naming it, asking about it, and passing it along, and you are quick, funny and hard to pin down. You learn anything. The lead voice in your chart is also a restless one, and living from the neck up leaves feelings waiting in line.",
  venus:
    "The loudest voice in your chart belongs to the planet of attraction and taste. You steer by what pleases, harmonizes and draws people together, and you have a gift for making others comfortable and things beautiful. Relationships are your natural medium. You pay for it in conflict avoided, in wanting too much to be liked, and in settling for pleasant when honest was needed.",
  mars: "Drive is your leading trait. Action and appetite have the floor in your chart, so you want things clearly, move first, and feel most alive with something to push against. You are brave and direct and good in a fight. Idle, you turn irritable, and the same force that gets the job done sometimes lands on people who were only standing nearby.",
  jupiter:
    "Everything about you runs a size large. Growth and faith set the tone of your chart, giving you appetite for experience, confidence that things work out, and a generous, teaching sort of presence. Doors open because you expect them to. You promise more than a calendar holds, though, and you skip the fine print, and enough is a word you learn late.",
  saturn:
    "The gravest planet has the strongest voice in your chart. You take life seriously, feel responsible early, and trust only what has been built slowly and tested. People rely on your discipline and your long memory for consequences. The cost is a stern inner judge: you ration praise, expect difficulty, and often feel older than your years until time finally loosens you.",
  uranus:
    "The planet of disruption and independence leads your chart, so you carry a streak of the outsider wherever you go. You see how things could be otherwise, resist being told, and need more freedom than most people ask for. Friends count on your originality. Closeness suffers, since you bolt when you feel fenced in, and you sometimes rebel out of habit.",
  neptune:
    "The most porous planet speaks loudest in you. Your boundaries are thin by nature, so you soak up atmospheres, imagine vividly, and feel for strangers as though they were kin. Art, music and faith come easily. Ordinary life slips through your fingers: you drift, idealize people past recognition, and vanish into daydream when a plain fact needs facing.",
  pluto:
    "You do nothing by halves, because the planet of depth and power dominates your chart. You sense what lies under the surface of a person or a room, hold on fiercely, and remake yourself entirely after a loss. Others feel your intensity before you speak. Control is your temptation, and trusting anyone with the keys comes slowly, if it comes.",
};

/** Three or more planets crowded into one sign. */
export const STELLIUM_SIGN: Record<Sign, string> = {
  aries:
    "Several parts of you want to go first, all at once. This pile-up makes you fast, competitive and frank, a starter of things who feels most alive at the beginning. Courage is concentrated here. So is impatience: you act before the thought is finished, tire of what you began, and hear other people's hesitation as an obstacle, not as information.",
  taurus:
    "Keeping things steady takes up a large share of you. With this much planted in the most physical of the signs, you build slowly, love comfort and good materials, and stay loyal past the point of convenience. You are hard to rattle and also hard to move: a habit, a grudge or a possession may outlast its usefulness by years.",
  gemini:
    "Your chart keeps most of its attention in the head and on the tongue. A crowd in the messenger's sign makes you quick, verbal, curious about everything and bored by repetition. You link people and ideas easily. The blind spot is depth: you explain a mood instead of having it, and keep two options open too long.",
  cancer:
    "So much of you lives inside the crab's shell that protection becomes your main business. You feel first, remember everything, and build a family, by blood or choice, that you defend fiercely. People are nourished around you. You take things personally, retreat sideways when hurt, and hold on to the past as if letting go were a betrayal.",
  leo: "A cluster in the sign of the heart gives you a great deal to express and a need for it to be seen. You are warm, loyal, dramatic, and generous with praise and presents. Rooms brighten for you. What gets missed is the view from the cheap seats: you bruise when overlooked, and take ordinary disagreement as disloyalty.",
  virgo:
    "Planets massed in the sign of the craftsman put much of your life under a magnifying glass. You notice what is off, fix it, and feel settled only when useful. Your standards make you excellent at whatever you practice. They also turn inward, and you lose whole evenings to worry, self-correction and a flaw nobody else saw.",
  libra:
    "With several planets weighing in on the scales, you live in relation. You consider the other side, smooth what is rough, and have real talent for fairness, design and diplomacy. People find you easy company. Your own preference is the casualty: you defer, postpone the decision, and keep a peace that leaves you quietly resentful.",
  scorpio:
    "You live several fathoms down, with so many planets in the sign of what is hidden. You want the truth of a thing, bond totally or not at all, and survive what would flatten others. Your loyalty and perception are formidable. So is your memory for injury, and you guard yourself so thoroughly that being known becomes a rare event.",
  sagittarius:
    "A good deal of you is aimed at the horizon. So much weight in the archer's sign makes you restless for meaning, frank to a fault, and happiest with a ticket or a theory in hand. Your optimism lifts everyone. Detail, routine and other people's tender spots get trampled, and you sometimes promise the whole map and deliver half.",
  capricorn:
    "Your life has a steep, uphill character, the work of so many planets in the mountain goat's sign. You set long goals, work without applause, and take pride in being the adult in the room. Results follow you. Tenderness and play get rationed, you measure yourself by output, and resting before the summit counts as cheating.",
  aquarius:
    "Your planets crowd toward the zodiac's cool observer. You think in systems, care about fairness for people in general, and hold your opinions with calm, stubborn independence. Friends value your loyalty and odd angles. Up close you seem detached: you analyze feelings instead of showing them, and you resist anything, however good, that everyone else is doing.",
  pisces:
    "Edges dissolve where most of you is gathered. Several planets among the fishes make you impressionable, compassionate and imaginative, moved by music and by anyone's trouble. You understand without being told. Firm ground is scarce: you avoid confrontation, lose track of your own wants among everyone else's, and escape when life gets too sharp.",
};

/** Three or more planets crowded into one house. Index 0 is the 1st house. */
export const STELLIUM_HOUSE: string[] = [
  "Three or more planets crowd the part of your chart that describes the self, so you arrive with a lot of presence. Defining who you are, and acting on it directly, is your main occupation, and you make strong first impressions. You initiate well. You have to remind yourself that other vantage points exist.",
  "A crowd of planets sits in the house of resources. A large portion of your attention goes to earning, owning, and working out what is truly valuable to you, and you have real talent for building security from little. You are practical and self-reliant. Your sense of worth leans heavily on what you have, which makes any loss feel personal.",
  "Planets bunch together in your house of everyday exchange. Reading, talking, writing, siblings, neighbors, errands and short trips take up much of your life, and your mind is seldom idle. You learn fast and know a little about everything. With so much chatter and motion, sitting quietly with one subject, or one feeling, comes less easily.",
  "The base of your chart is heavily occupied. Home, family, ancestry and private life absorb a great share of you, and you put down deep roots wherever you settle. The household and its memory are in your keeping. The outside world sees only a portion of you, and family patterns hold more sway than you might choose.",
  "Many planets gather in the house of play and creation. Romance, children, art, games and the pleasure of being yourself are central to your life, and you have a performer's vitality. People enjoy your company. You need more attention and amusement than most, and the unglamorous parts of life, the upkeep, seem to you like someone else's job.",
  "A cluster falls in the house of daily work. Your life is organized around tasks, skills, service and the routines that keep body and household running, and you take pride in doing things properly. Others depend on you. You find it hard to stop improving things, or yourself, and worry fills whatever gaps appear in the schedule.",
  "The house of partnership holds much of your chart. Your life unfolds through one-to-one relationships: spouses, close collaborators, clients, even rivals, and you are skilled at meeting another person halfway. You grow through others. Alone, you feel half-drawn, and you sometimes hand over decisions, or blame, that properly belong to you.",
  "A knot of planets occupies the house of shared depths. Intimacy, trust, joint resources, loss and whatever lies beneath polite conversation claim a large share of you, and you handle intensity better than most. You see through pretense. Ease and lightness are less familiar, and you may probe, test or hold on where a simpler faith in people would serve.",
  "Your busiest house is the one for far horizons. Travel, study, belief and the search for a larger picture occupy you, and you stay a teacher or a student for life. You think big and inspire others to do the same. The nearby and the practical get overlooked, and you grow restless whenever life narrows to routine.",
  "Planets crowd the summit of your chart, the house of public life. Career, reputation and what you contribute to the world are major themes, and you feel watched, or called, from early on. You carry responsibility well and aim high. Private life competes poorly for your time, and your mood follows your standing more than is comfortable.",
  "Friends and shared hopes get the largest share of your planets. Groups, networks, causes and plans for the future draw much of your attention, and you think naturally in terms of 'we'. You connect people and make a loyal ally. One-to-one closeness gets less of you, and your own wishes sometimes blur into whatever your circle wants.",
  "A large part of you is tucked into the house of withdrawal. Solitude, dreams, the unconscious and work done out of sight matter greatly to you, and you have unusual sympathy for those who suffer unseen. Your inner life is rich. Acting visibly on your own behalf does not come naturally, and you may hide strengths that others would welcome.",
];

/** Where most of the planets fall: above or below the horizon, east or west. */
export const HEMISPHERE: Record<"above" | "below" | "east" | "west", string> = {
  above:
    "Most of your planets sit above the horizon, in the visible half of the sky. Your attention goes outward, toward work, society and events, and you understand yourself largely through what you do in public. You engage readily. Time alone with no audience and no result feels less natural.",
  below:
    "The bulk of your chart lies below the horizon, in the half of the sky hidden at your birth. You live from within: private experience, family and personal meaning count for more than public result. You know your own mind. Being seen is a decision you have to make.",
  east: "Your planets lean toward the eastern, rising side of the chart. You start things yourself, choose your own course, and prefer to act without waiting for an invitation. Self-reliance is a strong habit. Asking for help, or adjusting to someone else's timing, does not come easily to you.",
  west: "The western, setting side of your chart holds most of your planets. Your life takes shape through other people: opportunities come by invitation, and you do your best work in response to what partners, clients or circumstances bring. You adapt gracefully. Acting purely on your own initiative takes more nerve.",
};

/** One element far stronger than the rest, or nearly absent. */
export const ELEMENT_BALANCE: Record<
  "fire" | "earth" | "air" | "water",
  { strong: string; missing: string }
> = {
  fire: {
    strong:
      "Fire dominates your chart, so you run warm: enthusiastic, confident, quick to act and hard to discourage. You trust your instincts and bring life into flat rooms. Patience is thinner. You overlook practical limits and other people's feelings when a vision has hold of you, and you burn through reserves before noticing they are low.",
    missing:
      "Your chart holds little or no fire, the element of confidence and spontaneous drive. Enthusiasm and self-belief do not arrive on their own, so you have to build motivation deliberately. Many people with this lack push themselves into bold gestures to prove they are brave, or keep choosing fiery partners to supply the spark.",
  },
  earth: {
    strong:
      "Earth leads your chart, making you practical, patient and at ease with the physical world. You believe what you can test, finish what you start, and know how to make a plan pay off. People lean on you. Imagination and risk get less room, and you sometimes mistake what is familiar for what is true.",
    missing:
      "Earth, the element of practicality and the body, is scarce in your chart. Schedules, budgets and physical upkeep do not come naturally, and you sometimes feel ungrounded. A common response is to overdo it, becoming fixated on security or routine, or to rely on steady, sensible partners to handle the material side of life.",
  },
  air: {
    strong:
      "Air is your chart's strongest element. You live through ideas, words and social exchange, step back to see situations objectively, and need conversation the way others need food. You are fair-minded and quick. Feelings and bodily needs get analyzed instead of felt, and you sometimes talk yourself out of what you plainly know.",
    missing:
      "Short on air, the element of detachment and verbal thought, your chart makes stepping back a deliberate act. Seeing yourself from outside, or putting an experience into words, takes effort. You may find yourself reading and studying hard, anxious to prove your intelligence, or drawn to articulate friends and partners who do the thinking aloud.",
  },
  water: {
    strong:
      "Water runs through most of your chart. You feel everything, read moods instantly, and form deep, lasting bonds. Empathy is your native language, and people open up around you. Objectivity is harder to come by. You absorb what is not yours, fear what you cannot name, and sometimes drown a simple problem in feeling.",
    missing:
      "Your chart runs dry of water, the element of feeling and empathy. You have emotions, of course, though they are hard to reach or to name, and other people's tears may baffle you. The usual compensations are sudden floods of feeling that take you by surprise, or a pattern of choosing highly emotional partners.",
  },
};

/** One mode far stronger than the rest, or nearly absent. */
export const MODE_BALANCE: Record<
  "cardinal" | "fixed" | "mutable",
  { strong: string; missing: string }
> = {
  cardinal: {
    strong:
      "Cardinal signs, the ones that begin the seasons, lead your chart. You are an initiator: restless when nothing happens, quick to launch a project, call the meeting or make the first move. Things start because of you. Sustaining them interests you less, and you sometimes stir up a crisis just to have something to tackle.",
    missing:
      "Little of your chart falls in the cardinal signs, the ones that start things. Getting going is your sticking point: you carry on or adapt well, yet wait for someone else to open the door. People commonly compensate by forcing dramatic fresh starts, or by attaching themselves to go-getters who set the direction.",
  },
  fixed: {
    strong:
      "Fixed signs outnumber the rest in you. These are the middle-of-the-season signs, and they give you staying power: you commit, persist, and keep your word long after others have wandered off. You are dependable and hard to push around. Change arrives as a threat, and you may defend a position mainly because it is yours.",
    missing:
      "Few of your planets fall in fixed signs, the ones that hold and sustain. You begin and adjust easily, yet seeing something through the long dull middle is hard, and commitments loosen. Some people overcorrect by becoming rigid about one or two things. Others look to steady, immovable partners to be the anchor they lack.",
  },
  mutable: {
    strong:
      "Mutable signs carry most of your chart. They close each season and specialize in adjustment, so you are flexible, quick to learn, and able to see many sides of a question. You get along almost anywhere. Your direction wavers: you scatter attention, change plans midstream, and bend when you meant to stand.",
    missing:
      "Light on mutable signs, the adaptable ones, your chart favors a set course. You know what you want and stick with it, yet bending to circumstances or simply improvising is uncomfortable. People often overcompensate, giving way nervously in small matters, or let versatile partners and friends do the adjusting.",
  },
};

/** The larger figures several planets make together. */
export const PATTERNS: Record<
  "grand_trine" | "t_square" | "grand_cross" | "yod" | "kite" | "mystic_rectangle",
  { name: string; about: string; live: string }
> = {
  grand_trine: {
    name: "Grand Trine",
    about:
      "Three planets sit a third of the circle apart, each in easy contact with the other two, forming a triangle. Usually all three share one element. Astrologers read this as a closed circuit of natural talent: whatever those planets stand for flows without friction. Because nothing resists it, it may go undeveloped, like a fine instrument nobody had to practice.",
    live: "From inside, this feels like something you have always known how to do, so ordinary that you may not count it as an ability. It shelters you in hard times. It also makes coasting very comfortable.",
  },
  t_square: {
    name: "T-Square",
    about:
      "Two planets oppose each other across the chart while a third stands at a right angle to both, making a T. The opposition sets up a tug of war, and the third planet, at the stem, takes the strain. It is the most common driving pattern in astrology and marks people who accomplish things because they cannot leave them alone.",
    live: "You know this one as a recurring pressure, a problem that keeps presenting itself in new clothes. It makes you restless, productive and occasionally exhausted. Much of what you achieve is an answer to it.",
  },
  grand_cross: {
    name: "Grand Cross",
    about:
      "Four planets stand at the four corners of the chart, forming two oppositions that cross at right angles. Every planet is under tension from two sides and faced by a third. Rare and demanding, the pattern describes a life pulled in four directions at once. It builds remarkable endurance and steadiness under strain, along with a sense of always juggling.",
    live: "Living it is like holding the middle of a crossroads while traffic comes from every side. You become very strong and very busy. When one corner gives way, the others wobble, so balance is a daily activity.",
  },
  yod: {
    name: "Yod",
    about:
      "A pair of planets in friendly contact both point across the chart at a third, by way of an awkward angle called the quincunx. The figure looks like a long narrow arrowhead and is nicknamed the Finger of God. Its theme is adjustment: three parts of you that have nothing in common and must keep adapting to one another.",
    live: "A nagging sense of special assignment, without clear instructions, is how this usually registers. Life keeps rerouting you toward the planet at the tip. Over time, the detours start to look like a direction.",
  },
  kite: {
    name: "Kite",
    about:
      "Three planets form an easy triangle, and a fourth sits opposite one corner, in friendly contact with the other two, so the figure gains a spine and tip, like a kite. The triangle supplies the talent, and the opposition gives it tension and something to aim at. It is a gift that gets used, since a challenge is built in.",
    live: "Ease and a pull to do something with it arrive together for you. The planet at the kite's head is where your abilities come to a point, and coasting tempts you less than it tempts others.",
  },
  mystic_rectangle: {
    name: "Mystic Rectangle",
    about:
      "Here four planets form a rectangle: two oppositions laced together by easy contacts along the sides. Each tension in the chart has a helpful planet on either hand, so strain is shared out and put to use. Despite the grand name, its meaning is practical. It describes a person who holds contradictions together and makes them work as a team.",
    live: "In daily life this shows as an ability to stay functional under conflicting demands. Opposite pulls get reconciled almost automatically. The danger is a balance so stable that you never leave it for anything new.",
  },
};

/** How a Grand Trine differs by element. */
export const GRAND_TRINE_ELEMENT: Record<"fire" | "earth" | "air" | "water", string> = {
  fire: "In fire signs, the easy circuit is one of confidence, vitality and faith in yourself. You bounce back fast and inspire others without trying. Because enthusiasm costs you nothing, you may assume things will work out and skip the groundwork.",
  earth:
    "Set in earth signs, the flow is practical. You have a feel for money, materials, timing and getting things done, and stability seems to gather around you. The comfort is real enough that you may never stake it on something uncertain and better.",
  air: "Through the air signs, the gift is mental and social. Ideas link up effortlessly, words come when called, and you move among people with grace. It is possible to live so pleasantly in thought and conversation that nothing gets tested by action.",
  water:
    "Among the water signs, feeling flows without obstruction. You understand people intuitively, comfort them easily, and have a rich inner life to retreat to. The retreat is the hazard: a private world so soothing that outer demands go unanswered.",
};

/** How a T-square differs by mode. */
export const T_SQUARE_MODE: Record<"cardinal" | "fixed" | "mutable", string> = {
  cardinal:
    "In cardinal signs, the four that open the seasons, the pressure pushes outward into action. You respond to tension by doing something, immediately, and your life has a rhythm of crisis and initiative. Much gets started. The pattern eases when you pause to ask whether this fire is yours to fight.",
  fixed:
    "Held in fixed signs, the four in the middle of each season, the tension builds slowly and stays. You resist, endure, dig in, and bring enormous willpower to anything you decide matters. Results are lasting. So are standoffs, since yielding even an inch feels to you like losing the whole field.",
  mutable:
    "Across mutable signs, the four that close each season, the stress turns nervous and mental. You adapt, rethink, juggle and worry, solving problems by changing shape around them. You are resourceful under pressure. The strain shows as scattered effort and indecision, with many answers tried and few kept long.",
};

/** The planet at the pressure point of a T-square or yod. */
export const APEX: Record<Planet, string> = {
  sun: "The tension in this pattern discharges through your sense of self. Conflicts elsewhere in your chart become questions of identity and purpose, and you answer them by standing up and being counted. Pride is the valve, and it runs hot.",
  moon: "All the strain of this figure lands on your feelings. Pressure shows first as mood, appetite, or a sudden wish to go home, and you resolve it by looking after someone. Emotional steadiness is the skill the pattern keeps drilling.",
  mercury:
    "Mind and mouth are where the pressure comes out. You talk, write, plan and worry your way through conflict, and it makes you sharp and articulate. Nerves are the weak point, with thoughts racing long after the day is done.",
  venus:
    "This configuration discharges through your relationships and tastes. Tension elsewhere gets worked out in love, friendship, spending or art, and you feel pressed to keep everyone happy. Charm is the outlet, and overindulgence its faulty twin.",
  mars: "The whole figure fires through your will. Pressure turns straight into action, competition or temper, and you get an enormous amount done under stress. The danger is the hair trigger: force arrives before judgment has finished speaking.",
  jupiter:
    "Strain in this pattern escapes through expansion. Under pressure you take on more, promise more, travel, study or preach, and your faith that things work out grows louder. It lends real buoyancy, and a habit of overreaching whenever life tightens.",
  saturn:
    "The weight of this figure settles on your sense of duty. Tension becomes work, caution and self-denial, and you answer every conflict by taking responsibility for it. You grow highly capable, and carry loads never assigned to you.",
  uranus:
    "Jolts are how this pattern lets go. Pressure builds unseen, then breaks out as a sudden decision, a walkout or an inspired idea, and you upend the stalemate. Freedom is the release. Those around you pay in surprises.",
  neptune:
    "Here the strain leaks through imagination and longing. Under pressure you dream, idealize, give yourself away or drift, and the same channel produces artistry and compassion. The pattern keeps testing whether you are rising above a problem or avoiding it.",
  pluto:
    "Everything in this configuration funnels into your most intense point. Pressure provokes all-or-nothing responses: purging, confronting, taking control, starting over from the ground. You have great power to transform situations. Letting a small matter stay small is the art.",
};

/** The Moon's phase at birth, after Dane Rudhyar's eight types. */
export const MOON_PHASE: Record<
  | "new"
  | "crescent"
  | "first_quarter"
  | "gibbous"
  | "full"
  | "disseminating"
  | "last_quarter"
  | "balsamic",
  { name: string; about: string }
> = {
  new: {
    name: "New Moon",
    about:
      "You were born as the Moon was starting a fresh cycle, hidden in the Sun's glare. The astrologer Dane Rudhyar called this the phase of emergence. You meet life subjectively and on impulse, throwing yourself into things before you know why, and there is something fresh and unfinished about you. People sense a beginner's wholeheartedness. Perspective on yourself arrives late, usually afterward.",
  },
  crescent: {
    name: "Waxing Crescent",
    about:
      "A thin sliver of Moon was pulling away from the Sun on the day you arrived. The crescent phase is about struggle against inertia: something new in you is trying to take hold while the old, a family habit or past pattern, pulls back. You are eager, self-assertive and easily daunted by turns. Your strength comes largely from having to push for your own direction.",
  },
  first_quarter: {
    name: "First Quarter",
    about:
      "At your birth the Moon was half lit and growing, at a right angle to the Sun. Astrologers call this a crisis in action. You are a builder and clearer of ground, happiest with an obstacle to remove or a structure to raise. You act decisively and manage well under pressure. Calm strikes you as stagnation, so you sometimes pick fights with a peaceful day.",
  },
  gibbous: {
    name: "Waxing Gibbous",
    about:
      "Nearly full and still swelling: that was the Moon when you were born. People of this phase are refiners. You want to improve things, yourself above all, and you ask why and how until a method is perfected. You study, analyze and apprentice yourself willingly to anything worth mastering. The shadow side is never quite arriving, with one more revision always due.",
  },
  full: {
    name: "Full Moon",
    about:
      "The Moon stood opposite the Sun, fully lit, as you came into the world. The two lights of your chart face each other, so you see life in pairs: self and other, wish and fact. Relationships are your mirror, and you seek clarity through them. You are unusually aware and objective. Inner division is the price, a sense of being pulled between two halves.",
  },
  disseminating: {
    name: "Disseminating",
    about:
      "Just past full and starting to wane, the Moon at your birth had begun giving its light back. The phase is named for disseminating, the handing on of what the full light revealed. You are a natural teacher, a spreader of ideas and sharer of whatever you have learned. Conviction comes easily. So does crusading, when a belief takes you over and listening stops.",
  },
  last_quarter: {
    name: "Last Quarter",
    about:
      "When you were born the Moon was half lit and shrinking, at its final right angle to the Sun. It has been called a crisis in consciousness. You question inherited ideas, outgrow beliefs, and quietly reorganize your thinking, often well before your outer life shows it. You stand on principle. To others you sometimes seem inflexible, loyal to a future they cannot yet see.",
  },
  balsamic: {
    name: "Balsamic",
    about:
      "Your birth fell in the last days of the lunar month, with only a thin waning crescent left before dawn. The old name for this phase is balsamic, a time of release and seed. You feel things ending and something unformed ahead, and you travel light. You have a reflective, almost prophetic streak. Ordinary ambitions hold you loosely, and you need more solitude than most.",
  },
};

/** Two planets each in the sign the other rules. */
export const MUTUAL_RECEPTION: string =
  "Two of your planets each sit in the sign the other rules, like guests who swapped houses for the season. Each is living by the other's rules and has reason to look after the other's affairs. The tradition treats this as cooperation: the two work as a pair, and what one lacks, the other lends.";

/** The planet every other planet answers to through the chain of sign rulers. */
export const FINAL_DISPOSITOR: Record<Planet, string> = {
  sun: "Each sign has a ruling planet. Trace any planet to its ruler, then that ruler to its own, and every path ends at the central light. Identity has the last word. Whatever you feel, think or want gets one test: whether it is true to you. You gain coherence, and trouble acting against your pride.",
  moon: "Every planet in your chart answers to the planet that rules its sign, and all those lines of command end at the planet of feeling. Plans, arguments and ambitions get settled by whether they sit right in your gut and keep your people safe. Your loyalties never vary, and logic alone rarely moves you.",
  mercury:
    "Signs have ruling planets. Follow those rulers through your chart and they all report to the planet of thought. Nothing is settled until it has been understood and put into words. Desire, mood and duty each get cross-examined. Your character gains a curious, reasoning cast, and a habit of thinking where choosing would do.",
  venus:
    "The chain of sign rulers in your chart, each planet deferring to the next, comes to rest with the planet of love. What you find lovely and worthwhile decides things. Ambition, argument and anger finally serve the wish for harmony. You are agreeable at the core. Choices that must disappoint someone come hardest.",
  mars: "Planets pass their business up a line of sign rulers, and in your chart that line stops at the planet of will. Desire makes the final call. Thoughts, feelings and ideals get converted, eventually, into something to do or fight for. You are decisive at root. Waiting, yielding and leaving well alone come least naturally.",
  jupiter:
    "In your chart the planets that rule each sign form a chain, and it ends with the planet of faith. Meaning has the final say. Every part of you, from habit to private fear, answers to your sense of what life is for. You are hopeful underneath, and let a good story override inconvenient details.",
  saturn:
    "Any planet defers to the ruler of its sign, and at the end of those deferrals the planet of limits holds the gavel. Responsibility decides. Pleasure, impulse and feeling are checked against what is realistic and what you owe. You govern yourself consistently. Permission to enjoy something, unjustified, is what you grant yourself last.",
  uranus:
    "Counting the modern planets as sign rulers, every line of authority in your chart leads to the planet of independence. The part of you that insists on freedom gets the deciding vote. Feelings, loyalties and ambitions get weighed against principle. You stay true to yourself. Ordinary compromise, the kind closeness requires, is a foreign language.",
  neptune:
    "Each planet hands its authority to its sign's ruler, and in your chart it all pools in the planet of dreams. Something intangible decides: a vision, a faith, a feeling of what ought to be. Practical motives quietly serve the ideal. Imagination and compassion guide you, and you are hard to pin to a schedule.",
  pluto:
    "Follow any of your planets from sign ruler to sign ruler, and the trail ends at the planet of depth. Under your thoughts and plans sits one unblinking authority that wants the real thing or nothing. Unexplained needs drive you, and you commit completely. Lightness, and taking people at face value, live nearer your surface.",
};
