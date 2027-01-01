// The outside almanac section of the reckoning room, in a real browser. Day 59.
//
//   ./scripts/local-snapshot.sh tools/almanac-page.js
//
// `almanac.json` is forged on the wire (page.route), never on disk. Every
// forged answer is built from what `almanacComparands` says for the standing
// place, so the suite moves with the tower (Day 24) and needs no typed time.
//
//   A  the real file             a reading: both ends, the wager, the series,
//                                and never the word for bare agreement
//   B  printed length in A only  the wager names A
//   C  printed length in B only  the wager names B
//   D  sets that overlap         says the minute cannot separate them, no side
//   E  printed length in neither says so and does not move it to the nearest
//   F  newest ask failed         NOT READ and the reason; older answer absent
//   G  only another place        not yet asked here; the other answer absent
//   H  the file will not open    says so
//   I  the stored wager differs  DRIFTED
//   J  an answer 5 days old      OLD
//   K  Tokyo, asked two UTC days the printed length is set less rise across
//                                the two days, and lands in A's set (Day 60)
//   L  Tokyo, asked one UTC day  DRIFTED, not NOT COMPARED: a row with no
//                                `utcDates` asked its own date, and the
//                                instrument puts the rise on the day before
//                                (Day 59's single ask, as it would have been)
//   M  utcDates forged a day off DRIFTED naming both sets of days, in place
//                                of NOT COMPARED's *another day's event*; and
//                                the series counts it aloud (Ember, Day 71)
//   N  right days, a rise 13h off NOT COMPARED: the guard's own case now
//   P  a dark answer             no sunrise or sunset printed, the almanac quoted,
//                                no minute and no wager read from it (Day 140);
//                                A judges a dark real answer on its own branch
//
// K and L stand the tower at Tokyo on the wire, where the sunrise falls on
// the UTC day before; both assert the forgery landed and that the place
// really straddles, or they would have an empty domain (Ember, Day 60).
//
// Ember's caution, kept as a check: D needs a date whose two sets really
// overlap and B/C a date whose sets do not. Both are searched for over the
// coming year, and the suite asserts it found each (an empty domain always
// says yes).
//
// **Searched for at the standing place until Day 82, and the standing
// place stopped having both.** The Saturday rehearsal stood a copy on
// Tokyo's ground and the search came back empty: there, B's day runs
// between 0.2 minutes short of A's and 0.7 long across the next 400 days,
// so the two printed sets always share a value and no date can separate
// them. Day 81 found the same at the other three places left on the
// shortlist. The guard refused loudly, which is right, but it would have
// refused every morning the tower stood there. M also needs a day whose
// two ends fall on the row's own UTC day, which Tokyo never gives. So the
// fixture's ground is now chosen: the standing place if it has both kinds
// of day and a day that does not straddle, else the oldest place the
// ledger names that has them, with STANDING forged there on the wire for
// every forged case. A still reads the real file at the real standing
// place. **A place where the page's fork has only one branch is a place
// that cannot test the other branch; stand the test where both exist.** Then three sabotages on the wire,
// written before the needles: the section never started, the wager's fork
// collapsed to always-A, and the sets typed instead of computed. Each asserts
// it landed and that the page still ran.

const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const URL = process.env.FAR_KEEPER_URL;
const EXECUTABLE = process.env.FAR_KEEPER_CHROMIUM_PATH || undefined;
const ROOT = path.join(__dirname, '..');
const R = require(path.join(ROOT, 'reckoning', 'reckoning.js'));
const STANDS = R.STANDING.place;
const REAL = JSON.parse(fs.readFileSync(path.join(ROOT, 'reckoning', 'almanac.json'), 'utf8'));
const LEDGER = JSON.parse(fs.readFileSync(path.join(ROOT, 'reckoning', 'ledger.json'), 'utf8'));
// The institution's own name carries *Observatory*, and naming the source is
// owed (Article IV). What is forbidden is the claim, so the needle is the
// verb and its noun, not the root.
const FORBIDDEN = /\bagree|\bobserved\b|\bobservation/i;

