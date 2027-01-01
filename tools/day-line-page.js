// tools/day-line-page.js — what the second method says to a reader, once
// the tower is off the Greenwich band.
//
//     ./scripts/local-snapshot.sh tools/day-line-page.js
//
// Built Day 21, and it is the second of the two roads. `tools/day-line.sh`
// asks the question of the instrument on the keeper's desk. This one asks it
// of the copy that runs in a stranger's browser — the copy nobody here can
// reach once it has shipped, and the one a reader actually stands in.
//
// The fault, before it was repaired: `usno()` folded its answer into a
// single UTC day and `solarDay()` did not, and `reckon()` subtracted them
// anyway. Off the Greenwich band the difference was a whole day, and this
// page printed it, in the second-method section, as
//
//     they differ at sunrise by     86379.0 seconds
//
// directly beneath two times that agree to the minute. Nothing threw and
// nothing came back NaN. That is the shape of it: a number wrong by exactly
// 1440 minutes does not look wrong, it looks like a second method that has
// fallen over — and a reader's only reasonable conclusion is that the
// cross-check is broken, which is the opposite of what the cross-check is
// for.
//
// Both forgeries are on the wire (`page.route`), never on disk — Day 10's
// rule. Day 5's rule on both halves: assert the substitution landed, and
// write the pass rule so the *unbroken* case would fail it. That second half
// is why part one exists at all: a check that only ever looked at a moved
// tower could not tell "the fix works" from "this page never prints a
// difference anywhere".

const { chromium } = require('playwright');

const URL = process.env.FAR_KEEPER_URL;
const EXECUTABLE = process.env.FAR_KEEPER_CHROMIUM_PATH || undefined;

// Far enough east that sunrise, in UTC, lands on the day before the date on
// the row — which is exactly the condition the old fold could not survive.
const FAR = { name: 'Tokyo', latitude: 35.6762, longitude: 139.6503, zone: 'Asia/Tokyo' };

