// tools/day-arc.js — the day's arc is true on every kind of day. Ember's.
//
//     ./scripts/local-snapshot.sh tools/day-arc.js
//
// It forges the place and fixes the clock, and draws into a box of its own,
// so it holds in any season and wherever the room has put the drawing.
// FAR_KEEPER_SHOTS=<dir> also writes a picture of each case there.

const { chromium } = require('playwright');

const URL = process.env.FAR_KEEPER_URL;
const EXECUTABLE = process.env.FAR_KEEPER_CHROMIUM_PATH || undefined;
const SHOTS = process.env.FAR_KEEPER_SHOTS;
const NEEDLE = /(var STANDING = \{\s*place:\s*)([\s\S]*?)(,\s*\n\s*since:)/;

const KIRUNA = { name: 'Kiruna', latitude: 67.8558, longitude: 20.2253, zone: 'Europe/Stockholm' };
const PARIS = { name: 'Paris', latitude: 48.8566, longitude: 2.3522, zone: 'Europe/Paris' };

const problems = [];
function check(ok, message) {
  if (!ok) problems.push(message);
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${message}`);
}

async function at(browser, place, instant, width, name) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  const errors = [];
  let landed = false;
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route('**/reckoning.js*', async (route) => {
    const response = await route.fetch();
    const before = await response.text();
    landed = NEEDLE.test(before);
    const body = before.replace(NEEDLE, (m, h, _old, t) => h + JSON.stringify(place) + t);
    await route.fulfill({ response, body });
  });
  await page.clock.setFixedTime(new Date(instant));
  await page.goto(`${URL}reckoning/`, { waitUntil: 'networkidle' });
  await page.evaluate(() => {
    document.querySelectorAll('[data-day-arc]').forEach((e) => e.remove());
    const box = document.createElement('div');
    box.setAttribute('data-day-arc', '');
    document.querySelector('main').prepend(box);
  });
  if (!(await page.evaluate(() => !!window.DayArc))) {
    await page.addScriptTag({ url: `${URL}reckoning/arc.js` });
  } else {
    await page.evaluate(() => window.DayArc.draw());
  }
  const seen = await page.evaluate(() => {
    const el = document.querySelector('[data-day-arc]');
    const points = (sel) => [...el.querySelectorAll(sel)].flatMap((p) =>
      p.getAttribute('d').slice(1).split('L').map((s) => s.split(' ').map(Number)));
    const line = el.querySelector('.arc-line');
    const inner = el.querySelector('.arc-inset-line');
    const dot = el.querySelector('.arc-now');
    const r = window.Reckoning;
    const p = r.STANDING.place;
    const entry = r.reckon(r.todayAt(p.zone), p);
    const m = window.DayArc.model(r.todayAt(p.zone), p);
    let high = -90, low = 90;
    for (let t = 0; t <= m.length; t++) {
      high = Math.max(high, m.altitude(t));
      low = Math.min(low, m.altitude(t));
    }
    const z = (t) => new Intl.DateTimeFormat('en-GB', { timeZone: p.zone, hourCycle: 'h23',
      hour: '2-digit', minute: '2-digit' }).format(new Date(m.start + t * 60000));
    const box = el.getBoundingClientRect();
    return {
      entry: { never: entry.never || null, rise: entry.sunrise, set: entry.sunset,
        high: entry.sunHighestDegrees, low: entry.sunLowestDegrees },
      high, low,
      spans: window.DayArc.runs(m).filter((s) => s.lit).map((s) => [z(s.from), z(s.to)]),
      lineY: line && +line.getAttribute('y1'),
      lit: points('.arc-lit'), dim: points('.arc-dim'),
      insetY: inner && +inner.getAttribute('y1'),
      inset: points('.arc-inset'),
      warmTo: [...el.querySelectorAll('.arc-up')].map((c) => +c.getAttribute('y') + +c.getAttribute('height'))[0],
      warm: [...el.querySelectorAll('.arc-inset-lit')].map((p) =>
        p.parentNode.getAttribute('clip-path')),
      dot: dot && { y: +dot.getAttribute('cy'), lit: dot.dataset.lit === 'true' },
      words: [...el.querySelectorAll('text')].map((t) => {
        const b = t.getBoundingClientRect();
        return { text: t.textContent, size: parseFloat(getComputedStyle(t).fontSize),
          left: b.left - box.left, right: b.right - box.left, top: b.top, bottom: b.bottom };
      }),
      width: el.clientWidth,
      sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth
    };
  });
  if (SHOTS && name) await page.locator('[data-day-arc]').screenshot({ path: `${SHOTS}/${name}-${width}.png` });
  await page.close();
  return { ...seen, errors, landed };
}

const minutes = (hhmm) => +hhmm.slice(0, 2) * 60 + +hhmm.slice(3);

function common(tag, s) {
  check(s.landed && s.errors.length === 0, `${tag}: forged and drawn without errors ${s.errors}`);
  check(s.sideways <= 0, `${tag}: no sideways scroll`);
  // The lowest may be the other midnight: near an equinox they differ by 0.4.
  check(Math.abs(s.high - s.entry.high) < 0.01 && Math.abs(s.low - s.entry.low) < 0.45,
    `${tag}: the curve's top and bottom are the instrument's (${s.high.toFixed(3)} / ${s.entry.high.toFixed(3)})`);
  const bad = [];
  s.words.forEach((w, i) => {
    if (w.size < 11) bad.push(`${w.text} is ${w.size}px`);
    if (w.left < -1 || w.right > s.width + 1) bad.push(`${w.text} off the box`);
    s.words.slice(i + 1).forEach((v) => {
      if (w.left < v.right && v.left < w.right && w.top < v.bottom && v.top < w.bottom) bad.push(`${w.text}/${v.text}`);
    });
  });
  check(s.words.length > 5 && bad.length === 0, `${tag}: words whole, 11px or more, not colliding (${bad})`);
}

(async () => {
  const browser = await chromium.launch({ executablePath: EXECUTABLE });

  for (const width of [375, 390, 1440]) {
    // The narrowest dark morning, asked at its own noon, when the dot is highest.
    let s = await at(browser, KIRUNA, '2027-01-01T10:43:00Z', width, 'dark');
    let tag = `${width}px dark`;
    common(tag, s);
    check(s.entry.never === 'risen' && s.lit.length === 0, `${tag}: nothing is lit`);
    check(s.dim.length > 600 && s.dim.every((p) => p[1] >= s.lineY + 6),
      `${tag}: the whole curve hangs clear under the line`);
    check(s.words.some((w) => w.text === 'sunrise line (gap widened)'), `${tag}: and says the gap is widened`);
    check(s.dot && !s.dot.lit && s.dot.y - 5.25 > s.lineY + 0.5, `${tag}: the dot is banked and does not touch`);
    check(s.inset.length > 0 && Math.min(...s.inset.map((p) => p[1])) >= s.insetY + 4,
      `${tag}: nor does the magnified crest`);
    check(s.warm.length === 0, `${tag}: and nothing magnified is warm`);
    check(s.words.some((w) => w.text === 'today 0.02° short') &&
      s.words.some((w) => w.text === 'dashed: tomorrow 0.06° over'), `${tag}: the inset says both gaps`);

    // Tomorrow: half an hour and a little of sun.
    s = await at(browser, KIRUNA, '2027-01-02T10:43:00Z', width, 'first');
    tag = `${width}px first sunrise`;
    common(tag, s);
    const agree = (st) => st.spans.length === 1 &&
      Math.abs(minutes(st.spans[0][0]) - minutes(st.entry.rise)) <= 3 &&
      Math.abs(minutes(st.spans[0][1]) - minutes(st.entry.set)) <= 3;
    check(agree(s), `${tag}: lit from ${s.spans} against ${s.entry.rise}–${s.entry.set}`);
    check(s.lit.length > 2 && s.lit.every((p) => p[1] <= s.lineY + 0.05), `${tag}: lit means over the line`);
    check(s.dot && s.dot.lit, `${tag}: the dot is lit at noon`);
    check(s.inset.length > 0 && Math.min(...s.inset.map((p) => p[1])) <= s.insetY - 4, `${tag}: magnified, it clears the line`);
    check(s.warm.length === 1 && /-up\)/.test(s.warm[0]) && Math.abs(s.warmTo - s.insetY) < 0.01,
      `${tag}: magnified, warm only over the line`);

    s = await at(browser, PARIS, '2027-03-15T20:00:00Z', width, 'paris');
    tag = `${width}px Paris`;
    common(tag, s);
    check(agree(s), `${tag}: lit from ${s.spans} against ${s.entry.rise}–${s.entry.set}`);
    check(s.dim.every((p) => p[1] >= s.lineY - 0.05) && s.lit.every((p) => p[1] <= s.lineY + 0.05),
      `${tag}: warm above, dim below`);
    check(s.insetY === null && s.dot && !s.dot.lit, `${tag}: no inset, and the evening dot is banked`);

    s = await at(browser, KIRUNA, '2027-06-21T22:00:00Z', width, 'nosunset');
    tag = `${width}px no sunset`;
    common(tag, s);
    check(s.entry.never === 'set' && s.dim.length === 0 && s.lit.length > 600 &&
      s.lit.every((p) => p[1] <= s.lineY - 6), `${tag}: all lit, all clear above the line`);
  }

  // A shade south of Kiruna the noon is 0.002 short, too near for any zoom:
  // the inset has to push it off the line, and say that it has.
  const hair = await at(browser, { ...KIRUNA, latitude: 67.8348 }, '2027-01-01T10:43:00Z', 375, 'hair');
  check(hair.entry.never === 'risen' && Math.min(...hair.inset.map((p) => p[1])) >= hair.insetY + 4 &&
    hair.words.some((w) => w.text === 'noon, magnified (gap widened)'),
    `a hair short (${hair.entry.high.toFixed(4)}): pushed clear, and says so`);

  // The 25-hour day keeps its own noon.
  const long = await at(browser, PARIS, '2027-10-31T11:00:00Z', 390);
  check(long.errors.length === 0 && Math.abs(minutes(long.spans[0][0]) - minutes(long.entry.rise)) <= 3 &&
    Math.abs(minutes(long.spans[0][1]) - minutes(long.entry.set)) <= 3,
    `clock change: lit from ${long.spans} against ${long.entry.rise}–${long.entry.set}`);

  // A reckoning that throws leaves nothing behind.
  const page = await browser.newPage();
  await page.goto(`${URL}reckoning/`, { waitUntil: 'networkidle' });
  const gone = await page.evaluate(async (url) => {
    const box = document.createElement('div');
    box.setAttribute('data-day-arc', '');
    box.textContent = 'stale';
    document.body.prepend(box);
    window.Reckoning.reckon = () => { throw new Error('forged'); };
    if (!window.DayArc) {
      await new Promise((done) => {
        const tag = document.createElement('script');
        tag.src = `${url}reckoning/arc.js`;
        tag.onload = done;
        document.head.append(tag);
      });
    } else window.DayArc.draw();
    return box.hidden && box.childNodes.length === 0 && box.offsetHeight === 0;
  }, URL);
  check(gone, 'a reckoning that throws: nothing drawn, and hidden');

  await browser.close();
  if (problems.length) {
    console.error(`\nFAIL — ${problems.length} of the arc's claims did not hold.`);
    process.exit(1);
  }
  console.log('\nPASS — the arc is true on every kind of day asked.');
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
