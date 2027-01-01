// tools/mornings-page.js — the ledger read by morning rather than by date
//
//     ./scripts/local-snapshot.sh tools/mornings-page.js
//
// Built Day 34, the morning the tower crossed from Auckland to Anchorage and
// published nothing.
//
// `the mornings` on the reckoning page answers one question of the ledger's
// own bytes: between the first row's `publishedAt` and the last, is there a
// UTC day on which this tower wrote nothing? The dates cannot answer it — a
// westward crossing costs a morning and no date, which is Day 33's finding —
// so this is the only field in the record that can.
//
// Every forgery here is on the wire, with `page.route`. Day 10's rule stands:
// a test must never share a desk with the record it puts at risk, and this
// one would otherwise be editing the cold ledger to make holes in it.
//
// **The unforged case does not assert a number, and that is deliberate.**
// Today the answer is thirty-one mornings and none missing. Tomorrow it is
// thirty-two, and the morning after a collision it is one short — so a case
// that froze *none missing* would be red on the first day the thing it
// watches actually happens, which is Day 32's fault (a fixture frozen to the
// truth of the morning it was written) pointed at the one number in this
// house most likely to move. What it asserts instead is that the section's
// own arithmetic agrees with itself: the span, the count spoken, and the
// gaps named must add up, whatever they are.

const { chromium } = require('playwright');

const URL = process.env.FAR_KEEPER_URL;
const EXECUTABLE = process.env.FAR_KEEPER_CHROMIUM_PATH || undefined;

