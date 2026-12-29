// sun-line.js — the noon sun under the line, one mark a day. Ember's.
//
// A drawing from the instrument's arithmetic (Reckoning, method A), and it
// says so on its face. Fills every [data-sun-line="full"|"strip"].
// Load reckoning/reckoning.js first.
//
// How to read the geometry: the line is the sunrise line, not a level
// horizon. Each mark is one day's noon sun, hung from it by its NEAR edge.
// The gap is the distance in degrees, to one scale, PLUS a small constant.
// The constant is why a mark 0.02 degrees short of the line can never be
// drawn touching it, and it also means the drawing is NOT to scale near the
// line: small gaps look wider than they are, so gaps cannot be compared as
// ratios. The full drawing says so at its foot, and the label says it too.
(function (root) {
  'use strict';

  // The finished bowl stays up for this many mornings, counting the first
  // one the sun is back.
  var LINGER_DAYS = 7;
  var GAP = 2;          // px of clear air between any mark and the line
  var LONGEST = 366;    // no spell is walked further than this
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
                'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  function R() {
    return root.Reckoning ||
      (typeof require === 'function' ? require('./reckoning/reckoning.js') : null);
  }

  // The dark spell today belongs to, or has just left, with one lit day at
  // each end. null when there is no polar night to draw.
  function spell(today, place) {
    var r = R();
    function row(d) { return r.reckon(d, place); }
    function dark(d) { return row(d).never === 'risen'; }

    var anchor = null;
    for (var k = 0; k <= LINGER_DAYS && anchor === null; k++) {
      var d = r.shiftDate(today, -k);
      if (dark(d)) anchor = d;
    }
    if (anchor === null) return null;

    var first = anchor, last = anchor, n;
    for (n = 0; n < LONGEST && dark(r.shiftDate(first, -1)); n++) first = r.shiftDate(first, -1);
    for (n = 0; n < LONGEST && dark(r.shiftDate(last, 1)); n++) last = r.shiftDate(last, 1);

    var end = r.shiftDate(last, 1);
    var days = [];
    var line = null;
    for (var at = r.shiftDate(first, -1); at <= end; at = r.shiftDate(at, 1)) {
      var e = row(at);
      if (line === null && !e.never) line = 90 - e.working.horizonZenithDeg;
      days.push({ date: at, altitude: e.sunHighestDegrees, dark: e.never === 'risen' });
    }
    if (line === null) return null;
    return { place: place.name, line: line, days: days, today: today };
  }

  // What the full drawing says under itself: one line where there is room.
  var CAPTION = ['each mark is one day\u2019s noon sun', 'a drawing, from our arithmetic',
                 'the gap at the line is widened'];
  var ONE_LINE_FROM = 700;   // px

  // Pixels only. `full` leaves room under the bowl for the words.
  function layout(s, width, height, kind) {
    var n = s.days.length;
    var full = kind === 'full';
    // Air at both ends for the marks and the words; the line runs on to the edge.
    var margin = Math.max(16, width * 0.05);
    var step = (width - 2 * margin) / (n - 1);
    var radius = Math.max(1, Math.min(step * 0.36, full ? 7 : 3.5));
    var top = full ? 3 : 0;
    var bottom = height - (!full ? 24 : width < ONE_LINE_FROM ? 56 : 32);
    var up = 0, down = 0;
    s.days.forEach(function (d) {
      var over = d.altitude - s.line;
      if (d.dark) down = Math.max(down, -over); else up = Math.max(up, over);
    });
    var k = Math.max(0, bottom - top - 2 * (GAP + 2 * radius)) / (up + down || 1);
    var lineY = Math.ceil(top + GAP + 2 * radius + k * up);
    var marks = s.days.map(function (d, i) {
      var reach = GAP + radius + k * Math.abs(d.altitude - s.line);
      return {
        date: d.date, dark: d.dark, toCome: d.date > s.today,
        isToday: d.date === s.today,
        x: margin + i * step,
        y: d.dark ? lineY + reach : lineY - reach
      };
    });
    return { lineY: lineY, radius: radius, margin: margin, marks: marks };
  }

  function short(iso) {
    return Number(iso.slice(8, 10)) + ' ' + MONTHS[Number(iso.slice(5, 7)) - 1];
  }
  function long(iso) { return short(iso) + ' ' + iso.slice(0, 4); }

  function label(s) {
    var darkDays = s.days.filter(function (d) { return d.dark; });
    var now = null;
    s.days.forEach(function (d) { if (d.date === s.today) now = d; });
    return 'A drawing, from our arithmetic, not from sight. Each mark is the sun ' +
      'at noon over ' + s.place + ' on one day, from ' + long(s.days[0].date) + ' to ' +
      long(s.days[s.days.length - 1].date) + '. The line is where the sun ' +
      'would just show. The gap between a mark and the line is widened, so that ' +
      'none seems to touch it: near the line it is not to scale. ' + darkDays.length + ' marks hang below it: days ' +
      'with no sunrise. Marks for days still to come are hollow. ' +
      (now ? 'Today, ' + long(s.today) + ', is ' + (now.dark ? 'below' : 'above') + ' the line.'
           : 'The dark is over: today is ' + long(s.today) + '.');
  }

  var NS = 'http://www.w3.org/2000/svg';
  function node(name, attrs, text) {
    var el = root.document.createElementNS(NS, name);
    Object.keys(attrs).forEach(function (a) { el.setAttribute(a, attrs[a]); });
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function hide(el) {
    el.textContent = '';
    el.hidden = true;
    el.style.display = 'none';
  }

  function paint(el, s) {
    if (!s) return hide(el);
    var kind = el.getAttribute('data-sun-line') === 'full' ? 'full' : 'strip';
    el.textContent = '';       // so the box is measured without our last drawing
    el.hidden = false;
    el.style.display = 'block';
    var width = el.clientWidth;
    var height = el.clientHeight || (kind === 'full' ? 240 : 56);
    if (!width) return;
    var g = layout(s, width, height, kind);
    var size = kind === 'full' ? 11 : 9;

    var svg = node('svg', {
      width: width, height: height, viewBox: '0 0 ' + width + ' ' + height,
      role: 'img', 'aria-label': label(s), style: 'display:block;overflow:visible'
    });
    svg.appendChild(node('line', {
      'class': 'sun-line-line', x1: 0, x2: width, y1: g.lineY, y2: g.lineY,
      style: 'stroke:var(--rule, currentColor);stroke-width:1'
    }));

    g.marks.forEach(function (m) {
      // A hollow mark's stroke straddles its edge, so it is drawn that much
      // smaller and keeps the same clearance as a solid one.
      var stroke = m.toCome ? Math.min(1.2, g.radius * 0.6) : 0;
      svg.appendChild(node('circle', {
        'class': 'sun-line-mark', 'data-date': m.date,
        'data-dark': m.dark, 'data-to-come': m.toCome,
        cx: m.x, cy: m.y, r: g.radius - stroke / 2,
        style: m.toCome
          ? 'fill:none;stroke:var(--warm, currentColor);stroke-width:' + stroke
          : 'fill:var(--warm, currentColor)'
      }));
    });

    function words(x, y, anchor, text, colour, cls) {
      svg.appendChild(node('text', {
        'class': cls, x: x, y: y, 'text-anchor': anchor,
        style: 'fill:var(' + colour + ', currentColor);font-size:' + size + 'px;font-family:inherit'
      }, text));
    }

    g.marks.forEach(function (m) {
      if (!m.isToday) return;
      svg.appendChild(node('circle', {
        'class': 'sun-line-today', cx: m.x, cy: m.y,
        // never wide enough to reach the line
        r: g.radius + GAP - 0.75,
        style: 'fill:none;stroke:var(--ink, currentColor);stroke-width:1'
      }));
      var half = size * 1.6;   // half the word's width, in this type
      var x = Math.min(width - half, Math.max(half, m.x));
      // Under every mark the word spans, not only today's: its neighbours
      // hang lower on one side or the other.
      var floor = g.lineY;
      g.marks.forEach(function (o) {
        if (Math.abs(o.x - x) < half + g.radius) floor = Math.max(floor, o.y + g.radius);
      });
      floor = Math.max(floor, m.y + g.radius + GAP);
      words(x, floor + size, 'middle', 'today', '--ink', 'sun-line-word');
    });

    var base = height - 2;
    words(g.margin, base, 'start', short(s.days[0].date), '--dim', 'sun-line-word');
    var caption = kind !== 'full' ? [CAPTION[1]]
      : width < ONE_LINE_FROM ? CAPTION : [CAPTION.join(' \u00b7 ')];
    caption.forEach(function (text, i) {
      var y = base - (caption.length - 1 - i) * (size + 2);
      words(width / 2, y, 'middle', text, '--dim', 'sun-line-word');
    });
    words(width - g.margin, base, 'end', short(s.days[s.days.length - 1].date), '--dim', 'sun-line-word');

    el.appendChild(svg);
    el.style.setProperty('--line-y', g.lineY + 'px');
  }

  var api = { LINGER_DAYS: LINGER_DAYS, spell: spell, layout: layout, label: label };
  root.SunLine = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;

  if (!root.document) return;

  function draw() {
    var els = root.document.querySelectorAll('[data-sun-line]');
    if (!els.length) return;
    var s = null;
    try {
      var place = root.Reckoning.STANDING.place;
      s = spell(root.Reckoning.todayAt(place.zone), place);
    } catch (e) {
      // No day the tower can stand behind: draw nothing rather than guess.
      if (root.console) root.console.warn('sun-line: ' + e.message);
    }
    Array.prototype.forEach.call(els, function (el) { paint(el, s); });
  }
  api.draw = draw;

  var waiting = 0;
  root.addEventListener('resize', function () {
    root.cancelAnimationFrame(waiting);
    waiting = root.requestAnimationFrame(draw);
  });
  if (root.document.readyState === 'loading') {
    root.document.addEventListener('DOMContentLoaded', draw);
  } else draw();
})(typeof window !== 'undefined' ? window : globalThis);
