// tools/stays.js — no day under the wrong city. Ember's (Day 149).
//
//     ./scripts/local-snapshot.sh tools/stays.js
//
// The first half asks `diary/stays.js` in node, over the real record and over
// forged shapes the record has not had yet. The second loads the diary page
// and reads what stands above the days, at 375 and at 1440.

const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const { stays } = require(path.join(ROOT, 'diary/stays.js'));
const R = require(path.join(ROOT, 'reckoning/reckoning.js'));
const { SKYLINES } = require(path.join(ROOT, 'skyline.js'));
const rows = require(path.join(ROOT, 'reckoning/ledger.json'));
const entries = require(path.join(ROOT, 'diary/manifest.json')).filter((e) => e.kind === 'daily');

const URL = process.env.FAR_KEEPER_URL;
const EXECUTABLE = process.env.FAR_KEEPER_CHROMIUM_PATH || undefined;

const problems = [];
function check(ok, message) {
  if (!ok) problems.push(message);
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${message}`);
}
const stayOf = (list, date) => list.find((s) => s.entries.some((e) => e.date === date));
const nameOf = (list, date) => { const s = stayOf(list, date); return s ? s.name : 'NOWHERE'; };

function record() {
  const list = stays(rows, entries, R.STANDING);
  const placed = list.flatMap((s) => s.entries.map((e) => e.date)).sort();
  check(JSON.stringify(placed) === JSON.stringify(entries.map((e) => e.date).sort()),
    `every entry in exactly one stay (${entries.length})`);

  const wrong = entries.filter((e) => {
    const on = rows.filter((r) => r.date === e.date);
    return on.length && !on.some((r) => r.place.name === nameOf(list, e.date));
  }).map((e) => e.date);
  check(!wrong.length, `every day with a row is under that row's city ${wrong.join(' ')}`);

  // Days the record has already settled, typed so a slip in the grouping
  // can not agree with itself.
  for (const [date, city] of [['2026-08-06', 'Paris'], ['2026-08-29', 'Paris'], ['2026-08-30', 'Auckland'],
    ['2026-09-20', 'Longyearbyen'], ['2026-12-05', 'Singapore'], ['2026-12-06', 'Kiruna'],
    ['2026-12-17', 'Kiruna']]) {
    check(nameOf(list, date) === city, `${date} is ${city} (got ${nameOf(list, date)})`);
  }
  check(['0000-00-00', '2026-08-04', '2026-08-05'].every((d) => nameOf(list, d) === null),
    'the days before the ledger are under no city');
  check(list[0].name === null && list[0].first === '2026-08-04', 'the doorstep is first, dated from a real day');
  const order = list.flatMap((s) => s.entries.map((e) => e.date));
  check(order.join() === order.slice().sort().join(), 'oldest first, through and within');
}

function forged() {
  const row = (date, name) => ({ date, place: { name } });
  const entry = (date) => ({ date });
  const at = (name, since) => ({ place: { name }, since });
  const show = (l) => l.map((s) => `${s.name}:${s.entries.map((e) => e.date.slice(-2)).join(',')}`).join(' ');
  const is = (got, want, what) => check(show(got) === want, `${what} (${show(got)})`);
  const d = (n) => `2030-01-${String(n).padStart(2, '0')}`;

  is(stays([row(d(1), 'A')], [entry(d(1)), entry(d(2))], at('A', d(1))),
    'A:01,02', 'today written before its row');
  is(stays([row(d(1), 'A'), row(d(2), 'A')], [entry(d(1))], at('A', d(1))),
    'A:01', 'today reckoned before it is written');
  is(stays([row(d(1), 'A')], [entry(d(1)), entry(d(2))], at('B', d(2))),
    'A:01 B:02', 'moved and written, no row yet');
  is(stays([row(d(1), 'A')], [entry(d(1))], at('B', d(2))),
    'A:01 B:', 'moved, nothing written yet');
  is(stays([row(d(1), 'A'), row(d(2), 'A'), row(d(2), 'B')], [entry(d(1)), entry(d(2))], at('B', d(2))),
    'A:01 B:02', 'eastward: two rows on one date, the day goes where the tower arrived');
  is(stays([row(d(1), 'A'), row(d(2), 'A'), row(d(2), 'B'), row(d(3), 'C')], [entry(d(2))], at('C', d(3))),
    'A: B:02 C:', 'the same, once it is past');
  is(stays([row(d(1), 'A'), row(d(2), 'A')], [entry(d(2))], at('B', d(2))),
    'A: B:02', 'westward: the date already taken by the old city');
  is(stays([row(d(1), 'A'), row(d(3), 'A'), row(d(4), 'B')], [entry(d(2))], at('B', d(4))),
    'A:02 B:', 'a slept morning inside a stay does not split it');
  is(stays([row(d(1), 'A'), row(d(3), 'B')], [entry(d(1)), entry(d(2)), entry(d(3))], at('B', d(3))),
    'A:01 null:02 B:03', 'a slept morning on a crossing is given no city');
  is(stays([row(d(1), 'A'), row(d(2), 'B'), row(d(3), 'A')], [entry(d(3))], at('A', d(3))),
    'A: B: A:03', 'a city visited twice is two stays');
}

async function page(browser) {
  for (const city of new Set(rows.map((r) => r.place.name))) {
    check(!!SKYLINES[city], `${city} has a drawing`);
  }
  const want = stays(rows, entries, R.STANDING).reverse();
  for (const width of [375, 1440]) {
    const tab = await browser.newPage({ viewport: { width, height: 900 } });
    const errors = [];
    tab.on('pageerror', (e) => errors.push(e.message));
    await tab.goto(`${URL}diary/`, { waitUntil: 'networkidle' });
    const got = await tab.evaluate(() => ({
      over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      stays: [...document.querySelectorAll('.road__stay')].map((s) => {
        const pre = s.querySelector('.threshold__city');
        const name = s.querySelector('.threshold__name');
        return {
          name: name && name.textContent,
          dates: [...s.querySelectorAll('a[data-date]')].map((a) => a.dataset.date),
          drawn: !!pre,
          cut: pre ? pre.scrollWidth - pre.clientWidth : 0,
          label: pre ? pre.getAttribute('aria-label') : null
        };
      })
    }));
    check(got.stays.length === want.length, `${width}: ${want.length} thresholds (got ${got.stays.length})`);
    const off = want.filter((w, i) => {
      const g = got.stays[i];
      return !g || (w.name && g.name !== w.name) ||
        g.dates.join() !== w.entries.map((e) => e.date).reverse().join();
    }).map((w) => w.name || 'unnamed');
    check(!off.length, `${width}: each threshold stands over its own days, newest first ${off.join(' ')}`);
    check(got.stays.every((g, i) => g.drawn === !!(want[i] && want[i].name)),
      `${width}: a drawing over every city and none over no city`);
    check(got.stays.every((g) => !g.drawn || /from memory/.test(g.label)), `${width}: each drawing says it is from memory`);
    const cut = got.stays.filter((g) => g.cut > 0).map((g) => g.name);
    check(!cut.length, `${width}: no drawing is cut off ${cut.join(' ')}`);
    check(got.over <= 0, `${width}: no sideways scroll (${got.over})`);
    check(!errors.length, `${width}: no page error ${errors.join(' | ')}`);
    await tab.close();
  }
}

(async () => {
  record();
  forged();
  const browser = await chromium.launch({ executablePath: EXECUTABLE });
  try { await page(browser); } finally { await browser.close(); }
  console.log(problems.length ? `\n${problems.length} FAILED` : '\nall green');
  process.exit(problems.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
