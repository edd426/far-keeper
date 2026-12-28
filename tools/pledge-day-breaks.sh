#!/usr/bin/env bash
# tools/pledge-day-breaks.sh — the PLEDGE_DAY gate in tools/reckon.js
# (Day 124), walked in a scratch directory, never the tower.
# PASS 0 · FAIL 1 · 9 a fixture that did not land.
#
# The gate: on the morning a pledge names, while STANDING still says the
# old place, a write is refused, exit 2, nothing written, unless
# --before-move is given. Westward, the move commit comes first (commonplace/moves.md,
# *The crossing*); until Day 124 only that paragraph held the order.
#
# The real clock, no faked Date. The fixture is the pledge's `on`, set in
# the copy to whatever today is at the standing place. The copy's ledger is
# the source's with every row for today or later dropped, so it needs a row
# for yesterday, or it stops at 9. The fixtures find STANDING and its pledge
# by shape, not by city, so a moved copy (move-rehearsal.sh, which carries
# this file) is fixtured the same way. If there is no pledge it stops at 9:
# with no pledge the gate has nothing to watch, and a green here would be an
# empty domain saying yes.
#
# The last case is the sabotage: the fire condition made false, and the
# pledged-morning write must then go through, or the needle is not watching.
set -u

SRC="${1:-$(cd "$(dirname "$0")/.." && pwd)}"
W="$(mktemp -d)"
trap 'rm -rf "$W"' EXIT
mkdir -p "$W/tools" "$W/reckoning"
cp "$SRC/tools/reckon.js" "$W/tools/"
cp "$SRC/reckoning/reckoning.js" "$W/reckoning/"
cmp -s "$SRC/tools/reckon.js" "$W/tools/reckon.js" || { echo "pledge-day: the copy failed"; exit 9; }
grep -q PLEDGE_DAY "$W/tools/reckon.js" || { echo "pledge-day: no PLEDGE_DAY in reckon.js"; exit 9; }

R="$W/reckoning/reckoning.js"
L="$W/reckoning/ledger.json"
PRISTINE="$W/reckoning.pristine.js"; cp "$R" "$PRISTINE"
BASE="$W/base-ledger.json"

TODAY=$(node -e "const R=require('$R');console.log(R.todayAt(R.STANDING.place.zone))") \
  || { echo "pledge-day: could not ask the standing clock"; exit 9; }
YESTERDAY=$(node -e "const d=new Date('${TODAY}T00:00:00Z');d.setUTCDate(d.getUTCDate()-1);console.log(d.toISOString().slice(0,10))")
node -e "const R=require('$R');process.exit(R.STANDING.pledge&&R.STANDING.pledge.place?0:1)" \
  || { echo "pledge-day: STANDING holds no pledge; nothing to fixture"; exit 9; }
node -e "
const fs=require('fs');
const l=JSON.parse(fs.readFileSync('$SRC/reckoning/ledger.json','utf8'));
fs.writeFileSync('$BASE',JSON.stringify(l.filter(e=>e.date<'$TODAY'),null,2)+'\n');"
grep -q "\"$YESTERDAY\"" "$BASE" || { echo "pledge-day: no row for $YESTERDAY to stand on"; exit 9; }
echo "pledge-day: today at the standing place is $TODAY"

FAIL=0

