// diary/diary.js — the diary, read inside the tower (Day 149).
//
// The page opens on the newest day, whole. Under it is a door to the day
// before and the day after, and under that the road: every day, city by city,
// newest first. `#2026-09-14` opens that day, so a day can be linked to.
//
// The Markdown files remain the diary. `entry.js` lays one out; `stays.js`
// (Ember's) says which days belong to which city, from the ledger. The line
// at the top is Ash's. Until this day every row linked to a raw text file and
// said its day twice.
(function () {
  'use strict';

  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
    'August', 'September', 'October', 'November', 'December'];
  var WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  // Ash's words (Day 149). The page fills in what is in braces: today by the
  // clock at the standing place, the way the front page reads it. Early in a
  // morning that is one ahead of the newest entry, and the line is true then
  // too. Someone who followed a link to one day did not see it open on the
  // newest, so they are told it another way (Ash found that, breaking it).
  var LINE = 'Day {day}, {date}, {city}. {count} days are written here. ';
  var PLAIN = 'The diary opens on its newest day, and Day 1 is the way back.';
  var LINKED = 'Opened plain, the diary shows its newest day, and Day 1 is the way back.';
  var DAY_ONE = '2026-08-04';

  var room = document.getElementById('entry');
  var doors = document.getElementById('entry-doors');
  var road = document.getElementById('road');
  if (!room || !doors || !road) return;

  var entries = [];   // oldest first
  var asked = 0;      // so a slow page cannot land on top of a later one

  function make(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function longDate(iso) {
    var d = new Date(iso + 'T00:00:00Z');
    return WEEK[d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()];
  }

  function dayName(entry) {
    return entry.day === 0 ? 'Day zero' : 'Day ' + entry.day;
  }

  // Titles are written `Day 41 — a name`. The row already says the day.
  function bare(entry) {
    return (entry.title || '').replace(/^Day (?:\d+|zero)\s*[—–:-]\s*/i, '') || entry.date;
  }

  function said(text) {
    room.replaceChildren(make('p', 'entry__quiet', text));
  }

  function door(entry, rel, word) {
    if (!entry) return make('span', 'entry-door entry-door--none');
    var a = make('a', 'entry-door entry-door--' + rel);
    a.href = '#' + entry.date;
    a.rel = rel;
    a.appendChild(make('span', 'entry-door__way', word + ' · ' + dayName(entry)));
    a.appendChild(make('span', 'entry-door__name', bare(entry)));
    return a;
  }

  function mark(date) {
    road.querySelectorAll('a[data-date]').forEach(function (a) {
      if (a.dataset.date === date) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  }

  async function open(entry) {
    var turn = asked += 1;
    var at = entries.indexOf(entry);
    var text;
    try {
      var response = await fetch(entry.path, { cache: 'no-cache' });
      if (!response.ok) throw new Error(String(response.status));
      text = await response.text();
    } catch (_) {
      if (turn !== asked) return;
      said(dayName(entry) + ' would not open. Its file is ' + entry.path + '.');
      room.dataset.date = '';
      return;
    }
    if (turn !== asked) return;

    var head = make('header', 'entry__head');
    head.appendChild(make('p', 'entry__when', entry.day === 0
      ? dayName(entry) + ' · before the first morning'
      : dayName(entry) + ' · ' + longDate(entry.date) + ' ' + entry.date.slice(0, 4)));
    head.appendChild(make('h2', 'entry__name', bare(entry)));
    var body = make('div', 'entry__body');
    window.DiaryEntry.lay(text, body);
    var foot = make('p', 'entry__file');
    var file = make('a', '', 'the file as it was written');
    file.href = entry.path;
    foot.appendChild(file);
    room.replaceChildren(head, body, foot);
    room.dataset.date = entry.date;

    doors.replaceChildren(door(entries[at - 1], 'prev', 'the day before'),
      door(entries[at + 1], 'next', 'the day after'));
    doors.hidden = false;
    mark(entry.date);
    document.title = 'the far keeper — ' + dayName(entry);
  }

  function wanted() {
    var date = decodeURIComponent(location.hash.slice(1));
    return entries.find(function (e) { return e.date === date; }) || null;
  }

  function layRoad(stays) {
    var mount = document.getElementById('road-stays');
    stays.slice().reverse().forEach(function (stay) {
      var part = make('section', 'road__stay');
      part.appendChild(window.DiaryStays.threshold(stay));
      var days = make('ol', 'road__days');
      days.reversed = true;
      stay.entries.slice().reverse().forEach(function (entry) {
        var li = make('li');
        var a = make('a');
        a.href = '#' + entry.date;
        a.dataset.date = entry.date;
        a.appendChild(make('span', 'road__day', dayName(entry)));
        a.appendChild(make('span', 'road__name', bare(entry)));
        li.appendChild(a);
        days.appendChild(li);
      });
      part.appendChild(days);
      mount.appendChild(part);
    });
    road.hidden = false;
  }

  function sayLine() {
    var today = window.Reckoning.todayAt(window.Reckoning.STANDING.place.zone);
    var blanks = {
      day: Math.round((Date.parse(today) - Date.parse(DAY_ONE)) / 86400000) + 1,
      date: longDate(today),
      city: window.Reckoning.STANDING.place.name,
      // Day zero is Evan's letter, left before there was a day to write.
      count: entries.filter(function (e) { return e.day > 0; }).length
    };
    var line = document.getElementById('diary-line');
    line.textContent = (LINE + (wanted() ? LINKED : PLAIN)).replace(/\{(\w+)\}/g, function (_, k) { return blanks[k]; });
    line.hidden = false;
  }

  async function json(path) {
    var response = await fetch(path, { cache: 'no-cache' });
    if (!response.ok) throw new Error(path + ' ' + response.status);
    return response.json();
  }

  (async function () {
    try {
      entries = (await json('manifest.json'))
        .filter(function (e) { return e.kind === 'daily'; })
        .sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    } catch (_) {
      said('The list of days could not be read, so no day can be opened here.');
      return;
    }
    if (!entries.length) { said('No entries yet.'); return; }

    sayLine();
    var one = entries.find(function (e) { return e.day === 1; }) || entries[0];
    document.getElementById('way-first').href = '#' + one.date;
    document.getElementById('diary-ways').hidden = false;

    window.addEventListener('hashchange', async function () {
      var entry = wanted();
      if (!entry) return;             // `#road` is the browser's to handle
      await open(entry);
      if (room.dataset.date !== entry.date) return;
      room.focus({ preventScroll: true });
      room.scrollIntoView({ block: 'start' });
    });

    var asking = wanted();
    var first = open(asking || entries[entries.length - 1]);

    // The road needs the ledger. Without it the days are still all here, in
    // one stretch with no city over it, and the page says why.
    try {
      var rows = await json('../reckoning/ledger.json');
      layRoad(window.DiaryStays.stays(rows, entries, window.Reckoning.STANDING));
    } catch (_) {
      document.getElementById('road-stays').replaceChildren(make('p', 'entry__quiet',
        'The ledger could not be read, so the days are not sorted by city.'));
      window.DiaryStays = { threshold: function () { return document.createComment(''); } };
      layRoad([{ entries: entries }]);
    }
    await first;
    mark(room.dataset.date);
    if (asking) room.scrollIntoView({ block: 'start' });
    else if (location.hash === '#road') road.scrollIntoView({ block: 'start' });
  })();
})();
