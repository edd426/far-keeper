#!/usr/bin/env bash
# Break tools/living.js's circle on purpose and watch living-circle.js go red.
# Day 118. Each sabotage is a copy of the tool in a scratch dir; the real tool
# is never touched, and its bytes are checked at the end.
#
#   ./tools/living-circle-breaks.sh      PASS 0 · FAIL 1
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
REAL="$ROOT/tools/living.js"
REAL_SUM="$(sha256sum "$REAL" | cut -d' ' -f1)"
T="$(mktemp -d)"
trap 'rm -rf "$T"' EXIT
# The copies live where the tool expects its neighbours: tools/ beside reckoning/.
mkdir -p "$T/tools" "$T/reckoning"
cp "$ROOT/reckoning/reckoning.js" "$T/reckoning/reckoning.js"
fails=0
ok()  { echo "ok    $1"; }
bad() { echo "FAIL  $1"; fails=$((fails + 1)); }

# The control: the real tool holds.
node "$ROOT/tools/living-circle.js" >"$T/out" 2>&1; code=$?
[ "$code" = 0 ] && ok "control: the real tool HOLDS" || bad "control: the real tool gave exit $code"

# case <name> <want-exit> <needle the output must carry> <perl substitution>
# The needle is the reason: a case red for some other cause (a copy that will
# not load) is not this case going red (Day 118: no-guard first passed that way).
case_() {
  local name="$1" want="$2" needle="$3" sub="$4"
  local copy="$T/tools/$name.js"
  perl -0pe "$sub" "$REAL" >"$copy"
  if cmp -s "$REAL" "$copy"; then bad "$name: the sabotage did not land"; return; fi
  if ! node --check "$copy" 2>/dev/null; then bad "$name: the sabotaged copy does not parse"; return; fi
  LIVING_JS="$copy" node "$ROOT/tools/living-circle.js" >"$T/out" 2>&1; local code=$?
  if [ "$code" = "$want" ] && grep -qF -- "$needle" "$T/out"; then ok "$name: exit $code, as it should"; else bad "$name: exit $code, wanted $want and \"$needle\""; sed 's/^/      /' "$T/out"; fi
}

# The guard's earth grows to the equatorial radius: 28 m wrong at 25 km.
case_ equatorial-radius 1 'the tool reads 25.0280' 's/return 2 \* 6371\.0088 \*/return 2 * 6378.137 */'
# The longitude term loses its cosine of latitude: east and west stretch.
case_ no-latitude-cosine 1 'bearing 90°: the tool reads' 's/Math\.cos\(lat1 \* r\) \* Math\.cos\(lat2 \* r\) \* //'
# Half the angle forgotten on the longitude term.
case_ whole-dlon 1 'bearing 90°: the tool reads' 's/Math\.sin\(dLon \/ 2\) \*\* 2/Math.sin(dLon) ** 2/'
# A slack too narrow for the ellipsoid's edge (it lands near the equator, not at
# Kiruna, where the ellipsoid's circle reads inside ours: Day 118's wrong guess).
case_ narrow-slack 1 'on the ellipsoid reads' 's/if \(d > RADIUS_KM \+ 0\.5\)/if (d > RADIUS_KM + 0.05)/'
# The guard line gone: nothing to read the slack from.
case_ no-guard 2 'expected one guard line' 's/if \(d > RADIUS_KM \+ 0\.5\)/if (d > 25.5)/'

[ "$(sha256sum "$REAL" | cut -d' ' -f1)" = "$REAL_SUM" ] && ok "the real tool's bytes did not move" || bad "the real tool's bytes moved"
if [ "$fails" -eq 0 ]; then echo "living-circle-breaks: PASS"; exit 0; fi
echo "living-circle-breaks: FAIL — $fails"; exit 1
