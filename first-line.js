// first-line.js — the sentence at the door.
//
// Fills <p id="first-line"></p> with one plain line about today at the tower's
// place: a dark day, a midnight-sun day, or a lit day. Every number and every
// date is asked of Reckoning. Nothing is typed in here.
//
// Plain browser script. No imports. If anything is missing, or the sums throw,
// the element keeps the fallback text it was written with.
(function () {
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
    'August', 'September', 'October', 'November', 'December'];
  var WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday',
    'Friday', 'Saturday'];
  var DEGREE = '\u00b0';
  // A polar night or a midnight sun at this latitude lasts a few months at most.
  // The cap only stops a loop that has gone wrong; it is not a claim about the sky.
  var MAX_RUN = 200;

  function dateWords(iso, R) {
    var y = Number(iso.slice(0, 4));
    var m = Number(iso.slice(5, 7));
    var d = Number(iso.slice(8, 10));
    var weekday = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
    return weekday + ' ' + d + ' ' + MONTHS[m - 1];
  }

  // A degree figure with its side of level. Two places after the point.
  function degreeWords(v) {
    var n = Math.abs(v).toFixed(2) + DEGREE;
    return v < 0 ? n + ' below level' : n + ' above level';
  }

  // The kind of a day: 'risen' (no sunrise), 'set' (no sunset), or null (a plain day).
  function kindOf(R, iso, place) {
    var r = R.reckon(iso, place);
    return r.never || null;
  }

  // How many days of this kind run through `today`, counting today, and the
  // first day after the run that is not of this kind.
  function runOf(R, today, place, kind) {
    var before = 0;
    var probe = R.shiftDate(today, -1);
    while (before < MAX_RUN && kindOf(R, probe, place) === kind) {
      before += 1;
      probe = R.shiftDate(probe, -1);
    }
    var after = 0;
    probe = R.shiftDate(today, 1);
    while (after < MAX_RUN && kindOf(R, probe, place) === kind) {
      after += 1;
      probe = R.shiftDate(probe, 1);
    }
    return {
      index: before + 1,
      total: before + after + 1,
      endedBy: after < MAX_RUN ? probe : null
    };
  }

  // Two parts. `door` is the one thing a stranger needs at the door. `rest` holds
  // the figures and the first morning, and is shown under the drawing.
  function sentenceFor(R, today, place) {
    var r = R.reckon(today, place);
    var head = dateWords(today, R) + '. ';

    if (r.never === 'risen') {
      var run = runOf(R, today, place, 'risen');
      // The line the sun's middle has to reach to rise, from the horizon the row names.
      var lineDegrees = -(r.horizon.zenith - 90);
      var rest = 'At its own noon, ' + r.solarNoon + ', the sun\'s middle stands ' +
        degreeWords(r.sunHighestDegrees) + '; it has to reach ' + degreeWords(lineDegrees) +
        ' to rise. Dark day ' + run.index + ' of ' + run.total + '.';
      if (run.endedBy) {
        rest += ' The first morning with a sunrise is ' + dateWords(run.endedBy, R) + '.';
      }
      return { door: head + place.name + ' has no sunrise today.', rest: rest };
    }

    if (r.never === 'set') {
      var midnight = runOf(R, today, place, 'set');
      var words = 'At its lowest the sun\'s middle stands ' + degreeWords(r.sunLowestDegrees) +
        '. Midnight-sun day ' + midnight.index + ' of ' + midnight.total + '.';
      if (midnight.endedBy) {
        words += ' The first evening with a sunset is ' + dateWords(midnight.endedBy, R) + '.';
      }
      return { door: head + place.name + ' has no sunset today.', rest: words };
    }

    var rest2 = 'Its own noon is at ' + r.solarNoon + ', with the sun\'s middle at ' +
      degreeWords(r.sunHighestDegrees) + '.';
    if (r.sunHighestDegrees < 0) {
      // Below level at noon, yet a sunrise. Say why, so it does not read as a mistake.
      var line = -(r.horizon.zenith - 90);
      rest2 += ' That is below level, but above the rising line of ' + degreeWords(line) +
        ', so the sun clears it and rises.';
    }
    var yesterday = R.shiftDate(today, -1);
    if (kindOf(R, yesterday, place) === 'risen') {
      rest2 += ' The first sunrise since the dark began.';
    }
    return {
      door: head + place.name + ': the sun rises at ' + r.sunrise + ' and sets at ' + r.sunset + '.',
      rest: rest2
    };
  }

  function run() {
    var R = typeof window !== 'undefined' ? window.Reckoning : null;
    var doc = typeof document !== 'undefined' ? document : null;
    var el = doc ? doc.getElementById('first-line') : null;
    if (!R || !el) return;
    try {
      var place = R.STANDING.place;
      var today = R.todayAt(place.zone);
      var parts = sentenceFor(R, today, place);
      el.textContent = parts.door;
      var words = doc.getElementById('sun-words');
      if (words && parts.rest) {
        words.textContent = parts.rest;
        words.removeAttribute('hidden');
      }
    } catch (err) {
      // Leave the fallback in place. A line that cannot be checked is not written.
    }
  }

  if (typeof document !== 'undefined' && document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', run);
  } else {
    run();
  }

  // Exposed for a test that asks the same question on a chosen day. Harmless in a page.
  // Returns the two parts as { door, rest }.
  if (typeof window !== 'undefined') {
    window.firstLineSentenceFor = function (R, today, place) {
      return sentenceFor(R, today, place || R.STANDING.place);
    };
  }
})();