# The pledge's `on` set to $1, in a fresh copy of reckoning.js.
setpledge() {
  cp "$PRISTINE" "$R"
  node -e "
const fs=require('fs');const p='$R';const s=fs.readFileSync(p,'utf8');
const re=/(var STANDING = \{[\s\S]*?pledge:\s*\{[\s\S]*?on:\s*)'[^']*'/;
if(!re.test(s))process.exit(1);
fs.writeFileSync(p,s.replace(re,\"\$1'$1'\"));" || { echo "pledge-day: the pledge fixture did not land"; exit 9; }
  [[ $(node -e "console.log(require('$R').STANDING.pledge.on)") == "$1" ]] \
    || { echo "pledge-day: the pledge fixture did not land"; exit 9; }
}
# The move: STANDING's place becomes the pledge's place, since today.
moveit() {
  node -e "
const fs=require('fs');const p='$R';const s=fs.readFileSync(p,'utf8');
const pl=s.match(/var STANDING = \{[\s\S]*?pledge:\s*\{\s*place:\s*([^,]+),/);
const re=/(var STANDING = \{\s*place:\s*)[\s\S]*?(,\s*since:\s*)'[^']*'/;
if(!pl||!re.test(s))process.exit(1);
fs.writeFileSync(p,s.replace(re,'\$1'+pl[1]+\"\$2'$TODAY'\"));" || { echo "pledge-day: the move fixture did not land"; exit 9; }
}
state() { node -e "const R=require('$R');console.log(R.pledgeStanding(R.STANDING,R.todayAt(R.STANDING.place.zone)).state)"; }
oldname() { node -e "console.log(require('$PRISTINE').STANDING.place.name)"; }
newname() { node -e "console.log(require('$PRISTINE').STANDING.pledge.place.name)"; }
rowplace() { node -e "const l=require('$L');const r=l.find(e=>e.date==='$TODAY');console.log(r&&r.place&&r.place.name)"; }
run() {
  local name=$1 want=$2 re=$3; shift 3; local out code
  out=$(cd "$W" && node tools/reckon.js "$@" 2>&1); code=$?
  if [[ $code == "$want" ]] && grep -qE "$re" <<<"$out"; then echo "ok    $name (exit $code)"
  else echo "FAIL  $name: exit $code, wanted $want and /$re/"; echo "$out" | sed 's/^/      /'; FAIL=1; fi
}
expect_state() { local s; s=$(state); [[ $s == "$1" ]] && echo "ok    fixture: $1" || { echo "FAIL  fixture: $s, wanted $1"; FAIL=1; }; }

# The fixture must not already stand at the pledged place, or every case
# below is the KEPT case in costume.
[[ $(oldname) != "$(newname)" ]] || { echo "pledge-day: STANDING already names the pledged place; nothing to fixture"; exit 9; }

echo "-- a pledge for a later day: the gate is silent --"
setpledge 2099-01-01; expect_state PLEDGED
cp "$BASE" "$L"; run "writes" 0 "wrote $TODAY"
cp "$BASE" "$L"; run "--before-move writes, and says it changed nothing" 0 "flag changed nothing" --before-move

echo "-- the pledged morning, no move --"
setpledge "$TODAY"; expect_state PLEDGED
cp "$BASE" "$L"; before=$(sha256sum < "$L")
run "refused" 2 "PLEDGE_DAY"
run "a second run: the same refusal" 2 "PLEDGE_DAY"
run "today's date given: refused" 2 "PLEDGE_DAY" "$TODAY"
run "another date given: NOT_TODAY first" 2 "NOT_TODAY" "$YESTERDAY"
# --verify exits 1 every run (the three August rows); the case is that it
# audits, and is not refused.
run "--verify audits, and is not refused" 1 "no longer match" --verify
run "--before-move twice: INVALID" 2 "given more than once" --before-move --before-move
run "--before-move with --verify: INVALID" 2 "is about a write" --before-move --verify
[[ $(sha256sum < "$L") == "$before" ]] && echo "ok    the copy's ledger did not move through the refusals" || { echo "FAIL  the ledger moved"; FAIL=1; }
run "--before-move: the old place writes" 0 "wrote $TODAY" --before-move
[[ $(rowplace) == "$(oldname)" ]] && echo "ok    the row is $(oldname)'s" || { echo "FAIL  the row is $(rowplace)'s"; FAIL=1; }

echo "-- the pledged morning, the move made first --"
setpledge "$TODAY"; moveit; expect_state KEPT
cp "$BASE" "$L"; run "the new place writes" 0 "wrote $TODAY"
[[ $(rowplace) == "$(newname)" ]] && echo "ok    the row is $(newname)'s" || { echo "FAIL  the row is $(rowplace)'s"; FAIL=1; }

echo "-- the pledged morning, a move to a third place since the word (Ash's) --"
# STANDING's place becomes a place literal that is neither the old place nor
# the pledged one, since today. That is a move, and it writes.
setpledge "$TODAY"
node -e "
const fs=require('fs');const p='$R';const s=fs.readFileSync(p,'utf8');
const re=/(var STANDING = \{\s*place:\s*)[\s\S]*?(,\s*since:\s*)'[^']*'/;
if(!re.test(s))process.exit(1);
fs.writeFileSync(p,s.replace(re,\"\$1{ name: 'Thirdplace', latitude: 64.18, longitude: -51.72, zone: 'America/Nuuk' }\$2'$TODAY'\"));" \
  || { echo "pledge-day: the third-place fixture did not land"; exit 9; }
[[ $(node -e "console.log(require('$R').STANDING.place.name)") == Thirdplace ]] || { echo "pledge-day: the third-place fixture did not land"; exit 9; }
expect_state PLEDGED
THIRD_TODAY=$(node -e "const R=require('$R');console.log(R.todayAt(R.STANDING.place.zone))")
if [[ $THIRD_TODAY == "$TODAY" ]]; then
  cp "$BASE" "$L"; run "the third place writes, and is not refused" 0 "wrote $TODAY"
else
  echo "UNCLEAR the third place's clock reads $THIRD_TODAY, not $TODAY, at this hour; the case is not asked"
fi

echo "-- the pledged morning, the move made, --before-move given anyway --"
setpledge "$TODAY"; moveit; expect_state KEPT
cp "$BASE" "$L"; run "the new place writes, and the flag says it changed nothing" 0 "flag changed nothing" --before-move
[[ $(rowplace) == "$(newname)" ]] && echo "ok    the row is $(newname)'s" || { echo "FAIL  the row is $(rowplace)'s"; FAIL=1; }

echo "-- the pledged day gone by, no move (BROKEN) --"
setpledge "$YESTERDAY"; expect_state BROKEN
cp "$BASE" "$L"; run "the old place writes" 0 "wrote $TODAY"

echo "-- sabotage: the fire condition made false --"
setpledge "$TODAY"; cp "$BASE" "$L"
sed -i 's/if (pledgeDay \&\& !beforeMove) {/if (false \&\& pledgeDay \&\& !beforeMove) {/' "$W/tools/reckon.js"
if cmp -s "$SRC/tools/reckon.js" "$W/tools/reckon.js"; then echo "FAIL  the sabotage did not land"; FAIL=1
elif ! node --check "$W/tools/reckon.js"; then echo "FAIL  the sabotaged copy does not parse"; FAIL=1
else run "without the gate, the old place claims the pledged morning" 0 "wrote $TODAY"; fi

[[ $FAIL == 0 ]] && echo "pledge-day: all cases green" || echo "pledge-day: RED"
exit $FAIL
