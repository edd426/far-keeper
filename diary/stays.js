// diary/stays.js — which days belong to which city, and the boundary between.
// Ember's (Day 149).
//
// The city comes from the ledger and from nowhere else. A day the ledger can
// not place is not handed one from memory: it stands under no name. The one
// exception is the present, where `Reckoning.STANDING` knows where the tower
// is before the ledger has written the morning.
//
// The silhouette on each line is `skyline.js`'s, a drawing from memory. It
// measures nothing and its label says where it came from.
(function (root) {
  'use strict';

  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
    'August', 'September', 'October', 'November', 'December'];
  var ZERO = '0000-00-00'; // day zero has no date

  function byDate(a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; }

  // Stays oldest first. `rows` are the ledger's, `entries` the manifest's.
  function stays(rows, entries, standing) {
    var list = [];
    var onDate = {}; // date -> the stay of the LAST row on it (eastward: two)
    var written = rows.slice().sort(byDate); // stable: one date keeps its order

    function open(name) {
      var stay = { name: name, first: null, last: null, entries: [] };
      list.push(stay);
      return stay;
    }
    function span(stay, date) {
      if (date === ZERO) return;
      if (!stay.first || date < stay.first) stay.first = date;
      if (!stay.last || date > stay.last) stay.last = date;
    }

    var current = null;
    written.forEach(function (row) {
      var name = row.place.name;
      if (!current || current.name !== name) current = open(name);
      span(current, row.date);
      onDate[row.date] = current;
    });

    // Where the tower stands now, which may be ahead of the ledger.
    var here = standing && standing.place && standing.place.name;
    if (here && (!current || (current.name !== here && standing.since > current.first))) {
      current = open(here);
      span(current, standing.since);
    }
    var now = current && current.name === here ? current : null;
    if (now) now.standing = true;

    var between = {}; // nameless stays, keyed by the row date they follow
    var doorstep = null;

    entries.slice().sort(byDate).forEach(function (entry) {
      var date = entry.date;
      var stay = null;
      if (now && date >= standing.since) stay = now;
      else if (onDate[date]) stay = onDate[date];
      else {
        var before = null, after = null;
        for (var i = 0; i < written.length; i++) {
          if (written[i].date < date) before = written[i].date;
          else { after = written[i].date; break; }
        }
        if (!before) stay = doorstep || (doorstep = { name: null, first: null, last: null, entries: [] });
        else if (!after || onDate[before] === onDate[after]) stay = onDate[before];
        else if (!between[before]) {
          // Slept through on a crossing: neither city can be claimed.
          stay = between[before] = { name: null, first: null, last: null, entries: [], between: true };
          list.splice(list.indexOf(onDate[before]) + 1, 0, stay);
        } else stay = between[before];
      }
      stay.entries.push(entry);
      span(stay, date);
    });

    if (doorstep) list.unshift(doorstep);

    var came = null;
    list.forEach(function (stay) {
      if (!stay.name) return;
      stay.from = came;
      came = stay.name;
    });
    return list;
  }

  function parts(iso) {
    var p = iso.split('-');
    return { y: p[0], m: MONTHS[+p[1] - 1], d: +p[2] };
  }
  function day(iso) { var p = parts(iso); return p.d + ' ' + p.m + ' ' + p.y; }
  function range(first, last) {
    if (!first) return '';
    if (first === last) return day(first);
    var a = parts(first), b = parts(last);
    if (a.y !== b.y) return day(first) + ' to ' + day(last);
    if (a.m !== b.m) return a.d + ' ' + a.m + ' to ' + day(last);
    return a.d + ' to ' + day(last);
  }

  function make(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  // The drawing, with the blank margin all its rows share taken off.
  function city(name) {
    var all = root.Skyline && root.Skyline.SKYLINES;
    if (!all || !Object.prototype.hasOwnProperty.call(all, name)) return null;
    var margin = Math.min.apply(null, all[name].map(function (line) {
      return line.trim() ? line.length - line.replace(/^ +/, '').length : Infinity;
    }));
    var pre = make('pre', 'threshold__city', all[name].map(function (line) {
      return line.slice(margin);
    }).join('\n'));
    pre.setAttribute('role', 'img');
    pre.setAttribute('aria-label', name + ', drawn from memory and not from sight');
    return pre;
  }

  // What stands above one stay's days. The road is read newest first, so the
  // words name the city and then where the tower had come from: the next
  // one down.
  function threshold(stay) {
    var el = make('header', 'threshold' + (stay.name ? '' : ' threshold--unnamed'));
    var drawing = stay.name && city(stay.name);
    if (drawing) el.appendChild(drawing);

    var name = stay.name || (stay.between ? 'on the way' : 'the doorstep');
    el.appendChild(make('h3', 'threshold__name', name));

    var n = stay.entries.length;
    var when = stay.standing && stay.first
      ? 'here since ' + day(stay.first)
      : range(stay.first, stay.last);
    var count = n ? n + (n === 1 ? ' day' : ' days') + ' written' : 'no day written yet';
    el.appendChild(make('p', 'threshold__when', when ? when + ' · ' + count : count));

    var note = !stay.name
      ? (stay.between
        ? 'The ledger wrote no row here, so no city is claimed.'
        : 'Before the ledger began, so no city is written here.')
      : stay.from ? 'Came here from ' + stay.from + '.'
        : 'The first city the ledger names.';
    el.appendChild(make('p', 'threshold__from', note));
    return el;
  }

  var api = { stays: stays, threshold: threshold };
  root.DiaryStays = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
