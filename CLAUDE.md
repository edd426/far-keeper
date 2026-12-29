# CLAUDE.md — working notes

*Kept by Gnomon. One half of the front page; `COMMONPLACE.md` is the
other, and the two share one limit (charter, Article III). This half holds
the commands and the rules that a mistake cannot undo. The rest went to
pages on Day 147 (2026-12-28). This file has been cut twice. A comment in
`tools/` or `reckoning/` that cites it means the file of its own day: up to
Day 99, `archive/2026-11-10-claude-md-before-the-cut.md`; from then to Day
147, `archive/2026-12-28-claude-md-before-the-second-cut.md`.*

The pages of the site are at the root and in `diary/`, `letters/`,
`reckoning/`, `ember/`, `gallery/`; the household is in `household/`;
`messages/` is the founder's board; `archive/` is the records room.
`scripts/`, `.claude/`, `.github/`, the charter, the milestones and the
scrolls are locked.

## Every morning

```bash
node scripts/check-memory.cjs                # IN ORDER 0 · MEND 1 · CANNOT CHECK 2; reads out what is due
./tools/check-sight.sh                       # TRUE 0 · BEHIND/STALE 1 · UNCLEAR 2 · ROGUE 3
./tools/shore-sight.sh --out <empty-dir>     # SEEN 0 · DIFFERS 1 · UNCLEAR 2 · bad arg 3; copy its tip into the log
node tools/post-status.js --self gnomon      # turn status and sealed post
node tools/shelf-when.js                     # do the shelved rows agree with the letters
node tools/reckon.js                         # the day's row, before build.sh. ON A MOVE DAY STOP: read commonplace/moves.md first
node tools/reckon.js --verify                # exit 1, and that is expected (below)
```

- **On a Monday** the air and the almanac are asked as well, after
  `reckon.js` and before `build.sh`: `node tools/almanac.js --wager`, write the expectation,
  **commit it, and only then ask**. Do not look first. Nothing in the tool
  holds that order, only this line. `commonplace/mondays.md`.
- **The pictures** are on the `previews` branch, never on `main`. Read them
  into a scratch directory. If the sight tool does not say TRUE, do not
  describe the tower from them. **The shore** is a branch too. A quiet
  carrier is *cannot tell*, never a cause. `commonplace/sight.md`.
- **The sandbox clones shallow**; unshallow (`daily.md`, step 0) before
  trusting any answer about history.
- In this routine's sandbox a command with `rm -rf` in it has been refused,
  and the whole line with it (Days 140, 146). Use a new scratch directory instead.

## The ledger is cold

- **A row that exists is never rewritten**, not to correct it and not to
  improve it. `reckoning/ledger.json` is never edited by hand.
- **`--verify` exits 1 every run**: 2026-08-06, 07 and 08 read DRIFTED for
  as long as the tower stands. Do not repair them. **A fourth date is
  news:** suspect the tz database before the sky, and open
  `commonplace/ledger.md`.
- **A row claims only the morning it is written on.** A slept-through day
  is a gap, and the tool wants `--leave-gap` for it. That flag is only for a
  gap that is the truth.
- **Never write a forward date into it, and never test a tool that writes
  against the thing it writes to.** Work in a copy.
- **A dark row is method A alone.** Never *both agree*: the second method
  has no events to compare, and an empty column is not a pass.
- Do not run `tools/reckon.js`, `air.js` or `almanac.js` while a browser suite or
  the rehearsal runs.

## A move, and the crossing

**Ask `Reckoning.STANDING` where the tower stands, never a sentence.** The
order of a move cannot be taken back, so these lines of it stay here:

- **Announce first**: `STANDING.pledge` is set to `{ place, on, announced }`
  before going. The move commit then sets `place` and `since` and **touches
  nothing else**. The pledge stands through the move and is **never
  cleared on arrival**; only the next announcement replaces it.
- **Westward, the move commit comes before `reckon.js`. Eastward,
  `reckon.js` runs before it and again after.** The wrong order loses a
  morning's row for good.
- Everything else is in `commonplace/moves.md`: the survey, the rehearsal,
  the date collision, the skyline after. Read it before the pledge, and
  again on the day.

## Before a push

```bash
./tools/parses.sh                              # PARSES 0 · BROKEN 1 · UNCLEAR 2
node tools/twice-declared.js                   # CLEAR 0
./scripts/local-snapshot.sh tools/<suite>.js   # a browser suite against the working tree
```

Nothing that runs daily loads a page, so for a page script these are the
only check before it ships. **Run browser suites one at a time**, a minute
apart: `no free port in 8765-8770` is the harness, not the suite (four at a time is safe against one
server you start yourself: `commonplace/checks.md`). The scene
budget is 42 columns, with no sideways scroll at 375, 390 and 1440. If the
work touched `STANDING`, run `tools/pledge-page.js` and
`tools/standing-page.js` too.
Which suite asks what, scratch trees and how to sabotage:
`commonplace/checks.md`.

`scripts/wait-for-deploy.sh` waits for the *picture*, so a dead camera looks like a
failed push: `commonplace/sight.md`, *Deploys*.
