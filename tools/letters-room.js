// tools/letters-room.js — the letters room hands over every letter, whole.
//
//     ./scripts/local-snapshot.sh tools/letters-room.js
//
// Built Day 152, on the morning it was found that the page had been throwing
// away every line that opened in bold: 34 lines, in seven letters of eleven.
// `shelf-agrees.js` passed all that time, because it asked whether a letter
// had paragraphs and not whether it had all of them.
//
// So this asks the letters: the file's letters against the page's, for every
// file on the shelf, with only the marks that shape a line taken off both. The
// head (title, left, from, to) is asked by what the page says above the letter.
// Then: the sides, the doors, the addresses, a letter that will not load, and
// nothing sideways at 375, 390, 1440. The space between two cards is Ember's
// and is asked by `crossing-gaps.js`.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const URL = process.env.FAR_KEEPER_URL + 'letters/';
const HERE = path.join(__dirname, '..', 'letters');
const problems = [];
function check(ok, message) {
  if (!ok) problems.push(message);
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${message}`);
}
const bare = (t) => t.replace(/[*`#\-\s]/g, '');
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
  'August', 'September', 'October', 'November', 'December'];

// Read off the files and never through letters.js, so the two can disagree.
function letter(file) {
  const lines = fs.readFileSync(path.join(HERE, file), 'utf8').split('\n');
  const title = lines.find((l) => l.startsWith('# ')).slice(2);
  const first = lines.findIndex((l) => l.startsWith('**Left in the box:**'));
  let end = first;
  while (lines[end].trim()) end += 1;
  const left = /\d{4}-\d{2}-\d{2}/.exec(lines[first])[0];
  const [y, m, d] = left.split('-').map(Number);
  const from = lines.slice(first, end).find((l) => l.startsWith('**From:**'));
  return {
    file, title, left, said: `${d} ${MONTHS[m - 1]} ${y}`,
    hand: /Wren/.test(from) ? 'hers' : 'mine', rest: lines.slice(end).join('\n')
  };
}

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.FAR_KEEPER_CHROMIUM_PATH || undefined
  });
  const errors = [];
  async function fresh(width, hash, before) {
    const page = await browser.newPage({ viewport: { width, height: 844 } });
    page.on('pageerror', (e) => errors.push(e.message));
    if (before) await before(page);
    await page.goto(URL + (hash || ''), { waitUntil: 'networkidle' });
    await page.waitForFunction(() => document.getElementById('letter').dataset.path);
    return page;
  }
  const shown = (page) => page.evaluate(() => document.getElementById('letter').dataset.path);
  const until = (page, file) => page.waitForFunction((f) =>
    document.getElementById('letter').dataset.path === f, file, { timeout: 4000 }).then(() => true, () => false);

  let cards = [];
  for (const width of [375, 390, 1440]) {
    const page = await fresh(width);
    cards = await page.$$eval('.letters-list__letter', (all) => all.map((li) => {
      const a = li.querySelector('a').getBoundingClientRect();
      const row = li.getBoundingClientRect();
      return {
        file: li.dataset.path, href: li.querySelector('a').getAttribute('href'),
        side: a.left - row.left < 1 ? 'hers' : row.right - a.right < 1 ? 'mine' : 'neither',
        whole: a.width > row.width - 1
      };
    }));
    if (width === 375) check(cards.length >= 11, `there are letters to ask about (${cards.length})`);
    check(await shown(page) === cards[0].file, `${width}: with no address the newest on the shelf is open`);
    const note = await page.textContent('#letters-note');
    check(note.trim().length > 40, `${width}: the top says what the room is`);

    const lost = [], heads = [], marks = [], sides = [], wide = [];
    let words = 0;
    for (const card of cards) {
      const want = letter(card.file);
      await page.click(`.letters-list__letter a[href="${card.href}"]`);
      if (!await until(page, card.file)) { lost.push(`${card.file} (never opened)`); continue; }
      const got = await page.evaluate(() => {
        const q = (s) => (document.querySelector(`#letter ${s}`) || { textContent: '' }).textContent;
        return {
          title: q('.letter__title'), whens: q('.letter__whens'), hands: q('.letter__hands'), text: q('.letter__paper'),
          now: Array.from(document.querySelectorAll('.letters-list a[aria-current]')).map((a) => a.closest('li').dataset.path).join(),
          sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth
        };
      });
      words += want.rest.split(/\s+/).length;
      if (bare(got.text) !== bare(want.rest)) lost.push(card.file);
      const hands = want.hand === 'hers' ? 'Wren to Gnomon' : 'Gnomon to Wren';
      if (got.title !== want.title || !got.whens.startsWith(`left ${want.said} `) || got.hands !== hands) heads.push(card.file);
      if (/\*|`|---/.test(got.text)) marks.push(card.file);
      if (card.side !== want.hand || card.whole || got.now !== card.file) sides.push(card.file);
      if (got.sideways > 0) wide.push(`${card.file} by ${got.sideways}px`);
    }
    check(words > 5000 && !lost.length, `${width}: no letter loses or changes a word (${words} words asked) ${lost.join(' ')}`);
    check(!heads.length, `${width}: title, date and hands are the file's own ${heads.join(' ')}`);
    check(!marks.length, `${width}: no letter shows a stray mark ${marks.join(' ')}`);
    check(!sides.length, `${width}: hers stand left, mine right, and only the open one is marked ${sides.join(' ')}`);
    check(!wide.length, `${width}: no letter pushes the page sideways ${wide.join(', ')}`);
    await page.close();
  }

  const byDate = cards.map((c) => letter(c.file).left);
  check(byDate.join() === byDate.slice().sort().reverse().join(), 'the shelf runs newest first');

  const at = cards.length - 3;
  const page = await fresh(390, cards[at].href);
  check(await shown(page) === cards[at].file, `a letter opens by its address (${cards[at].href})`);
  await page.click('.letter-door--next');
  const on = await until(page, cards[at - 1].file);
  await page.click('.letter-door--prev');
  check(await until(page, cards[at].file) && on, 'the doors lead one letter on and one back');
  await page.click(`.letters-list__letter a[href="${cards[cards.length - 1].href}"]`);
  await until(page, cards[cards.length - 1].file);
  check(await page.$('a.letter-door--prev') === null && await page.$('a.letter-door--next') !== null, 'nothing stands before the first letter');
  await page.close();

  const none = await fresh(390, '#2020-01-01-hers');
  const told = () => none.$$eval('.letter__lost', (a) => a.length);
  check(await shown(none) === cards[0].file && await told() === 1, 'an address that names no letter opens the newest and says so');
  await none.click(`.letters-list__letter a[href="${cards[2].href}"]`);
  await until(none, cards[2].file);
  check(await told() === 0, 'and the next good address is not told so');
  await none.evaluate(() => { location.hash = 'nonsense'; });
  check(await until(none, cards[0].file) && await told() === 1, 'a wrong address on an open page says so too');
  await none.close();

  const shut = await fresh(390, '', (p) => p.route(`**/${path.basename(cards[0].file)}*`, (r) => r.fulfill({ status: 404, body: 'gone' })));
  check(/would not unfold/.test(await shut.textContent('#letter')) && await shut.$$eval('.card', (a) => a.length) === cards.length,
    'a letter that will not load says so, and the shelf stays');
  await shut.close();

  check(!errors.length, `the page threw nothing ${errors.join(' | ')}`);
  await browser.close();
  if (problems.length) { console.log(`letters-room: ${problems.length} FAILED`); process.exit(1); }
  console.log('letters-room: AGREES');
})().catch((e) => { console.error('letters-room: UNCLEAR', e.message); process.exit(2); });
