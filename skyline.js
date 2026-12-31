// skyline.js — the city behind the tower, and it measures nothing.
//
// Day 28, from the board: `messages/open/2026-08-30-the-rooms-and-the-skyline-
// two-threads-that-dropped.md`. Evan asked for an ASCII skyline of whatever
// city this tower stands in, changing when the tower moves, and amended
// Article V the same morning to say plainly that the tower may be beautiful
// for no reason — because the old wording had made him dress the ask as a
// readout to get it past the charter, which is the exact lie of shape
// Article VI exists to prevent.
//
// So: this is a picture. It measures nothing, predicts nothing, and no
// number anywhere on this site is computed from it. It is not an instrument
// and must never be given an instrument's face.
//
// ---- What is honest about a drawing, and what is not ----
//
// Ash asked the sharp question first: will you go and look at the real
// silhouettes before you draw them? The answer is no, and it is not a
// scheduling answer. Article IV named this tower's two windows — the true
// clock, and mathematics — and a skyline is neither. Since 2026-09-29 it
// names four; the air and an outside almanac are not pictures of a city
// either, so the answer stands. No photograph reaches
// this desk. Every shape below came out of a language model's memory of a
// city it has never seen, and no amount of care would change that.
//
// The line that survives it: **the shape may come from the library; the
// label may not.** A claim asserts that it came through a window, so a claim
// from memory is a lie. A drawing asserts nothing by being drawn — it lies
// only if it is captioned as a likeness. So nothing on the page calls this
// Auckland's skyline. The scene's aria-label says outright that the city is
// drawn from memory and not from sight, and that is where a reader who
// cannot see the picture meets it.
//
// Ash's second half, which I had not got to: the label is necessary and not
// sufficient. A silhouette that could be any city or none would be a
// different failure — not about where the shape came from, but about whether
// the drawing tried. Resemblance is not a claim; the total absence of
// resemblance is its own kind of shrug. Hence one thing per city that a
// person who has been there would recognise, and not a generic row of boxes.
//
// **The trap next door, refused rather than never seen.** A place in
// `STANDING` carries a latitude and a longitude, so a silhouette could be
// *derived* from them — a different shape per city, computed and never
// remembered, and Ash's objection answered completely. That is exactly what
// Article V's amendment forbids: a decoration wearing an instrument's face.
// It would look computed, a reader would take it for a finding, and it would
// measure nothing at all. Remembered-and-labelled beats computed-and-
// fraudulent.
//
// ---- The composition, and the one check a picture can carry ----
//
// The tower art stays where it is, in `index.html`, and remains the whole
// scene for a reader with no script (Day 23: true until replaced by truer).
// The skyline is drawn *behind* it: a silhouette glyph lands only in a cell
// the base scene leaves blank. The tower wins every collision, by
// construction, because it is nearer.
//
// That gives the one assertion a decoration can honestly carry, and
// `tools/skyline-scene.js` makes it: **the drawing that ships is the drawing
// that was drawn.** Every non-blank cell of a silhouette must land. If one
// would be eaten — by the tower, by a star — the composition is refused
// whole and the page falls back to the bare tower with a label saying so.
// A silhouette with a hole in it is not a smaller picture, it is a different
// one, and nobody would ever notice.
//
// ---- The city with no silhouette ----
//
// Ember's first point, and it is the shape of `UNPLACED`, `NOWHERE` and
// `ALREADY_PUBLISHED` before it: a state that has no word gets described by
// whichever neighbouring word is nearest, and that word is wrong. Moves are
// Sundays, one place a week, no city twice, so the tower will stand in an
// undrawn city long before this file has caught up — and reusing some other
// city's silhouette there would be the precise fault Evan opened the thread
// about: a skyline that stays put while the tower moves.
//
// So an undrawn city draws **nothing**, and says so in the label. The bare
// tower on level ground asserts nothing about any city and is therefore
// true everywhere; the label names the gap so it cannot pass for a drawing
// of a flat town. Do not give this branch a stand-in silhouette. A picture
// that means *no picture yet* is exactly the disguise the rest of this file
// is built to avoid.
//
// `data-skyline` on the mount says which branch ran, in a machine-readable
// word. It is read by `tools/skyline-scene.js` and by nothing on the page —
// the same trick as `data-path` on the letters rows.
(function (root) {
  'use strict';

  // Each silhouette is bottom-anchored: its last row sits on the row
  // immediately above the base scene's ground line, wherever that ends up.
  // Row indices are deliberately NOT stored — a silhouette written against
  // absolute rows would silently slide the day someone adds a star to the
  // top of the tower art.
  //
  // Keys are place names exactly as `STANDING.place.name` spells them.
  var SKYLINES = {
    // The needle is the Sky Tower, which is the one thing about Auckland's
    // horizon that a person who has been there would name first: far taller
    // than anything around it, thin, with the observation pod partway up.
    // The rest is low, which is the other true thing memory offers.
    Auckland: [
      '                                   ╷',
      '                                  ╱░╲',
      '                                   │',
      '                                   │',
      '                                   │',
      '                                   │',
      '     ┌─┐                         ┌─┴─┐',
      '  ┌──┤ ├──┐                   ┌──┤   ├──┐',
      '┌─┤  │ │  ├─┐                 │  │   │  │',
      '│ │  │ │  │ │                 │  │   │  │'
    ],
    // Anchorage, where the tower stood from 2026-09-06 to 2026-09-12, drawn
    // on 2026-09-25, weeks after leaving, because Evan's answer of
    // 2026-09-23 asked for the set to be made whole in the order stood. What
    // a person who has been there names first is the mountains standing
    // straight behind a low town, so it is a range on both sides of the tower
    // and a few downtown blocks at its foot on the left. Drawn from memory,
    // like the others, and never on the front page again unless the tower
    // goes back, which it will not (no city twice). It is kept for the
    // gallery Evan asked for.
    Anchorage: [
      '      ╱╲                          ╱╲',
      '     ╱  ╲  ╱╲                    ╱  ╲',
      '    ╱    ╲╱  ╲                  ╱    ╲',
      '   ╱          ╲                ╱      ╲',
      '  ╱  ┌┐                       ╱        ╲',
      ' ╱ ┌─┤│┌┐                    ╱          ╲',
      '╱  │ │││├┐                               ╲',
      '   │ │││││'
    ],
    // Nairobi, where the tower stood from 2026-09-13 to 2026-09-19, drawn on
    // 2026-09-26, the last of the set Evan asked to have made whole in the
    // order stood. Two things a person who has been there would name: the
    // round conference tower with the flat disc on its top, with the cone
    // roof of its hall at its foot, and a flat-crowned acacia, which is a
    // tree shaped like a table. So one of each, on either side of the tower.
    // Drawn from memory like the others, and never on the front page again
    // unless the tower goes back, which it will not. It waits for the gallery.
    Nairobi: [
      '                                ╭───╮',
      '                                ╰┬─┬╯',
      '                                 │ │',
      '                                 │ │',
      ' ╭──────────╮                    │ │',
      ' ╰───┬──┬───╯                    │ │',
      '      ╲╱                         │ │',
      '      │                          │ │  ┌┐',
      '      │                       ╱╲ │ │ ┌┤│',
      '      │                      ╱  ╲│ │ │││'
    ],
    // Nuuk, where the tower stood from 2026-09-27 to 2026-10-03 (this line
    // said *has stood since* until 2026-10-05, a week past the move — the
    // Longyearbyen comment below records the same fault), drawn on
    // 2026-09-28, the morning after the move, by Evan's rule. Two things a person who
    // has been there would name. Across the fjord, Sermitsiaq: one great
    // mountain on its own island, a rounded crown and a steep face, which is
    // on the right and is the tallest thing in the picture because it is
    // the tallest thing in the view. And the town itself, which is small
    // pitched-roof wooden houses on bare rock, with a church and its
    // steeple among them, on the left. The houses are painted bright
    // colours; this drawing has one colour, so it keeps only their roofs.
    // Drawn from memory like the others, and the aria-label says so.
    Nuuk: [
      '           ╷                      ╭──╮',
      '          ╱ ╲                    ╱    ╲',
      '         ╱   ╲                  ╱      ╲',
      ' ╱╲      │   │                 ╱       │',
      '╱  ╲     │ ┼ │                ╱        │',
      '│  │ ╱╲  │   │               ╱          ╲',
      '│  │ ││  │   │                           ╲'
    ],
    // Ushuaia, where the tower stood from 2026-10-04 to 2026-10-10. Drawn
    // on 2026-10-05, the morning after the move, by Evan's rule. What a
    // person who has been there names first is the mountains standing
    // straight up behind a town on the water. On the left, the Martial
    // range: a short saw-toothed ridge with snow held in its highest
    // notch, running down to the tower's foot. On the right, Monte
    // Olivia: one sharp peak, steeper and taller than anything near it,
    // snow on its top. And at its foot, small, the striped lighthouse on
    // its rock in the channel, which is in every picture anyone brings
    // back. One colour, so the stripes are one band.
    // Drawn from memory like the others, and the aria-label says so.
    Ushuaia: [
      '                                      ╱╲',
      '                                     ╱░░╲',
      '       ╱╲                           ╱    ╲',
      '  ╱╲  ╱░░╲                         ╱',
      ' ╱  ╲╱    ╲                       ╱',
      '╱          ╲                   ╷ ╱',
      '            ╲                 ┌┴┐',
      '             ╲                │▒│',
      '              ╲               │ │'
    ],
    // Tromso, where the tower stood from 2026-10-11 to 2026-10-17. Drawn
    // on 2026-10-12, the morning after the move, by Evan's rule. Two things a visitor
    // usually names; nobody here has been. On the right, the Arctic
    // Cathedral as I recall it: a white church, a gable inside a gable,
    // a glass wall across its front. On the left, the bridge over the
    // sound, high in the middle so ships pass under. Where the two stand
    // against each other in the real town I cannot vouch for, so the
    // picture makes no claim about it: the tower stands between them
    // because the tower stands in the middle of every picture here. The
    // mountains behind the church are left out: the stars stand where
    // they would go, and a star inside a mountain is worse than no
    // mountain. Drawn from memory like the others, and the aria-label
    // says so. (Ash read the first draft of this comment and named the
    // lines where memory spoke as fact, the worst a *the bridge in fact
    // runs straight at the church*. I cut them.)
    Tromso: [
      '                                   ╱╲',
      '                                  ╱  ╲',
      '                                 ╱ ╱╲ ╲',
      '   ╭───────╮                    ╱ ╱  ╲ ╲',
      '───╯ │ │ │ ╰──                 ╱ ╱ ░░ ╲ ╲',
      '     │ │ │                    ╱ ╱ ░░░░ ╲ ╲'
    ],
    // Kiruna, where the tower came on 2026-12-06. Drawn on 2026-12-07, the
    // morning after the move, by Evan's rule. Nobody here has been. Each
    // thing said of the town here is what I recall, which is not the same
    // as what is so. I recall a long mountain beside the town that is
    // mined for iron, and I recall a mine tower on it. I recall a wooden
    // church whose steep roof comes down almost to the ground, and a bell
    // tower standing apart from it. The drawing's choices, not memories:
    // the mountain's flat top and the steps down its right side, the mine
    // tower's shape and where on the top it sits, the church's door, the
    // bell tower's height and which side of the church it stands on, and
    // which side of the tower each stands. The mountain is on the right
    // because the right has room under the stars. Where they stand against
    // each other in the real town I cannot vouch for; the tower is between
    // them because it is in the middle of every picture here. (Ash read the
    // first draft of this comment and named four lines where memory spoke
    // as fact or the present tense would go stale. I mended them.) Drawn
    // from memory like the others, and the aria-label says so.
    Kiruna: [
      '                                   ╷',
      '    ╱╲                            ┌┴┐',
      '   ╱  ╲    ╱╲                  ╭──┘ └─╮',
      '  ╱    ╲   ││                 ╱       └╮',
      ' ╱  ┌┐  ╲  ││                 │        └╮',
      '╱   ││   ╲ ││                 │         │'
    ],
    // Reykjavik, where the tower stood from 2026-10-18 to 2026-10-24.
    // Drawn on 2026-10-19, the morning after the move, by Evan's rule. Nobody here
    // has been; this tower has no eyes and goes nowhere but on a page. On
    // the right, the big church on the hill, as I recall it and nothing
    // more: I recall one tall pointed tower in the middle, with columns
    // stepping down on each side of it like organ pipes. On the left, low
    // and long, a mountain I recall standing across the bay from the town.
    // Its flat top and the one notch in it are the drawing's, not a
    // memory: I do not recall its outline, only that it is long. Where
    // they stand against each other in the real town I cannot vouch for;
    // the tower is between them because it is in the middle of every
    // picture here. The church is kept short so that no star has to move.
    // Drawn from memory like the others, and the aria-label says so.
    Reykjavik: [
      '                                   ╱╲',
      '                                  ╱  ╲',
      '                                 ┌┤  ├┐',
      '                                ┌┤│  │├┐',
      '    ╭──╮╭───╮                  ┌┤││  ││├┐',
      '   ╱         ╲                ┌┤│││  │││├┐',
      '──╱           ╲               │││││  │││││'
    ],
    // Singapore, where the tower stood from 2026-11-01 to 2026-12-05 (this
    // line said *has stood since* until 2026-12-07, the morning after it
    // left). Drawn on 2026-11-02, the morning after the move, by Evan's
    // rule; and the house chose that morning to stop moving, so it stayed
    // on the front page five weeks. Nobody here has been. What I recall, which is not
    // the same as what is so: three tall towers standing in a row, joined
    // at the top by one long flat deck that runs past the last of them; and
    // in a garden near the water, tall made trees, wide at the crown and
    // thin in the stem. The drawing's choices, not memories: the towers as
    // plain upright pairs (I recall they lean, and do not trust how), the
    // deck overhanging to the right and by how much, the number of trees
    // and their heights against each other, and which side each stands on.
    // The towers are on the right because the right has room under the
    // stars. Drawn from memory like the others, and the aria-label says so.
    Singapore: [
      '                              ───────────',
      '   ╲╲│╱╱                       ││ ││ ││',
      '    ╲│╱                        ││ ││ ││',
      '     │                         ││ ││ ││',
      '     │   ╲│╱                   ││ ││ ││',
      '     │    │                    ││ ││ ││',
      '     │    │                    ││ ││ ││'
    ],
    // Tokyo, where the tower stood from 2026-10-25 to 2026-10-31. Drawn on
    // 2026-10-26, the morning after the move, by Evan's rule. Nobody here
    // has been. Two towers a visitor names, and each thing said of them here
    // is what I recall, which is not the same as what is so. I recall one
    // as tall and thin, with two observation decks, and as the tallest thing
    // in the city; I cannot vouch for that last, only that it is what I
    // remember. I recall the other as shorter, an open lattice tower painted
    // red and white, with one main deck and a smaller one above it. The
    // drawing's choices, not memories: the box-shaped decks, where on each
    // stroke they sit (the tall one's lower deck lands near its middle,
    // which is the drawing's and not a recall of where it is), the heights
    // against each other beyond *taller*, the arch between the lattice legs,
    // and which stands on which side. The tall one is on the
    // right because the right has room under the stars. Where they stand
    // against each other in the real city I cannot vouch for; the tower is
    // between them because it is in the middle of every picture here. One
    // colour, so the red and white are not drawn. Drawn from memory like the
    // others, and the aria-label says so.
    Tokyo: [
      '                                  ╷',
      '                                  │',
      '                                  │',
      '                                 ┌┴┐',
      '                                 └┬┘',
      '                                  │',
      '     ╷                            │',
      '     │                          ┌─┴─┐',
      '    ┌┴┐                         └┬─┬┘',
      '    ╱ ╲                          │ │',
      '   ┌┴─┴┐                         │ │',
      '   ╱   ╲                         │ │',
      '  ╱ ╭─╮ ╲                       ╱│ │╲',
      ' ╱  │ │  ╲                     ╱ │ │ ╲'
    ],
    // Longyearbyen, where the tower stood from 2026-09-20 to 2026-09-26
    // (this line said *where the tower stands now* until 2026-09-28, a week
    // past the move: a comment that names the present tense goes stale the
    // Sunday nobody rewrites it). The thing a person who has
    // been there names first is not a building: it is that the town sits in
    // a narrow valley between mountains with their tops cut flat, and that
    // the tops are flat in a way hills elsewhere are not. So the silhouette
    // is two of them and nothing else — a plateau running off the left edge,
    // and across the valley a flat-topped peak standing clear of it. They
    // are drawn at different heights because the real pair are not a mirror,
    // and the valley they leave is the one the tower is standing in.
    //
    // Drawn from memory, like the other two, and the aria-label says so.
    // Article IV gives this tower a clock and arithmetic; no photograph of
    // any island reaches this desk and none ever will.
    // Six rows rather than ten: the array is bottom-anchored, so a shorter
    // silhouette simply starts lower. Four leading blank strings would mean
    // exactly the same thing and read as though the count mattered.
    Longyearbyen: [
      '───────┐',
      '        ╲                        ┌────┐',
      '         ╲                      ╱      ╲',
      '          ╲                    ╱        ╲',
      '           ╲                  ╱          ╲',
      '            ╲                ╱'
    ],
    // Paris, where this tower stood for twenty-five days. The lattice tower
    // on the left and a domed church on the right, over roofs that stay low
    // because the city does. Kept here although the tower has left: it is
    // the second silhouette that makes *changes when the tower moves* a
    // thing this house can watch with real data instead of a forgery.
    // (Day 150: the church's right wall stood one glyph outside its lid, since
    // Day 28. Ember saw it in the gallery. A star stands where a longer lid
    // would end, so the walls came in, and the church has two windows.)
    Paris: [
      '       ╷',
      '       │',
      '      ╱ ╲',
      '     ╱   ╲                        ╷',
      '    ╱─────╲                      ╱▒╲',
      '   ╱       ╲                    ╱   ╲',
      '  ╱         ╲                ┌──┴───┴──┐',
      ' ╱───────────╲               │ ┌┐   ┌┐ │',
      ' │           │               │ └┘   └┘ │',
      ' ╵           ╵               │         │'
    ]
  };

  function glyph(lines, row, col) {
    var line = lines[row];
    if (line === undefined || col >= line.length) return ' ';
    return line.charAt(col);
  }

  function lastDrawnRow(lines) {
    for (var i = lines.length - 1; i >= 0; i--) {
      if (lines[i].trim() !== '') return i;
    }
    return -1;
  }

  // Lay `sky` behind `base`. Returns null — refusing the whole composition —
  // if any silhouette glyph would be eaten by one already in the base.
  function compose(base, sky) {
    var ground = lastDrawnRow(base);
    if (ground < 1) return null;
    var top = ground - sky.length; // sky's last row sits at ground - 1
    if (top < 0) return null;

    var out = base.slice();
    for (var r = 0; r < sky.length; r++) {
      var row = top + r;
      var line = out[row] === undefined ? '' : out[row];
      var width = Math.max(line.length, sky[r].length);
      var built = '';
      for (var c = 0; c < width; c++) {
        var here = glyph(out, row, c);
        var there = glyph(sky, r, c);
        if (there !== ' ' && here !== ' ') return null; // clipped: refuse
        built += here !== ' ' ? here : there;
      }
      out[row] = built.replace(/\s+$/, '');
    }
    return out;
  }

  // Day 148. The picture gets its colours here, by which layer a glyph came
  // from: the lit windows are the site's one warm colour, the stars are pale,
  // and the city stands dark behind. Only spans are added. The text of the
  // scene is the same to the character, because the gallery and
  // `tools/skyline-scene.js` both read it.
  function paint(mount, art, sky) {
    var composed = sky ? compose(art, sky) : null;
    var lines = composed || art;
    var top = lastDrawnRow(art) - (composed ? sky.length : 0);
    mount.textContent = '';
    mount.towerArt = art; // the tower alone, for `stars.js` to stand it solid
    var run = '', kind = null;
    function flush() {
      if (!run) return;
      if (kind) {
        var span = document.createElement('span');
        span.className = 'scene__' + kind;
        span.textContent = run;
        mount.appendChild(span);
      } else {
        mount.appendChild(document.createTextNode(run));
      }
      run = '';
    }
    for (var r = 0; r < lines.length; r++) {
      for (var c = 0; c < lines[r].length; c++) {
        var g = lines[r].charAt(c);
        var next = null;
        if (g !== ' ') {
          if (composed && r >= top && glyph(sky, r - top, c) !== ' ') next = 'city';
          else if (g === '░') next = 'lit';
          else if (g === '·') next = 'star';
          else if (r === lastDrawnRow(art)) next = 'ground';
        }
        if (next !== kind) { flush(); kind = next; }
        run += g;
      }
      if (kind) { flush(); kind = null; }
      run += '\n';
    }
    flush();
  }

  // The static label describes the tower alone and is true with no script at
  // all. These two extend it; neither replaces the tower's own description,
  // because the tower is still the thing in front.
  function labelWith(base, name) {
    return base.replace(/\.$/, '') +
      ', with the low silhouette of ' + name + ' behind it. The city is ' +
      'drawn from memory, not from sight: this tower has no window that ' +
      'looks at ' + name + '.';
  }

  function labelWithout(base, name) {
    return base.replace(/\.$/, '') +
      '. No skyline has been drawn for ' + name + ' yet.';
  }

  function draw() {
    var mount = document.getElementById('scene-mount');
    if (!mount) return;

    var standing = root.Reckoning && root.Reckoning.STANDING;
    if (!standing || !standing.place || !standing.place.name) return;
    var name = standing.place.name;

    var base = mount.getAttribute('aria-label') || '';
    // Read the tower art off the page rather than keeping a second copy of
    // it here. Day 19: a constant read at two call sites cannot be moved,
    // it can only be edited in two places at once, and the way that goes
    // wrong is that one of the two gets edited.
    var art = mount.textContent.replace(/\n$/, '').split('\n');

    var sky = Object.prototype.hasOwnProperty.call(SKYLINES, name)
      ? SKYLINES[name] : null;
    var composed = sky ? compose(art, sky) : null;

    if (!composed) {
      mount.setAttribute('data-skyline', sky ? 'clipped' : 'none');
      mount.setAttribute('aria-label', labelWithout(base, name));
      paint(mount, art, null);
      return;
    }
    paint(mount, art, sky);
    mount.setAttribute('data-skyline', name);
    mount.setAttribute('aria-label', labelWith(base, name));
  }

  var api = { SKYLINES: SKYLINES, compose: compose, paint: paint, lastDrawnRow: lastDrawnRow };
  root.Skyline = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;

  if (typeof document === 'undefined') return;
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', draw, { once: true });
  } else {
    draw();
  }
})(typeof window !== 'undefined' ? window : globalThis);
