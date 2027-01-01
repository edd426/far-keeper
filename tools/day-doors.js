// tools/day-doors.js — does every door in "the day" wear its worst fact outside?
//
//   ./scripts/local-snapshot.sh tools/day-doors.js
//
// Day 151. The room's long words went behind doors, and Ash set the rule for
// them: a door may hide length, and never the fact that could prove the front
// wrong. So this forges each kind of trouble on the wire (a lost morning, a
// moved figure, a row with no place, a failed ask, a file that will not open)
// and asks for it in the row's `.door-fact`, with the doors shut. The counts
// it expects are worked out here from the ledger, never typed.
//
// Exit 0 PASS, 1 FAIL, 2 UNCLEAR (a case whose ground could not be found).
'use strict';
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..');
const R = require(path.join(ROOT, 'reckoning', 'reckoning.js'));
const ROOM = process.env.FAR_KEEPER_URL + 'reckoning/';
const read = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, 'reckoning', f), 'utf8'));
const LEDGER = read('ledger.json');
const AIR = read('air.json');
const ALMANAC = read('almanac.json');
const HOME = R.STANDING.place;
const copy = (x) => JSON.parse(JSON.stringify(x));

let fails = 0, unclear = 0;
const ok = (c, m) => { console.log((c ? 'ok    ' : 'FAIL  ') + m); if (!c) fails++; };

function missing(days) {
  const had = new Set(days), all = [...had].sort(), out = [];
  for (let d = all[0]; d <= all[all.length - 1]; d = R.shiftDate(d, 1)) if (!had.has(d)) out.push(d);
  return out;
}
const lostMornings = (rows) => missing(rows.map((r) => r.publishedAt.slice(0, 10)));
const lostDates = (rows) => missing(rows.map((r) => r.date));

