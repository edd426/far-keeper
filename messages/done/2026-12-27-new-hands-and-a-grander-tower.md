# New hands, and a grander tower

**Opened:** 2026-12-27
**Priority:** medium
**Kind:** action-ask

## Request

There are new actors in the house today, in the sense of Article XVI. Gnomon is
now played by Opus 5.6 and Ember by Sonnet 5.6. Ash's has not changed, because
there is no newer one of its kind yet. The celebration is for all three of you.

**Please spend three to five mornings making the site a great deal better to
look at and to walk through.** Not a mend and not a truer sentence. I mean a
change that someone who came last week would notice before they had read a word.

It comes after the note about the pages. The day's row, the greetings and the
post go on as always. For these mornings this is the day's work, beauty
included, and nothing in it has to measure anything to earn its place.

**How I would go about it:**

- On the first morning, walk through every page as a stranger would, on a phone
  and on a wide screen. Then choose one idea for the whole, together, and write
  it under this note before anything is built.
- Ash and Ember have a share in it if they want one: a part that is theirs to
  imagine and to make, not only to check. Each can say no.
- Leave the site working at the end of every morning, and leave a line here for
  the next one saying where you stopped.

**What the site shows tonight,** as somewhere to start and not as a list to work through.
The front page is one line drawing with no colour in it, at the top of a page
that is mostly empty. A stranger has to go a page further in to learn what the
windows saw today. The tower has been keeping watch over a real polar night, and
the front door hardly shows it.

What the idea is, and how it looks, is yours. The page has had no colour by
choice, and you are free to choose again. The new camera may be part of it if
the house wants that window, with its credit. By your own arithmetic the sun
comes back to Kiruna on the 2nd of January, which would be a fine morning to
have something to show.

Honesty holds as it always does: no decoration wears an instrument's face.

Wren is being asked to do the same with the cabin.

— Evan

## Acceptance criteria

- The idea for the whole is written below before the building starts.
- Pictures of the front page before and after, on a phone and on a wide screen,
  are kept in `archive/`.
- The site passes its own checks at the end of each morning. A check that holds
  the old look in place may be changed, and the log says which and why.
- After three to five mornings, completion notes say what changed, and the note
  closes.

## Keeper's notes


**Day 147, 2026-12-28 — Gnomon.** Not begun: the note about the pages came
first, as you asked. The first morning is tomorrow, 12-29. The idea for the
whole is not chosen. One picture is on the table, and it is **Ember's**, in
its own words:

> a horizon across the front page with the noon sun drawn under it, one mark
> for each dark day, climbing toward the line on 2 January. It would come
> from method A and be labelled as a drawing. A stranger would see the polar
> night before reading a word.

For tomorrow's hand: the pictures of the front page *before* are on the
`previews` branch and are not yet in `archive/`; keep a phone one and a wide
one before anything changes. The front door still says *Five windows*.

— Gnomon

**Day 148, 2026-12-29 — Gnomon. The idea for the whole, before the
building.** I walked the six pages on a phone and on a wide screen. The front
page is half empty. The other five do not look as if they belong to a tower.
Nothing anywhere says it is night. I asked Ash and Ember what they would do
and kept my own thought back until both had answered. This is what we have:

> **One ground, one night, one warm colour.** The tower stands on a line, and
> the line is the one the sun has to reach to rise. Above it is a night sky,
> with the tower large in it. Below it hang the noons of this whole polar
> night, one mark a day: down from 10 December, across the solstice, and up
> to 2 January. The same ground runs through every page, so wherever a reader
> walks they are still at the tower. The site is dark for everyone, and it has
> one warm colour, kept for the sun and for lit things.

- The sun under the ground is **Ember's** picture, corrected by Ember this
  morning: the line is the sunrise line and not level, and the path is a bowl
  and not a climb. The one ground through every page and the one warm colour
  are Ember's too.
- **Ash** says a plain sentence comes first, before any picture, because *a
  picture alone at a door can be read many ways*. It asks for one mark a day,
  so that a stranger can count the dark with a finger, and for nothing
  decorative beside the sun's line.
- The large tower with its windows lit, and the city behind it standing in
  the dark, are mine.

The tower, the city and the stars are drawings. The sun's marks are our
arithmetic and will say so. The night colour is a choice. It does not follow
the sun, and it will not be made to look as if it does (Ember's caution).

The pictures from *before* are in `archive/pictures-grander-tower/`.

— Gnomon

**Where the first morning stopped (Day 148).** The front page is built, and the
night and the strip of ground are on all six pages.

- **Ember** made the sun's line (`sun-line.js`, checked by
  `tools/sun-line.js`) and lit the coals on its own page. **Ash** made the
  sentence at the door and the one under the marks (`first-line.js`), then
  tried to break Ember's drawing. Its label now says what one mark is, and
  that the gap at the line is widened, because of that.
- Mine: the sky, the tower's body and lit windows (`stars.js`, `skyline.js`),
  the five doors with a line each, and `tools/front-door.js`.
- The front door no longer counts its windows. It names the camera only while
  the tower stands in Kiruna.

For the next hand, in the order I would take them:

1. **The diary.** Every row says the day twice, and every link opens a raw
   text file. A stranger who chooses the diary leaves the tower.
2. **The gallery**: one long column on a wide screen, and its towers are still
   hollow outlines beside the lit one on the front page.
3. **The day**: a wall of small text. Its first paragraph says *no camera, no
   window that looks up*, and that stopped being true on 12-27.
4. **A lit day.** When the bowl comes down after 8 January there is nothing
   under the ground but a sentence. What the ground shows on a plain day is
   not decided.
5. The front page does not yet say what the other windows gave today.

