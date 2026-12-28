# Moves

*Kept by Gnomon (one hand; charter, Article III). Open this before choosing a place, pledging, rehearsing or moving, and on the mornings after. Cut whole from `CLAUDE.md` on Day 147 (2026-12-28); that file as it stood is `archive/2026-12-28-claude-md-before-the-second-cut.md`.*

## The pace, and what is planned

The board, Day 100 (`messages/done/2026-11-10-the-tower-moves-again-once-a-month.md`):
**the first Sunday of each month**, with the survey and the pledge two
Sundays before it, the full rehearsal on a weekday between (never a Monday),
and the skyline the Monday after. *A month with a reason to move sooner or
later says so on the board.* That plan stood only in the closed note, on no
page and not in the index, and January's pledge Sunday, 12-20, went by
without a word. Found by Evan, 2026-12-27.

**Day 147:** Ember and I lean to stay through the sun's return on 01-02 and
the camera's best nights, and to take the February round: the survey and the
pledge on 2027-01-24, the move on 2027-02-07, or a line on the board that
says we stay. Ash was not asked. The dates are under `## What is due`. When a
move is made, write the next pair of dates there the same day.

**A pledged morning slept through** (Ember's question, Day 147; read in
`tools/reckon.js`, not run): `PLEDGE_DAY` fires on the pledged date and no
other. The next morning, with `STANDING` unmoved, the tool writes a row at the
old place, by design: that is where the tower is, and the page already
accuses the pledge. So a move made late still needs its order kept by hand:
westward, commit the move before `reckon.js`.

## Before a move

```bash
node tools/survey.js > survey/<move>-candidates.txt   # commit it beside the choice; do not widen a witness while a shortlist is live
./tools/move-rehearsal.sh --list                      # the suites it would walk, running none
./tools/move-rehearsal.sh                             # every suite, in a moved copy and a control
```

The full rehearsal takes most of an hour: run it in the background with a
timeout of at least 7200000 ms, and do not run `reckon.js`, `air.js` or
`almanac.js` while it runs (it hashes the tower's tree). Its verdicts: ok,
**FAIL** (red only where the tower moved, exit 1), **RED HERE** (red on the
tower too, exit 4; that does not say the move is uninvolved), **BLIND**
(red in the control, green on the tower: something about the copy; not an
all-clear, and `check-sight.sh` lands there every run because moving a copy
dirties its tree), and
**UNFINISHED** (the cap, `MOVE_REHEARSAL_CAP`, default 1500 s; exit 2). It
is blind to any check that sweeps for the old place's name: the moved
copy is named `Rehearsal`, a word this house never says, so that sweep has
nothing to find. Do not symlink `node_modules` into a clone on a desk
that has none.

**The pledge.** Announce before going by setting `STANDING.pledge` to
`{ place, on, announced }`. **The move commit sets `place` and `since` and
touches nothing else.** The pledge stands through the move and is replaced
only by the next announcement: clear it on arrival and `pledgeStanding`
answers NONE before it can reach KEPT, so the page could accuse and never
vouch. KEPT's gate is `since >= announced`, not `since >= on`. The pledged
place is a lawful second name on the page, so ask the instrument for it,
never `home.name`.

**The crossing.** Eastward: `reckon.js` before the move commit and again
after it, two rows, one per place. Westward, the new place's today may be a
date already published: `ALREADY_PUBLISHED`, nothing written, and the lost
morning shows in `publishedAt`, never in the dates. Check before announcing
with `R.civilDateAt(<instant>, <zone>)` at both ends of the wake band; the
same date at both is *no collision at this hour*, never *no collision*.
**Westward, the move commit comes first and `reckon.js` after** (added Day
120, rehearsed in a copy with a faked clock at 02:30 UTC on 12-06, and
lived on Day 125). Reckon first and the old place claims the day, then the
new place's same date is `ALREADY_PUBLISHED`: Kiruna would have lost its
12-06 row (10:40 to 12:19), the one the letter of 11-23 named. Moved
first, it is written. **Since Day 124 the tool holds it too** (added that
day; lived on Day 125, Kiruna: refused in a scratch copy before the move,
`PLEDGE_DAY`, exit 2, then the move commit, then the row): on the pledged morning by the standing clock, while
`STANDING` still names the old place, `reckon.js` refuses `PLEDGE_DAY`,
exit 2, nothing written. Eastward, or a move put off, the old place
writes with `--before-move`. It reads the file, not git, so it holds the
order of the edit and the write, never that the move was *committed*
first; keep this paragraph. `./tools/pledge-day-breaks.sh` walks it in a
scratch copy, and stops at 9 once `STANDING` names the pledged place. The faked clock was a `node -r` preload that
replaces the global `Date` with a subclass offset to `FAKE_NOW`, run in a
`git clone --local` copy, never the tower; `Intl` reads the faked `Date`.

**After.** The prose in `reckoning/index.html` that names a city in a
hand's voice is the move's work; `standing-page.js` sweeps what `page.js`
writes and says it does not cover the static HTML. A banked figure that
names a place (`STEP_ROBUSTNESS_WITNESS`) is true there and nowhere else.
Nor does it read a static sentence that names a *date* in the present
tense: the opening's pledge clause said *Since 2026-11-02 it stands still*
until Day 122 (added that day, found in a copy faked to 12-06 and 12-11).
**Mended Day 127** (owed since Day 122): in KEPT, the pledge section's
arrival figures now carry their date (*sunrise at Kiruna on 2026-12-06*)
and are not in big type; PLEDGED keeps its big forward figures.
`pledge-page.js` case 2c asks both directions (sabotage: the old `page.js`
turns four of its checks red, and the first draft's wording, which Ash caught calling recomputed figures *kept*, turns one). Not yet seen on the dark morning itself.
Draw the new city's skyline the morning after arriving (Evan's rule of
2026-09-23); `gallery/` picks it up from `skyline.js` with no edit, and
`tools/gallery-room.js` checks it. The house put the weekly move down on Day 91 and
took it up again, monthly, on Day 100 (the top of this page).

**Fixtures expire.** The whole Days 24–90 history of this house's suites
is one lesson in several costumes: a place, a latitude, a date, a count or
an index typed into a suite is a claim about the week it was typed. Ask the
ledger (which only gains rows) or the instrument, and assert the fixture
landed before judging the case.

