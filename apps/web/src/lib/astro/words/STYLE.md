# Writing the birth chart library (read fully before writing)

You are writing part of Inkwell's birth chart interpretation library: pre-written texts
picked by where a person's planets are. A reader sees 60 to 100 of these on one page, so
the two failures to avoid above all are (1) texts that sound alike and (2) texts that
state astrology jargon without saying what it means in a life.

## Substance
- Draw on the real astrological tradition: Hellenistic and medieval sources (rulership,
  dignity, sect, houses as topics), and modern psychological astrology (Rudhyar, Greene,
  Arroyo, Hand, Sasportas, Tompkins, Forrest). Each text must say what a competent
  astrologer would actually say about THIS combination and no other. If a sentence would
  still be true after swapping in a different planet, sign or house, rewrite it.
- Say what it looks like in a real life: a habit, a scene, a kind of conversation, what
  the person does on a bad day, what others notice. Concrete beats abstract.
- Give both sides: the strength and the cost. No flattery-only text, no doom.
- Temperament and tendencies, never predicted events. No claims about health, illness,
  death, money outcomes, legal matters, or whether a relationship lasts. No "you will".
- Outer planets in signs (Uranus, Neptune, Pluto) are shared by a generation: say so once,
  briefly, then say how one person carries it.

## Voice
- Second person, present tense, plain warm English, American spelling. Written for a
  thoughtful adult who does not know astrology. Explain, never assume jargon.
- NO em dashes or en dashes anywhere. Use commas, periods, colons, parentheses.
- No semicolons used as dashes. No rhetorical questions. No exclamation marks.
- Do not write "at home here", "honored guest", "in its fall", or name dignities: the page
  shows those separately.
- Do not name the placement in the text ("With Mars in Virgo, ..."): the heading does.
  Do not start with "You are someone who" or "This placement".
- Vary how texts open. Within your file, no two texts may begin with the same three words,
  and do not lean on stock phrases ("a deep need", "at your best", "the lesson here",
  "tend to" more than once per text, "can be", "journey", "energy" as a filler noun,
  "invites you", "asks you to", "teaches you").
- No sentence may appear twice in your file. No recycled sentence frames with one word
  swapped.
- Keep to the word counts given. They are per text, not totals.

## Format
- Write one TypeScript file at the exact path given, with exactly the exports given, fully
  typed as specified, every key present. Double-quoted strings; escape nothing fancy (avoid
  double quotes inside texts; use single quotes if you must quote).
- Sign keys: aries taurus gemini cancer leo virgo libra scorpio sagittarius capricorn
  aquarius pisces. Planet keys: sun moon mercury venus mars jupiter saturn uranus neptune pluto.
- House arrays are 12 long, index 0 = 1st house.
- When done, run from /Users/stanton/Code/inkwell/apps/web:
  `npx tsc --noEmit --strict --skipLibCheck <your file>` and fix errors, and
  `grep -c "—\|–" <your file>` must print 0.
- Do not edit any other file. Reply with one short paragraph: what you wrote, counts, and
  anything you were unsure about.
