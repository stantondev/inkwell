/**
 * Writing prompts: "Need an idea?" in the editor.
 *
 * Two lists:
 *
 *  - WEEKLY_PROMPTS: one a week, the same for everyone, in this order,
 *    starting the week of Monday 7 December 2026 (UTC). Nobody has to post
 *    it and nothing runs in the background: the week picks the prompt.
 *    When the list is used up it starts again from the first.
 *    `weeklyStatus()` says how many weeks are left; Admin shows a note when
 *    that gets low. **Add new weekly prompts at the END, never in the
 *    middle**, or every later week's prompt changes.
 *
 *  - EVERYDAY_PROMPTS: drawn at random by "Another prompt", by kind. Each
 *    browser sees every prompt of a kind once before any comes round again
 *    (`drawPrompt`). Add anywhere.
 *
 * An entry written from a prompt stores the prompt's id
 * (`entries.writing_prompt`), so **never change or reuse an id**; edit the
 * title or the wording freely. Ids are lowercase letters, digits and
 * hyphens, at most 60 characters (the API checks the shape), and must not
 * be one of RESERVED_IDS (other things `/editor?prompt=` already means).
 *
 * Prompts go above the page as a card, never into the entry's text.
 */

export type PromptKind = "memory" | "today" | "letter" | "list" | "opinion" | "imagine";

export interface WritingPrompt {
  id: string;
  title: string;
  prompt: string;
  kind: PromptKind;
}

export const PROMPT_KINDS: { id: PromptKind; label: string }[] = [
  { id: "memory", label: "A memory" },
  { id: "today", label: "Today" },
  { id: "letter", label: "A letter" },
  { id: "list", label: "A list" },
  { id: "opinion", label: "An opinion" },
  { id: "imagine", label: "Imagine" },
];

/** What `/editor?prompt=` already means; no prompt may use these as its id. */
export const RESERVED_IDS = ["week", "welcome", "halloween", "holidays"];

type Row = [id: string, kind: PromptKind, title: string, prompt: string];

const rows = (list: Row[]): WritingPrompt[] => list.map(([id, kind, title, prompt]) => ({ id, kind, title, prompt }));

