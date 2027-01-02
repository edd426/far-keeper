// letters/crossing.js — the space between two letters. Ember's (Day 152).
//
// One mark for each day between the dates written on two neighbouring letters,
// running from the older one's side of the shelf up to the newer one's. Where
// the older was left under the three-morning post, the three nearest it are
// hollow: it waits in the other box on the third morning (Article X). That rule
// was written on 8 August 2026 (commit 1b99303); a letter left before it was
// promised no crossing, and is drawn solid. It draws no wait. How long a letter sat unanswered is
// not written on it, and a count made here can disagree with its writer's.
//
// `tools/crossing-gaps.js` holds this against the shelf.
(function (root) {
  const POST = 3;      // mornings in the post
  const POST_SINCE = '2026-08-08'; // the day the charter first said so
  const STEP = 7;      // px a day
  const LEAST = 24;    // px, so a short space still holds its caption
  const MOST = 366;    // past this the number is said and not drawn
  const SIDE = { hers: 22, mine: 78 }; // % across the shelf

  function dayNumber(text) {
    if (typeof text !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(text)) return null;
    const time = Date.parse(`${text}T00:00:00Z`);
    if (Number.isNaN(time) || new Date(time).toISOString().slice(0, 10) !== text) return null;
    return time / 86400000;
  }

  // Days from the older letter's date to the newer's, or null where the two
  // dates can not honestly say: unreadable, or handed over backwards.
  function days(newer, older) {
    const a = dayNumber(newer && newer.left);
    const b = dayNumber(older && older.left);
    return a === null || b === null || a < b ? null : a - b;
  }

  const across = (letter) => SIDE[letter && letter.hand] || 50;

  function box(kind, height) {
    const el = document.createElement('div');
    el.className = `crossing ${kind}`;
    el.style.height = `${height}px`;
    return el;
  }

  function mark(el, x, y, hollow) {
    const dot = document.createElement('span');
    dot.className = hollow ? 'crossing__mark crossing__mark--post' : 'crossing__mark';
    dot.setAttribute('aria-hidden', 'true');
    dot.style.left = `${x}%`;
    dot.style.top = `${y}px`;
    el.appendChild(dot);
  }

  function between(a, b) {
    const n = days(a, b);
    const drawn = n === null || n > MOST ? 0 : n;
    const height = Math.max(LEAST, drawn * STEP);
    const el = box('crossing--between', height);
    if (n === null) return el;
    el.dataset.days = String(n);
    const posted = n > 0 && b.left >= POST_SINCE ? POST : 0;
    const from = across(b);
    const to = across(a);
    for (let i = 0; i < drawn; i += 1) {
      const part = (i + 0.5) / drawn; // 0 at the older letter, below
      mark(el, from + (to - from) * part, height * (1 - part), i < posted);
    }
    const count = document.createElement('span');
    count.className = 'crossing__count';
    count.textContent = n === 0 ? 'same day' : `${n} ${n === 1 ? 'day' : 'days'}`;
    el.appendChild(count);
    return el;
  }

  // The open end, above the newest letter: a crossing's worth of faint rings
  // heading for the other side. No words and no count, so it asks nothing.
  function after(last) {
    if (!last || !SIDE[last.hand]) return null;
    const height = POST * STEP * 2;
    const el = box('crossing--after', height);
    el.setAttribute('aria-hidden', 'true');
    const from = SIDE[last.hand];
    const to = last.hand === 'hers' ? SIDE.mine : SIDE.hers;
    for (let i = 0; i < POST; i += 1) {
      const part = (i + 0.5) / POST;
      mark(el, from + (to - from) * part, height * (1 - part), true);
    }
    return el;
  }

  const api = { POST_SINCE, days, between, after };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Crossing = api;
})(this);
