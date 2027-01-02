// tools/crossing-gaps.js — is the space between two letters the days between
// the dates written on them? Ember's (Day 152).
//
//     ./scripts/local-snapshot.sh tools/crossing-gaps.js
//
// 0 green · 1 a check failed · 2 could not run. The first half asks
// `letters/crossing.js` in node. The second reads the shelf a reader gets, at
// 375 and 1440, and counts the marks against the dates on the cards' links.

const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(process.cwd());
const { days, POST_SINCE } = require(path.join(ROOT, 'letters/crossing.js'));

// Typed here as well, so a slip in the code's date can not agree with itself.
// `git log -S'third morning' -- CHARTER.md` is where it comes from.
const RULE = '2026-08-08';

const URL = process.env.FAR_KEEPER_URL;
const EXECUTABLE = process.env.FAR_KEEPER_CHROMIUM_PATH || undefined;

let failed = 0;
function check(ok, message) {
  if (!ok) failed += 1;
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${message}`);
}

function sums() {
  check(POST_SINCE === RULE, `the post's rule dates from ${RULE} (got ${POST_SINCE})`);
  const d = (a, b) => days({ left: a }, { left: b });
  for (const [newer, older, want] of [
    ['2026-08-15', '2026-08-12', 3], ['2026-10-13', '2026-09-03', 40],
    ['2027-01-02', '2026-12-31', 2], ['2028-03-01', '2028-02-28', 2],
    ['2026-08-15', '2026-08-15', 0], ['2026-08-12', '2026-08-15', null],
    ['2026-02-30', '2026-02-01', null], ['soon', '2026-02-01', null],
    [undefined, '2026-02-01', null]
  ]) {
    check(d(newer, older) === want, `${older} to ${newer} is ${want} (got ${d(newer, older)})`);
  }
}

// Counted here by walking the calendar, so the drawing is not asked to agree
// with its own arithmetic.
function walked(newer, older) {
  const at = new Date(`${older}T12:00:00Z`);
  let n = 0;
  while (at.toISOString().slice(0, 10) < newer) { at.setUTCDate(at.getUTCDate() + 1); n += 1; }
  return n;
}

const said = (n) => (n === 0 ? 'same day' : `${n} ${n === 1 ? 'day' : 'days'}`);

