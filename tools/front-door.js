// tools/front-door.js — the front page's picture has a body and a light.
//
//     ./scripts/local-snapshot.sh tools/front-door.js
//
// Built Day 148 with the night. It does not judge the picture. It asks the
// joins that broke, or could, while it was being made:
//
//   1. The painter (`stars.js`) ran after the scene (`skyline.js`). When it ran
//      first, the page drew without an error and the tower was a hollow outline
//      with stars showing through it. That happened on the first morning.
//   2. The tower's ground and the sun's line are one line, to within a pixel
//      and a half, at all three widths, on a dark day.
//   3. Colouring the scene did not change a character of it.
//   4. A day with no polar night near it still has a sentence and a ground.
//   5. Nothing scrolls sideways.
//
// The dark day and the plain day are asked of the instrument, never typed.
//
// Broken on purpose on Day 148, in a scratch tree (see the day's log).
const { chromium } = require('playwright');

const URL = process.env.FAR_KEEPER_URL;
const problems = [];
function check(ok, message) {
  if (!ok) problems.push(message);
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${message}`);
}

function look() {
  const mount = document.getElementById('scene-mount');
  const canvas = document.getElementById('stars');
  const home = canvas.getBoundingClientRect();
  const scale = canvas.width / home.width;
  const ctx = canvas.getContext('2d');
  function at(x, y) {
    return Array.from(ctx.getImageData(
      Math.round((x - home.left) * scale), Math.round((y - home.top) * scale), 1, 1).data);
  }
  const lit = Array.from(mount.querySelectorAll('.scene__lit')).map((l) => {
    const b = l.getBoundingClientRect();
    return at(b.left + b.width / 2, b.top + b.height / 2);
  });
  const door = mount.getBoundingClientRect();
  const size = parseFloat(getComputedStyle(mount).fontSize);
  const under = document.querySelector('[data-sun-line="full"]');
  const line = under.querySelector('.sun-line-line');
  return {
    lit,
    // just inside the tower, over its door
    body: at(door.left + door.width / 2, door.bottom - size * 5),
    ground: door.bottom - size, // the top of the last row, where the walls end
    earth: document.querySelector('.earth').getBoundingClientRect().top,
    sun: line ? line.getBoundingClientRect().top + line.getBoundingClientRect().height / 2 : null,
    hidden: under.hidden,
    first: document.getElementById('first-line').textContent,
    sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    text: mount.textContent,
    composed: (() => {
      const sky = window.Skyline.SKYLINES[window.Reckoning.STANDING.place.name];
      const c = sky && window.Skyline.compose(mount.towerArt, sky);
      return (c || mount.towerArt).join('\n') + '\n';
    })()
  };
}

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.FAR_KEEPER_CHROMIUM_PATH || undefined
  });

  // Find one day with no sunrise and one plain day, neither near the other.
  const ask = await browser.newPage();
  await ask.goto(URL, { waitUntil: 'networkidle' });
  const days = await ask.evaluate(() => {
    const R = window.Reckoning, place = R.STANDING.place;
    const today = R.todayAt(place.zone);
    let dark = null, plain = null;
    for (let i = 0; i < 366; i += 1) {
      const d = R.shiftDate(today, i), row = R.reckon(d, place);
      if (!dark && row.never === 'risen') dark = d;
      const before = R.shiftDate(d, -window.SunLine.LINGER_DAYS - 1);
      if (!plain && !row.never && !R.reckon(before, place).never && row.sunHighestDegrees > 5) plain = d;
    }
    return { dark, plain };
  });
  await ask.close();
  check(!!days.plain, `a plain day was found to stand on (${days.plain})`);
  if (!days.dark) console.log('note  no polar night here within a year: the dark case has nothing to ask');

  for (const kind of ['dark', 'plain']) {
    if (!days[kind]) continue;
    for (const width of [375, 390, 1440]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.clock.setFixedTime(new Date(`${days[kind]}T11:00:00Z`));
      await page.goto(URL, { waitUntil: 'networkidle' });
      const s = await page.evaluate(look);
      const tag = `${kind} ${days[kind]} at ${width}px`;
      check(errors.length === 0, `${tag}: no script threw (${errors.join('; ')})`);
      check(s.lit.length > 0 && s.lit.every((c) => c[3] === 255 && c[0] > c[2] + 60),
        `${tag}: every lit window is painted warm (${JSON.stringify(s.lit)})`);
      check(s.body[3] === 255, `${tag}: the tower has a body, so no star shows through (${s.body})`);
      check(Math.abs(s.ground - s.earth) <= 1.5, `${tag}: the tower stands on the ground (${s.ground.toFixed(1)}, ${s.earth.toFixed(1)})`);
      check(s.text === s.composed, `${tag}: colouring changed no character of the scene`);
      check(s.first.includes('.') && /\d/.test(s.first), `${tag}: the first line speaks: ${s.first}`);
      check(s.sideways <= 0, `${tag}: no sideways scroll (${s.sideways})`);
      if (kind === 'dark') {
        check(s.sun !== null && Math.abs(s.sun - s.earth) <= 1.5,
          `${tag}: the sun's line is the ground (${s.sun}, ${s.earth})`);
      } else {
        check(s.hidden && s.sun === null, `${tag}: no bowl is drawn with no polar night near`);
      }
      await page.close();
    }
  }
  await browser.close();
  if (problems.length) {
    console.error(`\nFAIL — ${problems.length} did not hold.`);
    process.exit(1);
  }
  console.log('\nPASS — the tower has a body, a light and a ground, and the ground is the sun\'s line.');
})().catch((e) => { console.error(e); process.exit(1); });