// ── One a week, in this order. Add to the end. ──────────────────────────────
export const WEEKLY_PROMPTS: WritingPrompt[] = rows([
  ["w-the-kitchen-table", "memory", "The kitchen table", "Describe a table you've sat at many times. Who sat where, and what got said there?"],
  ["w-changed-my-mind", "opinion", "Something I changed my mind about", "A belief, a food, a person, a band. What did you think before, and what turned you?"],
  ["w-year-in-small-things", "list", "The year in small things", "Not the headlines of your year. The small things: a habit, a walk, a phrase you picked up. List them, or pick one and stay with it."],
  ["w-carrying-forward", "today", "What I'm carrying forward", "One thing from this year you're taking with you, and one you're leaving behind."],
  ["w-a-beginning", "memory", "A beginning", "Write about the start of something: a job, a friendship, a notebook, a move. What didn't you know yet?"],
  ["w-the-view-from-here", "today", "The view from here", "Describe exactly what you can see from where you're sitting. Then say what the view doesn't show."],
  ["w-a-teacher", "memory", "A teacher", "Someone who taught you something, in a classroom or not. What do you still do because of them?"],
  ["w-first-place-that-was-mine", "memory", "The first place that was mine", "A bedroom, a desk, a car, a corner. What did you put on the walls?"],
  ["w-an-ordinary-day", "today", "An ordinary day", "Write down a completely ordinary day in detail. In ten years it will be the hardest kind to remember."],
  ["w-something-i-make", "today", "Something I make", "Bread, playlists, spreadsheets, trouble. How did you learn, and who taught you?"],
  ["w-letter-never-sent", "letter", "A letter I never sent", "Write it here. You don't have to send this one either."],
  ["w-song-that-takes-me-back", "memory", "The song that takes me back", "One song, one place, one year. Put them together."],
  ["w-what-i-was-afraid-of", "memory", "What I was afraid of", "A fear you had as a child, or last year. What became of it?"],
  ["w-walk-i-know-by-heart", "today", "A walk I know by heart", "Take us along a route you could do with your eyes closed."],
  ["w-advice-i-ignored", "memory", "The best advice I ignored", "Who gave it, why didn't you listen, and were they right?"],
  ["w-a-meal-worth-remembering", "memory", "A meal worth remembering", "Not necessarily the best food. The one you'd go back to. Who was there?"],
  ["w-where-im-from", "memory", "Where I'm from", "Answer it however you like: a town, a family, a language, a smell."],
  ["w-something-im-learning", "today", "Something I'm learning", "What are you bad at right now, on purpose?"],
  ["w-a-stranger-i-think-about", "memory", "A stranger I still think about", "Someone you met once, or never spoke to at all."],
  ["w-the-thing-i-keep", "today", "The thing I keep", "An object you've held on to for no practical reason. Where does it live, and why can't it go?"],
  ["w-a-small-joy", "today", "A small joy", "Something that made this week slightly better. Stay with it for a paragraph."],
  ["w-what-id-tell-a-newcomer", "opinion", "What I'd tell a newcomer", "To your town, your job, your hobby, your family. The things nobody writes down."],
  ["w-a-place-that-no-longer-exists", "memory", "A place that no longer exists", "A shop, a house, a field, a website. Rebuild it from memory."],
  ["w-my-hands", "today", "My hands", "What do they do all day? What did they use to do? Whose do they look like?"],
  ["w-a-book-at-the-right-time", "memory", "A book that found me at the right time", "What was happening in your life, and what did it say to you?"],
  ["w-the-weather-today", "today", "The weather today", "Start with what's outside the window and see where it goes."],
  ["w-something-i-got-wrong", "memory", "Something I got wrong", "A mistake, a misjudgment, a wrong turn. Tell it kindly."],
  ["w-who-i-was-at-seventeen", "memory", "Who I was at seventeen", "What did they want? What would they make of you now?"],
  ["w-a-sound-i-miss", "memory", "A sound I miss", "A voice, a dial tone, a door, a street. What did it mean was about to happen?"],
  ["w-the-work-i-do", "today", "The work I do", "Explain what you actually do all day to someone who has never seen it."],
  ["w-a-tradition", "opinion", "A tradition", "One you kept, one you dropped, or one you'd like to start."],
  ["w-what-i-notice-now", "today", "What I notice now", "Something you pay attention to these days that you once walked straight past."],
  ["w-a-journey", "memory", "A journey", "A trip that changed something, or one where everything went wrong."],
  ["w-the-neighbours", "memory", "The neighbours", "Now or long ago. What did you know about each other without ever saying it?"],
  ["w-something-borrowed", "memory", "Something borrowed", "A thing you borrowed and never gave back, or lent and never saw again."],
  ["w-a-photograph-i-dont-have", "memory", "A photograph I don't have", "A moment nobody took a picture of. Describe the photo that should exist."],
  ["w-what-rest-looks-like", "today", "What rest looks like", "When did you last feel properly rested? What would it take?"],
  ["w-a-long-friendship", "memory", "A long friendship", "How did you meet, and what has kept it going?"],
  ["w-the-first-job", "memory", "The first job", "What did it pay, what did it smell like, and what did it teach you about people?"],
  ["w-something-i-believe", "opinion", "Something I believe", "A conviction, big or small. Where did you get it?"],
  ["w-a-room-at-night", "today", "A room at night", "Pick a room you know and describe it after everyone has gone to bed."],
  ["w-what-i-wanted-to-be", "memory", "What I wanted to be", "When you were small, what was the plan? What's left of it?"],
  ["w-a-kindness", "memory", "A kindness", "One you received and haven't forgotten."],
  ["w-the-things-i-carry", "list", "The things I carry", "Empty your bag or your pockets onto the page. What do they say about your days?"],
  ["w-a-hard-goodbye", "memory", "A hard goodbye", "To a person, a place, a pet, or a version of yourself."],
  ["w-what-home-smells-like", "memory", "What home smells like", "Start with a smell and follow it to a room."],
  ["w-id-like-to-be-better-at", "today", "Something I'd like to be better at", "Not a resolution. Just an honest wish."],
  ["w-a-piece-of-clothing", "memory", "A piece of clothing", "The coat, the shirt, the shoes. Where has it been with you?"],
  ["w-the-family-story", "memory", "The family story", "The one that gets told every time. Tell it your way, and say what you think really happened."],
  ["w-an-hour-id-like-back", "memory", "An hour I'd like back", "To live again, or to spend differently."],
  ["w-a-place-i-go-to-think", "today", "A place I go to think", "Where is it, and what do you take there?"],
  ["w-something-that-made-me-laugh", "memory", "Something that made me laugh", "Recently or years ago. Try to make us laugh too."],
  ["w-the-road-not-taken", "imagine", "The road not taken", "A choice you nearly made. Follow that other life for a page."],
  ["w-what-ive-stopped-doing", "today", "What I've stopped doing", "A habit, a hobby, a worry. Do you miss it?"],
  ["w-a-voice", "memory", "A voice", "Describe how someone you love sounds, so that we could pick them out of a crowd."],
  ["w-the-season-im-in", "today", "The season I'm in", "Outside, or in your life. What's ending, and what's starting?"],
  ["w-something-i-repaired", "memory", "Something I repaired", "A bike, a friendship, a wall. How does the mend look now?"],
  ["w-a-question-i-cant-answer", "opinion", "A question I can't answer", "Ask it properly. You don't have to solve it."],
  ["w-what-the-morning-is-like", "today", "What the morning is like", "From waking to the first real thing you do. Leave nothing out."],
  ["w-a-gift", "memory", "A gift", "The best one you ever gave. How did you know?"],
  ["w-the-town-i-know-best", "today", "The town I know best", "Give us a tour that isn't in any guide."],
  ["w-something-im-waiting-for", "today", "Something I'm waiting for", "Big or small. What will you do the day it arrives?"],
  ["w-a-lesson-from-an-animal", "memory", "A lesson from an animal", "A pet, a bird at the window, a spider in the bath."],
  ["w-remember-about-this-week", "today", "What I'd like to remember about this week", "Write it down now, while it's still close."],
  ["w-a-door", "memory", "A door", "One you walked through, and everything was different on the other side."],
  ["w-thank-you", "letter", "Thank you", "Write to someone who will never know how much it mattered."],
]);

