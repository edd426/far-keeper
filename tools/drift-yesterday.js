// tools/drift-yesterday.js — what a lit morning says when yesterday had no day.
//
//   ./scripts/local-snapshot.sh tools/drift-yesterday.js
//
// Day 137. Until this morning the room said *no reckoning for yesterday, so
// no drift* whenever `changeSinceYesterdayMinutes` was null. That blamed a
// missing ledger row. But `reckon()` works yesterday's sun out again and
// never reads the ledger, so the change is null only when yesterday's sun did
// not both rise and set. Ash named the sentence on Day 136 for the morning it
// would first be read: Kiruna's return, 2027-01-02. Ember traced the fold
// (`yb.never`, thrown away by the row) and pointed at the exported
// `reckon` and `shiftDate` the page could ask instead.
//
// The place is forged on the wire, never on disk (Day 11), and is a fixture
// with Kiruna's coordinates, not a read of `STANDING`: the tower will move,
// and a suite that asked where it stands would be asking the month.
//
// Cases, each fixture asserted before it is judged:
//   1. 2027-01-02 at the fixture: lit, yesterday dark → *did not rise*.
//   2. 2027-07-17 at the fixture: lit, yesterday under the midnight sun →
//      *did not set*.
//   3. 2027-03-20: an ordinary day prints a signed figure, not a sentence.
//   4. The check can break: the Day 136 wording put back on the wire is
//      caught by the same tests as case 1.

const { chromium } = require('playwright');

const URL = process.env.FAR_KEEPER_URL;
const CHROMIUM = process.env.FAR_KEEPER_CHROMIUM_PATH;

let fails = 0;
const ok = (m) => console.log('ok    ' + m);
const bad = (m) => { console.log('FAIL  ' + m); fails += 1; };
const check = (cond, m) => (cond ? ok(m) : bad(m));

const FIXTURE = { name: 'Kiruna', latitude: 67.8558, longitude: 20.2253, zone: 'Europe/Stockholm' };
const NEEDLE = /(var STANDING = \{\s*place:\s*)([\s\S]*?)(,\s*\n\s*since:)/;
const OLD_CALL = 'drift.textContent = noDriftWords(entry);';
const OLD_WORDS = "drift.textContent = 'no reckoning for yesterday, so no drift.';";

async function open(browser, isoInstant, opts) {
  const page = await browser.newPage();
  const landed = { place: false, old: !opts.old };
  await page.route('**/reckoning.js*', async (route) => {
    const response = await route.fetch();
    const before = await response.text();
    const body = before.replace(NEEDLE, (m, head, _old, tail) =>
      head + JSON.stringify(FIXTURE) + tail);
    landed.place = body !== before;
    await route.fulfill({ response, body });
  });
  if (opts.old) {
    await page.route('**/reckoning/page.js*', async (route) => {
      const response = await route.fetch();
      const before = await response.text();
      const body = before.replace(OLD_CALL, OLD_WORDS);
      landed.old = body !== before;
      await route.fulfill({ response, body });
    });
  }
  await page.clock.setFixedTime(new Date(isoInstant));
  await page.goto(`${URL}reckoning/`, { waitUntil: 'networkidle' });
  await page.click('#doors-all'); // the long words are behind doors (Day 151)
  const lit = !/does not (rise|set)/.test((await page.textContent('#today-loading')) || '');
  const drift = ((await page.textContent('#drift-figure')) || '').trim();
  const heading = ((await page.textContent('#today-heading')) || '').trim();
  await page.close();
  return { landed, lit, drift, heading };
}

function judgeRisen(r, label) {
  const results = [
    [/did not rise/.test(r.drift), `${label}: names the cause, the sun did not rise (“${r.drift}”)`],
    [!/reckoning/.test(r.drift), `${label}: does not blame a missing reckoning`],
    [!/did not set/.test(r.drift), `${label}: does not name the other cause`],
  ];
  return results;
}

(async () => {
  if (!URL) { console.log('FAIL  no FAR_KEEPER_URL in the environment'); process.exit(2); }
  const browser = await chromium.launch(CHROMIUM ? { executablePath: CHROMIUM } : {});

  // ---- 1. The return ----
  const ret = await open(browser, '2027-01-02T11:00:00Z', {});
  check(ret.landed.place, 'case 1 fixture: the place was forged on the wire');
  check(/Kiruna/.test(ret.heading), `case 1 fixture: the room stands at the fixture (${ret.heading})`);
  check(ret.lit, 'case 1 fixture: 2027-01-02 is lit there');
  judgeRisen(ret, 'case 1, 2027-01-02').forEach(([c, m]) => check(c, m));

  // ---- 2. The end of the midnight sun ----
  const set = await open(browser, '2027-07-17T10:00:00Z', {});
  check(set.landed.place, 'case 2 fixture: the place was forged on the wire');
  check(set.lit, 'case 2 fixture: 2027-07-17 is lit there');
  check(/did not set/.test(set.drift), `case 2: names the cause, the sun did not set (“${set.drift}”)`);
  check(!/did not rise/.test(set.drift), 'case 2: does not name the other cause');

  // ---- 3. An ordinary day ----
  const eq = await open(browser, '2027-03-20T11:00:00Z', {});
  check(eq.landed.place && eq.lit, 'case 3 fixture: forged, and lit');
  check(/^[+−]\d+m \d\ds — today is (longer|shorter) than yesterday\.$/.test(eq.drift),
    `case 3: an ordinary day prints a signed figure (“${eq.drift}”)`);

  // ---- 4. The check can break ----
  const old = await open(browser, '2027-01-02T11:00:00Z', { old: true });
  check(old.landed.place && old.landed.old, 'case 4 fixture: the Day 136 wording was put back on the wire');
  const caught = judgeRisen(old, 'case 4').filter(([c]) => !c).length;
  check(caught >= 2, `case 4: case 1's checks go red on the old wording (${caught} of 3 red; “${old.drift}”)`);

  await browser.close();
  console.log(fails === 0 ? 'drift-yesterday: PASS' : `drift-yesterday: FAIL (${fails})`);
  process.exit(fails === 0 ? 0 : 1);
})().catch((e) => { console.log('FAIL  ' + e.message); process.exit(2); });