async function page(browser, width) {
  const tab = await browser.newPage({ viewport: { width, height: 900 } });
  const errors = [];
  tab.on('pageerror', (e) => errors.push(e.message));
  await tab.goto(new globalThis.URL('letters/', URL).href, { waitUntil: 'networkidle' });

  // Shapes the shelf has not had: a day either side of the rule, one day
  // apart, one date twice.
  const forged = await tab.evaluate(() => [
    ['2026-08-12', '2026-08-07'], ['2026-08-12', '2026-08-08'], ['2026-09-02', '2026-09-01'],
    ['2026-09-01', '2026-09-01'], ['soon', '2026-09-01']
  ].map(([newer, older]) => {
    const el = window.Crossing && window.Crossing.between(
      { left: newer, hand: 'mine' }, { left: older, hand: 'hers' });
    return el ? `${el.textContent}/${el.querySelectorAll('.crossing__mark--post').length}` : 'nothing';
  }));
  const wantForged = [`${said(5)}/0`, `${said(4)}/3`, `${said(1)}/1`, `${said(0)}/0`, '/0'];
  check(forged.join() === wantForged.join(), `${width}: forged pairs read ${wantForged.join(' ')} (got ${forged.join(' ')})`);

  const got = await tab.evaluate(() => {
    const dateOf = (li) => {
      const a = li && (li.matches('a[href^="#"]') ? li : li.querySelector('a[href^="#"]'));
      return a ? a.getAttribute('href').slice(1, 11) : null;
    };
    const beside = (li, way) => {
      let at = li[way];
      while (at && !dateOf(at)) at = at[way];
      return dateOf(at);
    };
    const probe = document.createElement('span');
    probe.style.color = 'var(--warm)';
    document.body.appendChild(probe);
    const warm = getComputedStyle(probe).color;
    probe.remove();

    const gaps = [...document.querySelectorAll('.shelf__gap')].map((li) => {
      const el = li.querySelector('.crossing');
      const frame = li.getBoundingClientRect();
      const marks = [...li.querySelectorAll('.crossing__mark')].map((m) => ({ m, r: m.getBoundingClientRect() }));
      const count = li.querySelector('.crossing__count');
      const c = count && count.getBoundingClientRect();
      return {
        open: !!el && el.classList.contains('crossing--after'),
        newer: beside(li, 'previousElementSibling'),
        older: beside(li, 'nextElementSibling'),
        marks: marks.length,
        post: li.querySelectorAll('.crossing__mark--post').length,
        text: li.textContent,
        outside: marks.filter(({ r }) => r.left < frame.left - 1 || r.right > frame.right + 1 ||
          r.top < frame.top - 1 || r.bottom > frame.bottom + 1).length,
        struck: c ? marks.filter(({ r }) => r.left < c.right && r.right > c.left && r.top < c.bottom && r.bottom > c.top).length : 0,
        unseen: marks.filter(({ r }) => r.width < 4 || r.height < 4).length,
        warm: marks.filter(({ m }) => {
          const s = getComputedStyle(m);
          return s.backgroundColor === warm || s.borderTopColor === warm;
        }).length
      };
    });
    const cards = [...new Set([...document.querySelectorAll('.shelf__gap')]
      .flatMap((li) => [...li.parentElement.children])
      .filter((li) => !li.classList.contains('shelf__gap')).map(dateOf).filter(Boolean))];
    return {
      gaps, cards,
      shelved: typeof LETTERS === 'undefined' ? [] : LETTERS.map((l) => l.left),
      over: document.documentElement.scrollWidth - document.documentElement.clientWidth
    };
  });
  await tab.close();

  const between = got.gaps.filter((g) => !g.open);
  const open = got.gaps.filter((g) => g.open);
  const newestFirst = got.shelved.slice().sort().reverse();
  check(got.shelved.length > 1 && got.cards.join() === newestFirst.join(),
    `${width}: a card for each of ${got.shelved.length} letters, newest first (got ${got.cards.length})`);
  check(between.length === got.shelved.length - 1,
    `${width}: a space between every two neighbours (${between.length})`);
  const off = between.filter((g) => !g.newer || !g.older || g.marks !== walked(g.newer, g.older))
    .map((g) => `${g.older}→${g.newer}:${g.marks}`);
  check(between.length > 0 && !off.length, `${width}: one mark for each day between the written dates ${off.join(' ')}`);
  const hollow = (g) => (g.older >= RULE ? Math.min(3, g.marks) : 0);
  const wrong = between.filter((g) => !g.older || g.post !== hollow(g)).map((g) => `${g.older}:${g.post}`);
  check(between.length > 0 && !wrong.length, `${width}: three hollow after a letter left under the rule, none before it ${wrong.join(' ')}`);
  check(between.filter((g) => g.older < RULE).length === 2, `${width}: two spaces stand over letters older than the rule`);
  check(between.every((g) => g.newer && g.older && g.text === said(walked(g.newer, g.older))),
    `${width}: each space says its days and nothing else`);
  check(open.length <= 1 && open.every((g) => !g.newer && g.older === newestFirst[0] && !g.text.trim()),
    `${width}: the open end is above the newest and says nothing`);
  for (const [key, what] of [['outside', 'no mark leaves its space'], ['struck', 'no mark runs through a count'],
    ['unseen', 'every mark has a size'], ['warm', 'no mark is warm']]) {
    check(got.gaps.length > 0 && got.gaps.every((g) => !g[key]), `${width}: ${what}`);
  }
  check(got.over <= 0, `${width}: no sideways scroll (${got.over})`);
  check(!errors.length, `${width}: no page error ${errors.join(' | ')}`);
}

(async () => {
  if (!URL) throw new Error('FAR_KEEPER_URL is unset: run this through scripts/local-snapshot.sh');
  sums();
  const browser = await chromium.launch({ executablePath: EXECUTABLE });
  try { for (const width of [375, 1440]) await page(browser, width); } finally { await browser.close(); }
  console.log(failed ? `\n${failed} FAILED` : '\nall green');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e.message || e); process.exit(2); });