// ── Drawn at random, by kind. ───────────────────────────────────────────────
export const EVERYDAY_PROMPTS: WritingPrompt[] = rows([
  // A memory
  ["a-phone-number-i-still-know", "memory", "A phone number I still know", "Whose was it? Dial it in your head and say who answers."],
  ["the-school-lunch-table", "memory", "The school lunch table", "Where did you sit, who with, and what was in the bag?"],
  ["the-car-we-had", "memory", "The car we had", "Its colour, its smell, the thing that never worked. Where did it take you?"],
  ["a-scar", "memory", "A scar", "Every scar has a story. Tell one of yours."],
  ["a-storm", "memory", "A storm", "One you remember. Where were you when it hit?"],
  ["a-grandparents-house", "memory", "A grandparent's house", "Go room by room. What were you not allowed to touch?"],
  ["the-first-music-i-paid-for", "memory", "The first music I paid for", "What was it, where did you get it, and can you still stand it?"],
  ["the-summer-that-went-on-forever", "memory", "The summer that went on forever", "How old were you, and what did the days consist of?"],
  ["getting-lost", "memory", "Getting lost", "A time you had no idea where you were. How did you get back?"],
  ["the-best-seat", "memory", "The best seat", "A window, a step, a branch, the back of the bus. Where did you like to sit as a child?"],
  ["a-game-we-invented", "memory", "A game we invented", "The rules, the arguments, and who always won."],
  ["the-night-i-stayed-up", "memory", "The night I stayed up", "A night you saw the sun come up. Why?"],
  ["a-haircut", "memory", "A haircut", "The one you regretted, or the one that changed things."],
  ["moving-day", "memory", "Moving day", "Boxes, a van, an empty room. What was the last thing you looked at?"],
  ["something-i-broke", "memory", "Something I broke", "And whether anyone found out."],
  ["the-first-time-i-felt-grown-up", "memory", "The first time I felt grown up", "What happened, and did the feeling last?"],
  ["a-note-someone-left-me", "memory", "A note someone left me", "On a fridge, in a book, under a windscreen wiper. What did it say?"],
  ["the-shop-on-the-corner", "memory", "The shop on the corner", "What did you buy there, and who was behind the counter?"],
  ["a-birthday", "memory", "A birthday", "Not the best or the worst. The one you remember most clearly."],
  ["what-we-watched", "memory", "What we watched", "The programme your household never missed. Who sat where?"],
  ["a-smell-from-childhood", "memory", "A smell from childhood", "Name it, then say where you are when it comes back."],
  ["the-pet", "memory", "The pet", "One you had, or the one you weren't allowed."],
  ["a-small-lie", "memory", "A small lie", "One you told long ago. Did it work?"],
  ["the-way-to-school", "memory", "The way to school", "How did you get there, and what did you pass?"],
  ["something-i-won", "memory", "Something I won", "A raffle, a race, an argument. What did you do with the prize?"],
  ["the-last-day", "memory", "The last day", "Of a school, a job, a house. Did you know it was the last?"],

  // Today
  ["right-now", "today", "Right now", "Where are you, what can you hear, and what were you doing five minutes ago?"],
  ["three-things-from-today", "today", "Three things from today", "Three things that happened, however small. One line each, or a paragraph on the best one."],
  ["what-i-ate", "today", "What I ate", "Describe your last meal as if it mattered. It might."],
  ["overheard", "today", "Overheard", "Something you overheard lately. What do you imagine was going on?"],
  ["the-to-do-list", "today", "The to-do list", "Write the list, then write about the item that has been on it longest."],
  ["whats-on-my-desk", "today", "What's on my desk", "Or the table, or the bed. Describe everything within reach."],
  ["news-from-my-street", "today", "News from my street", "What has changed where you live this month? A new sign, a fallen tree, a neighbour's car."],
  ["what-im-reading", "today", "What I'm reading", "Or watching, or listening to. What is it doing to you?"],
  ["a-conversation-i-keep-replaying", "today", "A conversation I keep replaying", "Write what was said. Then what you wish you'd said."],
  ["how-im-really-doing", "today", "How I'm really doing", "The answer you don't give when people ask in passing."],
  ["the-last-thing-i-bought", "today", "The last thing I bought", "What was it, and was it worth it?"],
  ["the-light-today", "today", "The light today", "What time is it, and what is the light doing?"],
  ["something-im-putting-off", "today", "Something I'm putting off", "Why? Be honest. Nobody is marking this."],
  ["the-way-to-work", "today", "The way to work", "Or the walk from bed to desk. What do you pass every day without looking?"],
  ["whats-in-the-fridge", "today", "What's in the fridge", "Open it and report. What does it say about your week?"],
  ["a-small-win", "today", "A small win", "Something that went right recently. Give it more credit than you did at the time."],
  ["what-im-looking-forward-to", "today", "What I'm looking forward to", "Tonight, this weekend, next year."],
  ["the-last-photo-i-took", "today", "The last photo I took", "Why did you take it? What's just out of frame?"],
  ["ten-minutes", "today", "Ten minutes", "Set a timer for ten minutes and write down whatever is on your mind. Don't stop to tidy."],
  ["who-i-talked-to-today", "today", "Who I talked to today", "List them. Which conversation is still with you?"],
  ["head-to-toe", "today", "Head to toe", "A report from your body, top to bottom. How is everything?"],
  ["noticed-on-the-way", "today", "Noticed on the way", "One detail from outside today that you'd otherwise have forgotten by Friday."],
  ["on-repeat", "today", "On repeat", "What have you been playing over and over, and why now?"],
  ["something-that-annoyed-me", "today", "Something that annoyed me", "Get it out. Then decide whether it deserved it."],
  ["the-best-part-of-today", "today", "The best part of today", "Even if today wasn't much. Especially then."],

  // A letter
  ["to-my-younger-self", "letter", "To my younger self", "Pick an age. What do they need to hear, and what would you keep quiet about?"],
  ["to-whoever-lives-here-next", "letter", "To whoever lives here next", "A letter to the next person in your home. What should they know about the place?"],
  ["to-someone-i-lost-touch-with", "letter", "To someone I've lost touch with", "No need to explain the silence. Just tell them what has happened."],
  ["to-a-teacher", "letter", "To a teacher", "Tell them what stuck."],
  ["to-me-in-ten-years", "letter", "To me, in ten years", "What do you hope you've kept?"],
  ["to-a-place", "letter", "To a place", "A town, a house, a river. Write to it as if it could read."],
  ["to-someone-im-still-arguing-with", "letter", "To someone I'm still arguing with in my head", "Make your case. Then let them answer."],
  ["to-a-writer", "letter", "To a writer", "Someone whose book or song or post meant something to you. Tell them why."],
  ["to-my-body", "letter", "To my body", "An apology, a thank-you, or a list of complaints."],
  ["to-a-friend-about-nothing", "letter", "To a friend, about nothing", "The kind of letter that just says what you've been up to."],
  ["to-a-stranger-who-was-kind", "letter", "To a stranger who was kind", "They'll never read it. Write it anyway."],
  ["to-whoever-finds-this", "letter", "To whoever finds this", "Imagine this page being read in fifty years. What should they know about now?"],
  ["to-a-pet", "letter", "To a pet", "Present or past. Say the things they couldn't have understood."],
  ["to-my-parents-at-my-age", "letter", "To my parents at my age", "Write to them as they were when they were as old as you are now."],
  ["to-someone-i-admire-from-afar", "letter", "To someone I admire from afar", "You've never met. What would you want them to know?"],
  ["to-my-hometown", "letter", "To my hometown", "What do you owe it, and what does it owe you?"],
  ["to-a-child-i-know", "letter", "To a child I know", "For them to read when they're grown."],
  ["to-my-first-crush", "letter", "To my first crush", "Keep it gentle. You were both very young."],
  ["to-whoever-needs-to-hear-it", "letter", "To whoever needs to hear it", "A letter of encouragement, addressed to no one in particular."],
  ["to-someone-i-owe-an-apology", "letter", "To someone I owe an apology", "Say it plainly. You can decide later whether to send it."],
  ["the-apology-id-like", "letter", "The apology I'd like", "Write the apology you wish someone would give you."],
  ["to-something-i-gave-up", "letter", "To something I gave up", "A sport, an instrument, a plan. No hard feelings?"],
  ["to-this-month", "letter", "To this month", "Address the month you're in. How has it treated you so far?"],
  ["to-a-future-pen-pal", "letter", "To a future pen pal", "Introduce yourself to someone you haven't met. What would you like them to ask you about?"],
  ["a-thank-you-note", "letter", "A thank-you note", "For something small that nobody thanked them for."],
  ["to-the-house-i-grew-up-in", "letter", "To the house I grew up in", "Who lives there now? What would you ask the walls?"],

  // A list
  ["ten-things-i-know-for-sure", "list", "Ten things I know for sure", "Number them. It's harder than it sounds."],
  ["learned-the-hard-way", "list", "Things I learned the hard way", "One line each, or tell the story behind the worst one."],
  ["places-ive-slept", "list", "Places I've slept", "Beds, sofas, tents, airports. List them, and stop at the one with a story."],
  ["jobs-ive-had", "list", "Jobs I've had", "All of them, paid or not, with one detail each."],
  ["everywhere-ive-lived", "list", "Everywhere I've lived", "Addresses, or just descriptions. One line each."],
  ["small-pleasures", "list", "Small pleasures", "List twenty. Don't stop to rank them."],
  ["words-i-like", "list", "Words I like", "For their sound or their meaning. Where did you first meet them?"],
  ["foods-id-miss", "list", "Foods I'd miss", "If you could never have them again. Say who makes each one best."],
  ["people-who-shaped-me", "list", "People who shaped me", "Names, and one sentence each."],
  ["what-id-save", "list", "What I'd save", "The people and the pets are safe. Which five things do you grab?"],
  ["rules-i-live-by", "list", "Rules I live by", "The unofficial ones."],
  ["things-im-not-good-at", "list", "Things I'm not good at", "A cheerful inventory."],
  ["sounds-of-my-street", "list", "Sounds of my street", "From first thing in the morning to last thing at night."],
  ["books-i-havent-read", "list", "Books on my shelf I haven't read", "And why each one is still there."],
  ["a-free-day", "list", "A free day", "No duties, no guilt. Plan it hour by hour."],
  ["things-my-family-says", "list", "Things my family says", "Sayings, nicknames, the words that only make sense at home."],
  ["firsts", "list", "Firsts", "First film at the cinema, first friend, first heartbreak, first pay. List as many as you can date."],
  ["questions-id-like-answered", "list", "Questions I'd like answered", "Big ones and silly ones, side by side."],
  ["better-than-it-used-to-be", "list", "Better than it used to be", "Things that have improved in your lifetime."],
  ["better-before", "list", "Better before", "Things that were better the old way. Be fair."],
  ["five-smells", "list", "Five smells", "And where each one takes you."],
  ["ten-objects-from-this-year", "list", "Ten objects from this year", "If you had to put this year in a box, what goes in?"],
  ["when-nobodys-watching", "list", "When nobody's watching", "The things you do when you have the place to yourself."],
  ["the-contents-of-a-drawer", "list", "The contents of a drawer", "Pick the messiest drawer you own. List everything."],
  ["people-ive-been", "list", "People I've been", "The versions of you, by year or by haircut."],
  ["tiny-things-im-grateful-for", "list", "Tiny things I'm grateful for", "The smaller the better."],
  ["songs-for-a-long-drive", "list", "Songs for a long drive", "A playlist, with reasons."],

  // An opinion
  ["a-hill-ill-die-on", "opinion", "A hill I'll die on", "A small, strong opinion. Defend it."],
  ["overrated", "opinion", "Overrated", "Something everyone loves and you don't. Make your case politely."],
  ["underrated", "opinion", "Underrated", "Something that deserves more love than it gets."],
  ["a-good-neighbour", "opinion", "A good neighbour", "What makes one? Have you been one?"],
  ["the-right-way-to-do-it", "opinion", "The right way to do it", "Tea, toast, loading a dishwasher. Lay down the law."],
  ["what-id-change-about-my-town", "opinion", "What I'd change about my town", "One thing. And one thing you'd never let anyone touch."],
  ["a-rule-id-abolish", "opinion", "A rule I'd abolish", "At work, at home, or anywhere. What would happen next?"],
  ["what-school-should-teach", "opinion", "What school should teach", "The lesson you needed and never got."],
  ["in-praise-of-the-unfashionable", "opinion", "In praise of something unfashionable", "A habit, a hobby, a kind of music. Say why it's good."],
  ["the-best-age-to-be", "opinion", "The best age to be", "Which is it, and how do you know?"],
  ["what-makes-a-home", "opinion", "What makes a home", "Not a house. A home."],
  ["a-book-everyone-should-read", "opinion", "A book everyone should read", "And why most of them won't."],
  ["me-and-my-phone", "opinion", "Me and my phone", "Honestly. What does it give you, and what does it take?"],
  ["early-or-late", "opinion", "Early or late", "Which are you, and what do you think of the other kind?"],
  ["what-a-good-day-needs", "opinion", "What a good day needs", "The ingredients, in order of importance."],
  ["loved-it-once", "opinion", "Loved it once", "Something you used to love and now can't stand. What changed, you or it?"],
  ["the-case-for-doing-nothing", "opinion", "The case for doing nothing", "Argue for it. Take your time."],
  ["what-happens-next", "opinion", "What happens next", "For your street, your work, the world. A forecast."],
  ["good-manners", "opinion", "Good manners", "What are they, really? Which ones still matter?"],
  ["why-i-write", "opinion", "Why I write", "Or why you'd like to. Who is it for?"],
  ["what-we-owe-each-other", "opinion", "What we owe each other", "Friends, strangers, the person behind you in the queue."],
  ["the-best-thing-about-getting-older", "opinion", "The best thing about getting older", "There is one. Find it."],
  ["something-the-internet-got-right", "opinion", "Something the internet got right", "It can't all be bad."],
  ["if-i-ran-things-for-a-day", "opinion", "If I ran things for a day", "Your first three decisions, and who would complain."],
  ["a-word-thats-been-ruined", "opinion", "A word that's been ruined", "It used to mean something. What happened to it?"],
  ["a-good-ending", "opinion", "A good ending", "In a book, a film, a job, a friendship. What makes one?"],
  ["town-or-country", "opinion", "Town or country", "Where do you belong, and what do you miss about the other?"],
  ["advice-nobody-asked-for", "opinion", "Advice nobody asked for", "Give it anyway."],

  // Imagine
  ["the-door-that-wasnt-there", "imagine", "The door that wasn't there yesterday", "You notice a door in a wall you pass every day. Go through it."],
  ["someone-elses-evening", "imagine", "Someone else's evening", "Pick a person you saw today and write the rest of their day."],
  ["the-house-at-the-end-of-the-road", "imagine", "The house at the end of the road", "Every town has one. Who lives there?"],
  ["a-letter-arrives", "imagine", "A letter arrives", "It's addressed to you, in handwriting you don't recognise. What does it say?"],
  ["if-my-pet-kept-a-journal", "imagine", "If my pet kept a journal", "Or the pigeon outside, or the spider in the corner. Today's entry."],
  ["the-last-shop-open", "imagine", "The last shop open", "It's late and everything is closed but one shop. What does it sell?"],
  ["an-object-tells-its-story", "imagine", "An object tells its story", "Pick something in the room and let it speak."],
  ["fifty-years-from-now", "imagine", "Fifty years from now", "Describe an ordinary morning, half a century on."],
  ["the-other-me", "imagine", "The other me", "The you who took the other job, stayed in that town, said yes. How are they doing?"],
  ["a-stranger-on-a-train", "imagine", "A stranger on a train", "They sit down opposite and put something unexpected on the table."],
  ["the-museum-of-my-life", "imagine", "The museum of my life", "Walk us through the exhibits. What's in the gift shop?"],
  ["one-wish-with-a-catch", "imagine", "One wish, with a catch", "You get the wish. What's the catch, and do you take it?"],
  ["a-town-with-one-strange-rule", "imagine", "A town with one strange rule", "What is the rule, and what happens to people who break it?"],
  ["a-message-in-a-bottle", "imagine", "A message in a bottle", "You find one. Or you send one. What does it say?"],
  ["nobody-had-touched-the-piano", "imagine", "First line", "Begin with: “Nobody had touched the piano in years.” See where it goes."],
  ["the-lighthouse-keepers-log", "imagine", "The lighthouse keeper's log", "Three short entries from someone who lives alone with the sea."],
  ["two-things-talking", "imagine", "Two things talking", "The kettle and the fridge. The moon and a streetlight. Write their conversation."],
  ["one-day-again", "imagine", "One day, again", "You may live one day of your life again, changing nothing. Which one, and why?"],
  ["whats-under-the-lake", "imagine", "What's under the lake", "The water is low this year, and something is showing."],
  ["a-recipe-for-something-that-isnt-food", "imagine", "A recipe for something that isn't food", "A good Sunday, a long friendship, a bad mood. Ingredients and method."],
  ["the-neighbours-secret", "imagine", "The neighbour's secret", "Invent one. Make it kind."],
  ["a-postcard-from-somewhere-impossible", "imagine", "A postcard from somewhere impossible", "The bottom of the sea, the year 1650, the inside of a clock. Wish you were here."],
  ["the-night-the-power-went-out", "imagine", "The night the power went out", "Real or invented. What did people do?"],
  ["instructions", "imagine", "Instructions", "Write instructions for something that has none: falling asleep, missing someone, leaving a party."],
  ["an-invented-holiday", "imagine", "An invented holiday", "What does it celebrate, what do people eat, and what always goes wrong?"],
]);