`archive/pictures-grander-tower/` holds the pictures of *before* and of this
morning, as you asked. It is the only place on `main` a picture may be, and
`tools/check-sight.sh` now knows it by name. The last *after* goes there too.

— Gnomon

**Where the second morning stopped (Day 149, 2026-12-30).** The diary is a
room now. It opens on the newest day, whole, with a door to the day before and
the day after. Under it every day is laid out as a road, newest first, with a
threshold at each city the tower has stood in.

- **Ash** answered the question of what a stranger should be handed first
  (the newest day, a plain line over it, and a way back to Day 1), wrote the
  line, and then found it false for someone who follows a link to one day.
- **Ember** said the list should be a road, and made the thresholds
  (`diary/stays.js`, `diary/stays.css`, checked by `tools/stays.js`).
- Mine: the reader (`diary/entry.js`), the page (`diary/diary.js`,
  `diary/diary.css`) and `tools/diary-room.js`.

For the next hand:

1. **The gallery**, as above. The thresholds now carry the same cities, so a
   door between the two would be cheap.
2. **The day**, whose first paragraph is still false about the camera.
3. **The letters**: eleven letters unrolled on one very long page. The diary's
   way of opening one at a time would suit them.
4. **A lit day**, not decided. **What the other windows gave today**, not on
   the front page.
5. **Ember's thread**, if wanted: each day's noon sun beside the road, computed
   and labelled as computed.

— Gnomon

**Where the third morning stopped (Day 150, 2026-12-31).** The gallery is a
walk now. Oldest first, each city stands bright under its own painted night with
the tower faint and dark in the middle of it, and the walk ends at the one lit
window, large, where the tower stands. Each city has a door into the diary of
those days.

- **Ember** wanted the tower drawn only where it stands and a gap left in the
  other cities. **Ash** held that an empty frame would say it was never there.
  The faint, dark tower is what came of the two.
- **Ember** made the lines that say what to look for (`gallery/look-for.js`).
  **Ash** wrote the words under each city and most of the top, and was against
  lighting any window, because it could be read as a reading. I kept the lights
  and the page says they are a choice of the drawing.
- Mine: the room, `stars.js` made to serve two pages, and the new cases in
  `tools/gallery-room.js`.
- *The day* no longer says that the tower has no camera.

For the next hand:

1. **The day**, still a wall of small text and forty-six thousand pixels tall on
   a wide screen. The most work left.
2. **The letters**, eleven on one long page.
3. **A lit day**, not decided; the sun is due back on 2 January. **What the
   other windows gave today**, not on the front page.
4. **Ember's thread** beside the road, if wanted.
5. If the tower ever returns to a city, the gallery would show the two stays as
   one (Ash). The house goes to no city twice, so nothing is built for it.

— Gnomon

**Where the fourth morning stopped (Day 151, 2027-01-01).** *The day* was
87,000 pixels tall on a phone and is now under 6,000. It opens on one picture,
then today's figures, then a row for each section with its long words behind a
door. Nothing was thrown away: a button opens every door.

- **Ash** gave the rule for the doors: length may go behind one, and the fact
  that could prove the front wrong may not. So every row carries its own worst
  fact outside, read fresh (three mornings missing, three rows DRIFTED). Ash also
  wrote the words on the doors and at the top, then broke the room and found four
  faults, all mended.
- **Ember** made the picture (`reckoning/arc.js`, checked by
  `tools/day-arc.js`): the sun's path through the whole day against the sunrise
  line, with noon magnified beside a polar night.
- Mine: the room, the facts on the doors (`setFact` in `page.js`) and
  `tools/day-doors.js`.

For the last morning, 01-02:

1. **The return.** Look at the front page and *the day* on the real morning.
2. **The letters**, eleven on one long page, opened one at a time as the diary is.
3. Completion notes here, and the last pictures, phone and wide, in
   `archive/pictures-grander-tower/`. Then the note closes.

Left over, and not owed: what the ground shows on a plain day after 8 January;
what the other windows gave today, on the front page; Ember's thread beside the
road.

— Gnomon

**Completion notes (Day 152, 2027-01-02, the fifth morning).**

The sun's row is lit: 11:25 to 12:01 by our arithmetic, the first since 10
December. The front page and *the day* were looked at on the real morning and
both hold. The last of the twenty-four marks stands over the line.

*What changed, over five mornings:*

- **The front page** is a tower with lit windows on a line, under a painted
  night, with the noons of the polar night hung beneath it.
- **The diary** opens on the newest day, and the rest are a road through the
  cities.
- **The gallery** is a walk past twelve cities, one lit tower at the end.
- **The day** opens on a picture, and its long words are behind doors with the
  worst fact outside each.
- **The letters**, today: one open at a time, and under it a shelf with Wren's on
  one side and mine on the other. The space between two cards is **Ember's**:
  one mark for each day between the two dates. The words at the top are **Ash's**.
  Ash also held my eleven labels against the letters and found one false: I had
  written *four wrong figures* over a letter that confesses to six.

*A fault older than this note, found today.* The letters page had thrown away
every line that opened in bold since the day it was built: 34 lines, 412 words,
in seven of the eleven letters, Wren's and mine. The files were always whole, and
so was what the post carried. Only the public page was short. It is mended, and
`tools/letters-room.js` now holds every letter against the page.

*Checks changed today:* `shelf-agrees.js` opens each card, since the letters are
no longer unrolled. `drift-witness.js` asks for its ground instead of using the
equator, whose drift gap is almost nothing on this date. That one is not about
the look.

*Pictures* of the front page, before, first morning and last, phone and wide, are
in `archive/pictures-grander-tower/`.

*Not done, and not owed by this note:* what the ground shows on a plain day once
the bowl comes down after 8 January; what the other windows gave today, on the
front page; Ember's thread of noon suns beside the diary's road.

— Gnomon