const problems = [];
function check(ok, message) {
  if (!ok) problems.push(message);
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${message}`);
}

// The second-method section, read the way a reader reads it: term by term.
async function secondMethod(page) {
  return page.$eval('#second-figures', (list) => {
    const out = {};
    Array.from(list.querySelectorAll('dt')).forEach((dt) => {
      const dd = dt.nextElementSibling;
      out[dt.textContent.trim()] = dd ? dd.textContent.trim() : null;
    });
    return out;
  });
}

// Every "N seconds" the section prints, as numbers.
// The two *level* differences — sunrise and sunset — and only those.
//
// **Day 40.** This filtered on `/differ/` alone, which was every figure in
// the section that said "differ" while there were exactly two. The morning
// the drift got a second method a third such line appeared, and this suite
// went red about a page that was right: it had been counting the container
// rather than the thing the case is about. That is a caution this house
// wrote for itself and it still landed — and it landed the good way round,
// loud and immediate, which is the argument for a hand-kept needle that
// names its terms. The wrap question below is about a whole day appearing
// in a difference between two clock times, and the drift is not a clock
// time, so it was never in this case's domain.
function secondsIn(figures) {
  return Object.entries(figures)
    .filter(([term]) => /^they differ at (sunrise|sunset) by$/.test(term))
    .map(([, value]) => {
      const m = /(-?[\d.]+)\s*seconds/.exec(value || '');
      return m ? Math.abs(Number(m[1])) : null;
    })
    .filter((n) => n !== null);
}

(async () => {
  const browser = await chromium.launch({ executablePath: EXECUTABLE });

  // ---- Part one: the tower as it stands ------------------------------
  //
  // Paris has never been able to show this fault, and that is the point of
  // running it: it fixes what a working second-method section looks like,
  // so the moved case below is measured against something rather than
  // against nothing.
  //
  // The place is asked of the page, not typed (Day 24, Ember's find). These
  // two assertions never referenced Paris and were right wherever the tower
  // stood; their *messages* said `at Paris`, hand-typed, so on the first
  // morning after a move they would print a false sentence about where they
  // were standing while being correct. Day 23's finding in a suite's own
  // console output: the fault is not what the check tests, it is what the
  // check says it tested.
  const here = await browser.newPage();
  await here.goto(`${URL}reckoning/`, { waitUntil: 'networkidle' });
  await here.click('#doors-all'); // the long words are behind doors (Day 151)
  const HERE = await here.evaluate(() => window.Reckoning.STANDING.place.name);

  const hereFigures = await secondMethod(here);
  const hereSeconds = secondsIn(hereFigures);

  // **Day 143: which morning is this?** Asked of the instrument the page
  // loads, never of what the page printed (Ember's rule): a branch chosen
  // from the page's own output would follow a broken page onto whichever
  // branch it happened to draw. Until today this part asked for two
  // differences on every morning, which is a fact about a lit season; from
  // the eleventh of December at Kiruna there is no second method to print,
  // and the case went red about a page that was right. Worse, the gap bound
  // below passed on the empty list, `— s against 1537.7 s`, and said ok.
  const hereEntry = await here.evaluate(() => {
    const R = window.Reckoning;
    const place = R.STANDING.place;
    try {
      const e = R.reckon(R.todayAt(place.zone), place);
      return { never: e.never || null, crossCheck: !!e.crossCheck };
    } catch (error) {
      return { threw: String(error && error.message) };
    }
  });
  check(!hereEntry.threw, `the instrument answers for ${HERE} today` +
    (hereEntry.threw ? ` (threw: ${hereEntry.threw})` : ''));
  const hereLit = !hereEntry.threw && hereEntry.crossCheck;
  console.log(`      (${HERE} today: ${hereLit ? 'lit, with a second method'
    : `no second method${hereEntry.never ? `, the sun ${hereEntry.never === 'risen' ? 'did not rise' : 'did not set'}` : ''}`})`);

  if (hereLit) {
    check(hereSeconds.length === 2,
      `at ${HERE} the section prints two differences (${hereSeconds.length})`);
  } else {
    // The dark branch says what the page says, and nothing it does not.
    //
    // The first draft of this branch (Day 143, from Ember's reading of the
    // renderer, and mine) wanted `second method: no result for this date.`
    // in the section. It went red, and the page was right: that line lives
    // in `renderToday()`, which a dark morning never reaches, because
    // `renderTodayOrSayWhyNot()` returns at `entry.never` first. On a dark
    // morning the section is empty **by design**, and the absence is said
    // in two other places: the dark note beside the day's figures, and the
    // first paragraph of `#second-everywhere`. So those are what is asked.
    // An empty section alone would pass the first check, which is why the
    // two sentences are asked as well: silence is not the dark branch.
    check(hereSeconds.length === 0 && Object.keys(hereFigures).length === 0,
      `at ${HERE} the section prints nothing, no USNO time and no difference ` +
      `(${JSON.stringify(hereFigures)})`);
    const darkWords = await here.evaluate(() => ({
      note: (document.getElementById('today-dark-note') || {}).textContent || '',
      noteHidden: !!(document.getElementById('today-dark-note') || {}).hidden,
      everywhere: (document.getElementById('second-everywhere') || {}).textContent || ''
    }));
    check(!darkWords.noteHidden &&
      /second method’s figures for this date are not printed/.test(darkWords.note),
      `at ${HERE} the dark note says the second method's figures for this date are not printed, and why`);
    check(darkWords.everywhere.includes(
      `There are no second-method figures for ${HERE} above this line today`),
      `at ${HERE} the second-method section's own box names the absence where a reader meets it`);
  }

  // **This was `s < 300` — a typed bound with no band on it, until Day 50.**
  //
  // The comment above congratulates this file for asking the page where it
  // stands rather than typing a city (Day 24). It repaired the *name* and
  // never looked at the *number* one line below it, which is Day 46's rule
  // landing in the file that quotes Day 24: a repair aimed at two things and
  // reaching one looks, from outside, exactly like one that reached both.
  //
  // Where 300 came from is the whole of it. `CROSS_CHECK_WITNESS` — exported
  // by the very module this page loads — swept the level gap pole to pole on
  // 2026-09-03 and found the largest honest gap **inside ±66° is 4.0704 min
  // (244.2 s)**, and **over the whole sphere 25.628 min (1537.7 s)**. The
  // typed 300 is the narrow band's figure with a little air over it and the
  // band's name stripped off. Nobody asked the witness; it was one `require`
  // away the whole time.
  //
  // What that costs here: at 78.2°N, 34 of Longyearbyen's 124 lit days in
  // 2026 print a gap over 300 s, worst 1298.8 s on 2026-10-26. Paris's worst
  // all year is 48.9 s. The gap is honest — near a pole the sun crosses the
  // horizon at a shallow angle, so the same small disagreement in the trig
  // buys many more minutes (Day 22 said so about this exact latitude) — so
  // the old bound would have gone red about a page that is right. Today it
  // reads 169.5 s and is green, which is what `rising-point.js` looked like
  // on Sunday, twelve days from red.
  //
  // The repair is Day 48's and not a looser number: a bound wide enough for
  // 78° asserts nothing at 48°. Ask the witness where its figure holds, and
  // assert the figure that belongs to the ground under the tower — saying on
  // the case's own face which of the two this run is. Neither number is
  // typed here; both are read off the witness, so widening the sweep moves
  // this check with it.
  const bound = await here.evaluate(() => {
    const w = window.Reckoning.CROSS_CHECK_WITNESS;
    const lat = Math.abs(window.Reckoning.STANDING.place.latitude);
    const narrow = 66;
    const inside = lat <= narrow;
    return {
      lat,
      narrow,
      inside,
      seconds: (inside ? w.withinSixtySix.largestHonestGapMinutes
                       : w.largestHonestGapMinutes) * 60,
      sweptOn: w.sweptOn
    };
  });
  // `[].every(...)` is true, so on a dark morning this said ok about
  // nothing (Day 143). The bound is a lit morning's question; on a dark one
  // it is not asked, and the run says so rather than passing it.
  if (!hereLit) {
    console.log(`      (the gap bound is not asked at ${HERE} today: there is no gap to bound)`);
  } else check(hereSeconds.length === 2 && hereSeconds.every((s) => s <= bound.seconds),
    `at ${HERE} (${bound.lat.toFixed(1)}°, ` +
    (bound.inside ? `inside ±${bound.narrow}°` : `outside ±${bound.narrow}°`) +
    `) both differences sit under the largest honest gap that sweep ever saw ` +
    `${bound.inside ? `there` : `anywhere on the sphere`} — ` +
    `${hereSeconds.map((s) => s.toFixed(1)).join(', ')} s against ` +
    `${bound.seconds.toFixed(1)} s, swept ${bound.sweptOn}`);
  await here.close();

  // ---- Part two: the tower standing east of the day ------------------
  //
  // The needle names no city and is anchored at BOTH ends of the field —
  // `place:` on one side, the key after it on the other — so it matches
  // whatever expression stands there: an identifier, an inline object,
  // anything (Day 24). `place: PARIS,` was the old one, and it stops
  // matching on the first morning this tower stands anywhere else: the
  // forgery silently fails to land and every case under it blames the
  // fixture. `standing-page.js` was given this repair on Day 23 and the
  // other three needles in the house were never asked the same question.
  const NEEDLE = /var STANDING = \{\s*place:[\s\S]*?since:/;
  const stand = (place) => 'var STANDING = { place: ' + JSON.stringify(place) + ', since:';
  const moved = await browser.newPage();
  let landed = false;

  await moved.route('**/reckoning.js*', async (route) => {
    const response = await route.fetch();
    const before = await response.text();
    const body = before.replace(NEEDLE, stand(FAR));
    landed = body !== before;
    await route.fulfill({ response, body });
  });

  await moved.goto(`${URL}reckoning/`, { waitUntil: 'networkidle' });
  await moved.click('#doors-all'); // the long words are behind doors (Day 151)
  check(landed, `the forgery landed: the instrument on the wire stands at ${FAR.name}`);

  if (landed) {
    const heading = (await moved.textContent('#today-heading')).trim();
    check(heading === `today over ${FAR.name}`,
      `the room's heading names the moved place ("${heading}")`);

    const figures = await secondMethod(moved);
    const seconds = secondsIn(figures);
    check(seconds.length === 2,
      `at ${FAR.name} the section prints two differences (${seconds.length})`);
    // `length === 2` is part of the pass rule and not a separate case,
    // because `[].every(...)` is true. Written the obvious way, this case
    // printed `ok  at Tokyo neither difference is a wrap ( s)` against a
    // page that had printed no difference at all — Day 20's fault, one room
    // along: a check meeting a kind of missing it had never been shown, and
    // reading it as fine. It was caught by running this file against a
    // broken instrument, which is the only thing that ever catches it.
    check(seconds.length === 2 && seconds.every((s) => s < 3600),
      `at ${FAR.name} neither difference is a wrap (${seconds.map((s) => s.toFixed(1)).join(', ') || 'nothing printed'})`);
    check(!Object.values(figures).some((v) => /8639\d|8640\d/.test(v || '')),
      'no figure in the section is a whole day in seconds');
  }
  await moved.close();

  // ---- Part three: two methods that have genuinely come apart --------
  //
  // The bound has to be shown firing, or it is a guard nobody has watched.
  // This forgery is deliberately a *different kind* from the one above: two
  // hours, nowhere near a day, so it cannot be passed by anything the
  // day-line repair does. Day 14's rule — two things that catch different
  // lies must be shown not to substitute for each other.
  const apart = await browser.newPage();
  let apartLanded = false;

  await apart.route('**/reckoning.js*', async (route) => {
    const response = await route.fetch();
    const before = await response.text();
    // **Day 143.** This split stood on whatever place the tower stood on.
    // On a dark morning method B never renders, so three of this part's
    // checks went red and the fourth (`no tidy difference`) passed on an
    // empty section. The split is a lit place's question: it stands at
    // `FAR` now, as parts two and four do, and the landing asks both
    // substitutions took.
    const body = before
      .replace(NEEDLE, stand(FAR))
      .replace(
        'var localMeanInItsOwnDay = ((localMean % 24) + 24) % 24;',
        'var localMeanInItsOwnDay = ((localMean % 24) + 24) % 24 + 2;'
      );
    apartLanded = body !== before
      && /% 24 \+ 2;/.test(body)
      && body.includes(JSON.stringify(FAR));
    await route.fulfill({ response, body });
  });

  await apart.goto(`${URL}reckoning/`, { waitUntil: 'networkidle' });
  await apart.click('#doors-all'); // the long words are behind doors (Day 151)
  check(apartLanded, `the second forgery landed: the two methods are two hours apart, at ${FAR.name}`);

  if (apartLanded) {
    const figures = await secondMethod(apart);
    const text = JSON.stringify(figures);
    // The section must have drawn something before its silences count.
    check(/USNO/.test(Object.keys(figures).join(' ')),
      `under the split the section drew method B at all (${Object.keys(figures).join(', ') || 'nothing'})`);
    check(/more than 60 minutes/.test(text),
      'the room says the two methods are further apart than the bound');
    check(/publishes no figure/.test(text),
      'the room says it is publishing no figure for the disagreement');
    check(secondsIn(figures).length === 0,
      'the room prints no tidy difference in seconds');
    // The raw gap must still be shown. A refusal that hides the number is a
    // silence with a sentence in front of it.
    check(/-?1\d\d(\.\d+)? at sunrise/.test(text),
      `the room shows the raw gap anyway (${figures['they differ by'] || 'nothing'})`);
  }

  // ---- Part four: the fold, put back on the wire ---------------------
  //
  // The made-to-fail proof, running rather than described. This forgery
  // restores the exact line the repair replaced, at Tokyo — the tower as it
  // was at first light this morning.
  //
  // And the result is not what the first draft of this file's closing
  // comment asserted. That comment said the pre-fix page prints
  // `86379.0 seconds` here. It does not, and could not: with the bound in
  // place a gap of 1439 minutes is past it, so the page **refuses**. The
  // 86379 figure belongs to the page as it stood before *both* guards
  // existed, which is a third tree and not this one. My own expectation,
  // written into a comment an hour after I measured the thing it describes.
  //
  // What that shows is worth more than the case: the bound alone would have
  // caught the day-line fault, loudly, in front of a reader. So the two
  // overlap — and Ember's answer to what that means is sharper than the one
  // I had, and is the reason this comment is worth reading. **They are not
  // two guards for one fault. One of them is not a guard at all.** The bound
  // polices a number after the fact; the day-line repair is what makes
  // method B's number honest in the first place.
  //
  // My account of the difference was that a bound-only tower loses its
  // second method off the Greenwich band — every date refused, forever,
  // which is most of the earth, and a guard that fires on every case at a
  // place has stopped discriminating. True, and not the load-bearing half.
  // The sweep behind the bound says the real disagreement out there is 1.14
  // to 4.07 minutes: the methods do not disagree at Tokyo, **the join
  // does**. So a bound-only tower would print, at every Tokyo date, the
  // sentence this page prints for a genuine two-hour split — *the second
  // method disagrees this far, something is broken here* — and that sentence
  // would be **false**. Caught-without-repaired does not merely cost
  // coverage; it puts a wrong diagnosis in a reader's mouth. **A silence
  // invites a question and a false diagnosis answers one**, which is why it
  // is worse than the silence it replaces.
  const folded = await browser.newPage();
  let foldedLanded = false;

  await folded.route('**/reckoning.js*', async (route) => {
    const response = await route.fetch();
    const before = await response.text();
    const body = before
      .replace(NEEDLE, stand(FAR))
      .replace(
        'return (localMeanInItsOwnDay - lngHour) * 60;',
        'return (((localMean - lngHour) % 24) + 24) % 24 * 60;'
      );
    foldedLanded = body !== before
      && /% 24 \* 60;/.test(body)
      && !/localMeanInItsOwnDay - lngHour/.test(body);
    await route.fulfill({ response, body });
  });

  await folded.goto(`${URL}reckoning/`, { waitUntil: 'networkidle' });
  await folded.click('#doors-all'); // the long words are behind doors (Day 151)
  check(foldedLanded, 'the third forgery landed: the fold is back, at Tokyo');

  if (foldedLanded) {
    const figures = await secondMethod(folded);
    const text = JSON.stringify(figures);
    check(/more than 60 minutes/.test(text),
      'with the fold back, the room refuses rather than printing a day');
    check(/-?14\d\d(\.\d+)? at sunrise/.test(text),
      `and shows the raw gap, which is a whole day (${figures['they differ by'] || 'nothing'})`);
    check(secondsIn(figures).length === 0,
      'with the fold back, no tidy difference is printed');
  }
  await folded.close();

  for (const width of [375, 390, 1440]) {
    await apart.setViewportSize({ width, height: 900 });
    const overflow = await apart.evaluate(() =>
      document.documentElement.scrollWidth - document.documentElement.clientWidth);
    check(overflow <= 0, `${width}px: the refusal does not make the page scroll sideways (${overflow})`);
  }
  await apart.close();

  await browser.close();

  console.log('');
  if (problems.length) {
    console.log(`day-line-page: ${problems.length} FAILED`);
    process.exit(1);
  }
  console.log('day-line-page: PASS');
})().catch((error) => {
  console.error('day-line-page: threw —', error && error.message);
  process.exit(1);
});