export const ALL_PROMPTS: WritingPrompt[] = [...WEEKLY_PROMPTS, ...EVERYDAY_PROMPTS];

/**
 * Prompts that belong to an occasion with its own page to write them on
 * (`/new-year`). They have a page here listing what people shared, but are
 * never drawn, never a weekly prompt, and are written from `at`.
 */
export const OCCASION_PROMPTS: (WritingPrompt & { at: string })[] = [
  { id: "new-year-2027", kind: "imagine", title: "What do you want from 2027?", prompt: "Look back at the year that\u2019s closing, let go of what you\u2019re done carrying, and put the next one on paper.", at: "/new-year" },
];

/** Where an occasion's prompt is written from, or null for an ordinary prompt. */
export function occasionPage(id: string): string | null {
  return OCCASION_PROMPTS.find((p) => p.id === id)?.at ?? null;
}

const BY_ID = new Map([...ALL_PROMPTS, ...OCCASION_PROMPTS].map((p) => [p.id, p]));

/** The prompt with this id, or null (an id from an older or newer copy of the list). */
export function promptById(id: string | null | undefined): WritingPrompt | null {
  return (id && BY_ID.get(id)) || null;
}

// ── The weekly prompt ───────────────────────────────────────────────────────

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
/** Monday 7 December 2026, 00:00 UTC: the first week. */
export const FIRST_WEEK = Date.UTC(2026, 11, 7);

