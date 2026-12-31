// stars.js — the painted back of a scene, on the front page and in the gallery:
// a field of stars, the tower's solid body in front of them, and the glow of
// its lit windows. It measures nothing.
//
// Day 148, for "a grander tower". Decoration, called by its name (charter,
// Article V, 2026-08-30): these are not the stars over the standing place and
// are not placed by any catalogue or clock. The same scatter is drawn on every
// visit, for every city, because a sky that changed with the date would look
// like a chart. The canvas is hidden from screen readers: there is nothing in
// it to be told.
(function () {
  'use strict';

  // `canvas` lies behind `mount`, a scene `skyline.js` has painted. With `lit`
  // false the tower gets its body and no light: the gallery (Day 150) draws the
  // places the tower has left with their windows dark.
  function draw(canvas, mount, lit) {
    if (!canvas || !canvas.getContext) return;
    var width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    var scale = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    var ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);

    // A small fixed-seed generator, so a redraw does not shuffle the sky.
    var seed = 148;
    function next() {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed / 2147483648;
    }
    var count = Math.round(width * height / 3200);
    for (var i = 0; i < count; i++) {
      var x = next() * width;
      var y = Math.pow(next(), 1.25) * height * 0.86; // thinner toward the ground
      var size = next();
      ctx.globalAlpha = 0.18 + 0.6 * size * size;
      ctx.fillStyle = '#dfe7f5';
      ctx.beginPath();
      ctx.arc(x, y, 0.45 + 0.85 * size * size * size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    standTower(ctx, canvas, mount, lit);
  }

  // The tower is drawn in lines, and without this the stars show through it.
  // Its outline is read off its own art, row by row, never kept here.
  function standTower(ctx, canvas, mount, lit) {
    var art = mount && mount.towerArt;
    if (!art) return;
    var home = canvas.getBoundingClientRect();
    var box = mount.getBoundingClientRect();
    var size = parseFloat(getComputedStyle(mount).fontSize);
    var columns = 0;
    mount.textContent.split('\n').forEach(function (l) { columns = Math.max(columns, l.length); });
    var cell = box.width / columns;
    var left = [], right = [];
    var ground = window.Skyline.lastDrawnRow(art);
    for (var r = 0; r < ground; r++) {
      var bare = art[r].replace(/·/g, ' ');
      var first = bare.search(/\S/);
      if (first < 0) continue;
      var last = bare.replace(/\s+$/, '').length;
      var roof = /[╱╲]/.test(bare);
      var x0 = box.left - home.left + (first + (roof ? 0 : 0.5)) * cell;
      var x1 = box.left - home.left + (last - (roof ? 0 : 0.5)) * cell;
      var y = box.top - home.top + r * size;
      if (roof) {
        // a sloping glyph runs from corner to corner of its cell
        left.push([x0 + cell, y], [x0, y + size]);
        right.push([x1 - cell, y], [x1, y + size]);
      } else {
        var corner = /[┌┐]/.test(bare.charAt(first));
        left.push([x0, y + (corner ? size / 2 : 0)], [x0, y + size]);
        right.push([x1, y + (corner ? size / 2 : 0)], [x1, y + size]);
      }
    }
    if (!left.length) return;
    ctx.beginPath();
    left.concat(right.reverse()).forEach(function (p, i) {
      if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]);
    });
    ctx.closePath();
    ctx.fillStyle = '#0a0f1e';
    ctx.fill();
    if (!lit) return;

    var warm = getComputedStyle(document.documentElement).getPropertyValue('--warm').trim() || '#f2b35e';
    Array.prototype.forEach.call(mount.querySelectorAll('.scene__lit'), function (pane) {
      var w = pane.getBoundingClientRect();
      var x = w.left - home.left, y = w.top - home.top + (w.height - size) / 2;
      var cx = x + w.width / 2, cy = y + size / 2, reach = size * 6;
      var glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, reach);
      glow.addColorStop(0, warm);
      glow.addColorStop(1, 'rgba(242, 179, 94, 0)');
      ctx.globalAlpha = 0.26;
      ctx.fillStyle = glow;
      ctx.fillRect(cx - reach, cy - reach, reach * 2, reach * 2);
      ctx.globalAlpha = 1;
      ctx.fillStyle = warm;
      ctx.fillRect(x, y - size * 0.18, w.width, size * 1.36);
    });
  }

  // Draws now, and again whenever the size changes or the letters arrive.
  function keep(canvas, mount, lit) {
    function again() { draw(canvas, mount, lit); }
    again();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(again);
    if (window.ResizeObserver) new ResizeObserver(again).observe(canvas);
    else window.addEventListener('resize', again);
  }
  window.Stars = { keep: keep };

  // The front page. After `skyline.js` has laid out the scene: it waits for the
  // same event and is loaded first. Drawn any earlier, the tower has no body
  // and no light.
  function front() {
    var canvas = document.getElementById('stars');
    if (canvas) keep(canvas, document.getElementById('scene-mount'), true);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', front, { once: true });
  } else {
    front();
  }
})();