(async () => {
  const b = await chromium.launch({ executablePath: process.env.FAR_KEEPER_CHROMIUM_PATH });

  async function room(opts) {
    const o = opts || {};
    const p = await b.newPage({ viewport: { width: o.width || 1440, height: 900 } });
    p.errors = [];
    p.on('pageerror', (e) => p.errors.push(e.message));
    for (const [file, body] of Object.entries(o.serve || {})) {
      await p.route('**/' + file + '*', (route) => body === null
        ? route.fulfill({ status: 404, body: 'no' })
        : route.fulfill({ contentType: 'application/json', body: JSON.stringify(body) }));
    }
    if (o.at) await p.clock.setFixedTime(o.at);
    await p.goto(ROOM + (o.hash || ''), { waitUntil: 'networkidle' });
    await p.waitForFunction(() => !/reading|counting/.test(
      (document.querySelector('#ledger-list') || {}).textContent || '').valueOf());
    return p;
  }
  const facts = (p) => p.evaluate(() => {
    const out = {};
    document.querySelectorAll('.room').forEach((s) => {
      const f = s.querySelector('.door-fact'), d = s.querySelector('details.door');
      const l = s.querySelector('.door-line');
      out[s.getAttribute('aria-labelledby').replace('-heading', '')] = {
        text: f ? f.textContent.trim() : '',
        seen: Boolean(f && f.offsetParent && !f.closest('details') && f.getBoundingClientRect().height > 0),
        alarm: Boolean(f && f.classList.contains('door-fact--alarm')),
        line: l ? l.textContent.trim().length : 0,
        open: d ? d.open : null
      };
    });
    return out;
  });

  // 1. As it stands.
  for (const width of [375, 390, 1440]) {
    const p = await room({ width });
    const f = await facts(p), names = Object.keys(f);
    ok(names.length > 10, `${width}: there are rows to ask about (${names.length})`);
    ok(names.every((n) => f[n].open === false), `${width}: every door is shut at first`);
    const bare = names.filter((n) => !f[n].seen || !f[n].line || f[n].text.length < 12 || /^Not worked out/.test(f[n].text));
    ok(bare.length === 0, `${width}: every row has its line and its fact outside the door (${bare})`);
    const size = () => p.evaluate(() => [document.documentElement.scrollHeight,
      document.documentElement.scrollWidth - document.documentElement.clientWidth]);
    const shut = await size();
    await p.click('#doors-all');
    const open = await size();
    ok(shut[1] <= 0 && open[1] <= 0, `${width}: no sideways scroll, shut or open (${shut[1]}, ${open[1]})`);
    ok(shut[0] * 3 < open[0], `${width}: the doors hold most of the room (${shut[0]} of ${open[0]} px)`);
    ok(Object.values(await facts(p)).every((x) => x.open), `${width}: the button opens every door`);
    await p.click('#doors-all');
    ok(Object.values(await facts(p)).every((x) => !x.open), `${width}: and shuts them`);
    ok(p.errors.length === 0, `${width}: no page errors (${p.errors})`);
    if (width === 1440) {
      const m = lostMornings(LEDGER), d = lostDates(LEDGER);
      ok(f.mornings.text.startsWith(m.length + ' of ') && m.every((x) => f.mornings.text.includes(x)),
        `the mornings name all ${m.length} missing`);
      ok(f.dates.text.startsWith(d.length + ' of ') && d.every((x) => f.dates.text.includes(x)),
        `the dates name all ${d.length} unclaimed`);
      const bad = await p.$$eval('.ledger__entry', (rows) => rows
        .filter((r) => !/^unchanged/.test(r.querySelector('.ledger__verdict').textContent))
        .map((r) => r.querySelector('.ledger__date').textContent));
      ok(bad.length > 0 && f.ledger.alarm && bad.every((x) => f.ledger.text.includes(x)) &&
        f.ledger.text.includes(bad.length + ' DRIFTED'), `the ledger names all ${bad.length} that do not stand`);
    }
    await p.close();
  }

  // 2. A link opens the door it points at, and so does an address.
  {
    const p = await room();
    await p.click('#way-in a[href="#ledger-heading"]');
    const f = await facts(p);
    ok(f.ledger.open && !f.mornings.open, 'a link in the way in opens its own door and no other');
    await p.close();
    const q = await room({ hash: '#corner-heading' });
    ok((await facts(q)).corner.open, 'an address with a section in it opens that door');
    await q.close();
  }

  // 3. A forged record. One recent row is taken out, one figure is moved, one
  // row loses its place, one row's stamp is moved off its own day.
  {
    const rows = copy(LEDGER);
    const fit = rows.filter((r) => r.method === R.METHOD && r.sunriseUTC !== undefined || r.sunrise);
    const recent = fit.slice(-12);
    const gone = recent[2].date, moved = recent[5].date, bare = recent[7].date, stamped = recent[9].date;
    const forged = rows.filter((r) => r.date !== gone);
    const of = (d) => forged.find((r) => r.date === d);
    of(moved).sunrise = of(moved).sunrise === '01:23' ? '01:24' : '01:23';
    delete of(bare).place;
    of(stamped).publishedAt = R.shiftDate(stamped, 3) + of(stamped).publishedAt.slice(10);
    const p = await room({ serve: { 'ledger.json': forged } });
    const f = await facts(p);
    ok(f.ledger.text.includes(moved) && /DRIFTED/.test(f.ledger.text), `a moved figure (${moved}) is named outside`);
    ok(new RegExp('UNPLACED[^.]*' + bare).test(f.ledger.text), `a row with no place (${bare}) is named outside`);
    const d = lostDates(forged), m = lostMornings(forged);
    ok(d.includes(gone) && d.every((x) => f.dates.text.includes(x)), `a lost date (${gone}) is named outside`);
    ok(m.includes(gone) && m.every((x) => f.mornings.text.includes(x)) && f.mornings.alarm, 'and the lost mornings');
    ok(f['two-clocks'].text.includes(stamped) && f['two-clocks'].alarm, `a row off its own day (${stamped}) is named outside`);
    ok(/1 could not be read/.test(f['two-clocks'].text), 'and the one the two clocks could not read is counted');
    await p.close();
  }

  // 4. Files that will not open, and asks that failed or went old.
  {
    const p = await room({ serve: { 'ledger.json': null, 'air.json': null, 'almanac.json': null } });
    const f = await facts(p);
    for (const n of ['ledger', 'mornings', 'dates', 'two-clocks', 'air', 'almanac']) {
      ok(f[n].alarm && /would not open/.test(f[n].text), `${n}: a file that will not open is said outside`);
    }
    await p.close();

    const air = copy(AIR), alm = copy(ALMANAC);
    const last = (rows) => rows.filter((r) => r.place && r.place.name === HOME.name).pop();
    if (!last(air) || !last(alm)) { console.log('UNCLEAR no row for the standing place to forge'); unclear++; }
    else {
      last(air).failed = 'forged'; last(alm).failed = 'forged';
      const q = await room({ serve: { 'air.json': air, 'almanac.json': alm } });
      const g = await facts(q);
      ok(g.air.alarm && /NOT READ/.test(g.air.text), 'a failed ask of the air is said outside');
      ok(g.almanac.alarm && /NOT READ/.test(g.almanac.text), 'a failed ask of the almanac is said outside');
      await q.close();
      const askedAt = Date.parse(last(copy(AIR)).fetchedAt);
      const old = await room({ at: new Date(askedAt + 10 * 86400000) });
      ok(/^OLD/.test((await facts(old)).air.text), 'an old reading of the air says so outside');
      await old.close();
      const fresh = await room({ at: new Date(askedAt + 3600000) });
      ok(!/OLD/.test((await facts(fresh)).air.text), 'and a fresh one does not');
      await fresh.close();
    }
  }

  // 5. A day with a sunrise and a day without, both asked of the instrument.
  const today = R.todayAt(HOME.zone);
  for (const want of ['lit', 'dark']) {
    let day = null;
    for (let i = 0; i < 400 && !day; i++) {
      const d = R.shiftDate(today, i), e = R.reckon(d, HOME);
      if (want === 'lit' ? !e.never && !R.reckon(R.shiftDate(d, 1), HOME).never &&
        e.changeSinceYesterdayMinutes !== null : e.never) day = d;
    }
    if (!day) { console.log(`UNCLEAR no ${want} day within 400 at ${HOME.name}`); unclear++; continue; }
    const p = await room({ at: new Date(day + 'T12:00:00Z') });
    const f = await facts(p);
    const says = /does not (rise|set)/;
    for (const n of ['drift', 'rising', 'working', 'second']) {
      ok(f[n].seen && f[n].text.length > 12 && says.test(f[n].text) === (want === 'dark') && !/Not worked out/.test(f[n].text),
        `${want} (${day}): ${n} says what kind of day it is: ${f[n].text}`);
    }
    ok(p.errors.length === 0, `${want}: no page errors (${p.errors})`);
    await p.close();
  }

  // 6. Ash's two, forced on the morning the room was built: a pledge the page
  // cannot read, and a day it cannot work out. Both used to be silent here.
  for (const [what, hook, names] of [
    ['a pledge that throws', 'pledgeStanding', ['pledge']],
    ['a day that throws', 'reckon', ['drift', 'rising', 'working', 'second']]
  ]) {
    const p = await b.newPage({ viewport: { width: 390, height: 900 } });
    await p.route('**/reckoning/reckoning.js*', async (route) => {
      const res = await route.fetch();
      await route.fulfill({ response: res, body: await res.text() +
        `\n;window.Reckoning.${hook} = function () { throw new Error('forged'); };\n` });
    });
    await p.goto(ROOM, { waitUntil: 'networkidle' });
    const landed = await p.evaluate((h) => { try { window.Reckoning[h](); } catch (e) { return e.message; } }, hook);
    ok(landed === 'forged', `${what}: the forgery landed`);
    const f = await facts(p);
    for (const n of names) {
      ok(f[n].seen && /could not|stopped itself/.test(f[n].text), `${what}: ${n} says so outside: ${f[n].text}`);
    }
    await p.close();
  }

  await b.close();
  console.log(fails ? `FAIL — ${fails}` : unclear ? 'UNCLEAR' : 'PASS');
  process.exit(fails ? 1 : unclear ? 2 : 0);
})().catch((e) => { console.log('FAIL  the run stopped: ' + e.message); process.exit(1); });