/** Whole weeks since the first one (0 for the first week and anything before it). */
export function weekNumber(now: Date = new Date()): number {
  return Math.max(0, Math.floor((now.getTime() - FIRST_WEEK) / WEEK_MS));
}

function positionIn(week: number): number {
  return week % WEEKLY_PROMPTS.length;
}

/** This week's prompt: the same for everyone, changing on Mondays (UTC). */
export function weeklyPrompt(now: Date = new Date()): WritingPrompt {
  return WEEKLY_PROMPTS[positionIn(weekNumber(now))];
}

export function isWeeklyPrompt(id: string): boolean {
  return WEEKLY_PROMPTS.some((p) => p.id === id);
}

/** The Monday a week number starts on. */
export function weekStart(week: number): Date {
  return new Date(FIRST_WEEK + week * WEEK_MS);
}

/**
 * When a weekly prompt was last the prompt of the week (its Monday), or null
 * if its turn hasn't come yet or it isn't a weekly prompt.
 */
export function lastWeekOf(id: string, now: Date = new Date()): Date | null {
  const position = WEEKLY_PROMPTS.findIndex((p) => p.id === id);
  if (position < 0) return null;
  const current = weekNumber(now);
  const n = WEEKLY_PROMPTS.length;
  // The latest week <= current whose position is this prompt's.
  const week = current - (((current - position) % n) + n) % n;
  return week < 0 ? null : weekStart(week);
}

