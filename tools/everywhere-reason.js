// tools/everywhere-reason.js — where the page says the reason stands.
//
//   ./scripts/local-snapshot.sh tools/everywhere-reason.js
//
// Day 146. The first paragraph of `#second-everywhere` names the absence
// of the second method's local figures, and until this morning it said the
// reason *is given where they would have stood* in every case alike. Held
// against the page, state by state (Ember forged `reckon` on the wire and
// read five of them; Ash read the same code and agreed on the dark one):
//
//   - a dark morning: `#second-figures` is empty and the reason is up the
//     page, in the day's own section. The sentence pointed at an empty box.
//   - a reckoning that throws: the same, the reason in `#today-loading`.
//   - a gap past the bound: `#second-figures` holds the second method's own
//     sunrise and sunset, and then the refusal. *There are no second-method
//     figures above this line* was false outright.
//   - no result for the date: `#second-figures` says so. Fair.
//   - a lit morning with a drift: the paragraph does not print. Fair.
//
// So each state is forged here and asked what the paragraph says. The date
// a forged entry is reckoned for is asked of the instrument (a lit date at
// the standing place, found by walking back from today), never typed; the
// dark case asks the instrument for a dark date at the standing place
// within a year, and if there is none it is UNCLEAR, not passed. Every
// forgery asserts it landed before its case is judged.
//
// Exit 0 every check green, 1 any red, 2 a case that could not be set up.

const { chromium } = require('playwright');

const BASE = (process.env.FAR_KEEPER_URL || 'http://localhost:8765/').replace(/\/$/, '');
const URL = BASE + '/reckoning/';

let failed = 0;
let unclear = 0;
function check(ok, label) {
  console.log((ok ? 'ok    ' : 'FAIL  ') + label);
  if (!ok) failed += 1;
}

// The forgery: wraps `Reckoning.reckon` after the instrument loads. `which`
// is the date the forged entry is reckoned for; the mode bends the entry.
function forgery(mode, which) {
  return `
;(function () {
  var R = window.Reckoning, real = R.reckon;
  R.reckon = function (date, place) {
    if (${JSON.stringify(mode)} === 'throw') throw new Error('forged for everywhere-reason');
    var e = real.call(R, ${JSON.stringify(which)}, place);
    if (${JSON.stringify(mode)} === 'beyond') e.crossCheck.beyondBound = true;
    if (${JSON.stringify(mode)} === 'nocross') e.crossCheck = null;
    return e;
  };
  window.__everywhereForged = ${JSON.stringify(mode)};
})();`;
}

async function open(browser, mode, which) {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e && e.message || e)));
  if (mode !== 'real') {
    await page.route('**/reckoning.js*', async (route) => {
      const res = await route.fetch();
      const before = await res.text();
      const body = before + forgery(mode, which);
      if (body === before) throw new Error('sabotage did not land');
      await route.fulfill({ response: res, body });
    });
  }
  await page.goto(URL, { waitUntil: 'load' });
  await page.click('#doors-all'); // the long words are behind doors (Day 151)
  await page.waitForTimeout(1200);
  const read = await page.evaluate(() => {
    const t = (id) => {
      const n = document.getElementById(id);
      return n ? n.textContent.replace(/\s+/g, ' ').trim() : null;
    };
    return {
      forged: window.__everywhereForged || null,
      figures: t('second-figures'),
      drift: t('second-drift'),
      every: t('second-everywhere'),
      heading: t('today-heading'),
      place: window.Reckoning.STANDING.place.name
    };
  });
  await page.close();
  return { read, errors };
}

