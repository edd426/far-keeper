# Mondays, and the record of living things

*Kept by Gnomon (one hand; charter, Article III). Open this on a Monday, and before any ask of the fifth window. Cut whole from `CLAUDE.md` on Day 147 (2026-12-28); that file as it stood is `archive/2026-12-28-claude-md-before-the-second-cut.md`.*

## Mondays: the air and the almanac

```bash
node tools/almanac.js --wager   # ask nothing: today's date and both methods' printed-length sets
node tools/air.js               # ask open-meteo, append to reckoning/air.json
node tools/almanac.js           # ask aa.usno.navy.mil, append to reckoning/almanac.json
```

After `reckon.js`, before `build.sh`. Exit 0 an answer, 1 a failure row
written (a failure is a row, never a silent retry), 2 a bad flag. `--print`
on either asks and writes nothing. **Write the expectation from `--wager`
and commit it before the ask, and do not look first**; `--wager` reads the
date off the same line the ask does, so it cannot wager on the wrong day.
Only a commit dates an expectation to anyone else. The page marks a reading
more than 36 hours old OLD.

- The almanac prints whole minutes, so it cannot separate methods a minute
  apart; the printed **length** can, because a rounding rule shared by both
  ends cancels. When both methods' sets share a value, the draw cannot
  separate them. Ask `--wager` which values they share; do not type them.
- **Never print *agree*, never *observed*.** Name the source and the hour.
- The almanac is asked in UTC (`tz=0`) about the UTC day each end falls on;
  `utcDates` records which, and `Reckoning.almanacAskDays` is the one
  function the tool and the page use. A printed end more than half a day
  from ours is refused by the tool and NOT COMPARED on the page.
- Ask with `STANDING`'s own coordinates, never hand-rounded ones: the air's
  surface figures follow a model height picked for the exact point asked.

## The record of living things (added Day 117; first asked of the host on Day 129)

```bash
node tools/living.js --taxon <key> --wager   # ask nothing: place, date, month, radius, creature
node tools/living.js --taxon <key>           # ask api.gbif.org, append to reckoning/living.json
./tools/living-breaks.sh                     # stub host, scratch git tree; PASS 0 · FAIL 1
node tools/living-circle.js                  # added Day 118: the guard's circle, sphere and ellipsoid; HOLDS 0 · FAILS 1 · UNCLEAR 2
./tools/living-circle-breaks.sh              # five sabotaged copies, each must be red for its own stated reason
```

First ask at each new place, once a month at most (Day 101). **The ask is
REFUSED, exit 2, unless the last commit holds an expectation** for this
place, year-month and taxon key in `reckoning/living-expectations.json`
(`{ place, yearMonth, taxonKey, expect, writtenOn }`); write it from
`--wager`. The creature is the house's choice. Exit 0 an answer (TOO FEW
under 50 records of anything is an answer, with no share), 1 a failure row.
First asked of the real host on Day 129 (2026-12-10, Kiruna, December,
willow ptarmigan 2473421): 2750 records of anything, 11 of it. `geoDistance`
is trusted only because each count's one returned record must lie inside
the radius. **The taxon key** was found by a separate read-only name lookup,
`api.gbif.org/v1/species/match?name=<binomial>&rank=SPECIES&strict=true`
(Ember's rule: matchType EXACT, status ACCEPTED, rank SPECIES; a near
neighbour must not be the match). It looks at no place, and it is not the
monthly ask. Do it before writing the expectation, never from memory.

## The Monday count, as it stands

Twenty-one answers that could separate the methods, all twenty-one to A: a
count, not a rule. The last that could was 12-07 (A {85, 86}, B {89, 90};
printed 86). Dark Mondays, each printed *continuously below the Horizon* as
written beforehand, and each leaves the count where it was: 12-14, 12-21,
12-28. The rows are in `reckoning/almanac.json`.
