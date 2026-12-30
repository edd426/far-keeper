// tools/diary-room.js — the diary room hands over every day, whole.
//
//     ./scripts/local-snapshot.sh tools/diary-room.js
//
// Built Day 149, when the entries came to be read inside the tower. The files
// are the diary and the page is a reading of them, so the first question is
// whether the reading drops or changes a word. It is asked of every entry:
// the letters of the file against the letters on the page, with only the
// marks that shape a line (* ` # - and spaces) taken off both.
//
// Then: every day on the road once, newest first, its day said once; the
// doors either side; a day opened by its address; what the page says when the
// ledger or an entry cannot be read; and nothing sideways at 375, 390, 1440.
//
// It does not ask which city a day belongs to. That is Ember's check.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const URL = process.env.FAR_KEEPER_URL + 'diary/';
const HERE = path.join(__dirname, '..', 'diary');
const problems = [];
function check(ok, message) {
  if (!ok) problems.push(message);
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${message}`);
}
const bare = (t) => t.replace(/[*`#\-\s]/g, '');

(async () => {
  const files = fs.readdirSync(HERE).filter((f) => /^\d{4}-\d{2}-\d{2}.*\.md$/.test(f)).sort();
  const dates = files.map((f) => f.slice(0, 10));
  check(files.length > 100, `there are days to ask about (${files.length})`);
  const newest = dates[dates.length - 1];

  const browser = await chromium.launch({
    executablePath: process.env.FAR_KEEPER_CHROMIUM_PATH || undefined
  });
  const errors = [];
  async function fresh(width, hash, before) {
    const page = await browser.newPage({ viewport: { width, height: 844 } });
    page.on('pageerror', (e) => errors.push(e.message));
    if (before) await before(page);
    await page.goto(URL + (hash || ''), { waitUntil: 'networkidle' });
    await page.waitForFunction(() => !document.getElementById('road').hidden);
    return page;
  }
  const shown = (page) => page.evaluate(() => document.getElementById('entry').dataset.date);
  async function go(page, date) {
    await page.evaluate((d) => { location.hash = d; }, date);
    await page.waitForFunction((d) => document.getElementById('entry').dataset.date === d, date);
  }

  for (const width of [375, 390, 1440]) {
    const page = await fresh(width);
    check(await shown(page) === newest, `${width}: with no address it opens on the newest day (${newest})`);
    const line = await page.textContent('#diary-line');
    check(line.trim().length > 0 && !/[{}]|undefined/.test(line), `${width}: the line at the top is filled in: ${line}`);

    const lost = [], marks = [], wide = [];
    let words = 0;
    for (let i = 0; i < files.length; i += 1) {
      if (width === 390 && i % 12) continue; // 375 has asked them all
      await go(page, dates[i]);
      const got = await page.evaluate(() => {
        const body = document.querySelector('.entry__body');
        const plain = body.cloneNode(true);
        plain.querySelectorAll('code, pre').forEach((c) => c.remove());
        return {
          name: document.querySelector('.entry__name').textContent,
          text: body.textContent,
          loose: /[*`]/.test(plain.textContent),
          sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth
        };
      });
      const lines = fs.readFileSync(path.join(HERE, files[i]), 'utf8').split('\n');
      const title = lines.find((l) => l.startsWith('# '));
      const rest = lines.filter((l) => l !== title && !/^```/.test(l)).join('\n');
      words += rest.split(/\s+/).length;
      if (bare(got.text) !== bare(rest) || !title.endsWith(got.name)) lost.push(dates[i]);
      if (got.loose) marks.push(dates[i]);
      if (got.sideways > 0) wide.push(`${dates[i]} by ${got.sideways}px`);
    }
    check(words > 1000 && !lost.length, `${width}: no entry loses or changes a letter (${words} words asked) ${lost.join(' ')}`);
    check(!marks.length, `${width}: no entry shows a stray * or backtick ${marks.join(' ')}`);
    check(!wide.length, `${width}: no entry pushes the page sideways ${wide.join(', ')}`);
    await page.close();
  }

  const page = await fresh(1440, '#' + dates[40]);
  check(await shown(page) === dates[40], `a day opens by its address (${dates[40]})`);
  check(/Opened plain/.test(await page.textContent('#diary-line')),
    'a day opened by its address is not told that the diary opened on its newest');
  const rows = await page.$$eval('.road__days a', (all) => all.map((a) => ({
    date: a.dataset.date, day: a.querySelector('.road__day').textContent,
    name: a.querySelector('.road__name').textContent, now: a.getAttribute('aria-current')
  })));
  check(rows.map((r) => r.date).join() === dates.slice().reverse().join(),
    `every day is on the road once, newest first (${rows.length})`);
  const twice = rows.filter((r) => /^day (\d+|zero)\b/i.test(r.name) || !r.name);
  check(!twice.length, `no row says its day twice ${twice.map((r) => r.date).join(' ')}`);
  check(rows.filter((r) => r.now).map((r) => r.date).join() === dates[40], 'the road marks the open day and no other');

  await page.click('.entry-door--next');
  await page.waitForFunction((d) => document.getElementById('entry').dataset.date === d, dates[41]);
  await page.click('.entry-door--prev');
  await page.waitForFunction((d) => document.getElementById('entry').dataset.date === d, dates[40]);
  check(true, 'the doors lead one day on and one day back');
  await page.click('#way-first');
  await page.waitForFunction((d) => document.getElementById('entry').dataset.date === d, '2026-08-04');
  await page.click('.entry-door--prev');
  await page.waitForFunction((d) => document.getElementById('entry').dataset.date === d, dates[0]);
  check(await page.$('a.entry-door--prev') === null && await page.$('a.entry-door--next') !== null,
    'the way back leads to Day 1, and behind it is day zero, with no door behind that');
  await go(page, newest);
  check(await page.$('a.entry-door--next') === null && await page.$('a.entry-door--prev') !== null,
    'the newest day has no door ahead of it');
  await page.close();

  // Half past eleven at night by UTC is already tomorrow at some places. The
  // front page and the diary must name one date (Ash, Day 149).
  const late = await browser.newPage();
  await late.clock.setFixedTime(new Date(newest + 'T23:30:00Z'));
  await late.goto(process.env.FAR_KEEPER_URL, { waitUntil: 'networkidle' });
  const front = /\w+day \d+ \w+/.exec(await late.textContent('#first-line'))[0];
  await late.goto(URL, { waitUntil: 'networkidle' });
  const said = await late.textContent('#diary-line');
  check(said.includes(front), `late at night the front page and the diary name one date (${front})`);
  await late.close();

  const blind = await fresh(375, '', (p) => p.route('**/ledger.json*', (r) => r.fulfill({ status: 500, body: '' })));
  check(await blind.$$eval('.road__days a', (a) => a.length) === files.length
    && /ledger could not be read/.test(await blind.textContent('#road')),
    'with no ledger every day is still here, and the page says why no city is');
  await blind.route(`**/${files[5]}*`, (r) => r.fulfill({ status: 404, body: 'gone' }));
  await blind.evaluate((d) => { location.hash = d; }, dates[5]);
  await blind.waitForFunction(() => /would not open/.test(document.getElementById('entry').textContent));
  check(await blind.$eval('.road__days', (r) => r.children.length > 0), 'an entry that will not open says so, and the road stays');
  await blind.close();

  check(!errors.length, `the page threw nothing ${errors.join(' | ')}`);
  await browser.close();
  if (problems.length) { console.log(`diary-room: ${problems.length} FAILED`); process.exit(1); }
  console.log('diary-room: AGREES');
})().catch((e) => { console.error('diary-room: UNCLEAR', e.message); process.exit(2); });
