#!/usr/bin/env node
// Is "near the place" the circle the tower thinks it is? Day 118, the shape of
// the check Ash's (2026-11-29): step RADIUS_KM out from the place in every
// direction and ask `tools/living.js`'s own distance what it reads there.
//
// `living.js` asks the host for records within RADIUS_KM of the place, and
// guards the host's word with its own arithmetic: the one record that comes
// back must lie within RADIUS_KM + a slack, by `distanceKm`, a sphere of mean
// radius. Nothing had ever asked that arithmetic a question with a known
// answer. This tool asks two:
//
// 1. **Witness A, a sphere, its own code.** Walk RADIUS_KM from the place on
//    eight bearings by the spherical destination formula (shares no line with
//    `distanceKm`), and the tool must read RADIUS_KM back at every point,
//    within a metre. If not, the guard measures some other circle.
// 2. **Witness B, the ellipsoid (WGS84, Vincenty's inverse).** The host does
//    not say which earth it draws its circle on. If it draws on the ellipsoid
//    and the guard on a sphere, a record the host honestly counts as inside
//    may read further out on ours. That gap, at this latitude, must sit inside
//    the guard's slack, or the guard would fail an honest answer. The slack is
//    read out of `living.js`'s own source, never typed here.
//
// It also prints the guard's blind band: a record that far beyond the circle
// still passes the guard. That is a fact about the guard, not a fault.
//
// The places are asked of the instrument: where the tower stands, and where it
// has pledged to go. None is typed here (fixtures expire).
//
// What this cannot check, and says so: whether the place's coordinates sit on
// the town they name (nothing inside these walls holds a second copy that was
// not typed by the same hand), and whether RADIUS_KM holds the ground a
// creature uses. Those are not arithmetic.
//
//   node tools/living-circle.js                 against tools/living.js
//   LIVING_JS=<path> node tools/living-circle.js  against another copy (breaks)
//
// Exit 0 HOLDS, 1 FAILS, 2 UNCLEAR (no place to ask, or no slack to read).

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const TOOL = process.env.LIVING_JS ? path.resolve(process.env.LIVING_JS) : path.join(ROOT, 'tools', 'living.js');
const Reckoning = require(path.join(ROOT, 'reckoning', 'reckoning.js'));

function unclear(why) {
  console.log(`living-circle: UNCLEAR — ${why}`);
  process.exit(2);
}

let living;
try {
  living = require(TOOL);
} catch (err) {
  unclear(`${TOOL} would not load (${err.message})`);
}
const { distanceKm, RADIUS_KM } = living;
if (typeof distanceKm !== 'function' || !Number.isFinite(RADIUS_KM) || RADIUS_KM <= 0) {
  unclear('the tool exports no distanceKm or no RADIUS_KM');
}

// The guard's slack, read from the tool's own line, not typed here.
const src = fs.readFileSync(TOOL, 'utf8');
const slackHits = [...src.matchAll(/^\s*if \(d > RADIUS_KM \+ ([0-9.]+)\)/gm)];
if (slackHits.length !== 1) unclear(`expected one guard line "if (d > RADIUS_KM + <slack>)", found ${slackHits.length}`);
const SLACK = Number(slackHits[0][1]);

// Witness A: the spherical destination point. Its own code and its own radius
// constant, so a changed radius in the tool shows.
const SPHERE_KM = 6371.0088;
function destination(lat, lon, bearingDeg, km) {
  const r = Math.PI / 180;
  const d = km / SPHERE_KM;
  const p1 = lat * r;
  const l1 = lon * r;
  const b = bearingDeg * r;
  const p2 = Math.asin(Math.sin(p1) * Math.cos(d) + Math.cos(p1) * Math.sin(d) * Math.cos(b));
  const l2 = l1 + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(p1), Math.cos(d) - Math.sin(p1) * Math.sin(p2));
  return { lat: p2 / r, lon: ((l2 / r + 540) % 360) - 180 };
}

