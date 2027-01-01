// arc.js — one day's sun, whole, against the sunrise line. Ember's.
//
// Fills every [data-day-arc]. Load reckoning.js first. A drawing from the
// instrument's arithmetic (method A), not from sight.
//
// The heights are the instrument's formula with the declination run straight
// between one UTC midnight and the next. The clock times of noon are its own.
//
// Two honesties about the gap. On a day that never crosses the line, the whole
// curve is moved CLEAR px off it, so a dark crest never touches (nor a
// midnight sun's low point). And when noon comes within a degree of the line,
// an inset shows it magnified, in height only; there too a curve closer than
// INSET_CLEAR px is pushed off, and the drawing then says "gap widened".
(function (root) {
  'use strict';

  var CLEAR = 7;          // px: more than the now-dot's radius and stroke
  var INSET_CLEAR = 5;    // px
  var NEAR = 1;           // degrees from the line at which noon is magnified
  var HALF = 45;          // minutes of clock either side of noon, in the inset
  var SIZE = 11;          // px, the only type size
  var NS = 'http://www.w3.org/2000/svg';
  var RAD = Math.PI / 180;

  function R() {
    return root.Reckoning ||
      (typeof require === 'function' ? require('./reckoning.js') : null);
  }

  function clock(ms, zone) {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: zone, hourCycle: 'h23', hour: '2-digit', minute: '2-digit'
    }).format(new Date(ms));
  }

  // One civil day at one place. Minutes are counted from local midnight, so
  // a 23 or 25 hour day comes out its own length.
  function model(date, place) {
    var r = R();
    var e = r.reckon(date, place);
    var next = r.shiftDate(date, 1);
    var startUTC = r.civilDayStartUTCMinutes(date, place.zone);
    var length = 1440 + r.civilDayStartUTCMinutes(next, place.zone) - startUTC;
    var start = Date.parse(date + 'T00:00:00Z') + startUTC * 60000;

    var noon = null, hours = [];
    for (var m = 0; m <= length; m++) {
      var c = clock(start + m * 60000, place.zone);
      if (noon === null && c === e.solarNoon) noon = m;
      if (m === 0 || m === length) continue;
      if (c === '06:00' || c === '12:00' || c === '18:00') hours.push({ at: m, text: c.slice(0, 2) });
    }
    if (noon === null) throw new Error('no solar noon on the clock for ' + date);

    var d0 = r.declinationDegrees(date), d1 = r.declinationDegrees(next);
    var lat = place.latitude * RAD;
    function altitude(minute) {
      var dec = (d0 + (d1 - d0) * (startUTC + minute) / 1440) * RAD;
      var hour = (minute - noon) / 4 * RAD;
      return Math.asin(Math.sin(lat) * Math.sin(dec) +
        Math.cos(lat) * Math.cos(dec) * Math.cos(hour)) / RAD;
    }
    return {
      date: date, place: place, start: start, length: length, noon: noon,
      hours: hours, altitude: altitude, never: e.never || null,
      line: 90 - e.horizon.zenith,
      highest: e.sunHighestDegrees, lowest: e.sunLowestDegrees
    };
  }

  function node(parent, name, attrs, text) {
    var el = root.document.createElementNS(NS, name);
    Object.keys(attrs).forEach(function (a) { el.setAttribute(a, attrs[a]); });
    if (text !== undefined) el.textContent = text;
    parent.appendChild(el);
    return el;
  }

  function words(svg, x, y, anchor, text, cls, colour) {
    return node(svg, 'text', {
      'class': cls, x: x, y: y, 'text-anchor': anchor,
      style: 'fill:var(' + (colour || '--dim') + ', currentColor);font-size:' + SIZE +
        'px;font-family:inherit'
    }, text);
  }

  function path(svg, points, cls, colour, width, extra) {
    if (points.length < 2) return;
    node(svg, 'path', {
      'class': cls,
      d: 'M' + points.map(function (p) { return p[0].toFixed(2) + ' ' + p[1].toFixed(2); }).join('L'),
      style: 'fill:none;stroke-linecap:round;stroke:var(' + colour + ', currentColor);stroke-width:' +
        width + (extra || '')
    });
  }

  function lit(m, minute) {
    if (m.never) return m.never === 'set';
    return m.altitude(minute) > m.line;
  }

  // The day's curve in runs, each wholly lit or wholly not, meeting at the line.
  function runs(m) {
    var out = [], run = null;
    for (var at = 0; at <= m.length; at += 2) {
      var on = lit(m, at);
      if (run && run.lit !== on) {
        var lo = at - 2, hi = at;
        for (var i = 0; i < 12; i++) {
          var mid = (lo + hi) / 2;
          if (lit(m, mid) === run.lit) lo = mid; else hi = mid;
        }
        run.to = lo; run.at.push(lo);
        run = { lit: on, from: lo, at: [lo] };
        out.push(run);
      } else if (!run) {
        run = { lit: on, from: 0, at: [] };
        out.push(run);
      }
      run.at.push(at);
      run.to = at;
    }
    return out;
  }

  function degrees(x) { return (x < 0.01 ? x.toFixed(3) : x.toFixed(2)) + '°'; }
  function shortBy(m) {
    var over = m.highest - m.line;
    return degrees(Math.abs(over)) + (over < 0 ? ' short' : ' over');
  }

  function label(m, spans, now) {
    var z = m.place.zone;
    var said = m.never === 'risen' ? 'The sun does not come up: its path stays under the line all day.'
      : m.never === 'set' ? 'The sun does not go down: its path stays over the line all day.'
      : 'The sun is over the line ' + spans.filter(function (s) { return s.lit; }).map(function (s) {
        return 'from ' + clock(m.start + s.from * 60000, z) + ' to ' + clock(m.start + s.to * 60000, z);
      }).join(' and ') + '.';
    return 'A drawing, from our arithmetic, not from sight: the sun’s height over ' +
      m.place.name + ' through ' + m.date + ', against the sunrise line. ' + said +
      (now === null ? '' : ' The dot is now.');
  }

  // The magnified noon. Returns the height it took.
  function inset(svg, m, tomorrow, width) {
    var w = Math.min(width, 360), left = width - w;
    var top = 16, plot = 96;
    var high = Math.max(m.line, m.highest, tomorrow ? tomorrow.highest : m.line) + 0.08;
    var low = Math.min(m.line, m.highest) - 0.2;
    var k = plot / (high - low);
    function y(a) { return top + (high - a) * k; }
    var lineY = y(m.line), widened = false;

    var clip = 'day-arc-clip-' + (++inset.count);
    node(node(svg, 'clipPath', { id: clip }), 'rect', { x: left, y: top, width: w, height: plot });
    var g = node(svg, 'g', { 'clip-path': 'url(#' + clip + ')' });

    function curve(d, cls, colour, stroke, extra) {
      // Push a crest that would crowd the line away from it.
      var gap = y(d.highest) - lineY, push = 0;
      if (Math.abs(gap) < INSET_CLEAR) {
        push = (d.never === 'risen' ? INSET_CLEAR : -INSET_CLEAR) - gap;
        widened = true;
      }
      var points = [];
      for (var t = -HALF; t <= HALF; t++) {
        points.push([left + (t + HALF) / (2 * HALF) * w, y(d.altitude(d.noon + t)) + push]);
      }
      path(g, points, cls, colour, stroke, extra);
      return points;
    }
    if (tomorrow) curve(tomorrow, 'arc-tomorrow', '--dim', 1.5, ';stroke-dasharray:4 4');
    var today = curve(m, 'arc-inset', '--ink', 2);
    // Warm only for what is over the line.
    if (m.highest > m.line) {
      node(node(svg, 'clipPath', { id: clip + '-up' }), 'rect',
        { 'class': 'arc-up', x: left, y: top, width: w, height: lineY - top });
      path(node(svg, 'g', { 'clip-path': 'url(#' + clip + '-up)' }), today,
        'arc-inset-lit', '--warm', 2.5);
    }

    node(svg, 'line', {
      'class': 'arc-inset-line', x1: left, x2: width, y1: lineY, y2: lineY,
      style: 'stroke:var(--rule, currentColor);stroke-width:1'
    });
    var foot = top + plot + SIZE + 4;
    words(svg, width, SIZE, 'end', 'noon, magnified' + (widened ? ' (gap widened)' : ''), 'arc-word');
    words(svg, width, foot, 'end', 'today ' + shortBy(m), 'arc-word', '--ink');
    if (tomorrow) {
      words(svg, width, foot + SIZE + 4, 'end', 'dashed: tomorrow ' + shortBy(tomorrow), 'arc-word');
    }
    return foot + (tomorrow ? SIZE + 4 : 0) + 18;
  }
  inset.count = 0;

  function paint(el, m, tomorrow, nowMs) {
    el.textContent = '';     // so the width is measured without our last drawing
    el.hidden = false;
    el.style.display = 'block';
    var width = el.clientWidth;
    if (!width) return;
    var svg = node(el, 'svg', { width: width, role: 'img', style: 'display:block' });

    var magnify = Math.abs(m.highest - m.line) < NEAR;
    var above = magnify ? inset(svg, m, tomorrow, width) : 0;

    var body = Math.round(Math.max(200, Math.min(320, width * 0.36)));
    var top = above + 18, bottom = top + body;
    var high = Math.max(m.highest, m.line) + 6;
    var low = Math.min(m.lowest, m.line) - 3;
    var k = body / (high - low);
    var push = m.never === 'risen' ? CLEAR : m.never === 'set' ? -CLEAR : 0;
    var edge = 8;
    function x(min) { return edge + min / m.length * (width - 2 * edge); }
    function y(min) { return top + (high - m.altitude(min)) * k + push; }
    var lineY = top + (high - m.line) * k;

    node(svg, 'line', {
      'class': 'arc-line', x1: 0, x2: width, y1: lineY, y2: lineY,
      style: 'stroke:var(--rule, currentColor);stroke-width:1'
    });
    var spans = runs(m);
    spans.forEach(function (s) {
      path(svg, s.at.map(function (t) { return [x(t), y(t)]; }),
        s.lit ? 'arc-lit' : 'arc-dim', s.lit ? '--warm' : '--dim', s.lit ? 3.5 : 1.5);
    });
    words(svg, 0, m.never === 'set' ? lineY + SIZE + 3 : lineY - 5, 'start',
      push ? 'sunrise line (gap widened)' : 'sunrise line', 'arc-word arc-line-word');

    var now = (nowMs - m.start) / 60000;
    if (now >= 0 && now <= m.length) {
      var up = lit(m, now), cx = x(now), cy = y(now);
      node(svg, 'circle', {
        'class': 'arc-now', 'data-lit': up, cx: cx, cy: cy, r: 4.5,
        style: 'stroke-width:1.5;stroke:var(' + (up ? '--warm' : '--ink') + ', currentColor);fill:var(' +
          (up ? '--warm' : '--night') + ', #000)'
      });
      // Beside the dot, under it if the dot is under the line, else over it.
      var right = cx < width - 44;
      words(svg, cx + (right ? 7 : -7), cy > lineY ? cy + SIZE + 5 : cy - 8,
        right ? 'start' : 'end', 'now', 'arc-word', '--ink');
    } else now = null;

    var base = bottom + SIZE + 14;
    words(svg, x(0), base, 'start', '00', 'arc-word');
    m.hours.forEach(function (h) { words(svg, x(h.at), base, 'middle', h.text, 'arc-word'); });
    words(svg, x(m.length), base, 'end', '24', 'arc-word');
    words(svg, 0, base + SIZE + 7, 'start', m.place.name + ' time', 'arc-word');
    words(svg, width, base + SIZE + 7, 'end', 'drawn from sums, not seen', 'arc-word');

    var height = base + SIZE + 12;
    svg.setAttribute('height', height);
    svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
    svg.setAttribute('aria-label', label(m, spans, now));
    el.setAttribute('data-line-y', lineY);
  }

  var api = { model: model, runs: runs };
  root.DayArc = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (!root.document) return;

  function hide(el) {
    el.textContent = '';
    el.hidden = true;
    el.style.display = 'none';
  }

  function draw() {
    var els = root.document.querySelectorAll('[data-day-arc]');
    if (!els.length) return;
    try {
      var r = root.Reckoning, place = r.STANDING.place, date = r.todayAt(place.zone);
      var m = model(date, place);
      var tomorrow = Math.abs(m.highest - m.line) < NEAR ? model(r.shiftDate(date, 1), place) : null;
      Array.prototype.forEach.call(els, function (el) { paint(el, m, tomorrow, Date.now()); });
    } catch (e) {
      // No day the tower can stand behind: draw nothing rather than guess.
      if (root.console) root.console.warn('arc: ' + e.message);
      Array.prototype.forEach.call(els, hide);
    }
  }
  api.draw = draw;

  var waiting = 0;
  root.addEventListener('resize', function () {
    root.cancelAnimationFrame(waiting);
    waiting = root.requestAnimationFrame(draw);
  });
  root.setInterval(draw, 60000);   // the dot keeps time
  if (root.document.readyState === 'loading') {
    root.document.addEventListener('DOMContentLoaded', draw);
  } else draw();
})(typeof window !== 'undefined' ? window : globalThis);