(async () => {
  const browser = await chromium.launch(
    process.env.FAR_KEEPER_CHROMIUM_PATH ? { executablePath: process.env.FAR_KEEPER_CHROMIUM_PATH } : {});

  // The fixtures, asked of the instrument in a page.
  const probe = await browser.newPage();
  await probe.goto(URL, { waitUntil: 'load' });
  await probe.click('#doors-all'); // the long words are behind doors (Day 151)
  const fx = await probe.evaluate(() => {
    const R = window.Reckoning;
    const place = R.STANDING.place;
    const day = (d, n) => {
      const x = new Date(d + 'T12:00:00Z');
      x.setUTCDate(x.getUTCDate() + n);
      return x.toISOString().slice(0, 10);
    };
    const today = R.todayAt(place.zone);
    let lit = null, dark = null;
    for (let n = 0; n < 400 && !lit; n += 1) {
      try {
        const e = R.reckon(day(today, -n), place);
        if (!e.never && e.crossCheck && !e.crossCheck.beyondBound &&
            e.changeSinceYesterdayMinutes !== null && e.crossCheck.changeSinceYesterdayMinutes !== null &&
            e.crossCheck.changeSinceYesterdayMinutes !== undefined) lit = day(today, -n);
      } catch (_) { /* keep walking */ }
    }
    for (let n = 0; n < 366 && !dark; n += 1) {
      try { if (R.reckon(day(today, n), place).never) dark = day(today, n); } catch (_) { /* keep walking */ }
    }
    return { today, lit, dark, place: place.name };
  });
  await probe.close();
  console.log(`fixtures: today ${fx.today} at ${fx.place}; lit ${fx.lit}; dark ${fx.dark}`);
  if (!fx.lit) {
    console.log('UNCLEAR the instrument gave no lit date with a drift at the standing place in 400 days back');
    await browser.close();
    process.exit(2);
  }

  const states = {};
  for (const mode of ['lit', 'beyond', 'nocross', 'throw']) {
    states[mode] = await open(browser, mode, mode === 'lit' || mode === 'beyond' || mode === 'nocross' ? fx.lit : null);
  }
  if (fx.dark) states.dark = await open(browser, 'dark', fx.dark);

  const FIRST = (p) => `There are no second-method figures for ${p} above this line today`;
  const TAIL = 'What follows is not about this place or this date at all';

  // ---- every forgery landed ----
  for (const [mode, s] of Object.entries(states)) {
    check(s.read.forged === mode, `${mode}: the forgery landed (${s.read.forged})`);
  }

  // ---- 1. lit, with a drift: the paragraph does not print ----
  {
    const r = states.lit.read;
    check(r.drift.length > 0, `lit: #second-drift is drawn (${r.drift.length} characters)`);
    check(!r.every.includes('no second-method figures') && !r.every.includes('gives no drift'),
      'lit: neither absence sentence prints');
  }

  // ---- 2. dark: the reason is up the page, in the section it names ----
  if (states.dark) {
    const r = states.dark.read;
    check(r.figures === '' && r.drift === '', 'dark: both local boxes are empty (the domain of this case)');
    check(r.every.includes(FIRST(r.place)), 'dark: the absence is named where a reader meets it');
    check(!/where they would have stood/.test(r.every), 'dark: it does not point at the empty box');
    check(r.heading.length > 0 && r.every.includes(`up the page, in the section headed “${r.heading}”`),
      `dark: it names the day's section by its own heading (“${r.heading}”)`);
    check(r.every.includes(TAIL), 'dark: and still says what follows is about the sphere');
  } else {
    console.log('UNCLEAR dark: the instrument gives no dark date at the standing place within a year');
    unclear += 1;
  }

  // ---- 3. a throw: the same branch, and the page says it ----
  {
    const r = states.throw.read;
    check(r.figures === '' && r.drift === '', 'throw: both local boxes are empty');
    check(r.every.includes(FIRST(r.place)) && r.every.includes('up the page'),
      'throw: the absence is named, and the reason placed up the page');
    check(!/where they would have stood/.test(r.every), 'throw: it does not point at the empty box');
  }

  // ---- 4. a gap past the bound: there ARE second-method figures above ----
  {
    const r = states.beyond.read;
    check(/\(USNO\)/.test(r.figures) && /more than/.test(r.figures),
      'beyond: #second-figures holds the method\'s own times and the refusal (the domain of this case)');
    check(r.drift === '', 'beyond: #second-drift is empty');
    check(!r.every.includes('no second-method figures'),
      'beyond: it does not say there are no second-method figures above');
    check(r.every.includes(`The second method gives no drift for ${r.place} today`) && r.every.includes('just above'),
      'beyond: it says there is no drift, and that what the method gave is just above');
    check(r.every.includes(TAIL), 'beyond: and still says what follows is about the sphere');
  }

  // ---- 5. no result for the date ----
  {
    const r = states.nocross.read;
    check(/no result for this date/.test(r.figures), 'nocross: #second-figures says there is no result');
    check(r.every.includes('gives no drift') && !r.every.includes('no second-method figures'),
      'nocross: it takes the not-empty branch');
  }

  // ---- 6. the page's own errors: none in any state ----
  for (const [mode, s] of Object.entries(states)) {
    check(s.errors.length === 0, `${mode}: the page threw nothing uncaught (${s.errors.length})${s.errors.length ? ' — ' + s.errors[0] : ''}`);
  }

  await browser.close();
  console.log(failed ? `everywhere-reason: ${failed} FAILED` : unclear ? 'everywhere-reason: green, with a case UNCLEAR' : 'everywhere-reason: all green');
  process.exit(failed ? 1 : unclear ? 2 : 0);
})().catch((e) => { console.error('everywhere-reason: could not run —', e && e.stack || e); process.exit(2); });