/**
 * The prompt with this id if people can be shown it yet: any everyday
 * prompt, or a weekly one whose week has come. (Weekly prompts aren't
 * secret, but each should arrive in its own week.)
 */
export function openPrompt(id: string | null | undefined, now: Date = new Date()): WritingPrompt | null {
  const prompt = promptById(id);
  if (!prompt) return null;
  if (isWeeklyPrompt(prompt.id) && !lastWeekOf(prompt.id, now)) return null;
  return prompt;
}

/** Earlier weeks' prompts, newest first (not this week's), each with its Monday. */
export function earlierWeeklyPrompts(now: Date = new Date(), limit = 8): { prompt: WritingPrompt; monday: Date }[] {
  const current = weekNumber(now);
  const out: { prompt: WritingPrompt; monday: Date }[] = [];
  for (let week = current - 1; week >= 0 && out.length < limit; week--) {
    out.push({ prompt: WEEKLY_PROMPTS[positionIn(week)], monday: weekStart(week) });
  }
  return out;
}

/**
 * How the weekly list stands: how many more weeks have a prompt that hasn't
 * been used yet (not counting this week), and whether the list has already
 * started again from the first.
 */
export function weeklyStatus(now: Date = new Date()): { week: number; total: number; weeksLeft: number; repeating: boolean; lastFreshMonday: Date } {
  const week = weekNumber(now);
  const total = WEEKLY_PROMPTS.length;
  return {
    week,
    total,
    weeksLeft: Math.max(0, total - 1 - week),
    repeating: week >= total,
    lastFreshMonday: weekStart(total - 1),
  };
}

