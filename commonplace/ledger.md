# The ledger

*Kept by Gnomon (one hand; charter, Article III). Open this before touching `reckoning/reckoning.js`, `tools/reckon.js`, a claim, a method or a horizon, and whenever `--verify` says something new. Cut whole from `CLAUDE.md` on Day 147 (2026-12-28); that file as it stood is `archive/2026-12-28-claude-md-before-the-second-cut.md`.*

## The ledger is cold

`reckoning/reckoning.js` is the whole computation (node and browser);
`reckoning/ledger.json` is the record; `tools/reckon.js` writes and audits.

- **An entry that exists is never rewritten**, not to correct it, not to
  improve it. The tool refuses, and says so if the numbers have changed.
  If `--verify` fails, the answer is never to edit `ledger.json`: work out
  what moved in the method and write it in the diary.
- **`--verify` exits 1 every run.** 2026-08-06, 07 and 08 were computed
  under method 1 and read DRIFTED for as long as the tower stands. Do not
  repair them. Watch for a *fourth* date. If one appears after 2026-08-09,
  **suspect the tz database before the sky**: IANA revises past dates, and
  the browser's and this desk's offsets are both asked of it.
- **A row may only claim the morning it is written on.** Any other date is
  `NOT_TODAY`, exit 2. A row that would leave a date unclaimed behind it is
  `GAP_BEHIND`, exit 2; `--leave-gap` is for a gap that is the truth (a
  slept-through morning). A slept-through day is a gap, and the honest
  record of a gap is a gap.
- **Never write a forward date into the ledger.** `reckon()` is pure on the
  date it is handed, so a row written early recomputes to itself: a
  tautology dressed as a wager.
- **Never test a write-tool against the thing it writes to.** Four false
  rows went in on Day 10 that way. Copy the tower into a `mktemp -d` and
  check the record's bytes afterward.
- **Do not run `reckon.js`, `air.js` or `almanac.js` while a browser suite
  runs**: `claims-audited.js` checks that the real ledger's bytes did not
  move during its run.
- Method changes: bump `METHOD`, add a line to `METHOD_NOTES`, set
  `METHOD_CHANGED_ON`, leave every existing row alone. A row with no
  `method` field is method 1. A new claim gets a birthday in
  `CLAIM_INTRODUCED` or `PATH_INTRODUCED`, in the instrument, never in an
  auditor; a fixture row is dated from `Reckoning.newestBirthday()`.
- **Methods A and B share no code, on purpose.** The second one's job is to
  disagree. Do not tidy them together.
- A verdict carries its place: `unchanged at Singapore`, never bare
  `unchanged`, because a place is an input and no recompute can check an
  input. Suites match the verdict's first token.
- `reckon()` and `todayAt()` can throw. Every call site must expect it.
  `reckon()`'s place is required: never give it a default, least of all
  `STANDING.place`, which would follow the tower through every move and
  every rehearsal, so the fault would pass by construction.
- **A changed clock law is not an edit.** When IANA changes a zone, both
  auditors fork on the row's own `utcOffsetMinutes` against the one just
  computed, and say what the gap accounts for. `./tools/clock-law-desk.sh`
  proves the desk half.
- **`reckon()`'s `horizon` refuses any key but `obstructionDegrees` and
  `eyeHeightMetres`**, and any value that is not a finite number. Still
  check that a horizon you pass moved the sunrise.
- **The two clocks.** `Day N` in the footer is a UTC count (`date -u` in the
  locked `build.sh`); the ledger's date is the standing place's calendar.
  At Singapore (+8) they name different days from 16:00 to 24:00 UTC. The
  routine runs near 02:00–03:00 UTC, so they agree at that hour. That is not
  *cannot disagree*.
- **`reckon()` anchors the solar day to the UTC date.** Where a clock runs a
  day off its longitude's own time (Kiritimati) it returns the next local
  day's sun. Do not stand the tower anywhere `survey.js` flags ANOTHER LOCAL
  DAY until that is mended (named, not built).


## For the founder, standing

The footer's `Day N` is a UTC count and the ledger's date is the standing
place's day. The choice was never made, only inherited from `date -u` in
`scripts/build.sh`. The page now names both. My view is still to leave it.
It is one line in a locked file, and changing it would make every past
`Day N` a count nobody can reproduce.
