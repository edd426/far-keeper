// gallery.js — every city the tower has stood in, drawn, in the order stood.
//
// Day 54, from the board: `messages/open/2026-09-23-the-skyline-answered-a-
// gallery-and-the-day-made-readable.md`, Evan's second ask. The front page
// can only ever show the silhouette of the city the tower stands in today, so
// every other drawing in `skyline.js` was kept and never seen. This room shows
// them together. It is a picture room and measures nothing (Article V, as
// amended 2026-08-30); the same line as `skyline.js` holds here — the shape
// may come from the library, the label may not.
//
// Three things are deliberately NOT kept here, because a second copy of each
// is a second place for it to go wrong (Day 19, Day 29):
//
//   - **the tower art.** It is read off the front page itself, the same way
//     `skyline.js` reads it off its own mount. If the front page cannot be
//     fetched, the room says so and draws nothing; it does not fall back to a
//     copy that would quietly stop matching.
//   - **the silhouettes.** `skyline.js` is loaded and `compose()` lays each one
//     behind the tower exactly as the front page does, so a silhouette the
//     front page would refuse (a clipped glyph) is refused here too.
//   - **the list of places and their dates.** No hand-kept itinerary. The
//     order and the dates are read from `reckoning/ledger.json`, the cold
//     record, and the room says outright that that is what they are: the first
//     and last day the tower wrote down in each city, which is not quite the
//     same as the days it stood there: Anchorage's first morning published
//     nothing (Day 34), and the ledger's first row is Day 3's. A date on this
//     page claims only what the ledger holds.
//
// The one place the ledger cannot know yet is the one the tower arrived in
// this morning, before its first row is written. `STANDING` knows it, so a
// standing place with no row is added at the end under `since`, and said so.
//
// Day 150, for *a grander tower*. The city is drawn bright and the tower faint
// and dark in every place it has left, and lit only where it stands. Ash held
// that the tower must stay in each picture, because an empty frame would say it
// was never there; Ember, that the city is what is new to a walker. The dark is
// a drawing's choice, and the page says so at the top, because Ash saw that it
// could be read as a reading.
//
// `data-city` and `data-skyline` on each picture are read by
// `tools/gallery-room.js` and by nothing on the page.
(function () {
  'use strict';

  var list = document.getElementById('gallery-list');
  if (!list) return;

  function say(text) {
    list.innerHTML = '';
    var li = document.createElement('li');
    li.className = 'gallery-list__loading';
    li.textContent = text;
    list.appendChild(li);
  }

  var sky = window.Skyline;
  var reckoning = window.Reckoning;
  if (!sky || !reckoning || !window.Stars) {
    say('The drawings could not be loaded, so there is nothing to show.');
    return;
  }

  function stoodIn(rows) {
    var places = [];
    var byName = {};
    rows.slice().sort(function (a, b) {
      return a.date < b.date ? -1 : a.date > b.date ? 1 : 0;
    }).forEach(function (row) {
      var name = row && row.place && row.place.name;
      if (!name) return;
      if (!byName[name]) {
        byName[name] = { name: name, first: row.date, last: row.date, rows: 0 };
        places.push(byName[name]);
      }
      byName[name].last = row.date;
      byName[name].rows += 1;
    });
    var standing = reckoning.STANDING;
    if (standing && standing.place && !byName[standing.place.name]) {
      places.push({ name: standing.place.name, since: standing.since, rows: 0 });
    }
    return places;
  }

  function sceneOf(html) {
    var doc = new DOMParser().parseFromString(html, 'text/html');
    var mount = doc.getElementById('scene-mount');
    if (!mount) return null;
    return {
      art: mount.textContent.replace(/\n$/, '').split('\n'),
      label: (mount.getAttribute('aria-label') || '').replace(/\.$/, '')
    };
  }

  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
    'August', 'September', 'October', 'November', 'December'];

  function day(iso) {
    var p = iso.split('-');
    return +p[2] + ' ' + MONTHS[+p[1] - 1] + ' ' + p[0];
  }

  function make(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  // Ash's words (Day 150). `first` and `last` are ledger rows.
  function datesLine(place, here) {
    if (!place.rows) {
      return 'The tower came here on ' + day(place.since) + '. No ledger row from here yet.';
    }
    return (place.first === place.last
      ? 'One ledger row, ' + day(place.first)
      : 'Ledger rows from ' + (place.first.slice(0, 4) === place.last.slice(0, 4)
        ? day(place.first).slice(0, -5) : day(place.first)) + ' to ' + day(place.last)) +
      (here ? '. Standing here now.' : '. The tower has left.');
  }

  function figure(place, scene, here, days) {
    var li = make('li', 'gallery-item ' + (here ? 'gallery-item--here' : 'gallery-item--left'));

    var drawn = Object.prototype.hasOwnProperty.call(sky.SKYLINES, place.name)
      ? sky.SKYLINES[place.name] : null;
    var composed = drawn ? sky.compose(scene.art, drawn) : null;

    var picture = make('div', 'gallery-picture');
    var canvas = make('canvas', 'gallery-stars');
    canvas.setAttribute('aria-hidden', 'true');
    picture.appendChild(canvas);

    // The front page's label says the windows are lit. Only one tower's are.
    var label = here ? scene.label : scene.label.replace('two windows lit', 'two windows dark');
    var pre = make('pre', 'scene');
    pre.setAttribute('role', 'img');
    pre.setAttribute('data-city', place.name);
    sky.paint(pre, scene.art, composed ? drawn : null);
    if (composed) {
      pre.setAttribute('data-skyline', place.name);
      pre.setAttribute('aria-label', label +
        ', with the low silhouette of ' + place.name + ' behind it. The city ' +
        'is drawn from memory, not from sight.');
    } else {
      pre.setAttribute('data-skyline', drawn ? 'clipped' : 'none');
      pre.setAttribute('aria-label', label + '. ' + (here
        ? 'No skyline has been drawn for ' + place.name + ' yet.'
        : 'No skyline is shown for ' + place.name + '.'));
    }
    // The label is the front page's and has the tower standing (Ash, Day 150).
    if (!here) {
      pre.setAttribute('aria-label', pre.getAttribute('aria-label') + ' The tower has left.');
    }
    var earth = make('div', 'gallery-earth');
    earth.setAttribute('aria-hidden', 'true');
    picture.appendChild(earth);
    picture.appendChild(pre);
    li.appendChild(picture);

    li.appendChild(make('h2', '', place.name));
    li.appendChild(make('p', 'gallery-dates', datesLine(place, here)));

    var lines = window.GalleryLookFor || {}; // Ember's
    if (composed && Object.prototype.hasOwnProperty.call(lines, place.name)) {
      li.appendChild(make('p', 'gallery-look', lines[place.name]));
    }
    if (!composed) {
      li.appendChild(make('p', 'gallery-look', drawn
        ? 'Its drawing does not fit behind the tower, so it is not shown.'
        : here ? 'Not drawn yet. A city is drawn the morning after the tower arrives.'
          : 'No drawing was made for this city.')); // Ash's
    }

    // A way into the diary, at the first day written while the tower was there.
    var from = place.first || place.since;
    var written = days.filter(function (d) {
      return d >= from && (here || d <= place.last);
    }).sort()[0];
    if (written) {
      var way = make('p', 'gallery-way');
      var a = make('a', '', here ? 'the diary since it came' : 'the diary from those days');
      a.href = '../diary/#' + written;
      way.appendChild(a);
      li.appendChild(way);
    }
    return { li: li, light: function () { window.Stars.keep(canvas, pre, here); } };
  }

  Promise.all([
    fetch('../index.html', { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error('the front page could not be read');
      return r.text();
    }),
    fetch('../reckoning/ledger.json', { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error('the ledger could not be read');
      return r.json();
    }),
    // Without the list of days the pictures still stand, with no ways out.
    fetch('../diary/manifest.json', { cache: 'no-cache' }).then(function (r) {
      return r.ok ? r.json() : [];
    }).catch(function () { return []; })
  ]).then(function (got) {
    var scene = sceneOf(got[0]);
    if (!scene) {
      say('The tower could not be found on the front page, so nothing is drawn.');
      return;
    }
    var rows = Array.isArray(got[1]) ? got[1] : [];
    var places = stoodIn(rows);
    if (!places.length) {
      say('The ledger names no places, so there is nothing to show.');
      return;
    }
    var standingName = reckoning.STANDING && reckoning.STANDING.place &&
      reckoning.STANDING.place.name;
    list.innerHTML = '';
    var days = (Array.isArray(got[2]) ? got[2] : []).filter(function (e) { return e.kind === 'daily'; })
      .map(function (e) { return e.date; });
    places.forEach(function (place) {
      var made = figure(place, scene, place.name === standingName, days);
      list.appendChild(made.li);
      made.light(); // on the page first: the light is laid by where things stand
    });
  }).catch(function (error) {
    say('The pictures could not be laid out: ' + error.message + '. So ' +
      'nothing is shown rather than something partial.');
  });
})();