/** Weeks of unused weekly prompts left at which Admin starts saying so. */
export const WEEKLY_LOW_WATER = 8;

/**
 * The note for Admin when the weekly list is nearly used up (or has started
 * again), or null while there's plenty. This is the "watch": new weekly
 * prompts go at the end of WEEKLY_PROMPTS.
 */
export function weeklyPromptsNote(now: Date = new Date()): string | null {
  const { weeksLeft, repeating, lastFreshMonday } = weeklyStatus(now);
  if (repeating) {
    return "The weekly writing prompts have all been used and are going round again from the first. Ask Claude to write more: new ones go at the end of the list.";
  }
  if (weeksLeft > WEEKLY_LOW_WATER) return null;
  const last = `the last new one is for the week of ${weekLabel(lastFreshMonday)}`;
  if (weeksLeft === 0) {
    return `This is the last week with a new weekly writing prompt. From next week they start again from the first. Ask Claude to write more.`;
  }
  return `New weekly writing prompts run out in ${weeksLeft} ${weeksLeft === 1 ? "week" : "weeks"} (${last}). After that they start again from the first. Ask Claude to write more.`;
}

/** "December 7 to 13", "December 28 to January 3": the week a Monday starts, in UTC. */
export function weekLabel(monday: Date): string {
  const sunday = new Date(monday.getTime() + 6 * 24 * 60 * 60 * 1000);
  const month = (d: Date) => d.toLocaleDateString("en-US", { month: "long", timeZone: "UTC" });
  const from = `${month(monday)} ${monday.getUTCDate()}`;
  const to = monday.getUTCMonth() === sunday.getUTCMonth() ? `${sunday.getUTCDate()}` : `${month(sunday)} ${sunday.getUTCDate()}`;
  return `${from} to ${to}`;
}