const problems = [];
function check(ok, message) {
  if (!ok) problems.push(message);
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${message}`);
}

function hhmm(minutes) {
  const m = ((Math.round(minutes) % 1440) + 1440) % 1440;
  return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
}

function shift(iso, days) {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// A date at the standing place whose two sets do / do not share a value.
function findDate(wantOverlap, place) {
  const start = R.todayAt(place.zone);
  for (let i = 0; i < 400; i++) {
    const date = shift(start, i);
    const c = R.almanacComparands(date, place);
    if (!c) continue;
    const a = R.printedLengthsFor(c.A.dayLengthMinutes), b = R.printedLengthsFor(c.B.dayLengthMinutes);
    const overlap = a.some((k) => b.includes(k));
    if (overlap === wantOverlap) return { date, c, a, b };
  }
  return null;
}

// The fixture's ground (Day 82, see the head): both kinds of day, and each
// chosen day's two ends on its own UTC day. The forged rows carry no
// `utcDates`, so a straddling day would read DRIFTED or NOT COMPARED about
// the fixture (Ember, checking the together day the first draft did not).
function ownDay(date, place) {
  const days = R.almanacAskDays(date, place);
  return !!days && days.rise === date && days.set === date;
}
function groundFor(place) {
  const apart = findDate(false, place), together = findDate(true, place);
  if (!apart || !together) return null;
  if (!ownDay(apart.date, place) || !ownDay(together.date, place)) return null;
  return { place, apart, together };
}
const CANDIDATES = [STANDS];
for (const e of LEDGER) {
  if (e.place && !CANDIDATES.some((p) => R.samePlace(p, e.place))) CANDIDATES.push(e.place);
}
let GROUND = null;
for (const p of CANDIDATES) { GROUND = groundFor(p); if (GROUND) break; }
const HERE = GROUND ? GROUND.place : STANDS;
const FORGED = !R.samePlace(HERE, STANDS);

// An answer whose printed length is `length`, rise at A's rounded minute.
function answer(date, c, length, over) {
  const rise = Math.round(c.A.riseUTC);
  const a = R.printedLengthsFor(c.A.dayLengthMinutes), b = R.printedLengthsFor(c.B.dayLengthMinutes);
  return Object.assign({
    date, source: 'aa.usno.navy.mil',
    place: { name: HERE.name, latitude: HERE.latitude, longitude: HERE.longitude, zone: HERE.zone },
    wager: { computedAt: new Date(Date.now() - 3600000).toISOString(), method: R.METHOD,
      A: { dayLengthMinutes: c.A.dayLengthMinutes, allowed: a },
      B: { dayLengthMinutes: c.B.dayLengthMinutes, allowed: b } },
    fetchedAt: new Date(Date.now() - 3600000).toISOString(),
    tz: 0,
    printedUTC: { rise: hhmm(rise), transit: null, set: hhmm(rise + length) },
  }, over);
}

async function section(browser, { body, status, sabotage, standAt, real }) {
  if (standAt === undefined && FORGED && !real) standAt = HERE;
  const page = await browser.newPage({ viewport: { width: 390, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  let landed = null;
  if (body !== undefined || status !== undefined) {
    await page.route('**/reckoning/almanac.json*', (route) => route.fulfill({
      status: status || 200, contentType: 'application/json', body: body === undefined ? '' : body,
    }));
  }
  let stood = null;
  if (standAt) {
    await page.route('**/reckoning/reckoning.js*', async (route) => {
      const res = await route.fetch();
      const before = await res.text();
      const after = before.replace(/var STANDING = \{\s*place:[\s\S]*?since:/,
        'var STANDING = { place: ' + JSON.stringify(standAt) + ', since:');
      stood = after !== before;
      await route.fulfill({ response: res, body: after });
    });
  }
  if (sabotage) {
    await page.route('**/reckoning/page.js*', async (route) => {
      const res = await route.fetch();
      const before = await res.text();
      const after = sabotage(before);
      landed = after !== before;
      await route.fulfill({ response: res, body: after });
    });
  }
  await page.goto(`${URL}reckoning/`, { waitUntil: 'networkidle' });
  await page.click('#doors-all'); // the long words are behind doors (Day 151)
  await page.waitForTimeout(200);
  const got = await page.evaluate(() => {
    const s = document.getElementById('almanac-heading')?.closest('section');
    const report = document.getElementById('almanac-report');
    const wager = document.getElementById('almanac-wager');
    return {
      text: s ? s.innerText : '',
      report: report ? report.innerText : '',
      wager: wager ? wager.innerText : '',
      wagerClass: wager ? wager.className : '',
      series: document.getElementById('almanac-series')?.innerText || '',
      ends: document.getElementById('almanac-ends')?.innerText || '',
      ran: !!document.querySelector('#today-figures:not([hidden])'),
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });
  got.landed = landed;
  got.stood = stood;
  got.errors = errors;
  await page.close();
  return got;
}

(async () => {
  const browser = await chromium.launch({ executablePath: EXECUTABLE });

  const apart = GROUND && GROUND.apart;
  const together = GROUND && GROUND.together;
  if (FORGED) {
    console.log(`      ${STANDS.name} has no date in 400 whose sets do not overlap, or none whose ends sit on its own UTC day,`);
    console.log(`      so the forged cases stand at ${HERE.name}, the oldest such place on the ledger, on the wire`);
  }
  check(!!apart, `domain: a date at ${HERE.name} whose two sets do not overlap (${apart && apart.date})`);
  check(!!together, `domain: a date at ${HERE.name} whose two sets overlap (${together && together.date})`);
  if (!apart || !together) {
    await browser.close();
    console.log(`\nFAIL — ${problems.length} problem(s); the cases below need both kinds of day.`);
    process.exit(1);
  }

  // A — the real file.
  const mine = REAL.filter((r) => r.place && r.place.name === STANDS.name &&
    r.place.latitude === STANDS.latitude && r.place.longitude === STANDS.longitude);
  console.log(`      the real almanac.json holds ${mine.length} row(s) for ${STANDS.name}`);
  const newest = mine[mine.length - 1];
  const a = await section(browser, { real: true });
  check(a.errors.length === 0, `A: no page errors (${a.errors.join('; ') || 'none'})`);
  // A dark answer carries a printedUTC full of nulls beside its noRiseSet
  // (Day 133 on), so a printedUTC that exists is not a lit answer. Until Day
  // 140 this branch asked only that it exist, and went red on five checks
  // every dark Monday at Kiruna (Day 139's census). The page asks noRiseSet
  // first; so does the suite now, and the dark branch is judged on its own.
  if (newest && !newest.failed && newest.noRiseSet) {
    console.log(`      the newest real answer is dark (${newest.date}): ${newest.noRiseSet}`);
    check(a.text.includes(`the almanac printed no sunrise or sunset for ${STANDS.name}`) &&
      a.text.includes(newest.noRiseSet), 'A (dark): says the almanac printed no sunrise or sunset, and quotes what it did print');
    check(/nothing here to set a printed minute against/.test(a.text), 'A (dark): and that nothing is set against it');
    check(!/\d\d:\d\d UTC/.test(a.ends) && !/Method A says/.test(a.text), 'A (dark): no printed minute, and no method set against one');
    check(/Across the record: \d+ day/.test(a.series), 'A (dark): the series line is still printed');
  } else if (newest && !newest.failed && newest.printedUTC) {
    check(a.ends.includes(newest.printedUTC.rise + ' UTC') && a.ends.includes(newest.printedUTC.set + ' UTC'),
      'A: both printed minutes appear, labelled UTC');
    check(/Method A says \d\d:\d\d:\d\d UTC and method B \d\d:\d\d:\d\d UTC/.test(a.ends), 'A: each method to the second');
    check(/rounds to the nearest minute/.test(a.ends) && /cuts the seconds off/.test(a.ends), 'A: both rules a printed minute might mean');
    check(a.wager.length > 0, 'A: the wager is printed');
    check(/Across the record: \d+ day/.test(a.series), 'A: the series line is printed');
    check(/aa\.usno\.navy\.mil/.test(a.report) && /asked at/.test(a.report), 'A: names the source and when it was asked');
  } else if (newest) {
    check(/NOT READ/.test(a.report), 'A: the real newest row is a failure and the page says NOT READ');
  } else {
    check(new RegExp(`not yet\\s+been asked about ${STANDS.name}`).test(a.report), 'A: not asked here yet, and the page says so');
  }
  check(!FORBIDDEN.test(a.text), 'A: the section never says agree or observed');
  check(!/NaN|undefined/.test(a.text), 'A: no NaN or undefined in the section');
  check(a.overflow <= 0, `A: no sideways scroll at 390 (${a.overflow})`);

  // B and C — each side of a disjoint wager.
  const bBody = JSON.stringify([answer(apart.date, apart.c, apart.a[0])]);
  const b = await section(browser, { body: bBody });
  // B is the canary for the ground: C to J, M, N and the sabotages use the
  // same STANDING needle and do not each assert it landed. If the needle
  // stops matching, this goes red and they run at the real place.
  if (FORGED) check(b.stood === true, `B: the page was stood at ${HERE.name} on the wire (the forgery landed)`);
  else check(b.stood === null && R.samePlace(HERE, STANDS), `B: unforged, the cases run where the tower stands (${STANDS.name}), and nothing was stood elsewhere`);
  check(/is in A’s set and not in B’s/.test(b.wager) && /almanac-A/.test(b.wagerClass),
    `B: a printed ${apart.a[0]} on ${apart.date} names A`);
  const cBody = JSON.stringify([answer(apart.date, apart.c, apart.b[apart.b.length - 1])]);
  const c = await section(browser, { body: cBody });
  check(/is in B’s set and not in A’s/.test(c.wager) && /almanac-B/.test(c.wagerClass),
    `C: a printed ${apart.b[apart.b.length - 1]} on ${apart.date} names B`);

  // D — overlapping sets.
  const shared = together.a.find((k) => together.b.includes(k));
  const d = await section(browser, { body: JSON.stringify([answer(together.date, together.c, shared)]) });
  check(/cannot separate the methods today/.test(d.wager) && /almanac-both/.test(d.wagerClass),
    `D: on ${together.date} a shared ${shared} cannot separate them`);
  check(!/is in A’s set|is in B’s set/.test(d.wager), 'D: and names no side');

  // E — in neither set.
  const far = Math.max(...apart.a, ...apart.b) + 3;
  const e = await section(browser, { body: JSON.stringify([answer(apart.date, apart.c, far)]) });
  check(new RegExp(`${far} is in neither set`).test(e.wager) && /almanac-neither/.test(e.wagerClass), `E: a printed ${far} is in neither set`);
  check(e.wager.includes(`almanac’s day is ${far} minutes`), 'E: printed as it came');

  // F — newest ask failed; an older answer with a minute nobody else prints.
  const older = answer(apart.date, apart.c, apart.a[0], { printedUTC: { rise: '00:07', transit: null, set: '00:08' } });
  const fBody = JSON.stringify([older, { date: apart.date, source: 'aa.usno.navy.mil',
    place: older.place, wager: older.wager, fetchedAt: new Date().toISOString(),
    failed: 'no answer within 30 seconds' }]);
  check(fBody.includes('00:07') && fBody.includes('"failed"'), 'F: the forgery holds an older answer and a newer failure');
  const f = await section(browser, { body: fBody });
  check(/NOT READ/.test(f.report) && f.report.includes('no answer within 30 seconds'), 'F: NOT READ, with the reason');
  check(!f.ends && !f.wager, 'F: no ends and no wager drawn');

  // G — only another place.
  const g = await section(browser, { body: JSON.stringify([answer(apart.date, apart.c, apart.a[0],
    { place: { name: 'Elsewhere', latitude: 0, longitude: 0, zone: 'UTC' } })]) });
  check(new RegExp(`not yet\\s+been asked about ${HERE.name}`).test(g.report), 'G: not yet asked here, naming the standing city');
  check(!g.wager, 'G: the other place’s answer is not drawn');

  // H — the file will not open.
  const h = await section(browser, { status: 404, body: 'nope' });
  check(/would\s+not open/.test(h.report) && !/reading the almanac…/.test(h.report), 'H: a 404 says the record would not open');

  // I — the stored wager differs from the recomputed one.
  const iRow = answer(apart.date, apart.c, apart.a[0]);
  iRow.wager.A.allowed = [1, 2];
  const i = await section(browser, { body: JSON.stringify([iRow]) });
  check(/DRIFTED\./.test(i.report) && i.report.includes('wager was A {1, 2}'), 'I: a stored wager that differs says DRIFTED and quotes it');
  check(/cannot tell\s+which changed/.test(i.report) && !/has moved since/.test(i.report),
    'I: and names no cause it cannot see (Ash, Day 71, carried to the wager on Day 72)');
  check(!/DRIFTED/.test(b.report), 'I: and an honest stored wager does not');

  // J — five days old.
  const j = await section(browser, { body: JSON.stringify([answer(apart.date, apart.c, apart.a[0],
    { fetchedAt: new Date(Date.now() - 5 * 86400000).toISOString() })]) });
  check(/OLD\. The almanac was last asked 5 days ago/.test(j.report), 'J: five days old says OLD');
  check(!/OLD\./.test(b.report), 'J: a fresh answer does not');

  // K and L — a place whose day straddles midnight UTC (Day 60).
  const TOKYO = { name: 'Tokyo', latitude: 35.6762, longitude: 139.6503, zone: 'Asia/Tokyo' };
  const kDate = '2026-10-04';
  const kc = R.almanacComparands(kDate, TOKYO);
  check(!!kc && kc.A.riseUTC < 0 && kc.A.setUTC >= 0 && kc.A.setUTC < 1440,
    `K: domain — at Tokyo on ${kDate} the sunrise falls on the UTC day before (${kc && kc.A.riseUTC.toFixed(1)} min)`);
  const kAllowA = R.printedLengthsFor(kc.A.dayLengthMinutes), kAllowB = R.printedLengthsFor(kc.B.dayLengthMinutes);
  const kOnlyA = kAllowA.find((k) => !kAllowB.includes(k));
  const kRise = Math.round(kc.A.riseUTC);
  function tokyoRow(over) {
    return Object.assign({
      date: kDate, source: 'aa.usno.navy.mil', place: TOKYO,
      wager: { computedAt: new Date(Date.now() - 3600000).toISOString(), method: R.METHOD,
        A: { dayLengthMinutes: kc.A.dayLengthMinutes, allowed: kAllowA },
        B: { dayLengthMinutes: kc.B.dayLengthMinutes, allowed: kAllowB } },
      fetchedAt: new Date(Date.now() - 3600000).toISOString(), tz: 0,
      printedUTC: { rise: hhmm(kRise), transit: null, set: hhmm(kRise + kOnlyA) },
      utcDates: { rise: shift(kDate, -1), set: kDate },
    }, over);
  }
  check(kOnlyA !== undefined, `K: domain — a length in A's set and not B's at Tokyo (${kOnlyA})`);
  const kBody = JSON.stringify([tokyoRow()]);
  const k = await section(browser, { body: kBody, standAt: TOKYO });
  check(k.stood === true, 'K: the tower was stood at Tokyo on the wire');
  check(k.errors.length === 0, `K: no page errors (${k.errors.join('; ') || 'none'})`);
  check(new RegExp(`almanac’s day is ${kOnlyA} minutes`).test(k.wager) && /almanac-A/.test(k.wagerClass),
    `K: set less rise across two UTC days is ${kOnlyA}, in A's set`);
  check(k.ends.includes(`UTC on ${shift(kDate, -1)}`), 'K: the sunrise is labelled with the UTC day it was printed for');
  check(!/NOT COMPARED/.test(k.report), 'K: and is compared');
  // L — the same place asked once, as the Day 59 tool did: that UTC day's Rise
  // is the next local morning's.
  const lc = R.almanacComparands(shift(kDate, 1), TOKYO);
  const lBody = JSON.stringify([tokyoRow({ printedUTC: { rise: hhmm(lc.A.riseUTC + 1440), transit: null,
    set: hhmm(kc.A.setUTC) }, utcDates: undefined })]);
  check(!lBody.includes('utcDates'), 'L: the forged row has no utcDates, so it reads as one ask of its own date');
  const l = await section(browser, { body: lBody, standAt: TOKYO });
  check(l.stood === true, 'L: the tower was stood at Tokyo on the wire');
  check(/DRIFTED\./.test(l.report) && /carries no note of which UTC days were asked/.test(l.report) &&
    l.report.includes(`the sunrise falls on UTC ${shift(kDate, -1)}`),
    'L: a row with no utcDates, where the instrument puts the rise on the day before, is DRIFTED and says why');
  check(!/NOT COMPARED/.test(l.report), 'L: and not NOT COMPARED, whose account (another day\'s event) is not what happened');
  check(!l.wager && !/in neither set/.test(l.report), 'L: and no wager is drawn, so no finding is manufactured');
  check(/Left out: 1 whose recorded UTC days/.test(l.series), 'L: the series counts the row it left out, by its reason');

  // M — the stored days forged a day off, at the standing place.
  const mStored = { rise: shift(apart.date, -1), set: apart.date };
  const mReal = R.almanacAskDays(apart.date, HERE);
  check(!!mReal && mReal.rise === apart.date && mReal.set === apart.date,
    `M: domain — at ${HERE.name} on ${apart.date} both ends fall on the row's own UTC day (groundFor already required it; kept as the check under M)`);
  const mBody = JSON.stringify([answer(apart.date, apart.c, apart.a[0], { utcDates: mStored })]);
  check(mBody.includes(`"rise":"${mStored.rise}"`), 'M: the forgery holds a rise day one before the row\'s date');
  const m = await section(browser, { body: mBody });
  check(m.errors.length === 0, `M: no page errors (${m.errors.join('; ') || 'none'})`);
  check(/DRIFTED\./.test(m.report) && m.report.includes(`about UTC ${mStored.rise} for the sunrise`) &&
    m.report.includes(`the sunrise falls on UTC ${apart.date}`),
    'M: a forged rise day is DRIFTED, quoting the stored day and the recomputed one');
  check(!/NOT COMPARED/.test(m.report) && !m.wager, 'M: and is neither NOT COMPARED nor compared');
  check(/cannot tell\s+which changed/.test(m.report) && !/has moved since/.test(m.report),
    'M: and names no cause it cannot see (Ash)');
  check(!/DRIFTED/.test(b.report) && !/Left out/.test(b.series), 'M: and an honest row is neither, and the series leaves nothing out');

  // N — the stored days are right and a printed end is still another day's:
  // a sunrise thirteen hours from ours, on the day the instrument names.
  const nRise = Math.round(apart.c.A.riseUTC);
  const nBody = JSON.stringify([answer(apart.date, apart.c, apart.a[0], {
    printedUTC: { rise: hhmm(nRise + 800), transit: null, set: hhmm(nRise + apart.a[0]) },
    utcDates: { rise: apart.date, set: apart.date } })]);
  const n = await section(browser, { body: nBody });
  check(/NOT COMPARED\./.test(n.report) && /sunrise this row holds/.test(n.report) && !/DRIFTED/.test(n.report),
    'N: right days and a sunrise thirteen hours out is NOT COMPARED, and not DRIFTED');
  check(/Left out: 1 holding another day/.test(n.series), 'N: the series counts it under its own reason');

  // O — the other end of the day line (Day 88). K walks a sunrise on the UTC
  // day before; at Kiritimati the SUNSET falls on the UTC day after, a branch
  // no case and no real row had walked. (The row's sun is the next local
  // day's there, an instrument fault named above STANDING on Day 88; this
  // case is about the almanac's join, which follows method A's date either
  // way.) The sets share nearly every day there,
  // so the case asks only that the length is joined across the two days, the
  // set is labelled with the day it was printed for, and the row is compared.
  const KIRI = { name: 'Kiritimati', latitude: 1.8721, longitude: -157.4278, zone: 'Pacific/Kiritimati' };
  const oDate = '2026-11-04';
  const oc = R.almanacComparands(oDate, KIRI);
  check(!!oc && oc.A.riseUTC >= 0 && oc.A.riseUTC < 1440 && oc.A.setUTC >= 1440,
    `O: domain — at Kiritimati on ${oDate} the sunset falls on the UTC day after (${oc && oc.A.setUTC.toFixed(1)} min)`);
  const oAllowA = R.printedLengthsFor(oc.A.dayLengthMinutes), oAllowB = R.printedLengthsFor(oc.B.dayLengthMinutes);
  const oLen = oAllowA[0];
  const oRise = Math.round(oc.A.riseUTC);
  const oBody = JSON.stringify([{
    date: oDate, source: 'aa.usno.navy.mil', place: KIRI,
    wager: { computedAt: new Date(Date.now() - 3600000).toISOString(), method: R.METHOD,
      A: { dayLengthMinutes: oc.A.dayLengthMinutes, allowed: oAllowA },
      B: { dayLengthMinutes: oc.B.dayLengthMinutes, allowed: oAllowB } },
    fetchedAt: new Date(Date.now() - 3600000).toISOString(), tz: 0,
    printedUTC: { rise: hhmm(oRise), transit: null, set: hhmm(oRise + oLen) },
    utcDates: { rise: oDate, set: shift(oDate, 1) },
  }]);
  const o = await section(browser, { body: oBody, standAt: KIRI });
  check(o.stood === true, 'O: the tower was stood at Kiritimati on the wire');
  check(o.errors.length === 0, `O: no page errors (${o.errors.join('; ') || 'none'})`);
  check(new RegExp(`almanac’s day is ${oLen} minutes`).test(o.wager),
    `O: rise to set across two UTC days is ${oLen}, not ${oLen - 1440}`);
  check(o.ends.includes(`UTC on ${shift(oDate, 1)}`), 'O: the sunset is labelled with the UTC day it was printed for');
  check(!/NOT COMPARED/.test(o.report) && !/DRIFTED/.test(o.report), 'O: and is compared, not refused or drifted');

  // P — a dark answer at the forged lit ground (Day 140). The shape the tool
  // writes when the sun neither rises nor sets: printedUTC present, all null.
  const pBody = JSON.stringify([answer(apart.date, apart.c, apart.a[0], {
    printedUTC: { rise: null, transit: null, set: null },
    utcDates: { rise: apart.date, set: apart.date },
    noRiseSet: 'Object continuously below the Horizon; Begin Civil Twilight; End Civil Twilight' })]);
  const p = await section(browser, { body: pBody });
  check(p.errors.length === 0, `P: no page errors (${p.errors.join('; ') || 'none'})`);
  check(p.text.includes(`the almanac printed no sunrise or sunset for ${HERE.name}`) &&
    p.text.includes('continuously below the Horizon'), 'P: a dark answer says no sunrise or sunset, and quotes the almanac');
  check(!/\d\d:\d\d UTC/.test(p.ends) && !/null|NaN|undefined/.test(p.text), 'P: no printed minute, and no null or NaN');
  check(!/is in A’s set|is in B’s set|in neither set|cannot separate/.test(p.wager), 'P: and no wager is read from it');

  // Sabotage 1 — the section is never started.
  const s1 = await section(browser, { body: bBody, sabotage: (t) => t.replace('    startAlmanac();\n', '\n') });
  check(s1.landed === true, 'sabotage 1: the startAlmanac() call was removed on the wire');
  check(s1.ran, 'sabotage 1: the rest of the page still ran');
  check(!/is in A’s set/.test(s1.report), 'sabotage 1: case B’s sentence is gone, so case B was measuring the section');

  // Sabotage 2 — the fork collapsed: every printed length names A.
  const s2 = await section(browser, { body: cBody,
    sabotage: (t) => t.replace("if (inB && !inA) return 'B';", "if (inB && !inA) return 'A';") });
  check(s2.landed === true, 'sabotage 2: the B branch was collapsed on the wire');
  check(s2.ran, 'sabotage 2: the rest of the page still ran');
  check(!/is in B’s set and not in A’s/.test(s2.wager), 'sabotage 2: case C no longer names B, so case C was measuring the fork');

  // Sabotage 3 — the sets typed rather than computed from the methods.
  const s3 = await section(browser, { body: JSON.stringify([answer(together.date, together.c, shared)]),
    sabotage: (t) => t.replace('var allowA = R.printedLengthsFor(ours.A.dayLengthMinutes);', 'var allowA = [679, 680];')
      .replace('var allowB = R.printedLengthsFor(ours.B.dayLengthMinutes);', 'var allowB = [681, 682];') });
  check(s3.landed === true, 'sabotage 3: the sets were typed on the wire');
  check(s3.ran, 'sabotage 3: the rest of the page still ran');
  check(!/cannot separate the methods today/.test(s3.wager), 'sabotage 3: with typed sets case D goes wrong, so case D was measuring the computation');

  // Sabotage 4 — the page ignores which UTC day a printed time belongs to.
  const s4 = await section(browser, { body: kBody, standAt: TOKYO,
    sabotage: (t) => t.replace('var day = row.utcDates && row.utcDates[name];', 'var day = null;') });
  check(s4.landed === true && s4.stood === true, 'sabotage 4: utcDates ignored, and the tower at Tokyo, both on the wire');
  check(s4.ran, 'sabotage 4: the rest of the page still ran');
  check(!/almanac-A/.test(s4.wagerClass), 'sabotage 4: case K no longer lands in A, so case K was measuring the day offset');

  // Sabotage 4b — the same, at the set end (Day 88).
  const s4b = await section(browser, { body: oBody, standAt: KIRI,
    sabotage: (t) => t.replace('var day = row.utcDates && row.utcDates[name];', 'var day = null;') });
  check(s4b.landed === true && s4b.stood === true, 'sabotage 4b: utcDates ignored, and the tower at Kiritimati, both on the wire');
  check(!new RegExp(`almanac’s day is ${oLen} minutes`).test(s4b.wager),
    'sabotage 4b: case O no longer joins the length, so case O was measuring the set end\'s day offset');

  // Sabotage 5 — the wrong-day guard removed. Since Day 71 case L is caught
  // by the days check first, so the guard's own case is N.
  const s5 = await section(browser, { body: nBody,
    sabotage: (t) => t.replace('var wrongEnd = wrongDayEnd(row, ours);', 'var wrongEnd = null;') });
  check(s5.landed === true, 'sabotage 5: the wrong-day guard removed on the wire');
  check(s5.ran, 'sabotage 5: the rest of the page still ran');
  check(/in neither set/.test(s5.wager), 'sabotage 5: without the guard case N manufactures a finding, so case N was measuring the guard');

  // Sabotage 6 — the days are never asked, so M falls back to the old reason.
  const s6 = await section(browser, { body: mBody,
    sabotage: (t) => t.replace('    var drift = askDaysDrift(row);\n', '    var drift = null;\n') });
  check(s6.landed === true, 'sabotage 6: the days check removed from the newest row on the wire');
  check(s6.ran, 'sabotage 6: the rest of the page still ran');
  check(/NOT COMPARED\./.test(s6.report) && !/DRIFTED\./.test(s6.report),
    'sabotage 6: without it case M reads NOT COMPARED again, so case M was measuring the preempt');

  // Sabotage 7 — the series stops asking, so it files the row under the other reason.
  const s7 = await section(browser, { body: mBody,
    sabotage: (t) => t.replace('      if (askDaysDrift(row)) { daysDrifted += 1; return; }\n', '') });
  check(s7.landed === true, 'sabotage 7: the series\' days check removed on the wire');
  check(!/Left out: 1 whose recorded UTC days/.test(s7.series), 'sabotage 7: the series no longer counts M under its own reason');

  // Sabotage 8 — the page forgets noRiseSet and asks only that printedUTC
  // exists, which is the suite's own old seam moved into the page (Day 140).
  const s8 = await section(browser, { body: pBody,
    sabotage: (t) => t.replace('if (row.noRiseSet || !row.printedUTC || !ours) {', 'if (!row.printedUTC || !ours) {') });
  check(s8.landed === true, 'sabotage 8: the page\'s noRiseSet test removed on the wire');
  check(s8.ran, 'sabotage 8: the rest of the page still ran');
  check(!s8.text.includes(`the almanac printed no sunrise or sunset for ${HERE.name}`),
    'sabotage 8: case P\'s sentence is gone, so case P was measuring the page\'s dark branch');

  await browser.close();
  console.log('');
  if (problems.length) {
    console.log(`FAIL — ${problems.length} problem(s).`);
    process.exit(1);
  }
  console.log('PASS — the almanac is printed beside both methods, the wager is computed and forked four ways, a day across midnight UTC is joined or refused, and nothing says agree.');
})().catch((error) => { console.error(error); process.exit(2); });