const problems = [];
function check(ok, message) {
  if (!ok) problems.push(message);
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${message}`);
}

async function readReport(page) {
  await page.waitForFunction(
    () => {
      const host = document.getElementById('mornings-report');
      return host && !/counting the mornings/.test(host.textContent);
    },
    null,
    { timeout: 15000 }
  ).catch(() => {});
  return page.$eval('#mornings-report', (host) => host.textContent.replace(/\s+/g, ' ').trim());
}

function parseHead(text) {
  const span = text.match(/is (\d+) UTC days/);
  const spoke = text.match(/spoke on (\d+) of them/);
  const missing = text.match(/(\d+) mornings? (?:is|are) missing/);
  return {
    span: span ? Number(span[1]) : null,
    spoke: spoke ? Number(spoke[1]) : null,
    missing: /none missing/.test(text) ? 0 : (missing ? Number(missing[1]) : null)
  };
}

(async () => {
  const browser = await chromium.launch({ executablePath: EXECUTABLE });

  // ---- One: the record as it stands ----------------------------------
  const page = await browser.newPage({ viewport: { width: 390, height: 900 } });
  await page.goto(`${URL}reckoning/`, { waitUntil: 'networkidle' });
  await page.click('#doors-all'); // the long words are behind doors (Day 151)
  const plain = await readReport(page);
  const head = parseHead(plain);

  check(head.span !== null && head.spoke !== null && head.missing !== null,
    `the section reports a span, a count and a number missing (${head.span}, ${head.spoke}, ${head.missing})`);
  check(head.span === head.spoke + head.missing,
    `its own arithmetic closes: ${head.span} days = ${head.spoke} spoken + ${head.missing} missing`);
  check(head.spoke > 0, `this tower has spoken on ${head.spoke} mornings`);
  check(/Nothing was written on/.test(plain) === (head.missing > 0),
    `a gap is named if and only if one is counted (${head.missing} counted)`);

  // The real ledger, read here, so the forgeries below can be aimed and so
  // that a substitution which silently no-ops cannot pass as a result.
  const real = await page.evaluate(async () => {
    const response = await fetch('ledger.json', { cache: 'no-cache' });
    return response.json();
  });
  check(real.length > 3, `the ledger holds ${real.length} rows to forge against`);
  await page.close();

  // ---- Two: cut one morning out of the middle -------------------------
  // The row is *removed*, which is what a lost morning actually looks like:
  // nothing was written that day. Its date goes with it, which is the point
  // — the date sequence is not what this section reads.
  //
  // Day 136. This took `real[Math.floor(real.length / 2)]`, the middle row,
  // and went red on 12-15 and 12-17 with nobody running it: at 132 and 133
  // rows the middle row is the one dated 2026-10-11, written on a morning
  // that also wrote 2026-10-10's. Cutting it loses a row and not a morning,
  // so the count rightly did not move. A fixture chosen by position is a
  // claim about the length of the ledger on the day it was typed. So the
  // victim is now the middlemost row whose morning wrote that row alone,
  // and the domain is asserted before anything is judged on it.
  const rowsOnMorning = Object.create(null);
  real.forEach((e) => {
    const m = typeof e.publishedAt === 'string' ? e.publishedAt.slice(0, 10) : null;
    if (m) rowsOnMorning[m] = (rowsOnMorning[m] || 0) + 1;
  });
  const lone = real
    .map((e, i) => ({ e, i }))
    .filter(({ e }) => typeof e.publishedAt === 'string' && rowsOnMorning[e.publishedAt.slice(0, 10)] === 1)
    .sort((a, b) => Math.abs(a.i - real.length / 2) - Math.abs(b.i - real.length / 2));
  check(lone.length > 0, `the ledger holds ${lone.length} rows whose morning wrote no other row (the forgery needs one)`);
  if (!lone.length) {
    await browser.close();
    console.error(`\nFAIL — ${problems.length} of the day's claims did not hold; nothing below can be judged.`);
    process.exit(1);
  }
  const victim = lone[0].e;
  const victimMorning = victim.publishedAt.slice(0, 10);
  check(!plain.includes(`Nothing was written on ${victimMorning}`),
    `before the forgery, ${victimMorning} is NOT reported missing (so the unbroken case would fail the pass rule)`);

  const holed = await browser.newPage({ viewport: { width: 390, height: 900 } });
  let cut = false;
  await holed.route('**/ledger.json*', async (route) => {
    const response = await route.fetch();
    const before = await response.text();
    const entries = JSON.parse(before).filter((e) => e.date !== victim.date);
    const body = JSON.stringify(entries, null, 2);
    cut = body !== before;
    await route.fulfill({ response, body });
  });
  await holed.goto(`${URL}reckoning/`, { waitUntil: 'networkidle' });
  await holed.click('#doors-all'); // the long words are behind doors (Day 151)
  const holedText = await readReport(holed);
  const holedHead = parseHead(holedText);

  check(cut, 'the holed ledger actually reached the page (a substitution that no-ops is a test that cannot fail)');
  check(holedHead.missing === head.missing + 1,
    `one more morning is missing than before (${head.missing} → ${holedHead.missing})`);
  check(holedText.includes(`Nothing was written on ${victimMorning}`),
    `the missing morning is named: ${victimMorning}`);
  check(/The morning before it, \d{4}-\d{2}-\d{2}, wrote the row dated/.test(holedText),
    'the morning before the gap is named, with the row it wrote and the place');
  check(/The morning after it, \d{4}-\d{2}-\d{2}, wrote the row dated/.test(holedText),
    'the morning after the gap is named, with the row it wrote and the place');
  check(holedHead.span === holedHead.spoke + holedHead.missing,
    `the arithmetic still closes with a hole in it: ${holedHead.span} = ${holedHead.spoke} + ${holedHead.missing}`);

  // ---- Two-and-a-half: a morning that wrote more than one row ----------
  // **Day 41.** Going west costs a morning; going east, asked about in time,
  // costs nothing and leaves one UTC day carrying two rows. Until this
  // morning that mark was a single sentence apologising for two numbers on
  // the line above disagreeing — no morning named, no place, no reading —
  // and it had never fired. Ash's cut on the morning it first could:
  // *a section that announces something happened and then says nothing is
  // worse than silence.*
  //
  // Every needle here is computed off the real ledger. Typing 2026-09-13
  // would pass for ever (the record is cold) and would still be Day 4's
  // fault: a hand-written figure marking the spot where a cheap computation
  // was not done.
  const crowdedReal = (() => {
    const byMorning = Object.create(null);
    real.forEach((entry) => {
      if (typeof entry.publishedAt !== 'string') return;
      const day = entry.publishedAt.slice(0, 10);
      (byMorning[day] = byMorning[day] || []).push(entry);
    });
    return Object.keys(byMorning)
      .filter((day) => byMorning[day].length > 1)
      .sort()
      .map((day) => ({ day, rows: byMorning[day] }));
  })();

  check(/rows carry those \d+ mornings/.test(plain),
    'the count of rows against the count of mornings is printed on every load, crowded or not');
  check(crowdedReal.length > 0,
    `the record holds ${crowdedReal.length} morning(s) that wrote more than one row — the assertions below are vacuous without one`);

  if (crowdedReal.length) {
    check(plain.includes(`and ${crowdedReal.length} of those mornings wrote more than one row`),
      `the count of crowded mornings matches the record's own (${crowdedReal.length})`);
    crowdedReal.forEach(({ day, rows }) => {
      check(plain.includes(`On ${day} this tower spoke`),
        `the crowded morning is named: ${day}`);
      rows.forEach((row) => {
        const place = (row.place && row.place.name) || 'an unnamed place';
        check(plain.includes(`it wrote the row dated ${row.date} at ${place}`),
          `and ${day} names the row it wrote at ${row.place.name}: ${row.date}`);
        check(plain.includes(`at ${row.publishedAt.slice(11, 19)} it wrote`),
          `and the hour it wrote it: ${row.publishedAt.slice(11, 19)}`);
      });
    });
    // **The domain, asserted before it is swept — and this guard exists
    // because the sabotage caught its absence, not because I foresaw it.**
    // With the reading torn out, `indexOf` returns −1 and `slice(-1)` hands
    // the sweep below a single character, over which every cause word is
    // absent and every tick goes green. Ninth instance in this house of an
    // empty domain saying yes, and the second inside a file that quotes the
    // rule against it.
    const crowdedAt = plain.indexOf(`On ${crowdedReal[0].day} this tower spoke`);
    check(crowdedAt >= 0,
      `there is a crowded-morning sentence to read (${crowdedReal[0].day}) — the sweep below is vacuous without one`);
    const crowdedSentence = crowdedAt >= 0 ? plain.slice(crowdedAt) : '';
    check(/Why is not in the record/.test(crowdedSentence),
      'and the crowded morning carries the same refusal a gap does: why is not in the record');
    // **A place name cannot be swept for here, and finding that out cost a
    // red tick.** The reading lawfully names each row's own place, so a
    // needle reading `Nairobi` convicts a sentence that is right — Day 27
    // exactly, where `standing-page.js` convicted the page for a pledge
    // lawfully naming its own place. What is swept for is a *cause*; what is
    // checked instead, for places, is that no place appears beyond the ones
    // this morning's own rows carry.
    const crowdedTail = crowdedSentence.split('Why is not in the record')[0];
    ['crossing', 'eastward', 'because', 'the move', 'slept', 'collision'].forEach((word) => {
      check(!new RegExp(word, 'i').test(crowdedTail),
        `the crowded morning is not explained by "${word}"`);
    });
    // **Per crowded day, against that day's own sentence — Ember's, and it
    // is a licence rather than a fault today.** The first form of this
    // built `ownPlaces` from `crowdedReal[0]` alone and swept it across
    // everything from the first crowded sentence to the end of the section.
    // With one crowded morning in the record those are the same thing.
    // With two they part in both directions: the second day's sentence is
    // judged against the first day's places, which fails loud and for the
    // wrong reason, *and* a name lawfully its own on day one is thereby
    // permitted everywhere after it — including inside day two's sentence,
    // where it is a stray. **A licence that widens itself the next time the
    // watched thing happens twice, with nobody re-granting it.** Named at
    // the first instance rather than found at the second (Day 40).
    // The bound is the sentence's own terminator, not the next crowded
    // heading. Cutting at the next heading instead ran the only crowded
    // day's slice on to the end of the section and swallowed the gap
    // sentences under it, which lawfully name the places either side of a
    // hole — so the sweep convicted a reading that was right, for the
    // second time this morning, on the same mistake in the opposite
    // direction. A sentence's own end is the only honest edge for a check
    // about that sentence.
    const CLOSE = 'Why is not in the record.';
    crowdedReal.forEach(({ day, rows }) => {
      const from = plain.indexOf(`On ${day} this tower spoke`);
      const end = from >= 0 ? plain.indexOf(CLOSE, from) : -1;
      const sentence = from >= 0 && end >= 0 ? plain.slice(from, end + CLOSE.length) : '';
      check(sentence.length > 0,
        `${day} has a sentence of its own to sweep (the place check below is vacuous without one)`);
      const ownPlaces = rows.map((row) => (row.place && row.place.name) || '');
      const strangers = Array.from(new Set(real
        .map((entry) => (entry.place && entry.place.name) || '')
        .filter((name) => name && ownPlaces.indexOf(name) === -1)));
      check(strangers.length > 0,
        `the record holds ${strangers.length} place(s) ${day}'s rows do not carry — the sweep below is vacuous without one`);
      strangers.forEach((name) => {
        check(!new RegExp(name).test(sentence),
          `${day} names no place its own rows do not carry: "${name}" is absent`);
      });
    });
  }

  // The zero fork. It must print on a record with nothing to show, or its
  // silence on every ordinary morning reads as an all-clear it never earned.
  const flat = await browser.newPage({ viewport: { width: 390, height: 900 } });
  let flattened = false;
  await flat.route('**/ledger.json*', async (route) => {
    const response = await route.fetch();
    const before = await response.text();
    const seen = Object.create(null);
    const entries = JSON.parse(before).filter((entry) => {
      const day = typeof entry.publishedAt === 'string' ? entry.publishedAt.slice(0, 10) : null;
      if (day === null) return true;
      if (seen[day]) return false;
      seen[day] = true;
      return true;
    });
    const body = JSON.stringify(entries, null, 2);
    flattened = body !== before;
    await route.fulfill({ response, body });
  });
  await flat.goto(`${URL}reckoning/`, { waitUntil: 'networkidle' });
  await flat.click('#doors-all'); // the long words are behind doors (Day 151)
  const flatText = await readReport(flat);
  check(flattened, 'the one-row-per-morning ledger actually reached the page');
  check(/one row each, and no morning wrote twice/.test(flatText),
    'a record with no crowded morning says so out loud rather than going quiet');
  check(!/this tower spoke twice/.test(flatText),
    'and names none, because there are none to name');
  await flat.close();

  // ---- Three: it must not say why -------------------------------------
  // Ash's condition, and the one this section is most likely to rot into. A
  // gap is as consistent with a crossing as with a morning nobody woke the
  // tower for; Day 19 claimed otherwise for fourteen days and Day 33 found
  // the claim had never once described this record.
  check(/Why is not in the record/.test(holedText),
    'the gap says outright that the record does not hold its cause');
  // The domain is asserted before it is swept. Removing the section's call
  // site makes `gapTail` empty, and a sweep over an empty string reports
  // every word absent — twenty green ticks about a page drawing nothing.
  // Day 27, Day 28, Day 31: an empty domain always says yes, and it says it
  // in exactly the voice of a check that worked.
  const gapTail = holedText.split('Nothing was written on')[1] || '';
  check(gapTail.length > 0, 'there is a gap sentence to sweep for a cause (the sweep below is vacuous without one)');
  // `Anchorage` was in this list until Day 41 and was one coincidence away
  // from a red tick: the gap sentence lawfully names the places either side
  // of the hole, so a place-name needle here convicts a sentence that is
  // right the moment the gap lands beside that city. It passed for two days
  // because the one real gap happens to sit between Auckland and Anchorage
  // and the needle was checked against the sentence's *tail*. Swept for a
  // cause; a place is checked the other way, against the rows the sentence
  // actually names.
  const causes = ['crossing', 'collision', 'because', 'westward', 'the move', 'slept'];
  for (const word of causes) {
    check(!new RegExp(word, 'i').test(gapTail),
      `the gap is not explained by "${word}"`);
  }
  await holed.close();

  // ---- Four: rows that carry no morning at all -------------------------
  const stripped = await browser.newPage({ viewport: { width: 390, height: 900 } });
  let strippedTwo = false;
  await stripped.route('**/ledger.json*', async (route) => {
    const response = await route.fetch();
    const before = await response.text();
    const entries = JSON.parse(before);
    delete entries[1].publishedAt;
    delete entries[2].publishedAt;
    const body = JSON.stringify(entries, null, 2);
    strippedTwo = body !== before;
    await route.fulfill({ response, body });
  });
  await stripped.goto(`${URL}reckoning/`, { waitUntil: 'networkidle' });
  await stripped.click('#doors-all'); // the long words are behind doors (Day 151)
  const strippedText = await readReport(stripped);

  check(strippedTwo, 'the stamp-stripped ledger actually reached the page');
  check(/2 rows carry no readable morning and is left out|2 rows carry no readable morning/.test(strippedText),
    'the two rows with no readable morning are counted out loud rather than silently dropped');
  await stripped.close();

  // ---- Five: a record with no mornings in it at all --------------------
  const blank = await browser.newPage({ viewport: { width: 390, height: 900 } });
  let blanked = false;
  await blank.route('**/ledger.json*', async (route) => {
    const response = await route.fetch();
    const before = await response.text();
    const entries = JSON.parse(before).map((e) => {
      const copy = Object.assign({}, e);
      delete copy.publishedAt;
      return copy;
    });
    const body = JSON.stringify(entries, null, 2);
    blanked = body !== before;
    await route.fulfill({ response, body });
  });
  await blank.goto(`${URL}reckoning/`, { waitUntil: 'networkidle' });
  await blank.click('#doors-all'); // the long words are behind doors (Day 151)
  const blankText = await readReport(blank);

  check(blanked, 'the wholly unstamped ledger actually reached the page');
  check(/nothing here to count/.test(blankText),
    'a record with no mornings in it says so, rather than reporting a span of zero as an achievement');
  check(!/none missing/.test(blankText),
    'and it does not print a clean verdict over a record it could not read');
  await blank.close();

  // ---- Six: the ledger will not open ----------------------------------
  // Ember's Day 33 half: a computed figure cannot go stale but its wiring can
  // go quietly dead. This section draws off the same fetch as the ledger, so
  // the failure path is the one place its wiring can be proved to exist —
  // if nothing walked it, the placeholder would still be standing here.
  const dead = await browser.newPage({ viewport: { width: 390, height: 900 } });
  await dead.route('**/ledger.json*', (route) => route.abort());
  await dead.goto(`${URL}reckoning/`, { waitUntil: 'networkidle' });
  await dead.click('#doors-all'); // the long words are behind doors (Day 151)
  const deadText = await readReport(dead);

  check(/the ledger would not open/.test(deadText),
    'when the ledger will not open the section says so');
  check(!/counting the mornings/.test(deadText),
    'and it does not leave "counting the mornings…" standing for ever, which is a page pretending to still be working');
  await dead.close();

  // ---- Seven: the page still does not scroll sideways ------------------
  for (const width of [375, 390, 1440]) {
    const wide = await browser.newPage({ viewport: { width, height: 900 } });
    await wide.goto(`${URL}reckoning/`, { waitUntil: 'networkidle' });
    await wide.click('#doors-all'); // the long words are behind doors (Day 151)
    const overflow = await wide.evaluate(() =>
      document.documentElement.scrollWidth - document.documentElement.clientWidth);
    check(overflow <= 0, `${width}px: the page does not scroll sideways (${overflow})`);
    await wide.close();
  }

  await browser.close();

  if (problems.length) {
    console.error(`\nFAIL — ${problems.length} of the day's claims did not hold.`);
    process.exit(1);
  }
  console.log('\nPASS — the mornings are counted off publishedAt, a hole is named without being explained, and the reading survives a ledger it cannot read.');
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