// ── Drawing an everyday prompt ──────────────────────────────────────────────

/**
 * A prompt the writer hasn't been shown yet: of one kind, or of any kind.
 * `seen` is the ids already shown (see `rememberSeen`); when every prompt of
 * the kind has been seen, they all come round again, never the one on the
 * card now. `random` is injectable for tests.
 */
export function drawPrompt(
  kind: PromptKind | null,
  seen: readonly string[],
  current: string | null = null,
  random: () => number = Math.random,
): WritingPrompt {
  const pool = kind ? EVERYDAY_PROMPTS.filter((p) => p.kind === kind) : EVERYDAY_PROMPTS;
  const seenSet = new Set(seen);
  let fresh = pool.filter((p) => !seenSet.has(p.id) && p.id !== current);
  if (fresh.length === 0) fresh = pool.filter((p) => p.id !== current);
  if (fresh.length === 0) fresh = pool;
  return fresh[Math.floor(random() * fresh.length)];
}

/**
 * `seen` with one more prompt in it. When that completes a kind (or, with no
 * kind, the whole list), that kind's ids are dropped so it starts over.
 */
export function rememberSeen(seen: readonly string[], shown: WritingPrompt, kind: PromptKind | null): string[] {
  const next = seen.includes(shown.id) ? [...seen] : [...seen, shown.id];
  const pool = kind ? EVERYDAY_PROMPTS.filter((p) => p.kind === kind) : EVERYDAY_PROMPTS;
  const set = new Set(next);
  if (pool.every((p) => set.has(p.id))) {
    const drop = new Set(pool.map((p) => p.id));
    // Keep the one just shown, so it isn't the first to come round again.
    return next.filter((id) => !drop.has(id) || id === shown.id);
  }
  return next;
}

const SEEN_KEY = "inkwell-prompts-seen";

export function loadSeen(): string[] {
  try {
    const raw = JSON.parse(window.localStorage.getItem(SEEN_KEY) || "[]");
    return Array.isArray(raw) ? raw.filter((x): x is string => typeof x === "string").slice(-1000) : [];
  } catch {
    return [];
  }
}

export function saveSeen(seen: readonly string[]): void {
  try {
    window.localStorage.setItem(SEEN_KEY, JSON.stringify(seen));
  } catch {
    // Private mode or a full disk: prompts may repeat sooner, nothing else.
  }
}
