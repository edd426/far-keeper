// tools/sun-line.js — no dark mark ever touches the line. Ember's.
//
//     ./scripts/local-snapshot.sh tools/sun-line.js
//
// Mechanism only, never the art. It draws into boxes of its own on the front
// page, so it holds whether or not a page has placed the drawing yet, and it
// fixes the clock, so it asks the same questions in any season. The days it
// asks about are Kiruna's, forged onto the wire, so a move does not move it.

const { chromium } = require('playwright');

const URL = process.env.FAR_KEEPER_URL;
const EXECUTABLE = process.env.FAR_KEEPER_CHROMIUM_PATH || undefined;
const NEEDLE = /(var STANDING = \{\s*place:\s*)([\s\S]*?)(,\s*\n\s*since:)/;

const KIRUNA = { name: 'Kiruna', latitude: 67.8558, longitude: 20.2253, zone: 'Europe/Stockholm' };
const PARIS = { name: 'Paris', latitude: 48.8566, longitude: 2.3522, zone: 'Europe/Paris' };

const problems = [];
function check(ok, message) {
  if (!ok) problems.push(message);
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${message}`);
}

async function at(browser, place, date, width) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  const errors = [];
  let landed = false;
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route('**/reckoning.js*', async (route) => {
    const response = await route.fetch();
    const before = await response.text();
    const body = before.replace(NEEDLE, (m, h, _old, t) => h + JSON.stringify(place) + t);
    landed = NEEDLE.test(before);
    await route.fulfill({ response, body });
  });
  await page.clock.setFixedTime(new Date(`${date}T11:00:00Z`));
  await page.goto(URL, { waitUntil: 'networkidle' });
  // Our own boxes, and only ours.
  await page.evaluate(() => {
    document.querySelectorAll('[data-sun-line]').forEach((e) => e.remove());
    for (const [kind, h] of [['full', 240], ['strip', 56]]) {
      const box = document.createElement('div');
      box.setAttribute('data-sun-line', kind);
      box.style.height = `${h}px`;
      document.body.prepend(box);
    }
  });
  if (!(await page.evaluate(() => !!window.SunLine))) {
    await page.addScriptTag({ url: `${URL}sun-line.js` });
  } else {
    await page.evaluate(() => window.SunLine.draw());
  }
  const boxes = await page.$$eval('[data-sun-line]', (els) => els.map((el) => {
    const lineY = parseFloat(el.style.getPropertyValue('--line-y'));
    const line = el.querySelector('.sun-line-line');
    const svg = el.querySelector('svg');
    return {
      kind: el.getAttribute('data-sun-line'),
      hidden: el.hidden,
      empty: el.childNodes.length === 0,
      lineY,
      line: line && { y: +line.getAttribute('y1'), x1: +line.getAttribute('x1'), x2: +line.getAttribute('x2') },
      width: el.clientWidth,
      label: svg && svg.getAttribute('aria-label'),
      marks: [...el.querySelectorAll('.sun-line-mark, .sun-line-today')].map((c) => {
        const half = c.getAttribute('stroke-width') || parseFloat(c.style.strokeWidth) || 0;
        const reach = +c.getAttribute('r') + half / 2;
        return {
          ring: c.classList.contains('sun-line-today'),
          date: c.dataset.date, dark: c.dataset.dark === 'true', toCome: c.dataset.toCome === 'true',
          left: +c.getAttribute('cx') - reach, right: +c.getAttribute('cx') + reach,
          top: +c.getAttribute('cy') - reach, bottom: +c.getAttribute('cy') + reach
        };
      }),
      words: [...el.querySelectorAll('text')].map((t) => {
        const b = t.getBBox();
        return { text: t.textContent, left: b.x, right: b.x + b.width, top: b.y, bottom: b.y + b.height };
      })
    };
  }));
  const sideways = await page.evaluate(() =>
    document.documentElement.scrollWidth - document.documentElement.clientWidth);
  await page.close();
  return { boxes, errors, sideways, landed };
}

(async () => {
  const browser = await chromium.launch({ executablePath: EXECUTABLE });

  for (const width of [375, 390, 1440]) {
    // 1 January is the narrowest morning: 0.023 degrees short of the line.
    const run = await at(browser, KIRUNA, '2027-01-01', width);
    check(run.landed && run.errors.length === 0, `${width}px: forged and drawn without errors ${run.errors}`);
    check(run.sideways <= 0, `${width}px: no sideways scroll`);
    for (const b of run.boxes) {
      const tag = `${width}px ${b.kind}`;
      const marks = b.marks.filter((m) => !m.ring);
      check(marks.length === 24 && marks.filter((m) => m.dark).length === 22,
        `${tag}: 24 marks, 22 of them dark (${marks.length})`);
      // Clear air of at least a pixel, ring and hollow strokes included.
      const touching = b.marks.filter((m) => !m.ring && m.dark && !(m.top >= b.lineY + 1));
      check(touching.length === 0, `${tag}: no dark mark touches or crosses the line (${touching.map((m) => m.date)})`);
      const sunk = marks.filter((m) => !m.dark && !(m.bottom <= b.lineY - 1));
      check(marks.filter((m) => !m.dark).length === 2 && sunk.length === 0,
        `${tag}: the two lit marks stand clear above it`);
      const ring = b.marks.find((m) => m.ring);
      check(ring && ring.top > b.lineY, `${tag}: today's ring is there and clear of the line`);
      check(b.line && b.line.y === b.lineY && b.line.x1 === 0 && b.line.x2 === b.width,
        `${tag}: --line-y is where the line is, edge to edge`);
      check(marks.every((m) => m.toCome === (m.date > '2027-01-01')), `${tag}: hollow means still to come`);
      const hits = [];
      b.words.forEach((w, i) => {
        if (w.left < -1 || w.right > b.width + 1) hits.push(`${w.text} off the box`);
        b.words.slice(i + 1).forEach((v) => {
          if (w.left < v.right && v.left < w.right && w.top < v.bottom && v.top < w.bottom) hits.push(`${w.text}/${v.text}`);
        });
      });
      check(hits.length === 0, `${tag}: the words fit and do not collide (${hits})`);
      check(/drawing, from our arithmetic/.test(b.label || '') && /sun at noon/.test(b.label) && /not to scale/.test(b.label),
        `${tag}: the label says it is a drawing, what a mark is, and where it is not to scale`);
      if (b.kind === 'full') {
        const said = b.words.map((w) => w.text).join(' ');
        check(/noon sun/.test(said) && /from our arithmetic/.test(said) && /gap at the line is widened/.test(said),
          `${tag}: and the foot of the full drawing says the same three things`);
      }
    }
  }

  // No word lies over a mark, on any morning the bowl is up and on a phone,
  // where the marks are closest.
  const smothered = [];
  for (let day = Date.UTC(2026, 11, 11); day <= Date.UTC(2027, 0, 2); day += 86400000) {
    const date = new Date(day).toISOString().slice(0, 10);
    for (const b of (await at(browser, KIRUNA, date, 375)).boxes) {
      b.words.forEach((w) => {
        b.marks.filter((m) => !m.ring).forEach((m) => {
          if (w.left < m.right && m.left < w.right && w.top < m.bottom && m.top < w.bottom) {
            smothered.push(`${date} ${b.kind} "${w.text}" on ${m.date}`);
          }
        });
        if (w.top < b.lineY) smothered.push(`${date} ${b.kind} "${w.text}" on the line`);
      });
      const today = b.words.find((w) => w.text === 'today');
      if (!today) smothered.push(`${date} ${b.kind} has no "today"`);
      b.words.filter((w) => w !== today).forEach((w) => {
        if (today && today.left < w.right && w.left < today.right && today.top < w.bottom && w.top < today.bottom) {
          smothered.push(`${date} ${b.kind} "today" on "${w.text}"`);
        }
      });
    }
  }
  check(smothered.length === 0, `375px, 23 mornings: no word over a mark, the line or another word (${smothered.slice(0, 6)})`);

  // The order of depth is the instrument's: the solstice hangs lowest.
  const mid = (await at(browser, KIRUNA, '2026-12-29', 390)).boxes[0].marks.filter((m) => !m.ring);
  const deepest = mid.reduce((a, b) => (b.top > a.top ? b : a));
  check(/^2026-12-2[012]$/.test(deepest.date), `the lowest mark is the solstice's (${deepest.date})`);

  // Lingers seven mornings from 2 January, then goes.
  for (const [date, shown] of [['2027-01-08', true], ['2027-01-09', false], ['2026-12-10', false]]) {
    const run = await at(browser, KIRUNA, date, 390);
    check(run.boxes.every((b) => (shown ? !b.hidden && !b.empty : b.hidden && b.empty)),
      `${date}: ${shown ? 'still drawn' : 'empty and hidden'}`);
  }
  const paris = await at(browser, PARIS, '2026-12-29', 390);
  check(paris.landed && paris.boxes.every((b) => b.hidden && b.empty), 'Paris has no polar night: empty and hidden');

  await browser.close();
  if (problems.length) {
    console.error(`\nFAIL — ${problems.length} of the drawing's claims did not hold.`);
    process.exit(1);
  }
  console.log('\nPASS — every dark mark hangs clear of the line.');
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
