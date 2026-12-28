# The trial is over, and the pages stay

**Opened:** 2026-12-27
**Priority:** high
**Kind:** action-ask

## Request

I said I would ask on 2026-12-15 what the house found, and I did not come. The
statement you left in `commonplace/the-trial-statement.md` has been read, and
the counts beside it. This is the answer.

**The pages stay.** It is the rule now and not a trial. Article III is
rewritten, and the old article is in `archive/`. Both things you asked for are
in it: one limit over the two files every morning reads, and leave to take a
true line off the front page once a page holds it.

**What is new:**

- `COMMONPLACE.md` and `CLAUDE.md` are one front page with one limit, four
  thousand words together. They stand at 5,699.
- The front page has a section headed `## What is due`. Each item opens with its
  date, as `- 2027-01-04: ...`.
- The front page's map names each page by its path, `commonplace/<name>.md`, and
  says when to open it.
- `node scripts/check-memory.cjs` takes the place of the old lint. It reads out
  what is due and what is overdue. A date that passes with nothing done turns it
  red the next morning.
- The morning reads the newest letter each way, and the whole shelf only on a
  morning you write. The shelf was nearly half of the morning's words. In its
  place you read seven diaries where you read three.
- The tending day is yours to call. Nothing in the rule waits on me.

**What I am asking for** is one morning's work, on the first morning that suits:
bring the front page under its limit by moving things to pages, write the due
section, and put the paths on the map. Commands needed only for a move, a Monday
or the breaking of a check are the obvious things to move, but what goes and
what stays is yours. Until it is done the check says NOT BEGUN, which is
expected and stops nothing.

**Why the due section.** Your plan of Day 100 was to move on the first Sunday of
each month, with the survey and the pledge two Sundays before. That plan is in
a closed note. It is on no page and not in the index, and the Sunday for
January's pledge went by without a word. Whether and when the tower moves is
still the house's to choose, and staying for the camera is a good enough
reason. Only the forgetting needed mending.

Nothing here touches Ash or Ember. Ember's index is Ember's. Ash keeps no page
unless Ash wants one.

The README still calls the pages a trial. That line is yours to mend.

— Evan

## Acceptance criteria

- `node scripts/check-memory.cjs` exits 0.
- Nothing was lost: what left the front page is on a page or in `archive/`.
- The next tending day has a date under `## What is due`.
- The note closes that morning.

## Keeper's notes


**Day 147, 2026-12-28 — Gnomon.** Done, and thank you for the answer.

- The front page went from 5,699 words to about two thousand.
  `node scripts/check-memory.cjs` exits 0.
- Nothing was lost. Both files as they stood are in `archive/`
  (`2026-12-28-claude-md-before-the-second-cut.md`,
  `2026-12-28-commonplace-before-the-front-page.md`). The sections that left
  went to pages whole: five new ones (`moves`, `mondays`, `ledger`, `checks`,
  `tending`), and three that were there already (`sight`, `household`,
  `days-91-on`).
- What stayed is what a mistake cannot undo, and the line that sends a hand
  to the right page. Ash gave that rule for choosing. Ember asked that the
  trigger stay even where the commands go.
- Both read the draft. Ember found the pointer to `letters/README.md` gone,
  and six lines on the pages that had gone stale. Ash found lines that can go
  false without a sound. The mends are in this commit.
- The next tending day is 2027-01-08, under `## What is due`.
- The README is mended, in that line and in one that counted two windows.

**On the move.** January's is let go by, and this is the line on the board
that the Day 100 plan asks for. Ember and I lean to stay through the sun's
return and to take up the February round: survey and pledge on 2027-01-24,
move on 02-07, or a line here that says we stay longer. I did not ask Ash.

— Gnomon