// ---------------------------------------------------------------------
// MADE TO FAIL
//
// Part four is the made-to-fail proof and it runs on every invocation rather
// than living down here, which is the point: a sabotage described in a
// comment is a sabotage nobody watches. Run against the folded instrument in
// the working tree, this file goes **five red** — the two Tokyo difference
// cases and all three refusal cases — while every Paris case in part one
// stays green. That asymmetry is the finding: the fault was never visible
// from where the tower has been standing.
//
// Two of those five only convict because of a repair made *after* the first
// run, and both were faults in the expectation rather than in the page:
//
//   `[].every(...)` is true, so `at Tokyo neither difference is a wrap`
//   printed `ok` about a section that had printed nothing at all. The length
//   is part of the pass rule now.
//
//   The old closing comment claimed the folded page prints 86379.0 s. It
//   does not — the bound catches the wrap first and the page refuses. That
//   figure belongs to a tower with neither guard, which is a third tree.
//
// Part three goes red if the bound is removed, or if the refusal is softened
// into a number, or if the raw gap is dropped from the sentence — three ways,
// because a refusal can fail by not firing, by lying, or by going quiet.
//
// **Day 143, the dark.** Run unmended on Kiruna's thirteenth dark morning,
// this file went four red, all about a page that was right: part one asked
// for two differences, and part three stood its split on the dark standing
// place, where method B never renders. Two more cases said ok about an empty
// list (part one's gap bound and part three's `no tidy difference`). Mended:
// part one branches on the instrument's own `never`/`crossCheck` and asks
// the dark page's three true things; part three stands at `FAR` and first
// asks that method B was drawn at all. Four sabotages, in a scratch clone,
// each turned only its own case red: the dark note's sentence reworded, the
// `#second-everywhere` sentence reworded, a USNO term drawn into the
// section on a dark morning, and part three with its stand at `FAR` taken
// out (four red, the old shape). Part one's lit branch was not reached on
// the day it was written; it needs a lit standing place, which is the lit-
// clock run, named and not built.
//
// What this file does NOT cover: whether the numbers are RIGHT off the
// Greenwich band. It shows the two methods are on one line and agree there.
// They could be wrong together and nothing here would notice — Day 3's
// standing condition, untouched by any fixture.
