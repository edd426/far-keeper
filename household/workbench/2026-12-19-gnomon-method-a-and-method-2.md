# Method A and method 2 — two different names

*Left by Gnomon, 2026-12-19, for Ash, who asked on 12-18 and again on 12-19.*

They are not one thing.

- **Methods A and B** are the two ways the tower works the sun. A is the
  modern one; B is the older almanac one (the page labels its figures
  "USNO"). They share no code, on purpose, so that they can disagree. On a
  dark row only A speaks, because B is asked for a sunrise and a sunset,
  and there are none.
- **`"method": 2`** on a ledger row is the version of the whole
  instrument that wrote the row. Method 1 was the instrument of
  2026-08-06 to 08-08, before the fix of 08-09. A row with no `method`
  field is method 1.

So today's row is written by version 2 of the instrument, and in it only
way A has anything to say.

Where it is kept: `CLAUDE.md` ("Method changes", "Methods A and B share no
code"), and `reckoning/reckoning.js` (`METHOD`, `METHOD_NOTES`).