// Witness B: Vincenty's inverse on WGS84, in km.
function vincentyKm(lat1, lon1, lat2, lon2) {
  const a = 6378137;
  const f = 1 / 298.257223563;
  const b = (1 - f) * a;
  const r = Math.PI / 180;
  const L = (lon2 - lon1) * r;
  const U1 = Math.atan((1 - f) * Math.tan(lat1 * r));
  const U2 = Math.atan((1 - f) * Math.tan(lat2 * r));
  const sU1 = Math.sin(U1); const cU1 = Math.cos(U1);
  const sU2 = Math.sin(U2); const cU2 = Math.cos(U2);
  let lambda = L;
  let sinS; let cosS; let sigma; let cos2a; let cos2sm;
  for (let i = 0; i < 200; i += 1) {
    const sl = Math.sin(lambda); const cl = Math.cos(lambda);
    sinS = Math.sqrt((cU2 * sl) ** 2 + (cU1 * sU2 - sU1 * cU2 * cl) ** 2);
    if (sinS === 0) return 0;
    cosS = sU1 * sU2 + cU1 * cU2 * cl;
    sigma = Math.atan2(sinS, cosS);
    const sinA = (cU1 * cU2 * sl) / sinS;
    cos2a = 1 - sinA * sinA;
    cos2sm = cos2a === 0 ? 0 : cosS - (2 * sU1 * sU2) / cos2a;
    const C = (f / 16) * cos2a * (4 + f * (4 - 3 * cos2a));
    const prev = lambda;
    lambda = L + (1 - C) * f * sinA * (sigma + C * sinS * (cos2sm + C * cosS * (-1 + 2 * cos2sm * cos2sm)));
    if (Math.abs(lambda - prev) < 1e-12) break;
  }
  const u2 = (cos2a * (a * a - b * b)) / (b * b);
  const A = 1 + (u2 / 16384) * (4096 + u2 * (-768 + u2 * (320 - 175 * u2)));
  const B = (u2 / 1024) * (256 + u2 * (-128 + u2 * (74 - 47 * u2)));
  const dS = B * sinS * (cos2sm + (B / 4) * (cosS * (-1 + 2 * cos2sm * cos2sm)
    - (B / 6) * cos2sm * (-3 + 4 * sinS * sinS) * (-3 + 4 * cos2sm * cos2sm)));
  return (b * A * (sigma - dS)) / 1000;
}

// The places, asked of the instrument.
const S = Reckoning.STANDING;
const places = [];
if (S && S.place) places.push({ role: 'stands', place: S.place });
if (S && S.pledge && S.pledge.place) places.push({ role: `pledged for ${S.pledge.on}`, place: S.pledge.place });
if (places.length === 0) unclear('the instrument names no place, standing or pledged');

const BEARINGS = [0, 45, 90, 135, 180, 225, 270, 315];
const TOL_KM = 0.001;
let fails = 0;
let cases = 0;
console.log(`living-circle: ${path.relative(ROOT, TOOL)} — RADIUS_KM ${RADIUS_KM}, guard slack ${SLACK} km`);
for (const { role, place } of places) {
  const { name, latitude: lat, longitude: lon } = place;
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) unclear(`${name} has no coordinates`);
  let worstA = 0;
  let ellMin = Infinity;
  let ellMax = -Infinity;
  for (const brg of BEARINGS) {
    const p = destination(lat, lon, brg, RADIUS_KM);
    const got = distanceKm(lat, lon, p.lat, p.lon);
    cases += 1;
    const errA = Math.abs(got - RADIUS_KM);
    worstA = Math.max(worstA, errA);
    if (!(errA <= TOL_KM)) {
      fails += 1;
      console.log(`FAIL  ${name} bearing ${brg}°: the tool reads ${got.toFixed(4)} km at a point ${RADIUS_KM} km out`);
    }
    // The point the host would call RADIUS_KM out, if it drew on the ellipsoid:
    // scale the step until Vincenty says RADIUS_KM, then ask our sphere.
    let k = RADIUS_KM;
    for (let i = 0; i < 30; i += 1) {
      const q = destination(lat, lon, brg, k);
      k *= RADIUS_KM / vincentyKm(lat, lon, q.lat, q.lon);
    }
    const q = destination(lat, lon, brg, k);
    const ours = distanceKm(lat, lon, q.lat, q.lon);
    if (!(Math.abs(vincentyKm(lat, lon, q.lat, q.lon) - RADIUS_KM) < 1e-6)) unclear(`Vincenty did not settle at ${name} bearing ${brg}°`);
    const gap = ours - RADIUS_KM;
    ellMin = Math.min(ellMin, gap);
    ellMax = Math.max(ellMax, gap);
    cases += 1;
    if (!(gap < SLACK)) {
      fails += 1;
      console.log(`FAIL  ${name} bearing ${brg}°: a record the host calls ${RADIUS_KM} km out on the ellipsoid reads ${ours.toFixed(3)} km here, past the slack`);
    }
  }
  console.log(`living-circle: ${name} (${role}), ${lat}, ${lon}`);
  console.log(`  sphere, eight bearings: the tool reads ${RADIUS_KM} km back, worst by ${(worstA * 1000).toFixed(3)} m`);
  console.log(`  ellipsoid's edge, read on our sphere: ${ellMin >= 0 ? '+' : ''}${(ellMin * 1000).toFixed(0)} m to ${ellMax >= 0 ? '+' : ''}${(ellMax * 1000).toFixed(0)} m, against a slack of ${SLACK * 1000} m`);
  console.log(`  blind band: a record up to ${SLACK} km past the circle passes the guard`);
}
console.log('living-circle: cannot check that a place\'s coordinates sit on the town they name, or what ground a creature uses.');
if (cases === 0) unclear('no case ran');
if (fails > 0) {
  console.log(`living-circle: FAILS — ${fails} of ${cases} cases`);
  process.exit(1);
}
console.log(`living-circle: HOLDS — ${cases} cases`);
