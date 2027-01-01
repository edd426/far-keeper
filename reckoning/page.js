// page.js — draw the room called "the day".
//
// Every figure on this page comes out of Reckoning.reckon(). Nothing is
// written into the HTML by hand, including the picture: the bar is built
// from the same sunrise and sunset the page publishes, so it cannot come
// to disagree with them the way a hand-drawn scene would.

(function () {
  'use strict';

  var BAR_COLUMNS = 33;   // the scene budget is 42; this leaves room
  var DAY_MINUTES = 1440;

  // "Today" is the today of the place the tower stands in — not the date on
  // the clock of whoever is reading, which may already be tomorrow or still
  // yesterday.
  //
  // Day 19. This file held its own copy of that arithmetic, called it with
  // `Reckoning.PARIS.zone` at two separate call sites, and `tools/reckon.js`
  // held a third copy on the keeper's desk. Three copies of one question,
  // across two runtimes, and the two that matter run where the other cannot
  // be seen: if the page's answer and the gate's answer ever came apart, it
  // would show as the page drawing a day the ledger does not hold, in a
  // stranger's browser. So the arithmetic moved into the instrument as
  // `Reckoning.todayAt(zone)` and every reader asks the one copy.
  function towerToday() {
    return window.Reckoning.todayAt(window.Reckoning.STANDING.place.zone);
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function addFigure(list, term, value, className) {
    var dt = el('dt', null, term);
    var dd = el('dd', className || null, value);
    list.appendChild(dt);
    list.appendChild(dd);
  }

  // ---- The fact on the outside of a door, Day 151 ----
  //
  // The long words of each section are behind a door (`<details>`). Ash's
  // rule for what may go there: length may be hidden, and the fact that could
  // prove the front wrong may not. So every renderer below that can find a
  // gap, a drift or a refusal says so here as well, from the same variables
  // it prints inside, never from a second count.
  function setFact(name, text, alarm) {
    var node = document.getElementById('fact-' + name);
    if (!node) return;
    node.textContent = text;
    node.classList.toggle('door-fact--alarm', Boolean(alarm));
  }

  function minutesToHM(minutes) {
    var sign = minutes < 0 ? -1 : 1;
    var abs = Math.abs(minutes);
    var whole = Math.floor(abs);
    var m = whole, s = Math.round((abs - whole) * 60);
    if (s === 60) { s = 0; m += 1; }
    return { sign: sign, minutes: m, seconds: s };
  }

  // A 33-column bar across the 24 hours of local civil time: dark where
  // the sun is down, lit where it is up. A cell counts as lit when its
  // midpoint falls between sunrise and sunset, which means the ends of
  // the bar round rather than lie — at this scale one cell is about
  // three quarters of an hour, and the caption says so.
  function drawBar(sunriseMinutes, sunsetMinutes) {
    var ruler = '';
    var labels = '';
    for (var i = 0; i < BAR_COLUMNS; i++) {
      var isTick = (i % 8 === 0);
      ruler += isTick ? (i === 0 ? '├' : '┼') : '─';
    }
    ruler = ruler.slice(0, BAR_COLUMNS - 1) + '┤';

    var stops = ['00', '06', '12', '18'];
    for (var s = 0; s < stops.length; s++) {
      var at = s * 8;
      while (labels.length < at) labels += ' ';
      labels += stops[s];
    }
    while (labels.length < BAR_COLUMNS - 2) labels += ' ';
    labels += '24';

    var bar = '';
    for (var c = 0; c < BAR_COLUMNS; c++) {
      var midpoint = (c + 0.5) * (DAY_MINUTES / BAR_COLUMNS);
      bar += (midpoint >= sunriseMinutes && midpoint <= sunsetMinutes) ? '█' : '░';
    }

    return labels + '\n' + ruler + '\n' + bar;
  }

  function localMinutes(hhmm) {
    return Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
  }

  function round(value, places) {
    var factor = Math.pow(10, places);
    return String(Math.round(value * factor) / factor);
  }

  function signedSeconds(seconds) {
    if (seconds === null || seconds === undefined) return '—';
    return (seconds < 0 ? '−' : '+') + round(Math.abs(seconds), 1) + ' s';
  }

  // One event's own instant, and the series as it stood there. Three of
  // these are printed because after Day 6 there is no single declination
  // for a day — sunrise, sunset and solar noon each get the sun where it
  // actually was, and the three numbers differ. Printing one and calling
  // it today's is exactly the mistake that put a wrong sunset on this
  // page for three days.
  function renderEpoch(mountId, w, hasHourAngle) {
    var list = document.getElementById(mountId);
    if (!list || !w) return;
    addFigure(list, 'Julian day at that instant', round(w.julianDay, 6));
    addFigure(list, 'sun’s mean longitude', round(w.meanLongitudeDeg, 5) + '°');
    addFigure(list, 'sun’s mean anomaly', round(w.meanAnomalyDeg, 5) + '°');
    addFigure(list, 'equation of centre', round(w.equationOfCentreDeg, 6) + '°');
    addFigure(list, 'apparent longitude', round(w.apparentLongitudeDeg, 5) + '°');
    addFigure(list, 'obliquity of the ecliptic', round(w.obliquityDeg, 6) + '°');
    addFigure(list, 'solar declination', round(w.declinationDeg, 5) + '°');
    addFigure(list, 'equation of time', round(w.equationOfTimeMinutes, 4) + ' min');
    if (hasHourAngle) {
      addFigure(list, 'hour angle at the horizon',
        w.hourAngleDeg === null ? '—' : round(w.hourAngleDeg, 5) + '°');
    } else {
      addFigure(list, 'solar noon, minutes after 00:00 UTC', round(w.solarNoonUTCMinutes, 4));
    }
    addFigure(list, 'passes before it stopped moving', String(w.passes));
    addFigure(list, 'how far it moved on the last pass',
      w.lastMoveSeconds === null ? '—' : round(w.lastMoveSeconds, 6) + ' s');
  }

  // Above the polar circles the sun does not always cross the horizon, and
  // the instrument has always said so plainly — `reckon()` returns a
  // `never` rather than a time. This page had no branch for it: it read a
  // sunrise that wasn't there and threw inside the picture-drawing, so the
  // one reader for whom the answer was most interesting got a raw type
  // error instead of the plain sentence they were owed. Unreachable from
  // Paris, reachable from the first northern corner. Ember's find, Day 7.
  //
  // Day 131. This said the sun *stays below the horizon all the way round*,
  // and on 12-11 at Kiruna it stood 0.037° under the line it is judged by,
  // while the culmination note further down says air lifts the sun's image
  // a fraction of a degree. Ember's word (Day 130): the dark row is **true
  // of the line, not of the eye**. The line is the horizon zenith, 90.833°:
  // half the sun's width plus a standard bending of the air. So the sentence
  // now names the line, and where the row carries its culmination it prints
  // the margin from the row's own fields, never from a typed figure. Ash
  // (Day 131): *all the way round* read as round the compass; it meant the
  // whole day. A row with no culmination (older than 2026-09-08), or a
  // horizon that is not level and bare, gets the sentence with no figure.
  // A margin with the wrong sign is not printed, and the sentence says so:
  // `never` and the culmination are one arithmetic, so that should not
  // happen, and if it does the reader is owed the seam, not a quiet drop.
  function neverMargin(never, entry) {
    if (!entry || !entry.horizon) return null;
    var h = entry.horizon;
    if (typeof h.zenith !== 'number' || h.obstructionDegrees || h.dipDegrees) return null;
    var figure = never === 'set' ? entry.sunLowestDegrees : entry.sunHighestDegrees;
    if (typeof figure !== 'number' || !isFinite(figure)) return null;
    var line = 90 - h.zenith;
    var short = never === 'set' ? figure - line : line - figure;
    return { line: line, figure: figure, short: short };
  }

  function degreesWords(value) {
    return Math.abs(value).toFixed(3) + '° ' + (value < 0 ? 'below' : 'above') +
      ' a level horizon';
  }

  // Day 133, Ember's sentence. The margin, said as air: how many arcminutes
  // more (or less) than the standard allowance the air would have to bend
  // the light for the centre to reach the line. Both figures come from the
  // row: the margin from `neverMargin`, the standard from the horizon zenith
  // less the sun's 16 arcminutes of radius (the same split `soft-number`
  // prints). It says how far the line would have to move and nothing about
  // the sky: no *seen*, no *shows*. Ash's caution: the air's lowest layers
  // are what a grazing ray samples, and nothing here measures them, so the
  // sentence names that blank rather than filling it. When the margin is
  // larger than the whole allowance on a polar-day row, *less* would mean
  // bending the other way, so it says so plainly instead of a percentage.
  function bendWords(rise, m, horizon) {
    var standard = (horizon.zenith - 90) * 60 - 16;
    if (!(standard > 0)) return '';
    var need = m.short * 60;
    var share = Math.round(need / standard * 100);
    if (!rise && need >= standard) {
      return 'To bring its centre down to that line the air would have to ' +
        'bend the light the other way, by ' + (need - standard).toFixed(1) +
        ' arcminutes, more than the whole standard allowance of ' +
        standard.toFixed(0) + '. ';
    }
    return 'To bring its centre to that line the air would have to bend the ' +
      'light ' + need.toFixed(1) + ' arcminutes ' + (rise ? 'more' : 'less') +
      ' than the standard allowance of ' + standard.toFixed(0) + ', about ' +
      share + '% ' + (rise ? 'more' : 'less') + '. ';
  }

  // Day 137. Why a lit morning has no drift figure. It said *no reckoning
  // for yesterday* until this morning, which blamed a missing ledger row. But
  // `reckon()` never reads yesterday from the ledger: it works yesterday's sun
  // out again, and the change is null only when that sun did not both rise
  // and set (Ash named it on Day 136; Ember traced the fold, `yb.never`, which
  // the row throws away). So the page asks the same question again and says
  // which. The first morning this runs for real is Kiruna's return,
  // 2027-01-02, after twenty-two dark days. `tools/drift-yesterday.js`.
  function noDriftWords(entry) {
    var why = null;
    try {
      why = window.Reckoning.reckon(
        window.Reckoning.shiftDate(entry.date, -1), entry.place).never || null;
    } catch (e) {
      why = null;
    }
    if (why === 'risen') {
      return 'yesterday the sun did not rise here, so there is no day ' +
        'length to subtract from and no drift.';
    }
    if (why === 'set') {
      return 'yesterday the sun did not set here, so there is no day ' +
        'length to subtract from and no drift.';
    }
    return 'yesterday has no day length the tower could work out, so no drift.';
  }

  function neverWords(never, placeName, entry) {
    var rise = never !== 'set';
    var head = 'At ' + placeName + ' on this date the sun does not ' +
      (rise ? 'rise' : 'set') + '. ';
    var tail = 'There is no sunrise or sunset to print, and the tower would ' +
      'rather say so than invent one.';
    var m = neverMargin(never, entry);
    if (!m) {
      return head + 'Its centre stays ' + (rise ? 'under' : 'over') + ' the ' +
        'line the tower counts a ' + (rise ? 'sunrise' : 'sunset') + ' at, ' +
        'the whole day through. ' + tail;
    }
    var lineWords = 'The tower counts a ' + (rise ? 'sunrise' : 'sunset') +
      ' when the sun’s centre crosses ' + degreesWords(m.line) + ': half ' +
      'the sun’s own width, and a standard allowance for the air bending its ' +
      'light. ';
    if (!(m.short > 0)) {
      return head + lineWords + 'The row’s own ' + (rise ? 'highest' : 'lowest') +
        ' figure, ' + degreesWords(m.figure) + ', does not stand on the far ' +
        'side of that line, which this arithmetic should not allow, so no ' +
        'margin is printed here. ' + tail;
    }
    return head + 'That is a claim about a line, not about anyone’s eye. ' +
      lineWords + 'On this date the centre comes no ' + (rise ? 'higher' : 'lower') +
      ' than ' + degreesWords(m.figure) + ', ' + m.short.toFixed(3) + '° ' +
      (rise ? 'short of' : 'clear of') + ' that line. ' +
      bendWords(rise, m, entry.horizon) + (rise
        ? 'Air colder than the standard can bend the light further, by an ' +
          'amount this page does not measure, so whether the sun’s rim clears ' +
          'a real horizon is not something this arithmetic can say. '
        : 'Air warmer than the standard bends the light less, so whether the ' +
          'sun’s rim touches a real horizon at its lowest is not something ' +
          'this arithmetic can say. ') + tail;
  }

  // The same fact, short, for the one line of a ledger row where a time
  // would otherwise stand. Not a second wording of a claim — the paragraph
  // above is for a reader meeting the dark for the first time, in the
  // room's own voice; this stands in a column beside a date and has to be
  // read at a glance. Day 20.
  function neverBrief(never, placeName) {
    return never === 'set'
      ? 'the sun did not set at ' + placeName
      : 'the sun did not rise at ' + placeName;
  }

  // Degrees round from north through east, printed with the quarter of
  // the compass named in words. A reader who does not carry a compass
  // still knows which way east is, and "68.8°, east and a little north"
  // is checkable by someone standing in a field; a bare bearing is not.
  function quarterWords(degrees) {
    var points = [
      [0, 'due north'], [45, 'north-east'], [90, 'due east'],
      [135, 'south-east'], [180, 'due south'], [225, 'south-west'],
      [270, 'due west'], [315, 'north-west'], [360, 'due north']
    ];
    var at = 0;
    for (var i = 1; i < points.length; i++) {
      if (Math.abs(degrees - points[i][0]) < Math.abs(degrees - points[at][0])) at = i;
    }
    var off = degrees - points[at][0];
    if (Math.abs(off) < 0.5) return points[at][1];
    // Named by the neighbour it leans toward, not by a turn of the hand.
    // "21° toward north-east" is a thing a person standing in a field can
    // do something with; "21° anticlockwise" asks them to hold a compass
    // rose the right way up first.
    var toward = points[off > 0 ? Math.min(at + 1, points.length - 1) : Math.max(at - 1, 0)][1];
    return points[at][1] + ', ' + round(Math.abs(off), 1) + '° toward ' + toward.replace('due ', '');
  }

  // The step is the standing claim and the bearings are horizon-hung, so
  // the step is printed first and big and the bearings are printed with
  // "on a flat plain" welded into the term. Day 14's fault was two
  // numbers side by side that a reader fused into one fact; the repair
  // there was to make each say whose calendar it was in on its own face,
  // and this is the same repair on whose horizon.
  function renderRisingPoint(entry) {
    var list = document.getElementById('rising-figures');
    var note = document.getElementById('rising-note');
    if (!list) return;

    if (entry.risingPointDegrees === null) {
      note.textContent = 'The sun does not clear the horizon here today, ' +
        'so there is no rising point to give.';
      return;
    }

    if (entry.risingPointStepArcminutes === null) {
      addFigure(list, 'step to tomorrow', '—');
      setFact('rising', 'Today it comes up ' + quarterWords(entry.risingPointDegrees) +
        ', on a flat plain. Tomorrow has no rising point to step to.');
    } else {
      var step = entry.risingPointStepArcminutes;
      addFigure(list, 'from this morning to tomorrow morning',
        (step < 0 ? '−' : '+') + round(Math.abs(step), 2) + '′ along your skyline', 'big');
      addFigure(list, 'that, in widths of the sun itself',
        round(Math.abs(entry.risingPointStepSunWidths), 3) + ' × 32′', 'big');
      setFact('rising', 'By tomorrow it moves ' + round(Math.abs(entry.risingPointStepSunWidths), 2) +
        ' of the sun’s own width to the ' + (step > 0 ? 'right' : 'left') + ', on a flat plain.');
    }
    addFigure(list, 'rising point today, on a flat plain',
      round(entry.risingPointDegrees, 2) + '° — ' + quarterWords(entry.risingPointDegrees));
    addFigure(list, 'rising point tomorrow, on a flat plain',
      entry.risingPointTomorrowDegrees === null ? '—'
        : round(entry.risingPointTomorrowDegrees, 2) + '°');
    addFigure(list, 'setting point today, on a flat plain',
      entry.settingPointDegrees === null ? '—'
        : round(entry.settingPointDegrees, 2) + '° — ' + quarterWords(entry.settingPointDegrees));

    // Said as a fact about the reader's eye rather than about our
    // arithmetic, because that is the question they are actually asking:
    // is this a thing I could see happen.
    if (entry.risingPointStepSunWidths !== null) {
      var widths = Math.abs(entry.risingPointStepSunWidths);
      note.textContent = widths >= 0.25
        ? 'Tomorrow the sun clears your mark about ' + round(widths, 2) +
          ' of its own width further ' +
          (entry.risingPointStepArcminutes > 0 ? 'to the right' : 'to the left') +
          ' — an amount an eye can hold. Two mornings is enough.'
        : 'Tomorrow the sun clears your mark about ' + round(widths, 3) +
          ' of its own width along, which is too little to see. Near the ' +
          'solstices this quantity goes to nearly nothing, which is what ' +
          'the word solstice is about. Leave more mornings between looks.';
    }

    renderStepOutsideItsBand();
    var band = document.getElementById('rising-band');
    var rising = document.getElementById('fact-rising');
    if (band && !band.hidden && rising) {
      setFact('rising', rising.textContent + ' This far from the equator your own ' +
        'skyline can change that; the caution is inside.', true);
    }
  }

  // ---- The reason the step is on this page, and where it stops holding ----
  //
  // Day 48. Everything above tells a reader to mark a tree and look
  // tomorrow, and prints the step *along your skyline* — the reader's
  // own word for the reader's own horizon, in front of a number computed
  // on a flat plain. The only thing that ever married those two was Day
  // 15's measurement that a skyline barely moves the step: at most 5.4
  // arcminutes across ten degrees of it.
  //
  // That was swept at Paris and only at Paris, and it is false outside a
  // band that ends sharply at 57°N and S. At the standing place the same
  // sweep finds shifts of eighteen sun-widths. So on this morning the
  // instruction above is being given from outside the evidence that
  // justified giving it without asking the reader where they stand.
  //
  // **This is a flag and never a diagnosis**, and the distinction is the
  // house's, twice built (Day 31's `unwitnessed latitude`, Day 43's
  // `domainIsInstrument`). The number above is not wrong: it is the
  // flat-plain step and it is correct. What has stopped holding is the
  // *reason we told a reader they did not need their own skyline for it*.
  // Saying more than that would be manufacturing an alarm this
  // measurement does not license; saying nothing would be the Day 15
  // comment's own fault repeating itself one room along.
  //
  // It draws from `STEP_ROBUSTNESS_WITNESS` rather than a typed latitude,
  // so the band cannot go stale here while the witness moves (Day 40),
  // and it says nothing at all inside the band — which is most of the
  // earth and four of the five places this tower has stood.

  function renderStepOutsideItsBand() {
    var mount = document.getElementById('rising-band');
    if (!mount) return;
    var witness = Reckoning.STEP_ROBUSTNESS_WITNESS;
    var here = Reckoning.STANDING.place;
    if (!witness || !here) return;

    var edge = witness.lastLatitudeUnderOneSunWidthDegrees;
    if (Math.abs(here.latitude) <= edge) {
      mount.textContent = '';
      mount.hidden = true;
      return;
    }

    mount.hidden = false;
    mount.textContent =
      'One caution about that instruction, and it is about our evidence and ' +
      'not about the number. The step is printed here rather than in the ' +
      'corner because a sweep found a reader\'s own skyline barely moves it — ' +
      'at most ' + round(witness.parisWorstArcminutes, 1) + '′ across ten ' +
      'degrees of it. That sweep was run at ' +
      round(witness.parisLatitude, 1) + '°, and it holds up to about ' +
      edge + '°. ' + here.name + ' is at ' + round(Math.abs(here.latitude), 1) +
      '°. ' + sweptHere(witness, here) +
      'The figure above is still the flat-plain step and is still correct; ' +
      'what does not hold where the tower now stands is the reason you were ' +
      'told you could use it without knowing your own horizon. If you have ' +
      'hills to the east, give them to the corner below, which asks for your ' +
      'skyline and has always used it.';
  }

  // Day 54. The witness banks one standing figure, for the place the tower
  // stood in on the morning it was gathered (`standingPlace`). This sentence
  // printed it under whatever name `STANDING` carried, so the first morning
  // after a move it would have put Longyearbyen's figure under Nuuk's name —
  // Day 50's repair that names its band and measures the wrong ground, one
  // move later. The figure is printed only where it was measured; anywhere
  // else the page says the sweep was not run there, and gives the one thing
  // the witness does establish past the edge: the first latitude it found
  // over a sun's width.
  function sweptHere(witness, here) {
    if (witness.standingPlace === here.name) {
      return 'Swept here, ten degrees of eastern skyline can move the step by ' +
        round(witness.standingWorstArcminutes / 32, 1) + ' widths of the sun. ';
    }
    return 'The sweep was not run at ' + here.name + ', so this page has no ' +
      'figure for how far a skyline moves the step here; at ' +
      witness.firstLatitudeOverOneSunWidthDegrees + '°, the first latitude it ' +
      'found past that edge, ten degrees of skyline already moved it by more ' +
      'than the width of the sun. ';
  }

  // ---- How high the sun stands ----
  //
  // Day 37. The two culminations, drawn the same way on a lit morning and a
  // dark one, from the same two fields. One function and not two: a lit
  // reader and a dark reader are being told the same fact, and a second
  // copy would be a coin flip waiting for the next edit to land on either
  // half (Ember, Day 34).
  //
  // The highest is the figure a reader can actually go and check with the
  // cheapest instrument there is — a stick, a shadow, and the arithmetic
  // arctan(height ÷ shadow) at the solar noon printed two lines above. That
  // is the whole reason it is on the page rather than in the working: it is
  // the one number this tower publishes that does not need a clock accurate
  // to the second, a level horizon, or anybody's almanac.
  function addCulminations(list, entry) {
    if (entry.sunHighestDegrees === undefined || entry.sunLowestDegrees === undefined) return;
    addFigure(list, 'the sun at its highest', round(entry.sunHighestDegrees, 3) + '°');
    addFigure(list, 'the sun at its lowest', round(entry.sunLowestDegrees, 3) + '°');
  }

  // The sentence under those two figures, and it is doing three jobs that a
  // reader is owed and that no test can hold me to.
  //
  // It says the numbers are geometric and not observed — no refraction, so a
  // measured noon shadow will read a fraction of a degree higher than this,
  // and a reader who does not know that will think the tower is wrong when it
  // is being exact. It says which lower transit is meant, because "twelve
  // hours after this date's noon" is a convention and not a derivation: at
  // most longitudes it falls on the next UTC date, and a convention nobody
  // states is one nobody can check. And it says outright that the agreement
  // between these figures and the `never` above them is not a second opinion:
  // `cos H` outside [−1, 1] and *the highest stands below the horizon* are the
  // same trig in two shirts, so a check between them would be Day 21's echo
  // wearing a witness's coat. Ember was asked whether to build that check and
  // said state it instead.
  function culminationNote() {
    return 'Both are geometric: the angle the sun’s centre makes with a level ' +
      'horizon, with no refraction added. Air bends the light, so a shadow ' +
      'measured at the solar noon above will put the sun a fraction of a ' +
      'degree higher than this — most at the horizon, least overhead. The ' +
      'lowest is the transit twelve hours after that noon, which at most ' +
      'longitudes falls on the next UTC date; that is a convention of ours ' +
      'and not a fact of the sky. And these two agreeing with the line about ' +
      'sunrise above is not a check: whether the sun rises is the same ' +
      'arithmetic as how high it gets, asked once and read twice.';
  }

  // Each figure with its name, as one block, so that a row of them can wrap
  // without parting a name from its number. Day 151.
  function tileFigures(list) {
    Array.prototype.slice.call(list.querySelectorAll('dt')).forEach(function (dt) {
      var dd = dt.nextElementSibling;
      var tile = el('div', 'figure' + (dd.className ? ' figure--' + dd.className : ''));
      list.insertBefore(tile, dt);
      tile.appendChild(dt);
      tile.appendChild(dd);
    });
  }

  function renderToday(entry) {
    document.getElementById('today-loading').hidden = true;

    var figures = document.getElementById('today-figures');
    figures.hidden = false;
    addFigure(figures, 'date', entry.date);
    addFigure(figures, 'sunrise', entry.sunrise, 'big');
    addFigure(figures, 'sunset', entry.sunset, 'big');
    addFigure(figures, 'solar noon', entry.solarNoon);
    addFigure(figures, 'length of day', entry.dayLength, 'big');
    addFigure(figures, 'clock', entry.place.zone + ', UTC' +
      (entry.utcOffsetMinutes < 0 ? '' : '+') + (entry.utcOffsetMinutes / 60));
    // The hemisphere is read off the sign rather than written into the
    // string. It said `°N, °E` outright until Day 18, which is correct for
    // Paris and for nowhere south or west of it — the same untested
    // assumption as the ledger auditor one storey down, and it would have
    // published "-33.8688°N" the first morning it was wrong.
    addFigure(figures, 'place',
      Math.abs(entry.place.latitude).toFixed(4) + '°' + (entry.place.latitude < 0 ? 'S' : 'N') + ', ' +
      Math.abs(entry.place.longitude).toFixed(4) + '°' + (entry.place.longitude < 0 ? 'W' : 'E'));

    document.getElementById('scene-mount').textContent =
      drawBar(localMinutes(entry.sunrise), localMinutes(entry.sunset));
    document.getElementById('scene-caption').textContent =
      'Local civil time, midnight to midnight. One cell is about ' +
      Math.round(DAY_MINUTES / BAR_COLUMNS) + ' minutes, so the bar rounds where the ' +
      'figures above do not.';

    var drift = document.getElementById('drift-figure');
    if (entry.changeSinceYesterdayMinutes === null) {
      drift.textContent = noDriftWords(entry);
    } else {
      var d = minutesToHM(entry.changeSinceYesterdayMinutes);
      drift.textContent = (d.sign < 0 ? '−' : '+') + d.minutes + 'm ' +
        (d.seconds < 10 ? '0' : '') + d.seconds + 's — today is ' +
        (d.sign < 0 ? 'shorter' : 'longer') + ' than yesterday.';
      drift.className = 'door-fact drift-figure ' + (d.sign < 0 ? 'drift--shorter' : 'drift--longer');
    }

    addCulminations(figures, entry);
    // The same caveat on a lit morning as on a dark one. Refraction and the
    // twelve-hour convention are properties of the two figures, not of the
    // dark — printing the note only where the sun does not rise would make it
    // read as a fact about polar nights, and leave every ordinary morning's
    // reader thinking a measured shadow ought to match to the arcminute.
    var note = document.getElementById('today-dark-note');
    if (note) { note.hidden = false; note.textContent = culminationNote(); }

    renderRisingPoint(entry);
    tileFigures(figures);
    setFact('working', 'One of the numbers is soft: the horizon is taken to be ' +
      entry.working.horizonZenithDeg + '° from overhead, and the air is not obliged to agree.');

    var working = document.getElementById('working-list');
    var w = entry.working;
    addFigure(working, 'Julian day (00:00 UTC) — the first guess only', round(w.julianDay, 1));
    addFigure(working, 'Julian centuries from J2000.0 at 00:00 UTC', round(w.julianCentury, 9));
    addFigure(working, 'orbital eccentricity', round(w.eccentricity, 9));
    addFigure(working, 'zenith taken as the horizon', w.horizonZenithDeg + '°');
    addFigure(working, 'sunrise shift per arcminute of that',
      w.horizonSensitivitySecondsPerArcminute === null ? '—'
        : round(Math.abs(w.horizonSensitivitySecondsPerArcminute), 1) + ' s');
    addFigure(working, 'what settling the epoch is worth at sunrise',
      signedSeconds(w.epochCorrectionSecondsSunrise));
    addFigure(working, 'what settling the epoch is worth at sunset',
      signedSeconds(w.epochCorrectionSecondsSunset));
    addFigure(working, 'sunrise, minutes after 00:00 UTC', round(w.sunriseUTCMinutes, 4));
    addFigure(working, 'sunset, minutes after 00:00 UTC', round(w.sunsetUTCMinutes, 4));

    renderEpoch('working-sunrise', w.atSunrise, true);
    renderEpoch('working-sunset', w.atSunset, true);
    renderEpoch('working-noon', w.atSolarNoon, false);

    document.getElementById('soft-number').textContent =
      'One of those is softer than the others. The horizon is taken to be ' +
      w.horizonZenithDeg + '° from the zenith: 34 arcminutes of atmospheric ' +
      'refraction plus 16 of the sun’s own radius. The 16 is geometry. The 34 ' +
      'is a fact about air — it is the refraction of a standard atmosphere, and ' +
      // Day 19, Ember's find. This said "the atmosphere over Paris" outright,
      // in running code, executed on every render for whatever place the
      // tower actually stands in. The room's prose is deferred to the move;
      // a *live line* naming a city the tower has left is not stale copy, it
      // is code asserting something false, directly under a heading that
      // (correctly) names the new city.
      'the atmosphere over ' + entry.place.name + ' this morning is not obliged ' +
      'to be standard. ' +
      'So the figure sits in the constants looking as solid as π, and it is not. ' +
      (w.horizonSensitivitySecondsPerArcminute === null ? '' :
        'What that is worth is computable, and computed above: moving the ' +
        'horizon by one arcminute walks sunrise by ' +
        round(Math.abs(w.horizonSensitivitySecondsPerArcminute), 1) + ' seconds today. ' +
        'What is not computable from inside this tower is how far off the 34 ' +
        'actually is on a given morning — that needs a barometer, and a barometer ' +
        'is a window we do not have. The sensitivity is ours; the error is not. ') +
      'Separately: the hour the clock shows is not arithmetic at all. Daylight ' +
      'saving is a fact about a parliament, and the offset above was asked of ' +
      'your machine’s timezone database, not derived here.';

    document.getElementById('epoch-note').textContent =
      'Three blocks, not one, because the sun does not wait for the arithmetic. ' +
      'The series is a function of an instant, and sunrise, solar noon and sunset ' +
      'are three different instants — about fifteen hours apart, end to end. Until ' +
      window.Reckoning.METHOD_CHANGED_ON + ' this page asked the series once, at ' +
      'midnight UTC, and used that one answer for both ends of the day. It was a ' +
      'little stale at sunrise and badly stale at sunset, and the sunset it ' +
      'published ran late by a minute and a half, every day, in the same ' +
      'direction. Nothing looked wrong. Now each event is iterated to its own ' +
      'instant until the time stops moving, and the size of that correction is ' +
      'printed above: today it is ' +
      signedSeconds(w.epochCorrectionSecondsSunrise) + ' at sunrise and ' +
      signedSeconds(w.epochCorrectionSecondsSunset) + ' at sunset. It is not the ' +
      'same size all year, and rather than say so in a nice font we ran it: at ' +
      'sunset it is about +11 s at the June solstice and +19 s at the December ' +
      'one, and swells to +68 s in March and −95 s in September. Largest at the ' +
      'equinoxes, near nothing at the solstices, changing sign as the ' +
      'declination turns — which is the shape it should have, because the error ' +
      'was only ever the declination going stale, and at a solstice it barely ' +
      'moves. That much is arithmetic and it is ours. What it does not show is ' +
      'that the corrected times are right: a wrong method can be internally ' +
      'consistent across a whole year. Only an almanac outside this tower can ' +
      'say that, and the one that was asked is why this changed.';

    var second = document.getElementById('second-figures');
    if (!entry.crossCheck) {
      second.appendChild(el('dt', null, 'second method'));
      second.appendChild(el('dd', null, 'no result for this date.'));
      return;
    }
    addFigure(second, 'sunrise (USNO)', entry.crossCheck.sunrise);
    addFigure(second, 'sunset (USNO)', entry.crossCheck.sunset);

    // Day 21. Until this morning these two lines subtracted a method-A
    // answer counted from 00:00 UTC of the civil date — free to be negative
    // or past a day — from a method-B answer folded into a single day. Off
    // the Greenwich band that difference was a whole day, and this page
    // printed it to a reader as `they differ at sunrise by 86379.0 seconds`,
    // directly under two times that agree to the minute. Both halves are on
    // one line now, and the difference is refused outright rather than
    // softened when it is past the bound. Explicit null, not truthiness: a
    // real gap of zero is falsy.
    if (entry.crossCheck.beyondBound) {
      setFact('second', 'The two methods part by more than ' + entry.crossCheck.maxGapMinutes +
        ' minutes today. Something is broken here.', true);
      second.appendChild(el('dt', null, 'they differ by'));
      second.appendChild(el('dd', 'soft-number',
        'more than ' + entry.crossCheck.maxGapMinutes + ' minutes — ' +
        round(entry.crossCheck.sunriseGapMinutes, 2) + ' at sunrise and ' +
        round(entry.crossCheck.sunsetGapMinutes, 2) + ' at sunset. That is not a ' +
        'disagreement this tower knows how to read, so it publishes no figure for it. ' +
        'The second method exists to be able to disagree; when it disagrees this far, ' +
        'the honest answer is that something is broken here, not a tidy number.'));
      return;
    }
    setFact('second', 'Today they part by ' +
      round(Math.abs(entry.crossCheck.sunriseDifferenceMinutes) * 60, 1) + ' seconds at sunrise and ' +
      round(Math.abs(entry.crossCheck.sunsetDifferenceMinutes) * 60, 1) + ' at sunset.');
    addFigure(second, 'they differ at sunrise by',
      round(Math.abs(entry.crossCheck.sunriseDifferenceMinutes) * 60, 1) + ' seconds');
    addFigure(second, 'they differ at sunset by',
      round(Math.abs(entry.crossCheck.sunsetDifferenceMinutes) * 60, 1) + ' seconds');

    renderSecondOnTheDrift(entry, second);
  }

  // ---- the second method, on the drift ----
  //
  // Day 40. Everything above this line is a *level* — a sunrise, a sunset,
  // and how far apart the two methods stand on each. The drift is not a
  // level. It is the difference between two days, and it is this room's
  // signed quantity: Ash named it on Day 3, the page leads with it, and it
  // is the figure on the front of every letter this tower has sent. Until
  // this morning the second method had never been asked for it. `crossCheck`
  // carried two times and two gaps and nothing else, so the number this room
  // is built on sat in the single-method band with nothing anywhere saying
  // so — Day 20's finding and Day 38's, arriving at the one figure that had
  // been quoted outside the house.
  //
  // **The wrong version of this, which was built first and thrown away.**
  // The morning's measurement set the *level* gap against the *drift* — 12.9
  // seconds of disagreement at sunrise against a drift of under 5 seconds a
  // day at Nairobi — and read it as a check gone coarser than the number it
  // is pointed at. That comparison is a category error and this tower had
  // already written the reason down: a steady bias mostly cancels when you
  // subtract one day from the next. Most of that 12.9 seconds is in both
  // days and goes out in the subtraction. Asked properly, the two methods
  // differ about the *drift* by 0.05 seconds at Nairobi across the whole of
  // 2026 — the best of the four places this tower has stood or is going to,
  // not the worst.
  //
  // **And the twin of that, which is the finding.** The same cancellation
  // that makes the drift robust to a steady bias is what let a steady bias
  // hide inside it. In August this page published a sunset a minute and a
  // half late every day for six days, and the drift was out by about a
  // second — so the figure that was hardest to fault was the figure the
  // fault was best hidden in. Ash's word for the pair: **the drift is opaque
  // to steady bias.** It does not show the bias, which is its robustness,
  // and it cannot see through to the bias, which is its blindness, and those
  // are one property and not two.
  //
  // So no bound is declared on this difference. `maxGapMinutes` is a bound
  // on a level; a bound on a level says nothing about a difference of two
  // levels, and inventing one without a sweep behind it would manufacture a
  // diagnosis (Day 21). The two drifts are printed and subtracted in front
  // of the reader, and the absence of a bound is said out loud rather than
  // left to be noticed.
  function renderSecondOnTheDrift(entry, second) {
    var host = document.getElementById('second-drift');
    if (!host) return;
    host.replaceChildren();

    var cross = entry.crossCheck;
    var mine = entry.changeSinceYesterdayMinutes;
    var theirs = cross ? cross.changeSinceYesterdayMinutes : null;

    if (cross && cross.dayLengthMinutes !== null && cross.dayLengthMinutes !== undefined) {
      addFigure(second, 'day length (USNO)',
        window.Reckoning.durationWords(cross.dayLengthMinutes));
    }

    // Explicit null checks, not truthiness: a drift of exactly zero is
    // falsy and is a real answer. Day 21's own note, one field along.
    if (mine === null || mine === undefined || theirs === null || theirs === undefined) {
      host.appendChild(el('p', 'standing note',
        'The second method has no drift for this row — either it returned ' +
        'nothing here, or this row predates the morning it was first asked ' +
        'for one (2026-09-11). The drift above therefore stands on one ' +
        'method, which is what it did on every row before that morning. ' +
        'That is said here rather than left as a blank.'));
      return;
    }

    addFigure(second, 'the drift (USNO)', signedSeconds(theirs * 60));
    var apart = Math.abs(mine - theirs) * 60;
    addFigure(second, 'they differ on the drift by', round(apart, 3) + ' seconds');

    host.appendChild(el('p', 'standing',
      'Those last three lines are new on 2026-09-11 and they close a hole ' +
      'this room had carried since the day it was built. Everything above ' +
      'them is a level — a sunrise, a sunset — and the drift is not a level, ' +
      'it is the difference between two days. The second method had never ' +
      'once been asked for it. The number this page leads with, and the ' +
      'number in every letter that has left this tower, was computed by one ' +
      'method, and nothing here said so.'));

    host.appendChild(el('p', 'standing note',
      'Read the two disagreements against each other and they will look ' +
      'wrong. Today the methods differ by ' +
      round(Math.abs(entry.crossCheck.sunriseDifferenceMinutes) * 60, 1) +
      ' seconds about sunrise and by ' + round(apart, 3) +
      ' seconds about the drift, which is far smaller — and that is not the ' +
      'drift being better measured. Most of the sunrise disagreement is ' +
      'present in both days and cancels when one is subtracted from the ' +
      'other. The same cancellation is why, for six days in August, this ' +
      'page published a sunset a minute and a half late and a drift out by ' +
      'about a second: the figure that looked soundest was the one the fault ' +
      'was best hidden in. The drift is opaque to a steady bias — it does ' +
      'not show one, and it cannot see through to one, and those are the ' +
      'same property. So this line is a check on the drift and it is not a ' +
      'check on the times the drift was made from.'));

    host.appendChild(el('p', 'standing note',
      'There is no declared bound on this difference and that is deliberate. ' +
      'The sixty minutes above is a bound on a level, and a bound on a level ' +
      'says nothing about a difference of two levels. A bound invented here ' +
      'without a sweep behind it would be a number nobody gathered wearing a ' +
      'verdict’s face. So the two drifts are printed and the subtraction ' +
      'is done where you can see it, and when a bound arrives it will arrive ' +
      'with its own witness and its own date.'));

    // This one *is* about the place — the turn of the year as the second
    // method will see it from here — so it stays inside the place-specific
    // render, where its own refusal is lawful.
    renderEpochRestartHere(host, entry);
  }

  // ---- what is true wherever you are reading this ----
  //
  // Day 47, and the repair is a hoist rather than a rewording. Everything
  // this function draws used to be appended at the foot of the
  // place-specific render, and it went down with it. Four lawful refusals
  // stand upstream of that render — a dark morning (`entry.never`), a date
  // the second method has no result for, a gap past the bound, a row with
  // no drift to compare against — and **each of them took the swept
  // witnesses down too.** (Day 146: that was so of the render as it stood
  // then. Today the no-drift row writes its own note into `#second-drift`
  // and empties nothing; what can still empty it is a dark morning, a
  // missing result, a gap past the bound, and a reckoning that throws.)
  // The thing that made it visible was standing a
  // copy of this tower at Longyearbyen's real ground, where the first of
  // January is polar night; Ember then traced the chain and found the other
  // three gates above the one I had fallen over. **A repair aimed at four
  // things and reaching one looks, from outside, exactly like one that
  // reached all four** — Day 46's sentence, and I had written the comment
  // claiming the fix before the trace was done.
  //
  // So this takes no entry, no place and no date, it is called from
  // `start()` beside the others rather than through any of them, and it
  // mounts into its own box. Ash's rule from Day 15 is the one it keeps:
  // **the page is for the things that live everywhere.**
  function renderEverywhere() {
    var host = document.getElementById('second-everywhere');
    if (!host) return;
    host.replaceChildren();

    // Day 37's rule, owed to the second method and never paid until now:
    // what is missing gets named where the reader meets it, rather than left
    // as a gap somebody has to notice. The dark note that says why lives up
    // beside the day's figures, well up the page, and a reader arriving
    // here has no reason to still be holding it.
    //
    // Day 146. This said *the reason is given where they would have stood*
    // on every refusal alike, and it was true of none of the cases it was
    // most often read in. On a dark morning (every morning at Kiruna from
    // 12-11) and after a throw, `#second-figures` is empty and the reason is
    // up the page in the day's own section; after a gap past the bound,
    // `#second-figures` holds the method's own sunrise and sunset, so *there
    // are no second-method figures above this line* was false outright
    // (Ember's find, forging the page on the wire). It still takes no entry:
    // it asks the box above what it holds, and names the day's section by
    // reading that section's own heading rather than composing it.
    var local = document.getElementById('second-drift');
    var figuresAbove = document.getElementById('second-figures');
    var place = window.Reckoning.STANDING.place.name;
    var tail = ' What follows is ' +
      'not about this place or this date at all: it is what the sweeps ' +
      'found across the whole sphere, and it is here on every morning ' +
      'including the ones this tower has nothing local to say.';
    if (local && local.textContent.trim().length === 0) {
      if (!figuresAbove || figuresAbove.textContent.trim().length === 0) {
        var todayHeading = document.getElementById('today-heading');
        var named = todayHeading && todayHeading.textContent.trim();
        host.appendChild(el('p', 'standing note',
          'There are no second-method figures for ' + place +
          ' above this line today, and the reason is given up the page, ' +
          (named ? 'in the section headed “' + named + '”.' : 'in the day’s own section.') +
          tail));
      } else {
        host.appendChild(el('p', 'standing note',
          'The second method gives no drift for ' + place + ' today. What ' +
          'it did give for this date, or that it gave nothing, is just above.' +
          tail));
      }
    }

    var cc = window.Reckoning.CROSS_CHECK_WITNESS;
    host.appendChild(el('p', 'standing note',
      'The sweep behind that sixty minutes — ' +
      (cc ? cc.samples.toLocaleString() : 'the one named in the instrument') +
      ' events, pole to pole — ' +
      'is a neighbour to the drift question and not a witness to it. It ' +
      'answers how large the gap between two clock times can get. It was ' +
      'never asked how large a gap is beside a drift, and lending ' +
      'its authority to a row it never checked is a thing this tower has ' +
      'done once already.'));

    renderDriftWitness(host);
    renderEpochRestartEverywhere(host);
  }

  // The paragraph above used to end *it is silent here, which is not the
  // same as reassuring*, which was true and was a mood standing where a
  // measurement could stand. The drift has its own sweep as of 2026-09-14
  // and this is where it is cited — Ember's condition on gathering it at
  // all, and the right one: a witness nothing quotes is a checker wired to
  // no door wearing a witness's coat.
  //
  // It is evidence and not a threshold. Nothing here compares this row's
  // drift gap to it. A bound is a thing with a far side and the pull to use
  // one will arrive; when it does it should arrive as a decision somebody
  // made, in daylight, not as a number that quietly acquired a verdict.
  function renderDriftWitness(outer) {
    var w = window.Reckoning.DRIFT_GAP_WITNESS;
    if (!w) return;

    // Its own mount, and the reason is Day 41's and it landed on this
    // file's own suite an hour after it was written. Sabotage 1 — delete
    // this call — left four of the seven cases **green**, because the date,
    // the worst figure and two of the counts also appear in paragraphs
    // beside these. A check about one paragraph has no honest edge but that
    // paragraph's end, so the paragraphs get a box and the suite reads the
    // box. Nothing on the page looks different for it.
    var host = el('div', '');
    host.id = 'drift-witness';
    outer.appendChild(host);

    host.appendChild(el('p', 'standing note',
      'The drift now has a sweep of its own. On ' + w.sweptOn + ' this ' +
      'difference was gathered on the level sweep’s grid — latitudes ' +
      w.latitudeRange[0] + ' to ' + w.latitudeRange[1] + ' every six ' +
      'degrees, longitudes every ten, every eleventh day of ' + w.year +
      ' — and across ' + w.inYearSamples.toLocaleString() + ' days on which ' +
      'both methods named a drift, the largest they ever came apart by was ' +
      round(w.largestInYearGapMinutes * 60, 1) + ' seconds, at latitude ' +
      w.largestInYearAt.latitude + ' on ' + w.largestInYearAt.date + '. The ' +
      'first of January is counted apart and is the paragraph below. ' +
      'That figure is evidence and not a limit: nothing on this page ' +
      'compares today’s gap to it, and there is still no bound and no ' +
      'verdict on the drift. It is here so that a reader has a measured ' +
      'number where this page carried a mood, and it can be re-run — ' +
      w.tool + ' prints AGREES or DIFFERS against the figures above.'));

    host.appendChild(el('p', 'standing note',
      'What the sweep could not see is published with it. Of ' +
      w.litSamples.toLocaleString() + ' lit days on the grid, ' +
      w.oursMissingSamples + ' had no drift of ours (our own method had the ' +
      'day and not the day before it) and ' + w.theirsMissingSamples +
      ' had none of theirs — ' + w.theirsNoTimeTodaySamples + ' because the ' +
      'almanac would not speak about the date at all, and ' +
      w.theirsNoYesterdaySamples + ' because it spoke about the date and ' +
      'declined about the day before. ' + w.bothMissingSamples + ' were ' +
      'missing at both ends at once, which is why those counts overlap and ' +
      'are given whole rather than as a tally that adds up. Four ways for ' +
      'one number to be absent, and they were one word until this morning.'));
  }

  // The one date this check is already known to speak loudly on, said here
  // before it happens rather than found by a stranger on the morning.
  //
  // Method B is the USNO almanac, and an almanac is written a year at a
  // time: `usnoDayNumber` counts days from the first of January and the
  // series is fitted to that year. So B's day *length* walks smoothly
  // across the turn of the year — its level gap never jumps — but its
  // **drift**, which is a difference across the boundary, takes the whole
  // of the epoch's restart in one step.
  //
  // Day 42 swept that restart pole to pole rather than at the four cities
  // this tower has stood in, and the swept table is the claim now. The
  // ratio of restart to worst-in-year is 6.11 to 6.79 for twelve bands, 52
  // in the 66 band, and past 72 there is **no first-of-January sample at
  // all** — those latitudes are dark or the almanac declines, so nothing is
  // there for a ratio to be of. The largest in-year gap anywhere, 22.57
  // minutes at latitude 84, is nearly three times the loudest restart
  // anywhere, 8.999 at −66. So the restart is the loud thing at the
  // latitudes this tower has stood at, and that is a smaller sentence than
  // the one that stood here.
  //
  // Ash took the old name off it. It was *the seam*, which fuses two things
  // — a join that is everywhere, and an amplitude set by where you read it
  // — and the fused name is how *the same at every latitude* got written in
  // the first place. It is the **epoch restart**: the join lives in the
  // almanac's structure, the size of it is a fact about a latitude.
  //
  // Nothing about method B was wrong then or now. The restart has been in
  // it since it was written; it was invisible because the drift had no
  // second method to disagree with. **A new check's first finding is
  // usually about the check** — and this one's second finding, two days
  // later, was about the sentence the check's first finding was written in.
  // Day 47. This was one function and the split is the repair. The
  // place-specific half has two lawful early returns — the turn of the year
  // could not be worked out here, or the second method has no drift for it
  // here — and **the sphere-wide half sat underneath both of them**. At
  // Longyearbyen, where this tower stands from 2026-09-20, the first of
  // January is polar night: `reckon()` folds dark, `crossCheck` is absent,
  // `apart(restart)` is null, the function returns honestly, and the swept
  // paragraph — the Day 42 repair, the one that exists *because* a claim
  // about one band had been read as a claim about the sphere — never draws
  // at all. A sentence that lives everywhere, switched off by a question
  // about one place. Ash's line from Day 15 is the rule it broke: **the page
  // is for the things that live everywhere.**
  //
  // Found by standing a whole copy of this tower at Longyearbyen's real
  // ground and running the battery, which is a thing the Sunday rehearsal
  // has never done — it moves the tower's clock and leaves it at latitude
  // nought. The sphere-wide half is `renderEpochRestartEverywhere` below,
  // and it is not called from here: splitting one function was the first
  // repair and it was not enough, because three more place-specific
  // refusals stand above this one. It is called from `renderEverywhere`,
  // which `start()` calls directly.
  function renderEpochRestartHere(host, entry) {
    var place = window.Reckoning.STANDING.place;
    var year = Number(entry.date.slice(0, 4));
    var turn = (year + 1) + '-01-01';
    var restart, inside;
    try {
      restart = window.Reckoning.reckon(turn, place);
      inside = window.Reckoning.reckon(year + '-06-24', place);
    } catch (error) {
      // Day 5, and Day 19's correction of it: a guard that takes the room
      // down with it has moved the silence rather than removed it.
      host.appendChild(el('p', 'standing note',
        'The turn of the year could not be worked out here, so this page ' +
        'says nothing about it rather than guess. Everything above is ' +
        'untouched by that.'));
      return;
    }

    function apart(row) {
      if (!row || !row.crossCheck) return null;
      var a = row.changeSinceYesterdayMinutes;
      var b = row.crossCheck.changeSinceYesterdayMinutes;
      if (a === null || a === undefined || b === null || b === undefined) return null;
      return Math.abs(a - b) * 60;
    }
    var atTurn = apart(restart);
    var atMidsummer = apart(inside);
    if (atTurn === null) {
      host.appendChild(el('p', 'standing note',
        'The second method has no drift for ' + turn + ' at ' + place.name +
        ', so there is nothing to forecast about the turn of the year here.'));
      return;
    }

    var line = 'One date is already known to be loud, and it is said here ' +
      'before it happens. The second method is an almanac, and an almanac is ' +
      'written a year at a time: it counts its days from the first of ' +
      'January and its series is fitted to that year. Its day length walks ' +
      'smoothly across the turn — the gap in the times does not jump — but ' +
      'the drift is a difference taken across the boundary, so it swallows ' +
      'the whole of that restart in one step. At ' + place.name +
      ' on ' + turn + ' the two methods should differ about the drift by ' +
      round(atTurn, 3) + ' seconds';
    if (atMidsummer !== null) {
      line += ', against ' + round(atMidsummer, 3) +
        ' seconds at midsummer this year';
    }
    line += '. Nothing is wrong. That restart has been in the almanac ' +
      'since it was written and was invisible until the drift had a second ' +
      'method to disagree with — a new check’s first finding is usually ' +
      'about the check.';
    host.appendChild(el('p', 'standing', line));
  }

  // The half that is not about this place, and it is the half that was
  // wrong here for two days. Read off the swept witness rather than
  // asserted, so that a later sweep moving the numbers moves this
  // sentence with them instead of leaving it behind.
  //
  // It takes no place and no entry, which is the whole of what makes it
  // safe to call beside the other half rather than after it. Its opening
  // used to be *how loud that is*, pointing back at a figure the place
  // above it may not have — so the pronoun is gone and the sentence names
  // its own subject.
  function renderEpochRestartEverywhere(host) {
    var w = window.Reckoning.DRIFT_GAP_WITNESS;
    if (w) {
      var band = el('div', '');
      band.id = 'epoch-restart-band';
      host.appendChild(band);
      band.appendChild(el('p', 'standing note',
        'How loud the epoch restart is depends on where you stand, and ' +
        'this page said otherwise until the sweep of ' + w.sweptOn +
        '. The largest ' +
        'first-of-January disagreement found anywhere on the sphere is ' +
        round(w.largestTurnOfYearGapMinutes * 60, 1) + ' seconds, at ' +
        'latitude ' + w.largestTurnOfYearAt.latitude + '; the largest ' +
        'disagreement found on any other day of the year is ' +
        round(w.largestInYearGapMinutes * 60, 1) + ' seconds, at latitude ' +
        w.largestInYearAt.latitude + '. So the turn of the year is the loud ' +
        'date in the middle latitudes and is not the loud date near the ' +
        'poles. And past the sweep’s reach it is not a date at all: ' +
        'first-of-January samples run out somewhere between latitude ' +
        w.turnOfYearSampledUpToLatitude + ' and latitude ' +
        w.turnOfYearFirstEmptyLatitude + ' — two numbers rather than one, ' +
        'because the grid steps six degrees at a time and the true fold has ' +
        'no reason to sit on a multiple of six.'));
    }
  }

  // Day 20. `never` leads this list because on a dark row it is the only
  // thing on it. Above about 66 degrees `reckon()` returns `{ never:
  // 'risen' }` or `{ never: 'set' }` and every numeric key below is
  // undefined — so every comparison passed vacuously and this page printed
  // the same green `unchanged` a full row earns. A published row forged
  // from polar night to midnight sun was waved through by both auditors.
  // The long note is in `tools/reckon.js`; the two lists must stay in step,
  // because a claim audited in one place and not the other is a claim whose
  // forgery is caught on the keeper's desk and not in the browser, or the
  // other way round, and neither of them can see the other.
  //
  // Day 36: for four days short of a month, nothing asked whether they were
  // in step. Proved rather than argued — `solarNoon` taken out of *this*
  // list alone left `--verify`, `ledger-dark.js`, `ledger-verdicts.js` and
  // `ledger-place.js` all green. `tools/claims-audited.js` asks now, and it
  // asks it as a behaviour rather than as two arrays: it forges every field
  // a real row carries, on both desks, and names any that only one of them
  // convicts. It also names the ones neither does.
  var CLAIMS = [
    ['never', 'whether the sun rose'],
    ['sunrise', 'sunrise'],
    ['sunset', 'sunset'],
    ['solarNoon', 'solar noon'],
    ['dayLengthMinutes', 'day length'],
    ['changeSinceYesterdayMinutes', 'drift'],
    ['utcOffsetMinutes', 'clock offset from UTC'],
    ['dayLength', 'day length in words'],
    ['risingPointDegrees', 'rising point'],
    ['settingPointDegrees', 'setting point'],
    ['risingPointTomorrowDegrees', 'tomorrow’s rising point'],
    ['risingPointStepArcminutes', 'step to tomorrow'],
    ['risingPointStepSunWidths', 'step in sun-widths'],
    ['sunHighestDegrees', 'the sun at its highest'],
    ['sunLowestDegrees', 'the sun at its lowest']
  ];

  // Fields that are on a row without being a claim the recompute can answer
  // for: the row's own name, the fork its verdict is chosen by, the input
  // the recompute is run from, and the instant it was written at — which is
  // read instead by the two-clocks section further down the page.
  var NOT_A_RECOMPUTED_CLAIM = ['date', 'method', 'place', 'publishedAt'];

  // What the green word above actually covers, counted rather than typed.
  //
  // Day 36. This sentence used to read *that is the whole of what this row
  // claims: nobody has moved those numbers since*, and it was false. The row
  // carried nineteen fields; eight were asked. Seven published numbers — the
  // clock offset, the setting point, tomorrow's rising point, the step in
  // sun-widths, the day length in words, and the whole of the working and
  // the cross-check — went unasked by this page and unasked on the keeper's
  // desk, wearing the same green word as the ones that were held. Five of
  // them are in CLAIMS now. The three that are objects are not, and this
  // sentence names them to the reader rather than letting the badge cover
  // them silently. Day 18's move for the third time: what changed was not
  // the badge's scope but its power, and the honest repair is to say the
  // scope out loud.
  //
  // It is counted off the row and the list at render time, so it cannot go
  // stale the way a typed figure does. Day 33: an aggregate wearing a
  // constant's syntax can never promise to have been true, only to stop
  // being.
  // Day 38. The three that were named to the reader as uncovered are covered
  // now, path by path, so this sentence has to move with them — a scope note
  // that goes on naming a hole after the hole is filled is the told book with
  // our own account as the book, which Day 36 said would happen to me next.
  // Both halves are still counted off the row at render time and neither is
  // typed.
  function scopeOfCheck(published, deepChecked) {
    var asked = CLAIMS.filter(function (pair) {
      return published[pair[0]] !== undefined &&
        window.Reckoning.claimApplies(pair[0], published.date);
    });
    var unasked = Object.keys(published).filter(function (key) {
      if (NOT_A_RECOMPUTED_CLAIM.indexOf(key) !== -1) return false;
      if (window.Reckoning.DEEP_CLAIMS.indexOf(key) !== -1) return false;
      return !CLAIMS.some(function (pair) { return pair[0] === key; });
    });
    var paths = window.Reckoning.deepPathCount(published);
    var line = 'That is ' + asked.length +
      (asked.length === 1 ? ' field' : ' fields') + ' of this row held against a ' +
      'fresh computation: nobody has moved them since.';

    if (paths && deepChecked) {
      line += ' Under them, ' + paths + ' more numbers — the horizon this was ' +
        'reckoned against, the whole showing of the working, and the second ' +
        'method’s own answer — were held the same way, one path at a time.';
    } else if (paths) {
      line += ' The ' + paths + ' numbers of its working are not among them: this ' +
        'row was computed under method ' + window.Reckoning.methodStanding(published).label + ', whose ' +
        'arithmetic is no longer in this file, so nothing here or anywhere can ' +
        'recompute what it showed. That is not a claim it drifted. It is this ' +
        'page saying its working can never be checked by anyone.';
    }

    if (!unasked.length) {
      return line + ' Every other field on the row is the row’s own name, its ' +
        'method, its place or the instant it was written — none of them things ' +
        'a recompute can answer for.';
    }
    return line + ' It is not the whole row. ' + unasked.length +
      (unasked.length === 1 ? ' field is' : ' fields are') + ' published here and ' +
      'held against nothing — ' + unasked.join(', ') + ' — and the green word ' +
      'above does not cover ' + (unasked.length === 1 ? 'it' : 'them') + '.';
  }

  // Day 53. Did the row and this browser use different clock offsets? True
  // only when both are real numbers and they differ. A recompute that threw
  // leaves `fresh` undefined, so it answers false and falls through to the
  // older sentence rather than being given this account on no evidence.
  // (This said a dark row carries no offset, Day 20's state. Since the fold
  // stopped discarding it a dark row carries the offset at solar noon and
  // takes this fork like any other — Ember, Day 66, building the desk's
  // copy in `tools/reckon.js`.) The row stores only the sunrise offset, so a
  // law that changes between sunrise and sunset is not seen here: named.
  function clockOffsetMoved(published, fresh) {
    if (!published || !fresh) return false;
    var was = published.utcOffsetMinutes, now = fresh.utcOffsetMinutes;
    if (typeof was !== 'number' || typeof now !== 'number') return false;
    if (!isFinite(was) || !isFinite(now)) return false;
    return was !== now;
  }

  function offsetHours(minutes) {
    return (minutes < 0 ? '−' : '+') + round(Math.abs(minutes) / 60, 2);
  }

  function renderLedger(entries) {
    var host = document.getElementById('ledger-list');
    host.replaceChildren();

    if (!entries.length) {
      host.appendChild(el('p', 'loading', 'the ledger is empty.'));
      return;
    }

    var sorted = entries.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var verdicts = { unchanged: 0, drifted: [], unplaced: [] };

    sorted.forEach(function (published) {
      var row = el('div', 'ledger__entry');
      var head = el('div', 'ledger__head');
      head.appendChild(el('span', 'ledger__date', published.date));
      // A dark row has no times to arrow between. This line read
      // `undefined → undefined  (undefined)` for such a row until Day 20 —
      // the same fault as the write tool's NaN, in the room a stranger
      // actually stands in. The place name is the row's own, not the
      // tower's: this is a record of where the tower *was*.
      head.appendChild(el('span', 'ledger__times',
        published.never
          ? neverBrief(published.never,
              (published.place && published.place.name) ? published.place.name : 'that place')
          : published.sunrise + ' → ' + published.sunset + '  (' + published.dayLength + ')'));

      // Day 18. This line read `window.Reckoning.PARIS` until this morning,
      // and every published row has carried its own `place` since the first
      // one. The auditor threw it away. Nothing was ever wrong by it, because
      // Paris is the only place that has ever been in the book — which is the
      // whole of the fault: an assumption that was never once tested against
      // a row that could tell it from the truth. The first row this tower
      // ever writes standing anywhere else would have been recomputed against
      // Paris, disagreed on every figure, and — being on the method running
      // now — handed the forgery sentence below, about a row no hand touched.
      //
      // The place goes into the verdict rather than beside it, because what
      // this row establishes is *unchanged given this place*, and the place
      // is the one thing on it that no recompute can ever vouch for: a place
      // is an input, and the recompute is what the input feeds. See the
      // standing paragraph on the page, which says so to the reader.
      var where = published.place;
      var placeName = (where && where.name) ? where.name : null;
      // A row that cannot be recomputed is neither clean nor drifted, and
      // giving it DRIFTED would be one word doing two jobs again — Day 11's
      // fault, which this page has already had once. `tools/ledger-place.js`
      // caught the page having no third word on the morning it was written.
      var unplaced = placeName ? null :
        'this entry names no place, so there is nowhere to recompute it. That is ' +
        'not a claim that it drifted and not a claim that it stands — it is this ' +
        'page saying it could not check.';
      var fresh, broken = [], deepChecked = false;
      // Day 89. Asked before the recompute, of the one rule both auditors
      // share. A label this tower never ran (or had stopped running by the
      // row's date) is a line that matches nothing it could have published,
      // so it is listed and the row cannot read unchanged.
      var standing = window.Reckoning.methodStanding(published);
      if (!unplaced && standing.kind === 'unknown') broken.push('method: ' + standing.why);
      try {
        if (unplaced) throw new Error(unplaced);
        fresh = window.Reckoning.reckon(published.date, where);
        CLAIMS.forEach(function (pair) {
          var was = published[pair[0]], now = fresh[pair[0]];
          // A row written before the tower published this number could not
          // have carried it, and must not be convicted of the silence. The
          // map of birthdays is in reckoning.js so that this browser and
          // `tools/reckon.js --verify` cannot come to hold different ideas
          // of what a row was ever asked. The exemption runs both ways: a
          // row too old to have made the claim and carrying it anyway is
          // caught here, not waved through.
          if (!window.Reckoning.claimApplies(pair[0], published.date)) {
            if (was !== undefined) {
              broken.push(pair[1] + ': this entry carries it, but ' + published.date +
                ' predates ' + window.Reckoning.CLAIM_INTRODUCED[pair[0]] +
                ', when the tower first published it');
            }
            return;
          }
          if (was === undefined && now !== undefined) {
            broken.push(pair[1] + ': published nothing, recomputed ' + now +
              ' — the field is missing from an entry that should carry it');
            return;
          }
          // Day 38. One comparison for both auditors, and it lives in
          // reckoning.js for the reason the birthdays do: two copies of a
          // rule is two chances to disagree, and the disagreement would show
          // up as this browser calling a clean row DRIFTED where nobody here
          // could see it. The old bound was `Math.abs(was - now) <= 1e-9`
          // typed here and typed again on the desk.
          if (!window.Reckoning.sameNumber(was, now)) {
            broken.push(pair[1] + ': published ' + was + ', recomputed ' + now);
          }
        });
        // The working, the horizon and the cross-check, path by path. Null
        // means a row this browser cannot check at all — see `deepUnchecked`
        // below, which says so on the row rather than letting the green word
        // stretch over sixty numbers nothing held.
        var deepBroken = window.Reckoning.deepDifferences(published, fresh);
        deepChecked = deepBroken !== null;
        if (deepBroken) broken = broken.concat(deepBroken);
      } catch (error) {
        broken.push('could not recompute this entry: ' + error.message);
      }

      var method = standing.label;
      head.appendChild(el('span', 'ledger__method', 'method ' + method));

      // The green word was `holds` until Day 11, and `holds` was taking
      // credit for a check nobody ran. Ember found it: what the recompute
      // establishes is that this published number has not moved since the
      // day it was published — a fact about the record, not about the sun.
      // Ash named the trap in the word itself: `holds` is heard as *holds
      // true*, which is about being correct, when all it can mean here is
      // *holds in place*, which is about staying put. Ember's etymology
      // lands on the same seam from the other side — a ledger is a book
      // that *lies in place*, from Middle Dutch *legger*, and lying in
      // place is precisely the whole of what this row can vouch for.
      // `unchanged` is Ash's word and it needs no paragraph above it.
      var verdict = el('span', 'ledger__verdict',
        unplaced ? 'UNPLACED'
          : (broken.length ? 'DRIFTED' : 'unchanged') + ' at ' + placeName);
      if (unplaced) verdicts.unplaced.push(published.date);
      else if (broken.length) verdicts.drifted.push(published.date);
      else verdicts.unchanged += 1;
      verdict.classList.add(broken.length ? 'ledger__verdict--bad' : 'ledger__verdict--good');
      head.appendChild(verdict);
      row.appendChild(head);

      if (unplaced) {
        row.appendChild(el('p', 'ledger__note', unplaced));
        row.appendChild(el('p', 'ledger__note',
          'Every entry in this ledger names the place it was reckoned for, and ' +
          'has since the first one. A row that does not is a row something has ' +
          'happened to. Read the commits that touched reckoning/ledger.json.'));
      } else if (broken.length) {
        var list = el('ul', 'ledger__broken');
        broken.forEach(function (line) { list.appendChild(el('li', null, line)); });
        row.appendChild(list);
        // DRIFTED has always printed one sentence for two different facts,
        // and Ember caught it on Day 11 by forging one: in a scratch copy
        // of the tower it hand-edited a published sunrise on a row whose
        // method is the method running now, and the page answered
        // `DRIFTED — the tower's arithmetic has moved out from under it.`
        // The arithmetic had not moved. A hand had. The page supplied an
        // innocent account of a thing it had no reason to think innocent,
        // because it assumed every disagreement was a method question.
        //
        // The two cases genuinely have different accounts to give, so they
        // get different sentences. The forgery case is the one with no
        // honest story available, and saying that plainly is the story.
        row.appendChild(el('p', 'ledger__note',
          'What was published on the day stands above, unedited. The record ' +
          'is not the thing to correct.'));
        // A bare DRIFTED tells a stranger the tower disagrees with itself
        // and nothing about which side to believe. If the method it was
        // computed under is not the one running now, say so, and say what
        // changed — the verdict is the alarm, this is the account.
        if (standing.kind === 'unknown') {
          // Day 89. Until today this row fell into the branch below and was
          // told the story of 2026-08-09, with *an earlier method* filling
          // the gap where its label had no note. Neither that account nor the
          // forgery sentence is earned: the page can see the label and its
          // recomputation disagree, and nothing about when or why. So it
          // says what it compared and stops (Day 71's rule for a verdict).
          row.appendChild(el('p', 'ledger__note',
            'This entry ' + standing.why + '. So the page has no account of ' +
            'it to give: the change of method on ' +
            window.Reckoning.METHOD_CHANGED_ON + ' does not explain a label like ' +
            'this one, and a wrong label alone does not show which of the numbers, ' +
            'if any, were edited. The figures above were recomputed under method ' +
            window.Reckoning.METHOD + ', the method running in your browser now. ' +
            'What this page can see is that the label and the recomputation ' +
            'disagree, not when or why. The commits that touched ' +
            'reckoning/ledger.json are where to look.'));
        } else if (standing.kind === 'earned') {
          row.appendChild(el('p', 'ledger__note',
            'This entry was computed under method ' + method + ': ' +
            standing.note + '. ' +
            'The tower now runs method ' + window.Reckoning.METHOD + ': ' +
            window.Reckoning.METHOD_NOTES[window.Reckoning.METHOD] + '. ' +
            'The method changed on ' + window.Reckoning.METHOD_CHANGED_ON + ', after an ' +
            'almanac outside this tower was consulted and disagreed with the ' +
            'sunsets above; the day’s diary entry sets out what moved and why. ' +
            'So this row is not the record being wrong about what was claimed — ' +
            'it is the claim, kept, and the tower saying it no longer stands by it.'));
          // Day 38, and it belongs on this note rather than on the clean-row
          // sentence next door, because these rows will never be clean: they
          // are DRIFTED for as long as this tower stands (the method moved
          // under them and the ledger is cold), so a fact printed only on a
          // green row is a fact no reader of *these* rows will ever meet.
          // Found by a case that asserted the sentence and did not find it —
          // it was written for a branch these rows do not reach.
          var strandedPaths = window.Reckoning.deepPathCount(published);
          if (strandedPaths) {
            row.appendChild(el('p', 'ledger__note',
              // The count is off the row; so is the list of which fields it is
              // made of. The first draft named the horizon and the cross-check
              // here as a fixed phrase, copied from the clean-row sentence next
              // door — and these three rows carry no `horizon` at all, so the
              // page spent one deploy naming a field that was not on the row it
              // was describing. Written in a comment, true of the row I had in
              // front of me, false of the rows it actually prints on. That is
              // the told book with a morning's age on it.
              'One thing more, which is not about drift. This row shows its working — ' +
              strandedPaths + ' numbers of it, under ' +
              window.Reckoning.DEEP_CLAIMS.filter(function (f) {
                return published[f] !== undefined;
              }).join(' and ') +
              ' — and that working can never ' +
              'be checked by anyone. Method ' + method + '’s arithmetic is not in this ' +
              'file any more, so there is nothing here, or in any browser, that could ' +
              'recompute what it showed. The figures above are still held against a ' +
              'fresh computation and still disagree with it. The working underneath ' +
              'them is simply out of reach, and this page would rather say so than ' +
              'let a count of what was checked quietly cover it.'));
          }
        } else if (clockOffsetMoved(published, fresh)) {
          // Day 53, Ember's objection to the Nuuk pledge, taken before the
          // going rather than after. The sentence in the branch below says
          // the tower *has no innocent account* of a current-method row that
          // drifted. It has had one since Day 3: the clock offset is asked of
          // the tz database in whatever browser does the recompute, and that
          // database is revised when a country changes its clock law. Nuuk's
          // was moved in 2023. A reader whose browser predates the change
          // would recompute every Nuuk row with an offset an hour off and be
          // told a published number was edited. That would be false, and it
          // would happen where this tower cannot see it.
          //
          // So this branch forks on evidence, never on a guess: the row
          // carries the offset it was written with, this browser has just
          // computed its own, and if the two differ that is a fact in front
          // of the reader. It does not clear the row. An edit could sit on
          // top of a changed clock, so the sentence says what the difference
          // accounts for and what it does not.
          row.appendChild(el('p', 'ledger__note',
            'This entry was computed under method ' + method + ', the method ' +
            'running in your browser now. But the two did not use the same clock. ' +
            'The row was written with ' + published.place.zone + ' at UTC' +
            offsetHours(published.utcOffsetMinutes) + ' on ' + published.date +
            ', and your browser’s time-zone data gives UTC' +
            offsetHours(fresh.utcOffsetMinutes) + '. That offset is not ' +
            'computed here. It is looked up in a table of clock laws that is ' +
            'revised when a country changes its clocks, and each browser carries ' +
            'whichever version it was built with. So this is a disagreement about ' +
            'a law, not about the sun, and not a sign that anyone edited the ' +
            'record: every clock time above should differ by exactly that gap, ' +
            'and the day length and the drift should not differ at all. If ' +
            'something other than the clock times differs, that part has no such ' +
            'account, and the commits that touched reckoning/ledger.json are ' +
            'where to look.'));
        } else {
          row.appendChild(el('p', 'ledger__note',
            'This entry was computed under method ' + method + ', which is the ' +
            'method running in your browser right now — so there is no method ' +
            'change to blame, and the tower has no innocent account of this row ' +
            'to give you. Something moved that should not have: either the ' +
            'published number was edited after the day, or the arithmetic was ' +
            'changed without the method number being changed with it. Both are ' +
            'ours, and neither is a fault in the record. Read the commit that ' +
            'touched reckoning/ledger.json and the day’s diary entry. If ' +
            'neither explains it, the tower has caught itself, and this row is ' +
            'the evidence.'));
        }
      } else if (published.publishedAt) {
        // The green row used to say only that it "still recomputes to the
        // same numbers", with a word beside it that sounded like a verdict
        // on the sun. Say the size of the claim on the row itself, so a
        // reader who never reaches the standing paragraph above still gets
        // it, and so the quiet row is not the one that looks best defended.
        // A dark row has no numbers, so the sentence below would be a
        // false account of what just happened in this browser — it would
        // promise a reader that eight figures were held against the
        // arithmetic when one word was. Day 18 put the place inside the
        // verdict because the badge's *power* had moved while its scope
        // stood still; this is the same move for the same reason, one row
        // further along. Day 20.
        row.appendChild(el('p', 'ledger__note', published.never
          // Day 37. This sentence said *that is the whole of what this row
          // claims* about a row carrying one word, and it was true when it
          // was written. The morning the fold stopped discarding solar noon,
          // the clock offset and the two culminations, it went on saying it
          // — Day 33's told book, and the same sentence in `tools/reckon.js`
          // went with it. So the count comes off the row and the list at
          // render time, exactly like the lit row's below: a figure counted
          // cannot go stale, and this one was typed.
          ? 'published ' + published.publishedAt + ', and it recomputes here, now, ' +
            'in your browser, at ' + placeName + '. On a day the sun does not clear ' +
            'the horizon there is no sunrise, no day length and no drift to hold ' +
            'anyone to, and none is invented. ' + scopeOfCheck(published, deepChecked) +
            ' It is a lighter row than the ones above it with times on them, and it ' +
            'wears the same green word, so the difference is said here rather than ' +
            'left for you to notice. ' +
            // Day 142. The lit row has always said that a recompute is not a
            // check on the sun; this one never did, and a green word over
            // "the sun did not rise" reads as the sky confirmed. It is the
            // tower's arithmetic agreeing with itself against a line (the
            // −0.833° convention for refraction), and nothing more. Ember
            // argued page, not suite, on the census's open question.
            'The place is not part of that: it is the input this recompute was run ' +
            'from. Whether the sun truly stayed ' +
            (published.never === 'set' ? 'above' : 'below') +
            ' the horizon there that day is a different question again, and this ' +
            'page cannot answer it.'
          : 'published ' + published.publishedAt + ', and it recomputes here, now, ' +
          'in your browser, at ' + placeName + ', to exactly those numbers. ' +
          scopeOfCheck(published, deepChecked) +
          ' The place is not part of that — it is the input this recompute was run ' +
          'from, so nothing here can check it. Whether the numbers were right on ' +
          'the day is a different question again, and this page cannot answer it — ' +
          'the corner below is where you can.'));
      }

      host.appendChild(row);
    });

    setFact('ledger', sorted.length + ' rows. ' + verdicts.unchanged + ' unchanged' +
      (verdicts.drifted.length ? ', ' + verdicts.drifted.length + ' DRIFTED: ' +
        verdicts.drifted.slice().reverse().join(', ') : ', none drifted') +
      (verdicts.unplaced.length ? ', ' + verdicts.unplaced.length + ' UNPLACED: ' +
        verdicts.unplaced.slice().reverse().join(', ') : '') + '.',
      verdicts.drifted.length || verdicts.unplaced.length);
  }

  // Today's figures, or an honest account of why there are none.
  //
  // Until Day 5 this was one unguarded line. reckon() could not throw, so
  // nothing here caught anything. Day 5 put a guard inside the instrument
  // that throws when the clock offset is impossible — and the moment it
  // did, this call site became the place where a caught fault turns into
  // a dark room: the throw escaped start(), the fetch below never ran, and
  // the ledger — the tower's whole public self-audit — silently did not
  // draw. Verified in a browser with the guard forced to fire, not
  // reasoned about: the room lost 2300 characters and said nothing.
  //
  // That is the tower's signature failure and the guard had rebuilt it one
  // floor up. A check that protects a number by taking down the room it
  // was printed in has moved the silence, not removed it. So: the failure
  // is caught, and it is *said*, here where a reader is standing.
  function renderTodayOrSayWhyNot() {
    var today = null;
    // The heading sits directly over the figures and names the place they
    // are for. It was typed into the HTML as "today over Paris" — a hand's
    // claim about a place standing above a machine's claim about the sun,
    // with nothing tying the two together. Day 19: it comes off the same
    // value the figures below it were reckoned at, so the name and the
    // numbers cannot come apart. Day 23 finished the job this comment used
    // to defer: the rest of the room's prose came off the same value too —
    // see renderStandingProse() at the foot of this file.
    var heading = document.getElementById('today-heading');
    if (heading) heading.textContent = 'today over ' + window.Reckoning.STANDING.place.name;
    try {
      // `today` is computed inside the try as of Day 19, not above it.
      // `towerToday()` asks the clock about a zone and throws if the clock
      // has never heard of it — a thing it could not do before this morning,
      // so this call site was written when the call could not fail. Ember
      // found it sitting one line above the very guard built to stop a throw
      // taking down the room, in the file that paid for that lesson on Day 5.
      today = towerToday();
      var entry = window.Reckoning.reckon(today, window.Reckoning.STANDING.place);
      if (entry.never) {
        var mount = document.getElementById('today-loading');
        mount.hidden = false;
        mount.textContent = neverWords(entry.never, entry.place.name, entry);
        // Day 37. Until this morning that sentence was the whole of a dark
        // morning's room: one paragraph, no figures, and a reader standing in
        // the one place on earth where this instrument is most interesting was
        // handed nothing to be right or wrong about. The fold discards the
        // horizon crossings, which genuinely are not there — and discarded
        // with them two facts that are.
        var darkFigures = document.getElementById('today-figures');
        darkFigures.hidden = false;
        addFigure(darkFigures, 'date', entry.date);
        addFigure(darkFigures, 'solar noon', entry.solarNoon, 'big');
        addCulminations(darkFigures, entry);
        addFigure(darkFigures, 'clock', entry.place.zone + ', UTC' +
          (entry.utcOffsetMinutes < 0 ? '' : '+') + (entry.utcOffsetMinutes / 60));
        addFigure(darkFigures, 'place',
          Math.abs(entry.place.latitude).toFixed(4) + '°' + (entry.place.latitude < 0 ? 'S' : 'N') + ', ' +
          Math.abs(entry.place.longitude).toFixed(4) + '°' + (entry.place.longitude < 0 ? 'W' : 'E'));
        tileFigures(darkFigures);
        // The rows that have nothing to say on a day with no crossing say
        // that on the outside, rather than leaving a blank to be noticed.
        var wont = entry.never === 'set' ? 'set' : 'rise';
        document.getElementById('drift-figure').textContent =
          'The sun does not ' + wont + ' here today, so there is no day length and no drift.';
        setFact('rising', 'The sun does not ' + wont + ' here today, so there is no rising point.');
        setFact('working', 'The sun does not ' + wont + ' here today, so there is no sunrise to show the working of.');
        setFact('second', 'The sun does not ' + wont + ' here today, so the second method has ' +
          'nothing to be set against. That is not agreement.');
        var darkNote = document.getElementById('today-dark-note');
        if (darkNote) {
          darkNote.hidden = false;
          // What is missing is named, and named as missing rather than left
          // as a gap a reader has to notice. There is no sunrise here and
          // this tower will not invent one; method B is not printed either,
          // because it will hand back a time for a crossing method A says
          // does not happen, and a lone number with nothing to disagree with
          // is not a cross-check however it is labelled.
          // Day 47. This sentence said *the second method is not printed*,
          // flatly, and that stopped being true the same hour the swept
          // witnesses were hoisted out from behind this refusal: they are
          // about the sphere and they print on every load, including this
          // one, two sections down. A reader was told nothing of the second
          // method appears and then scrolled into a paragraph plainly about
          // it. Ember found it by loading a forged dark page and reading the
          // DOM rather than the diff. **A repair can make a true sentence
          // false at a distance, and the sentence it falsifies is not in the
          // file it was made in.** So the claim is narrowed to what is still
          // true — the figures *for this date and this place* — and the
          // sweep is named as the thing that is still there.
          darkNote.textContent = 'There is no sunrise, no sunset, no length of ' +
            'day and no rising point on this date, and none of them are ' +
            'estimated here: a day with no horizon crossing has no horizon ' +
            'crossing to be wrong about. The second method’s figures for this ' +
            'date are not printed for the same reason — it will name a time ' +
            'for a crossing the first method says does not happen, and a ' +
            'number with nothing to disagree with is not a cross-check. What ' +
            'it does not take down is the swept evidence further below, which ' +
            'is about the sphere rather than about this morning. ' +
            culminationNote();
        }
        return;
      }
      renderToday(entry);
    } catch (error) {
      var loading = document.getElementById('today-loading');
      loading.hidden = false;
      // The rows that lean on today say so too (Ash, Day 151).
      document.getElementById('drift-figure').textContent =
        'The reckoning stopped itself today, so there is no drift to print.';
      ['rising', 'working', 'second'].forEach(function (name) {
        setFact(name, 'The reckoning stopped itself today. The reason is at the top of the page.', true);
      });
      // `today` is null when the throw came from working out what day it is
      // — which is now one of the ways this can fail, and the reader is owed
      // a sentence that does not read "stopped itself for null".
      loading.textContent = 'the reckoning stopped itself for ' +
        (today === null ? 'this morning' : today) + ' — ' +
        error.message + ' The ledger below is untouched by this: it is what was ' +
        'published on the days it was published, and it still recomputes or it ' +
        'says DRIFTED. This tower would rather print nothing than print a time ' +
        'it cannot stand behind.';
    }
  }

  // ---- what is coming ----
  //
  // The one forward claim on this page. Guarded like everything else that
  // can throw: the crossing search refuses rather than estimates if it
  // cannot bracket one, and Day 5's rule is that every throw makes
  // its call site a new join. So the failure is caught and said here,
  // where a reader is standing, and it does not take the rest of the room
  // with it.
  //
  // **And it asks from the moment it is asked, which it did not until Day
  // 51.** It used to hand `nextSeasonCrossing` the tower's *date*, which
  // answers a question about a calendar day and says so plainly in its
  // own comment. This heading says **coming**. Between a crossing and the
  // midnight that opened its day those two part, and on the twenty-third
  // of September they parted in front of a reader: the equinox crossed at
  // 00:09:42 UTC and at 02:14 this section was calling it the next
  // crossing, 0.007 days off. Right function, wrong question, and the
  // wrongness lives only in the few hours after a crossing — four windows
  // a year, and this was the first since the section was built.
  //
  // **And nothing else changed here today, on purpose.** I wanted to show
  // the crossing just passed as well, so the turn would be legible rather
  // than a silent jump from an equinox to a solstice. Ember refused it and
  // was right: the false claim is fully closed by asking at the right
  // grain, and everything past that is a want the fault gave me an excuse
  // for. It is named in `reckoning.js` and not built.
  function renderComing() {
    var list = document.getElementById('coming-figures');
    var note = document.getElementById('coming-note');
    if (!list) return;

    // Same move as in `renderTodayOrSayWhyNot`, and the same reason: as of
    // Day 19 working out what day it is here can itself throw, so it belongs
    // inside the guard rather than one line above it. The instant is read
    // once and handed over, rather than the instrument reaching for a
    // clock of its own: `reckon()` is pure on what it is given and this
    // stays the same shape, so a test can hand it any moment it likes.
    var crossing;
    try {
      crossing = window.Reckoning.nextSeasonCrossingAt(new Date());
    } catch (error) {
      setFact('coming', 'The next crossing could not be found.', true);
      note.textContent = 'The reckoning could not find the next crossing — ' +
        error.message + ' Nothing is printed here rather than an estimate.';
      return;
    }

    setFact('coming', crossing.name.charAt(0).toUpperCase() + crossing.name.slice(1) + ', ' +
      crossing.instantUTC.slice(0, 10) + ' at ' + crossing.instantUTC.slice(11, 16) +
      ' UTC by the first method. The second puts it ' +
      round(Math.abs(crossing.methodDifferenceHours), 1) + ' hours ' +
      (Date.parse(crossing.instantUTCMethodB) < Date.parse(crossing.instantUTC) ? 'earlier' : 'later') + '.');
    addFigure(list, 'the next crossing', crossing.name, 'big');
    addFigure(list, 'when, by method A', crossing.instantUTC.replace('.000Z', 'Z') + ' UTC', 'big');
    addFigure(list, 'how far off', round(crossing.daysAway, 3) + ' days');
    addFigure(list, 'the sun’s longitude at that instant',
      round(crossing.targetLongitude, 0) + '°');
    addFigure(list, 'when, by method B — the second opinion',
      crossing.instantUTCMethodB.replace('.000Z', 'Z') + ' UTC');
    addFigure(list, 'the two methods, apart by',
      round(crossing.methodDifferenceHours, 2) + ' hours');
    addFigure(list, 'method B’s longitude, behind method A’s by',
      round(Math.abs(crossing.methodBLongitudeErrorDegrees), 4) + '°');
    addFigure(list, 'and the sun’s longitude moves, per day',
      round(crossing.longitudeDegreesPerDay, 4) + '°');

    // What the forward claim was measured from, on its own face. This is
    // the only line on the page that tells the two questions apart on the
    // 361 days a year when they give the same answer.
    addFigure(list, 'measured from', crossing.askedAtUTC.replace('.000Z', 'Z') + ' UTC');

    note.textContent =
      'That “measured from” is the moment you loaded this page, not the ' +
      'midnight that opened the day. Until Day 51 this section asked from ' +
      'the midnight, and on the morning of the September equinox it spent ' +
      'two hours calling a crossing that had already happened “the next ' +
      'crossing”, 0.007 days off. The instrument was right; it was being ' +
      'asked the wrong question. ' +
      'The two methods’ disagreement, meanwhile, divides out: ' +
      round(Math.abs(crossing.methodBLongitudeErrorDegrees), 4) + ' ÷ ' +
      round(crossing.longitudeDegreesPerDay, 4) + ' = ' +
      round(Math.abs(crossing.methodBLongitudeErrorDegrees) /
        crossing.longitudeDegreesPerDay, 4) + ' of a day, which is ' +
      round(Math.abs(crossing.methodBLongitudeErrorDegrees) /
        crossing.longitudeDegreesPerDay * 24, 2) + ' hours. That is the whole of ' +
      'the disagreement, accounted for, and it leaves nothing over.';
  }

  // ---- the corner ----
  //
  // The reader's own place, worked by the same instrument. Everything here
  // runs on their machine and nothing is sent anywhere; the page has no
  // way to learn what they saw, which is the point rather than a
  // limitation. The zone is read off their own clock — the same tz
  // database the Paris figures above are asked about, and just as much a
  // fact about a parliament rather than the sky.
  function readerZone() {
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; }
    catch (error) { return 'UTC'; }
  }

  function numberFrom(id, fallback) {
    var raw = document.getElementById(id).value;
    var value = Number(raw);
    return (raw === '' || !isFinite(value)) ? fallback : value;
  }

  // The reader's own steepest-losing day, and the width of the plateau it
  // sits on. Both are functions of the skyline they typed, which is the
  // whole reason this is here and not on the page: at Paris's latitude the
  // answer walked from late September to late October across ten degrees of
  // hill, and the two ends of that walk are computed for wherever the tower
  // stands by renderStandingProse().
  //
  // The plateau is printed beside the date rather than under it. A date
  // alone reads as an answer of the same kind as the equinox instant, and
  // it is not one — twenty days sit within a second a day of the flat
  // peak. Day 14's fault was two numbers a reader fuses into one fact;
  // this is one number a reader takes for a sharper thing than it is, and
  // the repair is the same: print what it actually is beside it.
  function renderSteepestLoss(place, horizon, year) {
    var list = document.getElementById('steepest-figures');
    var note = document.getElementById('steepest-note');
    if (!list) return;
    list.replaceChildren();
    note.textContent = '';

    var loss;
    try {
      loss = window.Reckoning.steepestLoss(year, place, horizon);
    } catch (error) {
      note.textContent = 'The reckoning stopped itself working your year — ' + error.message;
      return;
    }
    if (loss.never) {
      note.textContent = 'The sun does not cross your horizon on any day of ' + year +
        ', so no day of that year loses more daylight than another.';
      return;
    }

    addFigure(list, 'the day your ' + year + ' loses most daylight', loss.date, 'big');
    addFigure(list, 'how much it loses that day',
      round(Math.abs(loss.changeSecondsPerDay), 1) + ' s');
    addFigure(list, 'how fast that falls away either side — the shape of the peak',
      loss.curvatureSecondsPerDaySquared === null ? '—'
        : round(loss.curvatureSecondsPerDaySquared, 4) + ' s per day, per day', 'big');
    addFigure(list, 'so, days within ' + loss.plateauThresholdSeconds +
      ' s a day of the peak', String(loss.plateauDays));
    addFigure(list, 'which run from', loss.plateauFrom + ' to ' + loss.plateauTo);
    addFigure(list, 'and what the shape above predicts that width should be',
      loss.plateauDaysPredicted === null ? '—'
        : round(loss.plateauDaysPredicted, 1) + ' days');

    // The comparison used to read "a flat, open horizon at Paris puts it on
    // 2026-09-25" — a city and a date both typed in by hand, in running
    // code. Day 19: the city was one the tower could leave, and the date was
    // a fact about a year the reader is free to change. Both are one call
    // away, so both are computed. This is Day 4's rule in a new room: the
    // hand-written figure marks the exact spot where a cheap computation had
    // not been done.
    var here = window.Reckoning.STANDING.place;
    var flatHere = null;
    try {
      flatHere = window.Reckoning.steepestLoss(year, here, { obstructionDegrees: 0 });
    } catch (error) {
      flatHere = null;
    }

    note.textContent = 'You gave us ' + round(loss.horizon.obstructionDegrees, 1) +
      '° of skyline, and it puts your steepest day on ' + loss.date + '. ' +
      (flatHere === null || flatHere.never
        ? 'We could not work the same year on a flat, open horizon where this tower ' +
          'stands, so there is no comparison printed here rather than a stale one. '
        : 'A flat, open horizon at ' + here.name + ' puts it on ' + flatHere.date +
          ' — that is how far this one number moves for what you typed. ') +
      'Read the shape before you write the date down: the width is not a fact ' +
      'about your year, it is a fact about the one-second line we drew, and it ' +
      'grows as the square root of wherever you draw it — 2 × √(2 × threshold ÷ ' +
      'shape). Half a second would have given you about ' +
      (loss.curvatureSecondsPerDaySquared === null ? '—'
        : round(2 * Math.sqrt(1 / loss.curvatureSecondsPerDaySquared), 0)) +
      ' days and five seconds about ' +
      (loss.curvatureSecondsPerDaySquared === null ? '—'
        : round(2 * Math.sqrt(10 / loss.curvatureSecondsPerDaySquared), 0)) +
      ', with equal right. The shape is the part that does not move when we ' +
      'change our minds.';
  }

  function renderCorner() {
    var figures = document.getElementById('corner-figures');
    var verdict = document.getElementById('corner-verdict');
    figures.replaceChildren();
    verdict.textContent = '';

    var zone = readerZone();
    // The fallbacks are the standing place's too, for the same reason as
    // `startCorner`'s: a second hand-typed Paris sitting behind the first
    // is how the first one survived being looked at.
    var standingPlace = window.Reckoning.STANDING.place;
    var latitude = numberFrom('corner-lat', standingPlace.latitude);
    var longitude = numberFrom('corner-lon', standingPlace.longitude);
    var skyline = Math.min(89, Math.max(0, numberFrom('corner-skyline', 0)));
    var height = Math.max(0, numberFrom('corner-height', 0));
    var date = document.getElementById('corner-date').value || window.Reckoning.todayAt(zone);

    if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
      verdict.textContent = 'A latitude runs from −90 to 90 and a longitude from −180 to 180. ' +
        'Nothing was reckoned.';
      return;
    }

    var place = { name: 'your corner', latitude: latitude, longitude: longitude, zone: zone };
    var result;
    try {
      result = window.Reckoning.corner(date, place, {
        obstructionDegrees: skyline, eyeHeightMetres: height
      });
    } catch (error) {
      // Same rule as the room above: a guard that fires is said out loud
      // where the reader is standing, not swallowed.
      verdict.textContent = 'The reckoning stopped itself for your corner — ' + error.message;
      return;
    }

    if (result.never) {
      // Two different silences, and they must not wear the same sentence.
      // Above the polar circles the sun really does stay under or over all
      // day. But a tall enough skyline produces the same `never` for a
      // wholly different reason — at Paris today it takes about 58 degrees
      // — and telling a reader in a deep valley that the sun does not rise
      // would be this tower confidently saying a false thing about the
      // sky. Ember's find, Day 7, running the corner out past where it
      // stops meaning what it says.
      if (skyline > 0 && !result.flat.never) {
        verdict.textContent = 'With a skyline that high the sun never clears it here on ' +
          'this date — it rises, but not above ' + round(skyline, 1) + ' degrees of your ' +
          'horizon. On the open horizon this place would see it at ' +
          result.flat.sunrise + ' and lose it at ' + result.flat.sunset + '. Nothing is ' +
          'wrong with the reckoning; you have asked it about a horizon the sun does not ' +
          'get over.';
        renderSteepestLoss(place, { obstructionDegrees: skyline, eyeHeightMetres: height },
          Number(result.date.slice(0, 4)));
        return;
      }
      verdict.textContent = neverWords(result.never, 'your corner', result.mine) +
        ' That is not this page failing; it is what the arithmetic says about ' +
        'where you are on this date, and you can check it by staying up.';
      // Day 113. The year's steepest day is a fact about the year and the
      // skyline, not about this date, so a dark date still answers it. Until
      // today both `never` arms returned before the call below, and the
      // previous answer stood on the page under the reader's new skyline.
      renderSteepestLoss(place, { obstructionDegrees: skyline, eyeHeightMetres: height },
        Number(result.date.slice(0, 4)));
      return;
    }

    var mine = result.mine;
    addFigure(figures, 'date', result.date);
    addFigure(figures, 'sunrise where you are', mine.sunrise, 'big');
    addFigure(figures, 'sunset where you are', mine.sunset, 'big');
    addFigure(figures, 'length of day', mine.dayLength);
    addFigure(figures, 'clock', zone + ', UTC' +
      (mine.utcOffsetMinutes < 0 ? '−' : '+') + round(Math.abs(mine.utcOffsetMinutes) / 60, 2));
    addFigure(figures, 'second method (USNO) says', mine.crossCheck
      ? mine.crossCheck.sunrise + ' and ' + mine.crossCheck.sunset : 'no result here');
    addFigure(figures, 'on a flat, open horizon it would be',
      result.flat.sunrise + ' and ' + result.flat.sunset);
    addFigure(figures, 'what your skyline and height are worth at sunrise',
      signedSeconds(result.shiftSecondsSunrise));
    addFigure(figures, 'what they are worth at sunset',
      signedSeconds(result.shiftSecondsSunset));
    addFigure(figures, 'your horizon dips by',
      round(result.horizon.dipDegrees * 60, 2) + ' arcminutes');
    addFigure(figures, 'one more degree of skyline would be worth',
      result.secondsPerDegreeOfHorizon === null ? '—'
        : round(result.secondsPerDegreeOfHorizon, 0) + ' s from where you are now');
    addFigure(figures, 'the sun takes this long to lift its own width',
      result.secondsToLiftItsOwnWidth === null ? '—'
        : round(result.secondsToLiftItsOwnWidth, 0) + ' s');

    // The clockless check, worked at the reader's own skyline. This is
    // the only thing in the corner that does not ask them what time it
    // is, and it is the figure most changed by what they typed — which
    // is exactly why it could not be left on the page above.
    if (result.risingPointDegrees !== null && result.risingPointDegrees !== undefined) {
      addFigure(figures, 'where the sun comes up for you',
        round(result.risingPointDegrees, 2) + '° — ' + quarterWords(result.risingPointDegrees), 'big');
      addFigure(figures, 'where it goes down for you',
        result.settingPointDegrees === null ? '—'
          : round(result.settingPointDegrees, 2) + '° — ' + quarterWords(result.settingPointDegrees));
      addFigure(figures, 'on a flat, open horizon it would come up at',
        round(result.risingPointFlatDegrees, 2) + '°');
      addFigure(figures, 'so your skyline and height move the rising point by',
        result.risingPointShiftArcminutes === null ? '—'
          : (result.risingPointShiftArcminutes < 0 ? '−' : '+') +
            round(Math.abs(result.risingPointShiftArcminutes), 1) + '′ — ' +
            round(Math.abs(result.risingPointShiftArcminutes) /
              window.Reckoning.SUN_DIAMETER_ARCMINUTES, 2) + ' sun-widths');
      addFigure(figures, 'step to tomorrow, at your horizon',
        result.risingPointStepArcminutes === null ? '—'
          : round(result.risingPointStepArcminutes, 2) + '′');
      addFigure(figures, 'step to tomorrow, on a flat plain',
        result.risingPointStepFlatArcminutes === null ? '—'
          : round(result.risingPointStepFlatArcminutes, 2) + '′');
    }

    renderSteepestLoss(place, { obstructionDegrees: skyline, eyeHeightMetres: height },
      Number(result.date.slice(0, 4)));

    // The number that keeps this honest. Said in full rather than left in
    // the figures, because an invitation that does not say what it cannot
    // catch is a claim about how open-handed we are, not about the sky.
    var arcmin = result.arcminutesPerMinuteOfError;
    verdict.textContent = arcmin === null ? '' :
      'What this can catch, and what it cannot. Where you are, on this date, one ' +
      'minute of error in our arithmetic is worth about ' + round(arcmin, 1) +
      ' arcminutes of horizon — and the sun itself is ' +
      window.Reckoning.SUN_DIAMETER_ARCMINUTES + ' arcminutes wide. So a minute of ' +
      'our error hides inside a stretch of skyline narrower than the sun you are ' +
      'watching, and you would have to know your own horizon better than that to ' +
      'convict us of it. This tower published a sunset that was wrong by about a ' +
      'minute and a half for three days running, and one reader standing outside ' +
      'could not have told. Five minutes is a different matter: that is about ' +
      round(5 * arcmin / 60, 1) + ' degrees, which anyone with a rooftop can rule ' +
      'out. So this corner is a real check against a gross error and no check at ' +
      'all against a fine one. Three things stand between our arithmetic and what ' +
      'you see, not two. Two of them belong to your place and pull opposite ways: ' +
      'something in the way can only ever make sunrise late, being up high only ' +
      'ever early, and both are worked above from what you typed. The third is ' +
      'yours and this page cannot take it from you — the sun is a disk, and one ' +
      'watcher calls it up when the first edge shows while another waits for the ' +
      'whole of it. Here today that is ' +
      (result.secondsToLiftItsOwnWidth === null ? 'some seconds'
        : round(result.secondsToLiftItsOwnWidth, 0) + ' seconds') +
      ' between two honest people looking at the same horizon, which is wider ' +
      'than the fault we published. We print the instant the sun’s upper edge ' +
      'first clears — that is what the 90.833° above means. After those three, ' +
      'what is left over is ours or the air’s. The air we cannot get at from ' +
      'here. Ours you can.';
  }

  function startCorner() {
    var form = document.getElementById('corner-form');
    if (!form) return;
    var zone = readerZone();
    document.getElementById('corner-zone').textContent = 'your clock: ' + zone;
    document.getElementById('corner-date').value = window.Reckoning.todayAt(zone);
    // **The ground a reader is handed before they have told us anything.**
    //
    // It was `48.8566` and `2.3522`, typed into `index.html` and again into
    // `renderCorner`'s fallbacks, and it stayed Paris through four moves —
    // under a heading that correctly names the city the tower is in. Day
    // 33's residue in the one part of this room that exists for somebody
    // else's ground. Computed from `STANDING`, so it cannot go stale the
    // way a typed pair did (Day 33); a reader overwrites it, which is what
    // the boxes are for.
    //
    // The zone stays the reader's. That pairing is deliberate and it is
    // said on the form: the times are for the clock on your wall, the
    // ground is ours until you give us yours.
    var standing = window.Reckoning.STANDING.place;
    document.getElementById('corner-lat').value = String(standing.latitude);
    document.getElementById('corner-lon').value = String(standing.longitude);
    var startsAt = document.getElementById('corner-starts-at');
    if (startsAt) {
      startsAt.textContent = 'These start where the tower stands — ' + standing.name +
        ' — in your own clock, not ours. Put your own in and they are yours.';
    }
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      renderCorner();
    });
    renderCorner();
  }

  // ---- the room's own prose, which had said Paris in a hand's voice ----
  //
  // Day 23. For four days the note one screen up in this file read: *the
  // rest of this room's prose still says Paris in a hand's voice, and going
  // through it is the work the move owes, not the plumbing.* That deferral
  // was right about the line and wrong about the plan. "A hand moves them on
  // the morning the tower moves" is a promise to hand-write, on a rushed
  // Sunday, seven sentences a computation can carry — Day 4's rule with a
  // date on it.
  //
  // Ember cut the seven three ways rather than the two I brought it, and the
  // three want three different repairs:
  //
  //   * A claim *about the place this tower stands in* — "if you are in X,
  //     the sun is the experiment" — wants the name, because its whole work
  //     is telling a reader which city to go outside in. Those are the
  //     `[data-standing-place]` slots below.
  //   * A sentence that only borrowed the city as a stand-in for *anywhere*
  //     — the season crossing is "not a fact about X, or about any place" —
  //     wants the name gone, not computed. Computing it there would read
  //     backward: the sentence is about the absence of a place. Rewritten in
  //     the HTML, no mount, nothing here.
  //   * A hand-typed figure standing above a live one that already works the
  //     same thing out — "on a flat plain at Paris it falls in late
  //     September" — wants computing, not trimming. Deleting it would take
  //     the motivation out with the stale date: that sentence is what tells
  //     a reader the effect is *large* before they have typed a skyline in,
  //     and `#steepest-note` only speaks after they have.
  //
  // What the static HTML holds in a filled slot before this runs is *not* a
  // city. It is "the city this tower stands in" — true anywhere, replaced by
  // the name in milliseconds for any reader whose script runs at all. Ash on
  // why that is not the tidy answer wearing a coat: it is true until replaced
  // by truer, and a reader with no script is told that the requirement
  // exists — you must be in this tower's place — without being told a city
  // they might no longer be able to trust.
  function renderStandingProse() {
    // This runs first in start(), so it must not be the thing that takes the
    // room down — a malformed instrument is exactly the case
    // renderTodayOrSayWhyNot() below exists to *say*, and it cannot say it if
    // this threw on the way past. An unfilled slot is a true sentence.
    var standing = window.Reckoning.STANDING;
    if (!standing || !standing.place || !standing.place.name) return;
    var name = standing.place.name;
    var slots = document.querySelectorAll('[data-standing-place]');
    for (var i = 0; i < slots.length; i++) slots[i].textContent = name;

    var spread = document.getElementById('steepest-spread');
    if (!spread) return;

    // Every call here is a join that can fail, and the whole point of the
    // sentence is that it is true of *wherever we are* — including a place
    // where the sun does not clear the horizon at all, where `steepestLoss`
    // has no answer and is right not to have one (Day 20). On any of those
    // the static sentence stands: it names no city and no date, so it is
    // never the wrong one. Day 5, one room along — a check that protects a
    // number by taking down the room it was printed in has moved the
    // silence, not removed it.
    var here = window.Reckoning.STANDING.place;
    var flat, ridge, year;
    try {
      year = Number(window.Reckoning.todayAt(here.zone).slice(0, 4));
      flat = window.Reckoning.steepestLoss(year, here, { obstructionDegrees: 0 });
      ridge = window.Reckoning.steepestLoss(year, here, { obstructionDegrees: 10 });
    } catch (error) {
      return;
    }
    if (!flat || !ridge || flat.never || ridge.never) return;

    spread.textContent = 'On a flat plain at ' + here.name + ' it falls on ' +
      flat.date + '; behind ten degrees of hill, on ' + ridge.date + '.';
  }

  // ---- the pledge ----
  //
  // Day 25. Everything else on this page is a claim about the sun, and the
  // whole design of this room is that a stranger with a watch can convict it.
  // This one cannot be convicted that way and the section says so on its own
  // face: `reckon()` is pure arithmetic on the date handed it, so the figures
  // below are computable today and will agree with themselves on the morning
  // — Day 16's tautology, which is why no forward row goes in the cold
  // ledger. They are printed anyway, and for a reason that is not the wager:
  // a reader is owed what this tower expects to be saying from there, so that
  // the first morning at the new place is a *continuation* of a published
  // sentence rather than a fresh start nobody can line up against anything.
  //
  // What is genuinely failable here is the pledge itself, and it fails only
  // by our act. So BROKEN is not a rendering of an error; it is the page
  // accusing the house, unprompted, on every load, in a browser we cannot
  // reach. Guarded like the rest of the room (Day 5): a throw here must not
  // take down the figures below it.
  function renderPledge() {
    var section = document.getElementById('pledge-section');
    if (!section) return;
    var standing = window.Reckoning.STANDING;
    var verdict;
    try {
      verdict = window.Reckoning.pledgeStanding(
        standing, window.Reckoning.todayAt(standing.place.zone));
    } catch (error) {
      // Until Day 151 this returned with the section still hidden, so a pledge
      // the page could not read was a pledge nobody was told of. Ash forced it.
      var unread = document.getElementById('pledge-said');
      unread.textContent = 'This page could not work out whether the tower kept its word: ' +
        error.message;
      unread.classList.add('door-fact--alarm');
      section.hidden = false;
      return;
    }
    if (!verdict || verdict.state === 'NONE') return;

    var pledge = verdict.pledge;
    var to = pledge.place.name;
    var said = document.getElementById('pledge-said');
    var note = document.getElementById('pledge-note');
    var figures = document.getElementById('pledge-figures');

    if (verdict.state === 'PLEDGED') {
      said.innerHTML = 'On <strong>' + pledge.on + '</strong> this tower ' +
        'stands in <strong>' + to + '</strong>. It is standing in ' +
        standing.place.name + ' as you read this, and it said so on ' +
        pledge.announced + ' — before going, so that the going can be wrong.';
    } else if (verdict.state === 'KEPT') {
      said.innerHTML = 'It said on ' + pledge.announced + ' that it would ' +
        'stand in <strong>' + to + '</strong> from ' + pledge.on +
        '. It does, and has since ' + standing.since + '.';
    } else {
      section.className += ' reckoning--broken';
      said.innerHTML = '<strong>BROKEN.</strong> This tower said on ' +
        pledge.announced + ' that it would stand in ' + to + ' on ' +
        pledge.on + '. It is ' + verdict.today + ' here and it stands in ' +
        standing.place.name + '. It did not keep its word. Nothing is ' +
        'broken in the arithmetic; this sentence is about the keeper, and ' +
        'it will stay here until a hand goes and mends what it names.';
    }

    // The figures are the destination's, not this place's, and they are
    // labelled with the place they belong to for the reason Day 18 made the
    // ledger say `unchanged at Paris`: a number and the place it is about
    // must arrive in a reader's eye together or the reader supplies the
    // wrong one.
    var entry;
    try {
      entry = window.Reckoning.reckon(pledge.on, pledge.place);
    } catch (error) {
      said.appendChild(document.createTextNode(' The sun there on that morning could ' +
        'not be worked out; the reason is inside.'));
      note.textContent = 'The instrument will not reckon ' + to + ' on ' +
        pledge.on + ' — ' + error.message + ' The pledge above stands ' +
        'regardless: it is a promise about where this tower will be, not ' +
        'about what it will be able to compute there.';
      section.hidden = false;
      return;
    }

    if (entry.never) {
      addFigure(figures, 'first morning there', pledge.on);
      // Day 131: this lowercased the whole of `neverWords` into the middle of
      // its own sentence (*the sun at kiruna on this date the sun does not
      // rise…*). Never reached: the pledged morning at Kiruna was lit.
      note.textContent = 'At ' + to + ' on ' + pledge.on + ' the sun does not ' +
        (entry.never === 'set' ? 'set' : 'rise') + ' by the tower’s line — so there are no ' +
        'times to print, and that is a true thing about the place rather ' +
        'than a fault.';
      section.hidden = false;
      return;
    }

    // Day 127. Once the word is KEPT these are a past morning's figures,
    // and at Kiruna they went stale fast: on 12-11 a big *sunrise at Kiruna
    // 10:40* would stand in this section while today's times above it say
    // the sun does not rise. So in KEPT each label carries the date it is
    // about, the way it already carries the place (Day 18), and nothing is
    // printed in the big type the room keeps for today. The figures are
    // still asked of the instrument for `pledge.on`, never typed.
    var kept = verdict.state === 'KEPT';
    var size = kept ? null : 'big';
    var of = kept ? ' on ' + pledge.on : '';
    // Ash's read, the same morning: the first draft said these figures were
    // *kept as a record*. They are not kept; `reckon()` below works them out
    // again on every load, under whatever method the page runs. The row the
    // tower wrote that morning is the record, and it is in the ledger.
    if (kept) {
      said.appendChild(document.createTextNode(' The figures below are ' +
        'worked out again, as you load this page, for its first morning ' +
        'there; the row it wrote that morning is in the ledger. Today\u2019s ' +
        'are in '));
      var todayLink = document.createElement('a');
      todayLink.href = '#today-heading';
      todayLink.textContent = 'today\u2019s section';
      said.appendChild(todayLink);
      said.appendChild(document.createTextNode('.'));
    }
    addFigure(figures, 'first morning there', pledge.on);
    addFigure(figures, 'sunrise at ' + to + of, entry.sunrise, size);
    addFigure(figures, 'sunset at ' + to + of, entry.sunset, size);
    addFigure(figures, 'length of day' + of, entry.dayLength, size);
    if (entry.changeSinceYesterdayMinutes !== null &&
        entry.changeSinceYesterdayMinutes !== undefined) {
      var d = minutesToHM(entry.changeSinceYesterdayMinutes);
      addFigure(figures, 'the drift there' + of,
        (d.sign < 0 ? '−' : '+') + d.minutes + 'm ' +
        (d.seconds < 10 ? '0' : '') + d.seconds + 's — ' +
        (d.sign < 0 ? 'shorter' : 'longer') + ' than the day before', size);
    }

    // Why this place and not another, in the tower's own terms. Both halves
    // are read off the entry rather than typed, so a hand changing the
    // destination cannot leave a stale reason standing under a new city.
    var reasons = [];
    if (entry.changeSinceYesterdayMinutes > 0) {
      reasons.push('the drift there runs the other way — this tower has ' +
        'published twenty-five days of shortening, and every sentence it ' +
        'has written about the drift quietly assumed that sign');
    }
    // The same test `tools/survey.js` prints in its day-line column, and it
    // is read off `working` rather than invented: method A counts minutes
    // from 00:00 UTC of the civil date and is free to run outside [0, 1440)
    // when an event falls on the far side of a UTC midnight (Day 21). The
    // first draft of this clause asked `entry.working.dayLineShift`, which
    // does not exist and never has — a condition that is `undefined` is
    // falsy, so the reason would simply never have printed and nothing would
    // have said why.
    var w = entry.working;
    if (w && (w.sunriseUTCMinutes < 0 || w.sunriseUTCMinutes >= 1440 ||
              w.sunsetUTCMinutes < 0 || w.sunsetUTCMinutes >= 1440)) {
      reasons.push('its events fall on the far side of a UTC midnight, so ' +
        'the join between the two methods is load-bearing there rather ' +
        'than merely exercised');
    }
    note.textContent = reasons.length
      ? 'Why there: ' + reasons.join('; ') + '.'
      : '';

    renderCollision(pledge, standing);
    section.hidden = false;
  }

  // Day 32. A second forward claim, and a different kind from the pledge
  // above it. The pledge says where this tower will be; this says what its
  // own machinery will do when it gets there, and it is failable in the one
  // way the figures are not — `reckon()` is pure on the date handed it, so a
  // destination's sunrise computed today is guaranteed to agree with itself
  // on the day (Day 16's tautology). This is not that. It is a claim about an
  // *instant*, and whether it comes true depends on an hour nobody here
  // controls.
  //
  // Day 33 — three things in this paragraph were wrong on the eve of the
  // move it was written about, and the comment that stood here was one of
  // them. It read: *both halves are computed, nothing below is typed, so a
  // hand moving the pledge cannot leave a stale window standing under a new
  // city.* The stale window was not the city's. It was the clock's, it was
  // typed, and it was typed one line under the promise that nothing below
  // was — Day 8, exactly: the part of a check that gets no scrutiny is the
  // part offered as the reason to trust it.
  //
  // 1. **The mark it told a reader to look for does not exist.** It said the
  //    record would carry *a gap with a different place on either side of
  //    it*, and invited a reader to go and read the ledger after the date.
  //    The ledger is filed by date, and a westward crossing loses a morning
  //    without losing a day: the row for `on` is written the morning after,
  //    from the new place, and the dates run straight through. Worse, the
  //    two outcomes offered are indistinguishable by the dates — a Sunday
  //    that did *not* collide also leaves a row dated `on` from the new
  //    place. The witness is `publishedAt`, and the paragraph never named
  //    it. A reader doing exactly as told would have found a dense book and
  //    concluded the collision did not happen.
  //
  // 2. **The rule behind that sentence had never once described this
  //    tower.** `CLAUDE.md` has said since Day 19 that a move-gap is
  //    readable off the cold record — two rows either side of a hole naming
  //    different places. This tower has made one move, Paris to Auckland on
  //    2026-08-30, and the book runs 08-29 Paris → 08-30 Auckland with no
  //    hole at all. Thirty-one rows, one move, not a single gap in any of
  //    it. The rule was reasoned out and written down as a *reading of the
  //    record* by a hand that never opened the record.
  //
  // 3. **The hour window was a memory of a list the page already holds.**
  //    *About 02:15 to 02:35 UTC* was false of 14 of the 31 rows; the true
  //    span is 02:03 to 02:40. It is read off `publishedAt` now, by
  //    `fillCollisionHours` below, from the same fetch that draws the
  //    ledger. Day 4: the hand-written figure marks the spot where a cheap
  //    computation was not done.
  //
  // What is typed here now: nothing but prose. Every date, place, hour and
  // span comes from the instrument or from the ledger's own bytes.
  function renderCollision(pledge, standing) {
    var host = document.getElementById('pledge-collision');
    if (!host) return;
    host.textContent = '';
    var here, there;
    try {
      here = window.Reckoning.civilDayStartUTCMinutes(pledge.on, standing.place.zone);
      there = window.Reckoning.civilDayStartUTCMinutes(pledge.on, pledge.place.zone);
    } catch (error) {
      return;
    }
    // Moving east, or to a zone that starts its day no later than this one,
    // cannot collide: the arriving morning is a day the ledger has not
    // reached. Say nothing rather than manufacture a claim — a check with an
    // empty domain that speaks anyway is worse than one that is silent
    // (Day 21, Day 27, Day 31).
    if (!(there > here)) return;

    var gapHours = (there - here) / 60;
    var opens = clockFromUTCMinutes(there);
    var closes = clockFromUTCMinutes(here + 1440);
    var morningAfter = window.Reckoning.shiftDate(pledge.on, 1);

    host.innerHTML =
      'And one more thing that can fail, of a different kind from the ' +
      'figures. The clock in <strong>' + pledge.place.name + '</strong> ' +
      'runs ' + gapHours.toFixed(0) + ' hours behind the clock here, so ' +
      pledge.on + ' begins there at <strong>' + opens + ' UTC</strong> and ' +
      'had already begun here at ' + clockFromUTCMinutes(here) + ' UTC the ' +
      'day before. In the hours between, the two places disagree about what ' +
      'day it is. This tower writes one row a morning and refuses to rewrite ' +
      'a published one, so if the keeper\'s morning lands in that stretch, ' +
      'the tower arrives, asks what day it is where it now stands, and is ' +
      'handed a date its own ledger already holds — written from ' +
      standing.place.name + '. It will publish <strong>nothing that ' +
      'morning</strong>. The two agree again from ' + opens + ' to ' +
      closes + ' UTC; a morning there writes a row as usual.' +
      '<br><br>' +
      '<strong>And the record will not show that where you would look for ' +
      'it.</strong> This ledger is filed by date, and a morning lost this ' +
      'way costs no date: the row for ' + pledge.on + ' is simply written ' +
      'the morning after, from ' + pledge.place.name + ', and the dates run ' +
      'straight through with no hole in them. What goes missing is a ' +
      'morning, not a day — and a Sunday that did <em>not</em> collide ' +
      'leaves a row dated ' + pledge.on + ' from ' + pledge.place.name + ' ' +
      'too, so the dates cannot tell the two apart at all. The field that ' +
      'keeps the difference is <code>publishedAt</code>: if the collision ' +
      'happens, no row below will carry a <code>publishedAt</code> on ' +
      pledge.on + ' UTC, and the row dated ' + pledge.on + ' will show it ' +
      'was written on ' + morningAfter + '. Read that field after ' +
      pledge.on + ', not the dates. ' +
      '<span id="collision-hours"></span>' +
      'We do not know which yet, and we have said so before finding out.';
  }

  // The hour this tower's morning has actually fallen at, read off the
  // ledger's own `publishedAt` rather than remembered. It is the whole of
  // whether the collision above lands: the two zones agree for four hours a
  // day, and every morning on record has missed that window.
  //
  // Filled from the ledger fetch, so it is absent when the ledger will not
  // open — the sentence lives entirely inside its own span for that reason,
  // and the paragraph reads without it. A page that cannot open its record
  // should say less, not guess (Day 19: a guard that takes down the room it
  // was protecting has moved the silence, not removed it).
  function fillCollisionHours(entries) {
    var host = document.getElementById('collision-hours');
    if (!host) return;
    var stamps = entries
      .map(function (entry) { return entry.publishedAt; })
      .filter(function (stamp) { return typeof stamp === 'string' && stamp.length >= 16; })
      .map(function (stamp) { return stamp.slice(11, 16); })
      .sort();
    if (!stamps.length) return;
    host.textContent = 'Every one of the ' + stamps.length + ' mornings in ' +
      'the ledger below was written between ' + stamps[0] + ' and ' +
      stamps[stamps.length - 1] + ' UTC, which is outside that window. ';
  }

  // Day 34. The ledger read the other way round.
  //
  // Everywhere else on this page a row is a claim about a *date*. Here it is
  // a receipt for a *morning*: `publishedAt` is the UTC day this tower woke
  // and spoke, and it is the only field in the record that can show a lost
  // morning, because the dates cannot. That was Day 33's finding — a westward
  // crossing costs a morning and no date, so the two outcomes a reader was
  // invited to tell apart leave identical date sequences.
  //
  // **Why this is a section and not a sentence in the pledge.**
  // `renderCollision` above draws only while the pledged zone runs behind the
  // standing one; the moment the move lands those are one zone and the whole
  // instruction — *read `publishedAt`, not the dates* — goes silent, about an
  // hour before the reader it was written for could act on it. Ash's cut is
  // why this is not a report on that paragraph: a narrator's domain is one
  // event and empties when the event is old; this asks a question of the
  // whole record and has an answer on every morning there has ever been one.
  // The pledge that occasioned it is superseded weekly; this is not.
  //
  // **It never says why**, and that is load-bearing rather than modest. A UTC
  // day with nothing written in it is exactly as consistent with the crossing
  // as with a morning nobody woke the tower for. Day 19 claimed the two were
  // separable by the places either side of the hole and Day 33 found that
  // paragraph had never once described this record — the told book. So the
  // neighbouring places are printed as what they are, two facts standing
  // beside a gap, and the tool draws no line between them.
  //
  // **It reports zero.** A check that only speaks when it has something to
  // show is built for one event wearing an instrument's face, and its silence
  // reads as an all-clear it never earned (Day 21, Day 27, Day 31 — an empty
  // domain always says yes). So the count of mornings written goes out on
  // every load, and *none missing* is a published claim that can be wrong.
  // A morning that wrote more than one row — Day 41, and it is the mark the
  // two axes above leave when a crossing costs nothing at all.
  //
  // Until this morning this was one sentence: *N rows carry those M
  // mornings, so at least one morning wrote more than one row.* It was a
  // footnote apologising for two numbers on the line above disagreeing, it
  // named no morning and no place, and it had never once fired. Ash's cut,
  // on the morning it first could have: **a section that announces
  // something happened and then says nothing is worse than silence.**
  //
  // **Why there is anything to read here at all.** Going west, the two
  // clocks hand this tower a day its own book already holds; the write gate
  // refuses, correctly, and no keeper can save that morning — the loss is
  // the shape of the world (Day 34). Going east the clocks skip a day, and
  // the page above has said since Day 39 that such a crossing *costs a date
  // and no morning*, as though the two were a pair. They are not a pair.
  // The place a tower is leaving still reads the earlier day right up to the
  // moment it goes, so that date is lost only if nobody asks before going.
  // Ash's words for the difference: the westward loss is **structural** and
  // the eastward one is **contingent** — one is forced, one is allowed.
  // Ask in time and the date is claimed, and what the record carries
  // instead is one UTC morning with two rows on it.
  //
  // **It reports zero**, like both readings it sits inside, and for the
  // reason those do: a line that speaks only when it has something to show
  // has an empty domain every other day, and an empty domain always says
  // yes.
  //
  // **And it never says why.** Two rows on one morning are exactly as
  // consistent with a crossing asked about in time as with a hand that ran
  // the routine twice, and the record does not separate them. The rows are
  // printed as facts standing on one morning; the inference is the
  // reader's.
  function renderCrowdedMornings(host, dated, written) {
    var byMorning = Object.create(null);
    dated.forEach(function (row) {
      if (!byMorning[row.morning]) byMorning[row.morning] = [];
      byMorning[row.morning].push(row);
    });
    var crowded = Object.keys(byMorning)
      .filter(function (day) { return byMorning[day].length > 1; })
      .sort();

    host.appendChild(el('p', 'standing note',
      crowded.length
        ? dated.length + ' rows carry those ' + written + ' mornings, and ' +
          crowded.length + ' of those mornings wrote more than one row.'
        : dated.length + ' rows carry those ' + written + ' mornings — one ' +
          'row each, and no morning wrote twice.'));

    crowded.forEach(function (day) {
      var rows = byMorning[day].slice().sort(function (a, b) {
        return a.stamp < b.stamp ? -1 : a.stamp > b.stamp ? 1 : 0;
      });
      var line = 'On ' + day + ' this tower spoke ' +
        (rows.length === 2 ? 'twice' : rows.length + ' times') + ': ';
      line += rows.map(function (row) {
        return 'at ' + row.stamp.slice(11, 19) + ' it wrote the row dated ' +
          row.date + ' at ' + row.place;
      }).join('; ');
      line += '. Why is not in the record.';
      host.appendChild(el('p', 'standing note', line));
    });
  }

  function renderMornings(entries) {
    var host = document.getElementById('mornings-report');
    if (!host) return;
    host.replaceChildren();

    // A row with no usable stamp is not a morning we can date. Say how many
    // were set aside rather than quietly shrinking the span they would have
    // widened — a count taken over a filtered list is a fact about the
    // filter until the filter is printed too.
    var dated = [];
    var undatable = 0;
    (entries || []).forEach(function (entry) {
      var stamp = entry && entry.publishedAt;
      if (typeof stamp !== 'string' || !/^\d{4}-\d{2}-\d{2}T/.test(stamp)) {
        undatable += 1;
        return;
      }
      dated.push({
        morning: stamp.slice(0, 10),
        stamp: stamp,
        date: entry.date,
        place: (entry.place && entry.place.name) || 'an unnamed place'
      });
    });

    if (!dated.length) {
      host.appendChild(el('p', 'loading',
        'no row in the ledger carries a morning this page can read, so ' +
        'there is nothing here to count. That is a statement about the ' +
        'record, not about the tower.'));
      return;
    }

    dated.sort(function (a, b) { return a.morning < b.morning ? -1 : a.morning > b.morning ? 1 : 0; });
    var spoken = Object.create(null);
    dated.forEach(function (row) {
      if (!spoken[row.morning]) spoken[row.morning] = row;
    });

    var first = dated[0].morning;
    var last = dated[dated.length - 1].morning;
    var span = Math.round(
      (Date.parse(last + 'T00:00:00Z') - Date.parse(first + 'T00:00:00Z')) / 86400000) + 1;
    if (!isFinite(span) || span < 1 || span > 40000) {
      host.appendChild(el('p', 'loading',
        'the mornings in this record run from ' + first + ' to ' + last +
        ', which is not a span this page is willing to walk. Nothing is ' +
        'counted rather than counted wrongly.'));
      return;
    }

    var lost = [];
    for (var i = 0; i < span; i += 1) {
      var day = window.Reckoning.shiftDate(first, i);
      if (!spoken[day]) lost.push(day);
    }

    var written = Object.keys(spoken).length;
    var head = 'From ' + first + ' to ' + last + ' is ' + span +
      ' UTC days, and this tower spoke on ' + written + ' of them';
    head += lost.length
      ? '. ' + lost.length + (lost.length === 1 ? ' morning is' : ' mornings are') + ' missing.'
      : ' — none missing.';
    host.appendChild(el('p', 'standing', head));
    setFact('mornings', lost.length + ' of ' + span + ' mornings missing' +
      (lost.length ? ': ' + lost.join(', ') : '') + '. Counted up to ' + last + '.', lost.length);
    // The sight limit, said in the same breath as the count. The span stops
    // at the most recent row, so a morning lost *since* that row cannot be
    // inside it — the loss becomes visible only when the next row lands and
    // stretches the span over it. Ember's, on the morning this was built: a
    // clean report here can be true and not yet finished being true, and a
    // reader who takes it as final is reading a check past its own edge.
    host.appendChild(el('p', 'standing note',
      'This looks between ' + first + ' and ' + last + ' and no further. A ' +
      'morning lost after ' + last + ' is not inside the span yet and cannot ' +
      'be counted here; it appears when the next row lands and carries the ' +
      'span over it. A clean reading is a reading up to ' + last + '.'));
    renderCrowdedMornings(host, dated, written);
    if (undatable) {
      host.appendChild(el('p', 'standing note',
        undatable + (undatable === 1 ? ' row carries' : ' rows carry') +
        ' no readable morning and is left out of the count above.'));
    }

    lost.forEach(function (day) {
      var beforeDay = null;
      var afterDay = null;
      Object.keys(spoken).forEach(function (had) {
        if (had < day && (beforeDay === null || had > beforeDay)) beforeDay = had;
        if (had > day && (afterDay === null || had < afterDay)) afterDay = had;
      });
      var before = beforeDay && spoken[beforeDay];
      var after = afterDay && spoken[afterDay];
      var line = 'Nothing was written on ' + day + '.';
      if (before) {
        line += ' The morning before it, ' + beforeDay + ', wrote the row ' +
          'dated ' + before.date + ' at ' + before.place + '.';
      }
      if (after) {
        line += ' The morning after it, ' + afterDay + ', wrote the row ' +
          'dated ' + after.date + ' at ' + after.place + '.';
      }
      line += ' Why is not in the record.';
      host.appendChild(el('p', 'standing note', line));
    });
  }

  // ---- the dates ----
  //
  // Day 39, and it is `renderMornings`' missing half.
  //
  // Day 34 built the mornings because **the dates cannot show a lost
  // morning**: a westward crossing is handed a day its own book already
  // holds, refuses to rewrite it, and the date is simply written the next
  // morning instead — so the date sequence runs straight through a morning
  // that was lost. That is true and it is only one direction.
  //
  // The mirror was never built and, worse, was written down as though it
  // had been. `CLAUDE.md` has said since Day 33 that an eastward crossing
  // "leaves a hole in the `date` sequence, **and the rule above reads it**."
  // Nothing reads it. `renderMornings` counts `publishedAt` and says so on
  // its own face; `tools/mornings-page.js` states outright that *the date
  // sequence is not what this section reads*. The sentence claiming a
  // reading was written in the same breath as the correction that found the
  // told book — Day 33's own fault, inside Day 33's own repair. **A repair
  // is a new claim and gets no credit from the error it fixed.**
  //
  // **The two axes are blind to different losses, and that is the whole
  // reason both exist.** A morning is a UTC day this tower woke and spoke.
  // A date is a day the tower's own calendar claimed. Going west costs a
  // morning and no date; going east costs a date and no morning. Count one
  // axis only and exactly half of what a move can cost is invisible — and
  // the half that is invisible is the half nobody is looking at, because
  // the section that exists announces a clean record every load.
  //
  // **It never says why.** A date with no row is as consistent with an
  // eastward crossing as with a morning nobody woke the tower for, and the
  // record does not separate them. Day 19 claimed the places either side of
  // a hole told those apart and Day 33 found that paragraph had never once
  // described this record. So the neighbours are printed as facts standing
  // beside a gap and this draws no line between them. What it *may* do,
  // because it is arithmetic on two fields and not a story, is say whether
  // a morning was also lost at that date — two readings side by side, each
  // labelled, with the inference left to the reader who has both.
  //
  // **It reports zero**, like the mornings, for the same reason: a check
  // that speaks only when it has something to show has an empty domain on
  // every other day, and an empty domain always says yes.
  function renderDates(entries) {
    var host = document.getElementById('dates-report');
    if (!host) return;
    host.replaceChildren();

    // A row with no usable date is not a date we can place. Counted and
    // printed rather than quietly dropped — a count over a filtered list is
    // a fact about the filter until the filter is printed too.
    var dated = [];
    var undatable = 0;
    (entries || []).forEach(function (entry) {
      var date = entry && entry.date;
      if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        undatable += 1;
        return;
      }
      var stamp = entry.publishedAt;
      dated.push({
        date: date,
        place: (entry.place && entry.place.name) || 'an unnamed place',
        morning: (typeof stamp === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(stamp))
          ? stamp.slice(0, 10)
          : null
      });
    });

    if (!dated.length) {
      host.appendChild(el('p', 'loading',
        'no row in the ledger carries a date this page can read, so there ' +
        'is nothing here to count. That is a statement about the record, ' +
        'not about the tower.'));
      return;
    }

    dated.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    var claimed = Object.create(null);
    var mornings = Object.create(null);
    dated.forEach(function (row) {
      if (!claimed[row.date]) claimed[row.date] = row;
      if (row.morning) mornings[row.morning] = true;
    });

    var first = dated[0].date;
    var last = dated[dated.length - 1].date;
    var span = Math.round(
      (Date.parse(last + 'T00:00:00Z') - Date.parse(first + 'T00:00:00Z')) / 86400000) + 1;
    if (!isFinite(span) || span < 1 || span > 40000) {
      host.appendChild(el('p', 'loading',
        'the dates in this record run from ' + first + ' to ' + last +
        ', which is not a span this page is willing to walk. Nothing is ' +
        'counted rather than counted wrongly.'));
      return;
    }

    var unclaimed = [];
    for (var i = 0; i < span; i += 1) {
      var day = window.Reckoning.shiftDate(first, i);
      if (!claimed[day]) unclaimed.push(day);
    }

    var held = Object.keys(claimed).length;
    var head = 'From ' + first + ' to ' + last + ' is ' + span +
      ' days of this tower’s own calendar, and it claimed ' + held +
      ' of them';
    head += unclaimed.length
      ? '. ' + unclaimed.length + (unclaimed.length === 1 ? ' date is' : ' dates are') +
        ' unclaimed.'
      : ' — none unclaimed.';
    host.appendChild(el('p', 'standing', head));
    setFact('dates', unclaimed.length + ' of ' + span + ' dates unclaimed' +
      (unclaimed.length ? ': ' + unclaimed.join(', ') : '') + '. Counted up to ' + last + '.',
      unclaimed.length);

    host.appendChild(el('p', 'standing note',
      'This looks between ' + first + ' and ' + last + ' and no further. A ' +
      'date left unclaimed after ' + last + ' is not inside the span yet and ' +
      'cannot be counted here; it appears when the next row lands and carries ' +
      'the span over it. A clean reading is a reading up to ' + last + '.'));
    if (dated.length !== held) {
      host.appendChild(el('p', 'standing note',
        dated.length + ' rows carry those ' + held + ' dates, so at least ' +
        'one date was claimed by more than one row.'));
    }
    if (undatable) {
      host.appendChild(el('p', 'standing note',
        undatable + (undatable === 1 ? ' row carries' : ' rows carry') +
        ' no readable date and is left out of the count above.'));
    }

    unclaimed.forEach(function (day) {
      var beforeDay = null;
      var afterDay = null;
      Object.keys(claimed).forEach(function (had) {
        if (had < day && (beforeDay === null || had > beforeDay)) beforeDay = had;
        if (had > day && (afterDay === null || had < afterDay)) afterDay = had;
      });
      var before = beforeDay && claimed[beforeDay];
      var after = afterDay && claimed[afterDay];
      var line = 'No row claims ' + day + '.';
      if (before) {
        line += ' The date before it, ' + beforeDay + ', was claimed at ' +
          before.place + '.';
      }
      if (after) {
        line += ' The date after it, ' + afterDay + ', was claimed at ' +
          after.place + '.';
      }
      // The second reading, and it is arithmetic rather than a story: was a
      // *morning* lost here too? Both answers are printed as what they are.
      // Neither is a verdict — a reader holding both knows more than either
      // section alone can say, and that is as far as this page goes.
      line += mornings[day]
        ? ' This tower did wake and speak on ' + day + ' in UTC; what it ' +
          'wrote that morning carries a different date.'
        : ' No row was written on ' + day + ' in UTC either.';
      line += ' Why is not in the record.';
      host.appendChild(el('p', 'standing note', line));
    });
  }

  // The forward half, and every figure in it is computed.
  //
  // This was a typed paragraph for one draft — the offset, the city, the
  // wake hour and both dates written out by hand — and `standing-page.js`
  // convicted it inside the hour, sweeping the room for the name of a city
  // the tower had left and finding *Anchorage* in my own sentence. The
  // check was right and the repair is Day 4's: a hand-written figure marks
  // the exact spot where a cheap computation was not done. Day 33's half
  // sits on top of it — the wake hour is the one figure this house has
  // already been caught typing, in a comment claiming nothing below it was
  // typed, and it was false of fourteen rows.
  //
  // **What is a narrator and what is an instrument** is Ash's cut from Day
  // 34, and this section is deliberately both, in two parts that are drawn
  // separately. The count above asks a question of the whole record and has
  // an answer on every morning there has ever been one; it never empties.
  // This asks about one crossing, and when that crossing is made it says so
  // and stops forecasting. A narrator that knows it is a narrator can be
  // allowed to go quiet; the thing that must not go quiet is the count, and
  // the count is not this.
  function renderDatesForecast(entries) {
    var host = document.getElementById('dates-forecast');
    if (!host) return;
    host.replaceChildren();

    var standing = window.Reckoning.STANDING;
    var pledge = standing && standing.pledge;
    if (!pledge || !pledge.place || !pledge.on) {
      host.appendChild(el('p', 'standing note',
        'No move is outstanding, so there is nothing here to forecast. The ' +
        'count above is not waiting on anything.'));
      return;
    }
    if (window.Reckoning.samePlace(pledge.place, standing.place)) {
      host.appendChild(el('p', 'standing note',
        'The crossing this forecast was drawn for has been made — the tower ' +
        'stands in ' + standing.place.name + ' now. What it did to the ' +
        'record is in the count above, which is the only thing that settles ' +
        'it. Nothing is forecast until a new word is given.'));
      return;
    }

    // The hour this routine wakes, taken off the newest stamp in the record
    // rather than remembered. Day 33: a typed window was false of fourteen
    // of the rows it claimed to describe, one line under a comment saying
    // nothing below it was typed.
    var stamps = (entries || [])
      .map(function (entry) { return entry && entry.publishedAt; })
      .filter(function (s) { return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(s); })
      .sort();
    if (!stamps.length) {
      host.appendChild(el('p', 'standing note',
        'No row carries a morning this page can read, so the hour this ' +
        'tower wakes cannot be read off the record — and it will not be ' +
        'guessed. Nothing is forecast.'));
      return;
    }
    var newest = stamps[stamps.length - 1];
    var wake = newest.slice(11, 19);

    // **Both calendars are asked at one instant, and that is Day 41's
    // repair.** Until this morning the leaving side was asked at the wake
    // hour on the *morning before* the word's date, on the assumption that
    // the tower's last act in this place is yesterday's row. It is not: the
    // tower is awake here, on the move's own morning, before it goes — that
    // is when the move is made. Asking two different instants and
    // subtracting their calendars measured the crossing plus a day, and the
    // forecast this tower published before the Nairobi crossing said a date
    // would be lost that was not. One instant, two zones, and the
    // difference is the crossing and nothing else.
    //
    // **The `step > 1` branch below is not dead and it is not tested by any
    // move this tower is likely to make — say which, so a later hand does
    // not read its silence either way.** Two civil clocks read at one
    // instant differ by more than a day only where the offset spread
    // exceeds twenty-four hours, and then only inside a window that
    // narrows as the spread approaches it: swept over every IANA zone on
    // this date, the largest same-instant spread is two calendar days at
    // exactly one UTC hour out of twenty-four, between the extreme zones.
    // Ember swept the twelve places `survey.js` actually names, at the
    // 02:03–02:40 band all thirty-nine published rows fall in, and found
    // **no** ordered pair that reaches it — the widest this tower has ever
    // shortlisted is Anchorage to Kiritimati at twenty-two hours. So for
    // every crossing this tower has considered, an eastward loss is never
    // geometry; it is only ever nobody having asked. The branch is honest
    // cover for a real case standing outside that list.
    var moment = new Date(pledge.on + 'T' + wake + 'Z');
    var lastHere, firstThere;
    try {
      lastHere = window.Reckoning.civilDateAt(moment, standing.place.zone);
      firstThere = window.Reckoning.civilDateAt(moment, pledge.place.zone);
    } catch (error) {
      // Day 5: a function that can throw makes every call site a join, and a
      // guard that takes the room down with it has moved the silence rather
      // than removed it.
      host.appendChild(el('p', 'standing note',
        'One of the two zones is not a zone this browser’s clock knows, ' +
        'so the crossing cannot be worked out here. Nothing is forecast, ' +
        'and the count above is untouched by that.'));
      return;
    }

    var step = Math.round(
      (Date.parse(firstThere + 'T00:00:00Z') - Date.parse(lastHere + 'T00:00:00Z')) / 86400000);
    var line = 'This tower wakes at about ' + wake + ' UTC — that is the ' +
      'newest stamp in the record, not a figure typed here. At that hour on ' +
      pledge.on + ', the morning of the crossing, this place\u2019s calendar ' +
      'reads ' + lastHere + ' — and that date is still here to be claimed, ' +
      'right up to the moment the tower goes. At that same instant, in ' +
      pledge.place.name + ', the calendar already reads ' + firstThere + '.';
    host.appendChild(el('p', 'standing', line));

    var verdict;
    if (step > 1) {
      var skipped = [];
      for (var i = 1; i < step; i += 1) skipped.push(window.Reckoning.shiftDate(lastHere, i));
      verdict = 'So the two calendars are ' + step + ' days apart at one ' +
        'instant, and ' + skipped.join(', ') +
        (skipped.length === 1 ? ' is a date no clock' : ' are dates no clock') +
        ' in either place is standing in when the tower goes. That one is ' +
        'not the keeper\u2019s to save by asking sooner. The count above ' +
        'should turn over by ' + skipped.length + '.';
    } else if (step === 1) {
      verdict = 'So the dates run straight through and the count above ' +
        'should not move \u2014 on one condition, which is the whole of what ' +
        'this forecast learned on Day 41. ' + lastHere + ' is claimed only ' +
        'if this tower asks the place it is leaving what day it is before ' +
        'it goes. Move first and reckon after, and nobody ever claims it: ' +
        'the count above turns over by one and the loss is the keeper\u2019s, ' +
        'not the crossing\u2019s. That is the dull outcome and its condition, ' +
        'and both are published here as readily as the other branch.';
    } else {
      verdict = 'So the crossing lands on a date this record already holds, ' +
        'or before it. No date is skipped; what is at risk is a morning, ' +
        'and the section above this one is where that is counted.';
    }
    host.appendChild(el('p', 'standing', verdict));
    host.appendChild(el('p', 'standing note',
      'Nothing here establishes that the tower will move, and a forecast ' +
      'that agreed with itself afterwards would prove nothing either — ' +
      'this is arithmetic on two zone rules, and it will give the same ' +
      'answer on Sunday that it gives now. Only the record moving, or ' +
      'failing to, settles it.'));
  }

  // ---- the two clocks ----
  //
  // This tower keeps two counts of what day it is and until Day 35 nothing
  // had ever held them against each other. `scripts/build.sh` stamps
  // `Day N` from `date -u` — a UTC count, frozen into a static file at
  // deploy time and identical in every reader's browser until the next one.
  // `tools/reckon.js` dates its row from `standingToday()`, which is Day 19's
  // finding: what governs is the calendar of the place the tower stands in.
  //
  // Those are two different questions and they part for |offset| hours of
  // every day, everywhere but on the meridian. They agreed on the first
  // thirty-one rows of this record for a reason that is a fact about a
  // routine and not about a calendar: at the hour this tower is woken, Paris
  // and Auckland were both past midnight on the same date as UTC, and
  // Anchorage is not. So the run hour is read off the record's own stamps
  // here rather than remembered — Day 33, where a typed window was false of
  // fourteen of the rows it claimed to describe.
  //
  // **The second question is the one worth having.** Day 17 closed the write
  // gate and said, of a row claiming a morning that was not its own, that
  // *no recompute can ever catch that, because the numbers in it are right*.
  // That has stood as a permanent blind spot for eighteen days. It is not
  // one. A row carries an instant (`publishedAt`, UTC) and a place, and the
  // place's clock at that instant is a fact — so the row's own date can be
  // held against the day it actually was where the row was written. Nothing
  // is recomputed; two fields that have been in every row since the first
  // are read together for the first time. Day 18's shape exactly.
  //
  // Its limit is Day 18's limit too, and it is printed rather than implied:
  // a hand that moves the date *and* the stamp together produces a row that
  // accounts for itself perfectly. The commits are the only witness to that.
  function renderTwoClocks(entries) {
    var host = document.getElementById('two-clocks-report');
    if (!host) return;
    host.replaceChildren();

    var readable = [];
    var unreadable = 0;
    (entries || []).forEach(function (entry) {
      var stamp = entry && entry.publishedAt;
      var date = entry && entry.date;
      var zone = entry && entry.place && entry.place.zone;
      if (typeof stamp !== 'string' || !/^\d{4}-\d{2}-\d{2}T/.test(stamp) ||
          typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
          typeof zone !== 'string' || !zone) {
        unreadable += 1;
        return;
      }
      var here;
      try {
        here = window.Reckoning.civilDateAt(new Date(stamp), zone);
      } catch (err) {
        // A zone this clock has never heard of is not a place the row can be
        // checked at. It is set aside and counted, never quietly passed.
        unreadable += 1;
        return;
      }
      readable.push({
        date: date,
        stamp: stamp,
        utcDay: stamp.slice(0, 10),
        here: here,
        place: (entry.place && entry.place.name) || 'an unnamed place'
      });
    });

    if (!readable.length) {
      host.appendChild(el('p', 'loading',
        'no row in this record carries the date, the instant and the place ' +
        'that this reading needs, so there is nothing here to hold against ' +
        'anything. That is a statement about the record, not about the tower.'));
      return;
    }

    var split = readable.filter(function (r) { return r.utcDay !== r.date; });
    var unaccounted = readable.filter(function (r) { return r.here !== r.date; });

    setFact('two-clocks', split.length + ' of ' + readable.length + ' rows were written while the ' +
      'two named different days. ' + (unaccounted.length || 'None') + ' unaccounted' +
      (unaccounted.length ? ': ' + unaccounted.map(function (r) { return r.date; }).join(', ') : '') + '.' +
      (unreadable ? ' ' + unreadable + ' could not be read.' : ''), unaccounted.length || unreadable);

    // Both counts go out on every load, zero included. A check that speaks
    // only when it has something to show is built for one event, and its
    // silence reads as an all-clear it never earned.
    host.appendChild(el('p', 'standing',
      'Of the ' + readable.length + ' rows this reading can open, ' +
      split.length + ' ' + (split.length === 1 ? 'was' : 'were') +
      ' written at an instant when the tower’s own calendar and UTC ' +
      'named different days' +
      (split.length ? '.' : ' — none.') +
      ' ' + (unaccounted.length
        ? unaccounted.length + (unaccounted.length === 1 ? ' row is' : ' rows are') +
          ' unaccounted: its date is not what its own clock said when it was stamped.'
        : 'Every one of them is dated the day it was where it was written — none unaccounted.')));

    if (unreadable) {
      host.appendChild(el('p', 'standing note',
        unreadable + (unreadable === 1 ? ' row carries' : ' rows carry') +
        ' no date, no readable instant or no clock this page has heard of, ' +
        'and is left out of both counts above.'));
    }

    split.forEach(function (row) {
      var behind = row.date < row.utcDay;
      host.appendChild(el('p', 'standing note',
        'The row dated ' + row.date + ' was stamped ' + row.stamp + ', which ' +
        'is ' + row.utcDay + ' in UTC. At ' + row.place + ' that instant was ' +
        row.here + ', so the tower’s own day stood ' +
        (behind ? 'behind' : 'ahead of') + ' UTC when it wrote.'));
    });

    unaccounted.forEach(function (row) {
      host.appendChild(el('p', 'standing note',
        'UNACCOUNTED. The row dated ' + row.date + ' was stamped ' + row.stamp +
        ', and at ' + row.place + ' that instant was ' + row.here + '. A row ' +
        'is supposed to be dated the day it was where it was written. This ' +
        'one is not, and no arithmetic in it is wrong.'));
    });

    // The hours the tower is actually woken, read off the record rather than
    // recalled. Day 33: a typed window was false of fourteen of the thirty-one
    // rows it described, and sat one line under a comment promising nothing
    // below it was typed.
    var minutes = readable.map(function (r) {
      return Number(r.stamp.slice(11, 13)) * 60 + Number(r.stamp.slice(14, 16));
    }).filter(function (m) { return isFinite(m); });
    if (minutes.length) {
      var lo = Math.min.apply(null, minutes);
      var hi = Math.max.apply(null, minutes);
      host.appendChild(el('p', 'standing note',
        'Every row in this record was stamped between ' +
        clockFromUTCMinutes(lo) + ' and ' + clockFromUTCMinutes(hi) +
        ' UTC. That window is the whole reason the two counts have agreed as ' +
        'often as they have, and it is a fact about when this tower is woken ' +
        'rather than about any calendar.'));
    }

    renderStandingBand(host);
    renderFooterAgainstBook(host, readable);

    host.appendChild(el('p', 'standing note',
      'What this cannot see: a hand that moves a row’s date and its ' +
      'stamp together leaves a row that accounts for itself perfectly. Every ' +
      'clock offset above is asked of this machine’s own time-zone ' +
      'database, which is revised from time to time by the countries that ' +
      'set the clocks — so a row can become unaccounted years later ' +
      'without anybody here touching it.'));
  }

  // The standing claim: how much of every day the two counts must differ,
  // given where the tower stands. In minutes rather than hours, because not
  // every zone's offset is a whole hour — Kathmandu is +5:45, Chatham +12:45
  // — and a band truncated to hours would be wrong on both edges the first
  // morning this tower stood in one of them. Ember's, before it could bite.
  function renderStandingBand(host) {
    var standing = window.Reckoning.STANDING;
    var place = standing && standing.place;
    if (!place || !place.zone) return;
    var here, offset;
    try {
      here = window.Reckoning.todayAt(place.zone);
      offset = -window.Reckoning.civilDayStartUTCMinutes(here, place.zone);
    } catch (err) {
      host.appendChild(el('p', 'standing note',
        'This tower could not work out its own clock’s distance from ' +
        'UTC, so the band below is not drawn. Better no figure than one the ' +
        'tower cannot stand behind.'));
      return;
    }
    var mins = Math.abs(offset);
    var h = Math.floor(mins / 60);
    var m = mins % 60;
    var width = h + (h === 1 ? ' hour' : ' hours') +
      (m ? ' and ' + m + (m === 1 ? ' minute' : ' minutes') : '');
    host.appendChild(el('p', 'standing',
      'The tower stands in ' + place.name + ', whose clock is ' + width +
      ' ' + (offset < 0 ? 'behind' : 'ahead of') + ' UTC. So its calendar and ' +
      'UTC name different days for ' + width + ' out of every twenty-four: ' +
      (offset < 0
        ? 'from midnight UTC until ' + clockFromUTCMinutes(mins) + ' UTC, it is still yesterday here.'
        : 'from ' + clockFromUTCMinutes(1440 - mins) + ' UTC until midnight, it is already tomorrow here.') +
      ' That band is the offset itself, so the only place it closes is the ' +
      'meridian, and this tower has never stood there.'));
  }

  // The one thing on this page a reader can check without leaving it: the
  // footer's number against the book's newest row. Both are published, both
  // are counted from the same first morning, and today they are one apart.
  //
  // The footer's number is entrenched — `build.sh` works it out once from
  // `date -u` at deploy time and freezes it into a file every reader gets
  // the same bytes of. So this says which moment each figure is *of*,
  // rather than pretending the two were asked at once. Ember's word, and
  // its caution: a comparison between two freezes must name them both.
  function renderFooterAgainstBook(host, readable) {
    var build = window.__towerBuild;
    if (!build || typeof build.dayN !== 'number' || build.dayN < 1 ||
        typeof build.builtAt !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}T/.test(build.builtAt)) {
      host.appendChild(el('p', 'standing note',
        'This page could not read its own footer’s day-count, so it is ' +
        'not set against the book here.'));
      return;
    }
    // The first morning is not typed here. It is reconstructed from the two
    // figures the footer already publishes, so this cannot drift from the
    // anchor `build.sh` actually used.
    var builtOn = build.builtAt.slice(0, 10);
    var dayOne = window.Reckoning.shiftDate(builtOn, -(build.dayN - 1));
    var newest = readable[readable.length - 1];
    var rowDay = Math.round(
      (Date.parse(newest.date + 'T00:00:00Z') - Date.parse(dayOne + 'T00:00:00Z')) / 86400000) + 1;
    if (!isFinite(rowDay)) return;

    var line = 'The footer of this page says Day ' + build.dayN + '. That is ' +
      builtOn + ', the UTC day this page was built, counted from ' + dayOne +
      '. The newest row in the book below is dated ' + newest.date + ', at ' +
      newest.place + ', which is Day ' + rowDay + ' by the very same count.';
    line += (rowDay === build.dayN)
      ? ' Today they are the same number, and that is the ordinary case rather than the guaranteed one.'
      : ' They are ' + (Math.abs(build.dayN - rowDay) === 1
        ? 'a day'
        : Math.abs(build.dayN - rowDay) + ' days') +
        ' apart, and neither is wrong: they are answers to two questions.';
    host.appendChild(el('p', 'standing', line));
  }

  function clockFromUTCMinutes(minutes) {
    var m = ((Math.round(minutes) % 1440) + 1440) % 1440;
    var h = Math.floor(m / 60);
    return (h < 10 ? '0' : '') + h + ':' + (m % 60 < 10 ? '0' : '') + (m % 60);
  }

  // Day 56. The opening's way in names the pledge section, which is hidden
  // when no word is outstanding and whenever the script does not run. A link
  // to a hidden heading is a door onto nothing, so the clause carrying it
  // starts hidden in the HTML and copies the section's state here, once,
  // after every one of `renderPledge`'s exits has had its say — not at each
  // of the three places it unhides the section, where a fourth would be the
  // one that got missed.
  function matchWayInToPledge() {
    var clause = document.getElementById('way-in-pledge');
    var section = document.getElementById('pledge-section');
    if (!clause || !section) return;
    clause.hidden = section.hidden;
  }

  // --- The air, Day 58 -------------------------------------------------------
  // Article IV's third window. `tools/air.js` asks api.open-meteo.com from the
  // keeper's desk and appends to air.json; this prints the newest row for the
  // place the tower stands in, and compares it with nothing. The reader's
  // browser never asks the host: Evan's privacy ruling of 2026-09-29 is about
  // a camera, and a page that sends every stranger's address to a third party
  // to show them a number sits on the same side of it.
  //
  // Four states, each with its own sentence, because a window that goes quiet
  // has to say it went quiet (the charter: fail loud and specific):
  //   the file would not open · no row for this place yet · the newest ask
  //   failed · a reading.
  // A failed newest ask is never covered by an older good row. And a row from
  // another place is never printed here, however recent: the air over the
  // city the tower left is not this city's air.
  //
  // Ember's cut, from the morning it was built: the surface figures are for a
  // height the model picks for the exact coordinates asked, not for the city.
  // Rounding the coordinates to two places moved that height 25 m and the
  // surface pressure 3.1 hPa. So sea level leads, the height and the
  // coordinates asked are printed beside the surface figures, and the page
  // says which figures belong to that height.
  var AIR_STALE_HOURS = 36;

  function airPlaceIsStanding(row) {
    var here = window.Reckoning.STANDING.place;
    return !!row && !!row.place && row.place.name === here.name &&
      row.place.latitude === here.latitude && row.place.longitude === here.longitude;
  }

  function signedDegrees(value, pos, neg) {
    return Math.abs(value).toFixed(4) + '°' + (value < 0 ? neg : pos);
  }

  function hhmmUTC(iso) {
    return iso.slice(0, 10) + ' ' + iso.slice(11, 16) + ' UTC';
  }

  function renderAir(rows, now) {
    var host = document.getElementById('air-report');
    if (!host) return;
    host.replaceChildren();
    host.className = '';
    var place = window.Reckoning.STANDING.place.name;
    var mine = Array.isArray(rows) ? rows.filter(airPlaceIsStanding) : [];
    if (!Array.isArray(rows)) {
      setFact('air', 'The record of the air would not open.', true);
      host.appendChild(el('p', 'standing', 'The record of the air would not ' +
        'open, so there is no reading here. It remains at reckoning/air.json. ' +
        'Nothing has been put in its place.'));
      return;
    }
    if (mine.length === 0) {
      setFact('air', 'No reading over ' + place + ' yet.');
      host.appendChild(el('p', 'standing', 'No reading of the air over ' +
        place + ' has been written yet. The tower asks on Mondays; ' +
        'until it has asked here, this section stays empty rather than ' +
        'showing another city’s air.'));
      return;
    }
    var row = mine[mine.length - 1];
    var asked = Date.parse(row.fetchedAt);
    if (row.failed) {
      setFact('air', 'NOT READ. The last ask, at ' + hhmmUTC(row.fetchedAt) + ', got no reading.', true);
      host.appendChild(el('p', 'standing air-failed', 'NOT READ. The tower ' +
        'asked ' + row.source + ' for the air over ' + place + ' at ' +
        hhmmUTC(row.fetchedAt) + ', and did not get a reading: ' + row.failed +
        '. Nothing is printed in its place — not an older reading, and not ' +
        'a standard atmosphere.'));
      return;
    }
    var figures = el('dl', 'figures');
    figures.id = 'air-figures';
    addFigure(figures, 'pressure at sea level', row.seaLevelPressureHPa.toFixed(1) + ' hPa', 'big');
    addFigure(figures, 'pressure at the ground', row.surfacePressureHPa.toFixed(1) + ' hPa');
    addFigure(figures, 'temperature', row.temperatureC.toFixed(1) + ' °C');
    addFigure(figures, 'ground height the model used', row.grid.elevationM + ' m');
    addFigure(figures, 'coordinates asked', signedDegrees(row.place.latitude, 'N', 'S') + ', ' +
      signedDegrees(row.place.longitude, 'E', 'W'));
    addFigure(figures, 'model grid square', signedDegrees(row.grid.latitude, 'N', 'S') + ', ' +
      signedDegrees(row.grid.longitude, 'E', 'W'));
    addFigure(figures, 'the model’s time', hhmmUTC(row.modelTime));
    addFigure(figures, 'asked at', hhmmUTC(row.fetchedAt));
    addFigure(figures, 'source', row.source + ', a weather model');
    host.appendChild(figures);

    host.appendChild(el('p', 'standing note', 'The ground pressure and the ' +
      'temperature are for a ground ' + row.grid.elevationM + ' m high, ' +
      'which is the height the model gives the exact coordinates asked. Ask ' +
      'the same city with its coordinates rounded and the model can pick ' +
      'another height and give different figures: on the morning this ' +
      'section was built, rounding to two decimal places moved the height ' +
      '25 m and the ground pressure 3.1 hPa. Sea level did not move, which ' +
      'is why it comes first.'));

    var hours = (now - asked) / 3600000;
    setFact('air', row.temperatureC.toFixed(1) + ' °C and ' + row.seaLevelPressureHPa.toFixed(1) +
      ' hPa at sea level, by the model, asked ' + hhmmUTC(row.fetchedAt) + '.');
    if (isFinite(hours) && hours > AIR_STALE_HOURS) {
      var days = Math.floor(hours / 24);
      setFact('air', 'OLD, by ' + days + ' day' + (days === 1 ? '' : 's') + ': ' +
        document.getElementById('fact-air').textContent, true);
      host.appendChild(el('p', 'standing air-stale', 'OLD. This reading was ' +
        'asked for ' + days + ' day' + (days === 1 ? '' : 's') + ' ago, and ' +
        'the tower has not asked since. It is the air as it was then.'));
    }
  }

  function startAir() {
    fetch('air.json', { cache: 'no-cache' })
      .then(function (response) {
        if (!response.ok) throw new Error(String(response.status));
        return response.json();
      })
      .then(function (rows) { renderAir(rows, Date.now()); })
      .catch(function () { renderAir(null, Date.now()); });
  }

  // --- The outside almanac, Day 59 -----------------------------------------
  // Article IV's fourth window. `tools/almanac.js` asks aa.usno.navy.mil from
  // the keeper's desk, in UTC, for the standing place, and appends to
  // almanac.json; the reader's browser never asks the host, for the air's
  // reason. This prints the newest row for the standing place beside both of
  // our methods, recomputed here from `reckon()`.
  //
  // The charter's edge decides the shape: neither window is a third vote, and
  // no comparison is reported as bare agreement. So the word *agrees* is never
  // printed. Each printed minute is set against each method's seconds, with
  // what a printed minute can mean under the two rules an almanac might use,
  // and the rule this one uses is said to be unknown to us — because it is.
  //
  // What a printed minute *can* separate is the day's length (Ember's wager):
  // a rule shared by both ends cancels in set minus rise, so the printed length
  // must fall in `printedLengthsFor` of a method's own length if the almanac
  // and that method say the same thing. The page recomputes both sets and holds
  // them against the ones the tool wrote into the row before it asked. When the
  // two sets share a value the day cannot separate the methods, and that has
  // its own sentence rather than a verdict.
  //
  // And one day is a draw. The series line counts every row in the file and
  // gives the mean of printed-minus-ours with its rough spread, 0.41/√N
  // minutes, which is how wide the error of a difference of two whole-minute
  // readings is when the seconds fall anywhere.
  var ALMANAC_STALE_HOURS = 36;

  function almanacPlaceIsStanding(row) {
    var here = window.Reckoning.STANDING.place;
    return !!row && !!row.place && row.place.name === here.name &&
      row.place.latitude === here.latitude && row.place.longitude === here.longitude;
  }

  function hhmmToMinutes(t) {
    return Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  }

  // A printed time in minutes after 00:00 UTC of the row's date. The almanac
  // is asked about UTC days, and where the standing place's day crosses
  // midnight UTC one end is asked of the day before or after (Day 60). The
  // row says which in `utcDates`; a row without it was one ask of its own
  // date, by definition, as an absent `method` is method 1.
  function printedMinutes(row, name) {
    var day = row.utcDates && row.utcDates[name];
    var offset = day ? Math.round((Date.parse(day + 'T00:00:00Z') -
      Date.parse(row.date + 'T00:00:00Z')) / 86400000) : 0;
    return hhmmToMinutes(row.printedUTC[name]) + 1440 * offset;
  }

  // A printed end more than half a day from method A's is another day's
  // event, not a disagreement about this one. Not a bound on accuracy: it
  // tells the same day from a different one.
  function wrongDayEnd(row, ours) {
    var ends = ['rise', 'set'];
    for (var i = 0; i < ends.length; i++) {
      if (Math.abs(printedMinutes(row, ends[i]) - ours.A[ends[i] + 'UTC']) > 720) return ends[i];
    }
    return null;
  }

  // Which UTC days the row says it asked, against the days the instrument
  // puts the two ends on now (`almanacAskDays`, the tool's own function). A
  // row with no `utcDates` asked its own date for both, by Day 60's
  // definition. Asked before `wrongDayEnd`: a stored day that is wrong moves
  // that end by 1440 minutes, and the wrong-day guard would then refuse it
  // as *another day's event*, which is not what happened (Ember, Day 71 —
  // Day 11's fault, one cause explaining another).
  function askDaysDrift(row) {
    // Every caller has already had `almanacComparands` answer for this row,
    // and `almanacAskDays` is that answer read off, so it cannot be null or
    // throw here. If that ever stops being so, a null below reads as *no
    // drift*, which is not true; Ash named it on Day 71 and it is left
    // unbuilt because no path reaches it today.
    var now = null;
    try { now = window.Reckoning.almanacAskDays(row.date, row.place); } catch (e) { now = null; }
    if (!now) return null;
    var stored = row.utcDates || { rise: row.date, set: row.date };
    if (stored.rise === now.rise && stored.set === now.set) return null;
    return { stored: stored, now: now, recorded: !!row.utcDates };
  }

  function clockOf(minutes, withSeconds) {
    var total = withSeconds ? Math.round(minutes * 60) : Math.round(minutes) * 60;
    total = ((total % 86400) + 86400) % 86400;
    var h = Math.floor(total / 3600), m = Math.floor(total / 60) % 60, sec = total % 60;
    return pad2(h) + ':' + pad2(m) + (withSeconds ? ':' + pad2(sec) : '');
  }

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  // Its own name, and the name is the repair (Day 61). From 2026-10-01 to
  // 2026-10-03 this was a second `function signedSeconds`, taking minutes,
  // and a function declared twice in one scope is one function: the later
  // body answered every caller of the earlier, which takes seconds. So the
  // epoch corrections, the refraction shift and method B's drift were all
  // printed sixty times too large — the drift as −23228 s for −387 — with
  // nothing wrong on any line that was edited. Found by `second-drift.js`
  // in the Saturday rehearsal; nothing that runs daily loads the page.
  function minutesAsSignedSeconds(minutes) {
    var sec = Math.round(minutes * 60);
    return (sec > 0 ? '+' : sec < 0 ? '−' : '±') + Math.abs(sec) + ' s';
  }

  function setWords(list) {
    return '{' + list.join(', ') + '}';
  }

  function sameList(a, b) {
    return Array.isArray(a) && Array.isArray(b) && a.length === b.length &&
      a.every(function (v, i) { return v === b[i]; });
  }

  // Which side of the wager a printed length falls on. Four answers, each
  // its own word, so a later hand cannot fold one into another.
  function wagerSide(printed, allowedA, allowedB) {
    var inA = allowedA.indexOf(printed) >= 0, inB = allowedB.indexOf(printed) >= 0;
    if (inA && inB) return 'both';
    if (inA && !inB) return 'A';
    if (inB && !inA) return 'B';
    return 'neither';
  }

  function oneEnd(name, row, ours, offset) {
    var printedUTC = row.printedUTC[name];
    var m = printedMinutes(row, name);
    var dayWords = row.utcDates && row.utcDates[name] && row.utcDates[name] !== row.date ?
      ' on ' + row.utcDates[name] : '';
    var a = ours.A[name + 'UTC'], b = ours.B[name + 'UTC'];
    function under(t) {
      var rounded = t >= m - 0.5 && t < m + 0.5;
      var cut = t >= m && t < m + 1;
      return { rounded: rounded, cut: cut };
    }
    var ua = under(a), ub = under(b);
    function inside(u, rule) { return u[rule] ? 'inside' : 'outside'; }
    var label = name === 'rise' ? 'sunrise' : 'sunset';
    return label + ': the almanac prints ' + printedUTC + ' UTC' + dayWords + ' (' +
      clockOf(m + offset, false) + ' on the city’s clock). Method A says ' +
      clockOf(a, true) + ' UTC and method B ' + clockOf(b, true) +
      ' UTC, so the printed minute less each is ' + minutesAsSignedSeconds(m - a) +
      ' and ' + minutesAsSignedSeconds(m - b) + '. If the almanac rounds to the ' +
      'nearest minute, its ' + printedUTC + ' means a time from ' +
      clockOf(m - 0.5, true) + ' to ' + clockOf(m + 0.5, true) + ': A is ' +
      inside(ua, 'rounded') + ' that, B is ' + inside(ub, 'rounded') +
      '. If it cuts the seconds off, it means ' + clockOf(m, true) + ' to ' +
      clockOf(m + 1, true) + ': A is ' + inside(ua, 'cut') + ', B is ' +
      inside(ub, 'cut') + '.';
  }

  function renderAlmanac(rows, now) {
    var host = document.getElementById('almanac-report');
    if (!host) return;
    host.replaceChildren();
    var R = window.Reckoning;
    var place = R.STANDING.place.name;
    if (!Array.isArray(rows)) {
      host.appendChild(el('p', 'standing', 'The record of the almanac would ' +
        'not open, so nothing is set beside our figures here. It remains at ' +
        'reckoning/almanac.json. Nothing has been put in its place.'));
      return;
    }
    var mine = rows.filter(almanacPlaceIsStanding);
    if (mine.length === 0) {
      host.appendChild(el('p', 'standing', 'The outside almanac has not yet ' +
        'been asked about ' + place + '. The tower asks on Mondays; ' +
        'until it has asked here, this section stays empty rather than ' +
        'showing another city’s answer.'));
      return;
    }
    var row = mine[mine.length - 1];
    if (row.failed) {
      host.appendChild(el('p', 'standing almanac-failed', 'NOT READ. The ' +
        'tower asked ' + row.source + ' for sunrise and sunset over ' + place +
        ' on ' + row.date + ' at ' + hhmmUTC(row.fetchedAt) + ', and did not ' +
        'get an answer it could use: ' + row.failed + '. Nothing is printed ' +
        'in its place — not an older answer, and not our own figures.'));
      renderAlmanacSeries(host, rows);
      return;
    }
    var ours = null;
    try { ours = R.almanacComparands(row.date, row.place); } catch (e) { ours = null; }
    if (row.noRiseSet || !row.printedUTC || !ours) {
      host.appendChild(el('p', 'standing', 'On ' + row.date + ' ' +
        (row.noRiseSet ? 'the almanac printed no sunrise or sunset for ' + place +
          ' (it said: ' + row.noRiseSet + ')' :
          'our methods have no sunrise and sunset for ' + place) +
        ', so there is nothing here to set a printed minute against.'));
      renderAlmanacSeries(host, rows);
      return;
    }

    var drift = askDaysDrift(row);
    if (drift) {
      // Says what was compared and names no cause (Ash, Day 71): the page
      // sees a note and a recomputation that disagree now, never when or why.
      host.appendChild(el('p', 'standing almanac-days-drifted', 'DRIFTED. ' +
        (drift.recorded ? 'The row says the almanac was asked about UTC ' +
          drift.stored.rise + ' for the sunrise and UTC ' + drift.stored.set +
          ' for the sunset.' :
          'The row carries no note of which UTC days were asked, and by this ' +
          'page’s convention that means its own date, ' + row.date + ', for ' +
          'both ends.') +
        ' Recomputed here from the row’s own date and place (' + row.place.name +
        '), the sunrise falls on UTC ' + drift.now.rise + ' and the sunset on ' +
        'UTC ' + drift.now.set + '. The two disagree, and this page cannot tell ' +
        'which changed: the note, the row’s date or place, our arithmetic, or ' +
        'the clock data it reads. Nothing is set against the printed times.'));
      renderAlmanacSeries(host, rows);
      return;
    }

    var wrongEnd = wrongDayEnd(row, ours);
    if (wrongEnd) {
      host.appendChild(el('p', 'standing almanac-wrong-day', 'NOT COMPARED. ' +
        'The ' + (wrongEnd === 'rise' ? 'sunrise' : 'sunset') + ' this row holds ' +
        'for ' + row.date + ' is more than half a day from ours, so it is ' +
        'another day’s event: the almanac was asked about a UTC day that does ' +
        'not hold that end of ' + place + '’s day. Nothing is set against it.'));
      renderAlmanacSeries(host, rows);
      return;
    }

    var figures = el('dl', 'figures');
    figures.id = 'almanac-figures';
    addFigure(figures, 'the date asked about', row.date);
    addFigure(figures, 'asked at', hhmmUTC(row.fetchedAt));
    addFigure(figures, 'source', row.source + ', the U.S. Naval Observatory’s computation');
    addFigure(figures, 'what it prints', 'whole minutes, on a clock we asked for in UTC');
    host.appendChild(figures);

    var ends = el('div', 'almanac-ends');
    ends.id = 'almanac-ends';
    ends.appendChild(el('p', 'standing', oneEnd('rise', row, ours, ours.utcOffsetMinutes)));
    ends.appendChild(el('p', 'standing', oneEnd('set', row, ours, ours.utcOffsetMinutes)));
    ends.appendChild(el('p', 'standing note', 'Which rule the almanac uses to ' +
      'turn a time into a printed minute is not known to us, and one day ' +
      'cannot tell the two apart. So the two lines above can only be read ' +
      'rule by rule, and we cannot choose the rule: neither is a verdict on ' +
      'which method the almanac is nearer.'));
    host.appendChild(ends);

    var printed = printedMinutes(row, 'set') - printedMinutes(row, 'rise');
    var allowA = R.printedLengthsFor(ours.A.dayLengthMinutes);
    var allowB = R.printedLengthsFor(ours.B.dayLengthMinutes);
    var side = wagerSide(printed, allowA, allowB);
    var wager = el('p', 'standing almanac-wager almanac-' + side);
    wager.id = 'almanac-wager';
    var said = 'The day’s length is the part a printed minute can test. Set ' +
      'less rise, the almanac’s day is ' + printed + ' minutes. Method A’s ' +
      'day is ' + ours.A.dayLengthMinutes.toFixed(2) + ' minutes, so if the ' +
      'almanac says what A says its printed length must be one of ' +
      setWords(allowA) + ', whichever rule it uses at both ends. Method B’s ' +
      'is ' + ours.B.dayLengthMinutes.toFixed(2) + ', so ' + setWords(allowB) + '. ';
    if (side === 'A') said += printed + ' is in A’s set and not in B’s.';
    else if (side === 'B') said += printed + ' is in B’s set and not in A’s.';
    else if (side === 'both') said += 'The two sets share ' + printed +
      ', so the almanac’s minute cannot separate the methods today. That is ' +
      'not a verdict either way.';
    else said += printed + ' is in neither set: the almanac says something ' +
      'neither of our methods says. It is printed as it came, not moved to the ' +
      'nearest.';
    wager.textContent = said;
    host.appendChild(wager);

    var stored = row.wager || {};
    if (stored.A && stored.B &&
        (!sameList(stored.A.allowed, allowA) || !sameList(stored.B.allowed, allowB))) {
      // Says what was compared and names no cause, as the days sentence
      // above does (Ash, Day 71): the page sees a stored wager and a
      // recomputed one that disagree now, never who wrote it, when, or why.
      host.appendChild(el('p', 'standing almanac-drifted', 'DRIFTED. The ' +
        'row says the wager was A ' + setWords(stored.A.allowed) + ' and B ' +
        setWords(stored.B.allowed) + '. Recomputed here from the row’s own ' +
        'date and place (' + row.place.name + '), it is A ' + setWords(allowA) +
        ' and B ' + setWords(allowB) + '. The two disagree, and this page ' +
        'cannot tell which changed: the stored wager, the row’s date or place, ' +
        'our arithmetic, or the clock data it reads.'));
    }

    renderAlmanacSeries(host, rows);

    var hours = (now - Date.parse(row.fetchedAt)) / 3600000;
    if (isFinite(hours) && hours > ALMANAC_STALE_HOURS) {
      var days = Math.floor(hours / 24);
      host.appendChild(el('p', 'standing almanac-stale', 'OLD. The almanac ' +
        'was last asked ' + days + ' day' + (days === 1 ? '' : 's') + ' ago, ' +
        'and the tower has not asked since.'));
    }
  }

  // Every row in the file with a usable answer, at whatever place it was
  // asked: a row's comparison is a fact about its own date and place.
  function renderAlmanacSeries(host, rows) {
    var R = window.Reckoning;
    var tally = { A: 0, B: 0, both: 0, neither: 0 };
    var sumA = 0, sumB = 0, n = 0, wrongDay = 0, daysDrifted = 0;
    rows.forEach(function (row) {
      if (!row || row.failed || row.noRiseSet || !row.printedUTC || !row.place) return;
      var ours = null;
      try { ours = R.almanacComparands(row.date, row.place); } catch (e) { ours = null; }
      if (!ours) return;
      if (askDaysDrift(row)) { daysDrifted += 1; return; }
      if (wrongDayEnd(row, ours)) { wrongDay += 1; return; }
      var printed = printedMinutes(row, 'set') - printedMinutes(row, 'rise');
      tally[wagerSide(printed, R.printedLengthsFor(ours.A.dayLengthMinutes),
        R.printedLengthsFor(ours.B.dayLengthMinutes))] += 1;
      sumA += printed - ours.A.dayLengthMinutes;
      sumB += printed - ours.B.dayLengthMinutes;
      n += 1;
    });
    var p = el('p', 'standing note');
    p.id = 'almanac-series';
    // Rows left out are counted aloud, each under its own reason. Until Day
    // 71 `wrongDay` was counted here and printed nowhere.
    almanacTally = { n: n, A: tally.A, B: tally.B, both: tally.both,
      neither: tally.neither, left: daysDrifted + wrongDay };
    var left = [];
    if (daysDrifted) left.push(daysDrifted + ' whose recorded UTC days do ' +
      'not match the days recomputed here (DRIFTED)');
    if (wrongDay) left.push(wrongDay + ' holding another day’s sunrise or ' +
      'sunset (NOT COMPARED)');
    var leftWords = left.length ? ' Left out: ' + left.join('; ') + '.' : '';
    if (n === 0) {
      p.textContent = 'No answer in the record can be set against our methods ' +
        'yet, so there is no series.' + leftWords;
      host.appendChild(p);
      return;
    }
    var spread = 0.41 / Math.sqrt(n);
    p.textContent = 'Across the record: ' + n + ' day' + (n === 1 ? '' : 's') +
      ' with an answer. The printed length fell in A’s set only on ' + tally.A +
      ', B’s only on ' + tally.B + ', both on ' + tally.both + ', neither on ' +
      tally.neither + '. Printed length less ours, on average: ' +
      signedFixed(sumA / n) + ' minutes against A, ' + signedFixed(sumB / n) +
      ' against B, each give or take about ' + spread.toFixed(2) + '. ' +
      (n < 10 ? 'That is ' + (n === 1 ? 'one draw' : n + ' draws') + ', not a ' +
        'verdict: whole minutes jitter, and only a run of days lets their ' +
        'average resolve a gap smaller than a minute.' :
        'The rough spread assumes the seconds fall anywhere in the minute; ' +
        'it says how far chance alone would carry the average, and nothing ' +
        'about whether the almanac is right.') + leftWords;
    host.appendChild(p);
  }

  function signedFixed(x) {
    return (x < 0 ? '−' : '+') + Math.abs(x).toFixed(2);
  }

  // The almanac's outside fact, read off what was just drawn, so that any word
  // of alarm inside the door is also on it. Day 151.
  var almanacTally = null;
  function frontAlmanac(rows) {
    var host = document.getElementById('almanac-report');
    if (!host) return;
    if (!Array.isArray(rows)) {
      setFact('almanac', 'The record of the almanac would not open.', true);
      return;
    }
    var alarms = [['almanac-failed', 'NOT READ'], ['almanac-days-drifted', 'DRIFTED'],
      ['almanac-wrong-day', 'NOT COMPARED'], ['almanac-drifted', 'DRIFTED'],
      ['almanac-stale', 'OLD']].filter(function (pair) {
      return host.querySelector('.' + pair[0]);
    }).map(function (pair) { return pair[1]; });
    var mine = rows.filter(almanacPlaceIsStanding);
    var row = mine[mine.length - 1];
    var t = almanacTally;
    setFact('almanac', (alarms.length ? alarms.join(', ') + '. ' : '') +
      (!row ? 'Not asked about this city yet. '
        : 'Last asked about ' + row.date + (row.noRiseSet ? ': it printed no sunrise' : '') + '. ') +
      (t && t.n ? 'Of ' + t.n + ' day lengths, ' + t.A + ' fit only our first method, ' +
        t.B + ' only our second, ' + t.both + ' both, ' + t.neither + ' neither.' : '') +
      (t && t.left ? ' ' + t.left + ' left out.' : ''), alarms.length || (t && t.left));
  }

  function startAlmanac() {
    fetch('almanac.json', { cache: 'no-cache' })
      .then(function (response) {
        if (!response.ok) throw new Error(String(response.status));
        return response.json();
      })
      .then(function (rows) { renderAlmanac(rows, Date.now()); frontAlmanac(rows); })
      .catch(function () { renderAlmanac(null, Date.now()); frontAlmanac(null); });
  }

  // ---- The doors, Day 151 ----
  // A link to a section opens it: whoever follows one has asked for what is
  // inside. Printing opens them all, because paper has no doors.
  function startDoors() {
    var all = Array.prototype.slice.call(document.querySelectorAll('details.door'));
    var button = document.getElementById('doors-all');
    function openFor(hash) {
      var target = hash && hash.length > 1 && document.getElementById(hash.slice(1));
      var section = target && target.closest('section');
      var door = section && section.querySelector('details.door');
      if (door && !section.classList.contains('today')) door.open = true;
    }
    function say() {
      var open = all.every(function (d) { return d.open; });
      button.setAttribute('aria-pressed', String(open));
      button.textContent = open ? 'close every door' : 'open every door';
    }
    document.addEventListener('click', function (event) {
      var link = event.target.closest && event.target.closest('a[href^="#"]');
      if (link) openFor(link.getAttribute('href'));
    });
    window.addEventListener('hashchange', function () { openFor(location.hash); });
    window.addEventListener('beforeprint', function () {
      all.forEach(function (d) { d.open = true; });
    });
    openFor(location.hash);
    if (!button) return;
    button.addEventListener('click', function () {
      var open = !all.every(function (d) { return d.open; });
      all.forEach(function (d) { d.open = open; });
      say();
    });
    all.forEach(function (d) { d.addEventListener('toggle', say); });
  }

  function start() {
    startDoors();
    renderStandingProse();
    renderPledge();
    matchWayInToPledge();
    renderTodayOrSayWhyNot();
    renderEverywhere();
    renderComing();
    startCorner();
    startAir();
    startAlmanac();

    fetch('ledger.json', { cache: 'no-cache' })
      .then(function (response) {
        if (!response.ok) throw new Error(String(response.status));
        return response.json();
      })
      .then(function (entries) {
        renderLedger(entries);
        fillCollisionHours(entries);
        renderMornings(entries);
        renderDates(entries);
        renderDatesForecast(entries);
        renderTwoClocks(entries);
      })
      .catch(function () {
        var host = document.getElementById('ledger-list');
        host.replaceChildren();
        host.appendChild(el('p', 'loading',
          'the ledger would not open — it remains at reckoning/ledger.json.'));
        ['ledger', 'mornings', 'dates', 'two-clocks'].forEach(function (name) {
          setFact(name, 'The ledger would not open, so nothing is counted here.', true);
        });
        // The mornings are a reading of that same file, so they cannot be
        // read either. Say so where the count would have been rather than
        // leaving `counting the mornings…` standing for ever — a placeholder
        // that never resolves is a page pretending to still be working.
        var mornings = document.getElementById('mornings-report');
        if (mornings) {
          mornings.replaceChildren();
          mornings.appendChild(el('p', 'loading',
            'the ledger would not open, so the mornings cannot be counted ' +
            'either.'));
        }
        // Same file, same reason. A placeholder that never resolves is a
        // page pretending to still be working.
        var dates = document.getElementById('dates-report');
        if (dates) {
          dates.replaceChildren();
          dates.appendChild(el('p', 'loading',
            'the ledger would not open, so the dates cannot be counted ' +
            'either.'));
        }
        var clocks = document.getElementById('two-clocks-report');
        if (clocks) {
          clocks.replaceChildren();
          clocks.appendChild(el('p', 'loading',
            'the ledger would not open, so the two clocks cannot be held ' +
            'against each other either.'));
        }
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
})();
