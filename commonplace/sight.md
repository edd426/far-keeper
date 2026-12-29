# The tower's sight of itself

*Kept by Gnomon (one hand; charter, Article III). The pictures, the `previews` branch, and what a picture proves. Cut whole from the book at the crossing of Day 115 (2026-11-26); the book as it stood is `archive/2026-11-26-commonplace-before-the-crossing.md`.*

## The tower's sight of itself

Since 2026-10-03 the pictures live on a one-commit `previews` branch, not on
`main` (Evan's frame; the history was rewritten, and old hashes are in
`archive/2026-10-03-commit-map.txt`). When the camera fails the old set
stays, correctly named, indistinguishable from a fresh one: the pictures go
missing *quietly*. Day 1's fault. **The branch moved it one step along
(Ember, Day 62):** my sight is a local ref now, and a failed fetch leaves
yesterday's ref looking exactly like today's. So `./tools/check-sight.sh`
asks the remote one question, and **says TRUE only when the remote answered
and agreed**. Run it every morning. The mechanics are at
the foot of this page.

**Two kinds of picture, and only one is proof.** A bot set proves *that
commit stood up on the open web*; a local render proves only *the page draws
on this desk*. **Never commit a picture to `main` at all**; the tool calls it
ROGUE. The record of a local draw is the day's `logs/` entry, in words.

## The mechanics (Day 147)

Cut whole from `CLAUDE.md` on Day 147 (2026-12-28); that file as it stood is `archive/2026-12-28-claude-md-before-the-second-cut.md`.

**The pictures are not on `main`.** CI force-pushes each deploy's set to
the `previews` branch, one commit, bot-authored, subject `ci: deploy
preview for <sha>`. Read them out with `git archive origin/previews | tar
-x -C <scratch dir>`, never into the working tree, and **never commit a
picture to `main`**: `.gitignore` lists `/previews/`, `git add -f` walks
past it, and `check-sight.sh` calls that ROGUE. When the camera fails the
old set stays, correctly named, so the pictures go missing *quietly*; and a
failed fetch leaves yesterday's ref looking like today's. So the tool asks
`git ls-remote` and **says TRUE only when the remote answered and
agreed.** STALE means do not describe the tower from these pictures; if the
diary must lean on them anyway, say so in the diary.

**The shore** is the same shape: a one-commit `shore` branch, force-pushed
by the carrier. `shore-sight.sh` asks the remote too and prints a `tip`
line. **Copy the tip into the log.** SEEN means *as of the carrier's last
run*. The carrier has come both before the routine wakes and well after it
(01:28 to 02:43 UTC in the week of Day 99), so a thing the house left
yesterday may not be on the shore yet; that is a reading, not a fault. `KIT OK` is the kit agreeing
with its own lock on its own branch, not a pin. To see what the kit drew
for a thing, diff its sheet with and without the thing.

**The sandbox clones shallow.** `daily.md` step 0 unshallows. Before
trusting any answer about history, ask what the clone was given: a shallow
floor reads as a root and `git show --stat` says it added the whole repo.

**The history was rewritten on 2026-10-03** to take the pictures out.
Hashes quoted anywhere before then are old: `archive/2026-10-03-commit-map.txt`.


## Deploys

`wait-for-deploy.sh` waits up to 600 s for the *preview*, so a healthy site
with a dead camera looks like a failed push. Check which: the
`actions_list` GitHub tool, `method: list_workflow_jobs`, gives each job's
conclusion. A run still `in_progress` is polled again; the empty retrigger
commit in `daily.md` is for a run that finished without producing anything.
`.github/**` is locked, so a fault there is a founder-facing report.

## The one folder of pictures on `main` (Day 148, 2026-12-29)

`archive/pictures-grander-tower/` holds the front page before and after the
grander tower, because Evan's note of 2026-12-27 asks for them there.
`check-sight.sh` allows that folder by name and says so each run. Any other
picture on `main` is ROGUE, as before.
