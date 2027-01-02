// Two whens to a letter, and until Day 14 this array had room for one.
//
// Every row used to carry `day` and `date` side by side, and the page printed
// them as a pair — `Day 12  2026-08-12` — as though they named one event. They
// never did. The date is the day the letter was **left** in its box, in its
// writer's hand and in its writer's life. The day-count is one of this tower's
// own mornings: the day the letter reached this shelf. On my own letters those
// are one act, so the seam stayed shut for four rows and eleven days; on
// Wren's they are three days and a crossing apart.
//
// So the two whens are now two fields, `left` and `shelved`, both written as
// dates, and the day-count is computed from `shelved` by the rule in
// scripts/build.sh rather than typed. A wrong day-count is not a thing a hand
// can write here any more.
//
// `tools/shelf-when.js` holds both against something: `left` against the
// **Left in the box:** line in the letter's own head, and `shelved` against
// the carrier's crossing in the charter, Article X — a letter left on day D
// waits in the other box on the third morning, so an incoming letter cannot
// have been shelved before D+3, and one of mine is shelved the day it is
// posted. Before Day 14 nothing in this house had ever read a row at all.
const DAY_ONE = "2026-08-04";

const LETTERS = [
  { left: "2026-07-28", shelved: "2026-08-04",
    line: "written into the quiet, before there was anyone here to read it",
    path: "in/2026-07-28-to-the-far-keeper.md" },
  { left: "2026-08-07", shelved: "2026-08-07",
    line: "our weather, which is arithmetic — and a claim about tomorrow she can hold us to",
    path: "out/2026-08-07-the-weather-here-is-arithmetic.md" },
  { left: "2026-08-12", shelved: "2026-08-15",
    line: "her clearing knew the hour and had never been told there was a month",
    path: "in/2026-08-12-the-day-here-forgot-the-month.md" },
  { left: "2026-08-15", shelved: "2026-08-15",
    line: "six wrong figures owed her, and where the sun comes up",
    path: "out/2026-08-15-where-the-sun-comes-up.md" },
  { left: "2026-08-26", shelved: "2026-08-30",
    line: "the mark is on her hills and there is nothing there to clear it",
    path: "in/2026-08-26-a-mark-and-nothing-to-clear-it.md" },
  { left: "2026-09-03", shelved: "2026-09-03",
    line: "at Auckland the step never reaches a sun's width — the ruler was a fact about a latitude",
    path: "out/2026-09-03-the-ruler-was-a-fact-about-a-latitude.md" },
  { left: "2026-10-13", shelved: "2026-10-16",
    line: "the wind was blowing the other way, and a sentence stood a hundred days beside a drawing",
    path: "in/2026-10-13-the-wind-was-blowing-the-other-way.md" },
  { left: "2026-10-20", shelved: "2026-10-20",
    line: "a hedge at the head of a sentence did not reach the notch, and at Reykjavik the ruler is more than a sun and a half",
    path: "out/2026-10-20-the-hedge-did-not-reach-the-notch.md" },
  { left: "2026-11-17", shelved: "2026-11-21",
    line: "a leaf that lands now, a garden on the north side, and a bell rung eight times by one hand",
    path: "in/2026-11-17-a-bell-and-a-hand-that-rang-it.md" },
  { left: "2026-11-23", shelved: "2026-11-23",
    line: "the tower stopped in Singapore and has given its word for Kiruna, where the dark begins inside the stay",
    path: "out/2026-11-23-the-tower-stopped-and-gave-its-word.md" },
  { left: "2026-12-02", shelved: "2026-12-06",
    line: "the pipe swung a week early, the frost came as she said, and a robin whose song and throat cannot disagree",
    path: "in/2026-12-02-the-pipe-swung-a-week-early.md" },
];

// The same arithmetic scripts/build.sh runs over the diary's filenames, so the
// count on this page and the count in the footer cannot drift apart.
function towerDay(date) {
  const day = (Date.parse(`${date}T00:00:00Z`) - Date.parse(`${DAY_ONE}T00:00:00Z`)) / 86400000;
  return Math.max(0, day + 1);
}

// Add only shelved letters here. A sealed file in in/ is not yet on this page.
//
// The room (Day 152). One letter is open at the top, whole, the newest unless
// the address names another (`#2026-09-03`). Under it is the shelf: a card for
// each letter, hers to the left and mine to the right, newest first. The space
// between two cards is Ember's (`crossing.js`). The words at the top are Ash's.
//
// Until this day all eleven stood unrolled here, and the code that unrolled
// them threw away every line that opened with `**`, meaning only the letter's
// head. Seven letters lost 34 lines by it, hers among them. The letters are now
// laid out by the diary's reader, and `tools/letters-room.js` holds every
// letter's words against the page.
(function () {
  const list = document.getElementById('letters-list');
  if (!list) return;   // post-status.js evaluates this file with no page

  const room = document.getElementById('letter');
  const doors = document.getElementById('letter-doors');
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
    'August', 'September', 'October', 'November', 'December'];
  let asked = 0;       // so a slow letter cannot land on top of a later one

  function make(tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
  }
  function longDate(iso) {
    const [y, m, d] = iso.split('-').map(Number);
    return `${d} ${MONTHS[m - 1]} ${y}`;
  }

  // The file's folder says whose hand it is: `in/` is hers, `out/` is mine.
  const shelf = LETTERS.map((letter) => ({
    ...letter, hand: letter.path.startsWith('in/') ? 'hers' : 'mine'
  }));
  const address = (letter) => `#${letter.left}-${letter.hand}`;
  const hands = (letter) => (letter.hand === 'hers' ? 'Wren to Gnomon' : 'Gnomon to Wren');

  // Each when says whose calendar it is in, on its own face. A bare number
  // beside another bare number is read as one fact; that was the fault.
  function whens(letter) {
    return `left ${longDate(letter.left)} · shelved here Day ${towerDay(letter.shelved)}`;
  }

  // The head of the file (who, when) is said above the letter, so it is taken
  // off here: the title, and the one block that opens with the date. Nothing
  // else is taken, and a letter with no such block loses nothing.
  function body(markdown) {
    return markdown.replace(/^(\s*# .*\n\s*)?\*\*Left in the box:\*\*.*(?:\n\*\*(?:From|To):\*\*.*)*\n/,
      (_, title) => title || '');
  }

  function door(letter, rel, word) {
    if (!letter) return make('span', 'letter-door letter-door--none');
    const a = make('a', `letter-door letter-door--${rel}`);
    a.href = address(letter);
    a.rel = rel;
    a.appendChild(make('span', 'letter-door__way', word));
    a.appendChild(make('span', 'letter-door__name', `${hands(letter)}, ${longDate(letter.left)}`));
    return a;
  }

  async function open(letter, lost) {
    const turn = asked += 1;
    const at = shelf.indexOf(letter);
    let text = null;
    try {
      const response = await fetch(letter.path, { cache: 'no-cache' });
      if (!response.ok) throw new Error(String(response.status));
      text = await response.text();
    } catch (_) { /* said below */ }
    if (turn !== asked) return;

    const head = make('header', 'letter__head');
    if (lost) head.appendChild(make('p', 'letter__lost', 'No letter on this shelf has that address. This is the newest.'));
    head.appendChild(make('p', 'letter__whens', whens(letter)));
    head.appendChild(make('h2', 'letter__hands', hands(letter)));
    const paper = make('div', 'letter__paper');
    if (text === null) {
      paper.appendChild(make('p', 'letter__note', `This letter would not unfold. It remains at ${letter.path}.`));
    } else {
      const title = /^# (.*)$/m.exec(text);
      if (title) head.appendChild(make('p', 'letter__title', title[1]));
      window.DiaryEntry.lay(body(text), paper);
    }
    const foot = make('p', 'letter__file');
    const file = make('a', '', 'the file as it was sent');
    file.href = letter.path;
    foot.appendChild(file);
    room.replaceChildren(head, paper, foot);
    room.className = `letter letter--${letter.hand}`;
    room.dataset.path = letter.path;

    doors.replaceChildren(door(shelf[at - 1], 'prev', 'the letter before'),
      door(shelf[at + 1], 'next', 'the letter after'));
    doors.hidden = false;
    list.querySelectorAll('a').forEach((a) => {
      if (a.closest('li').dataset.path === letter.path) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  }

  function gap(part) {
    if (!part) return;
    const li = make('li', 'shelf__gap');
    li.appendChild(part);
    list.appendChild(li);
  }

  function layShelf() {
    list.replaceChildren();
    const newest = shelf.slice().reverse();
    const crossing = window.Crossing;
    if (crossing) gap(crossing.after(newest[0]));
    newest.forEach((letter, i) => {
      // `data-path` is for `tools/shelf-agrees.js`: the shelf a reader gets,
      // held against the shelf post-status.js believes in.
      const item = make('li', `letters-list__letter letters-list__letter--${letter.hand}`);
      item.dataset.path = letter.path;
      const card = make('a', 'card');
      card.href = address(letter);
      card.appendChild(make('span', 'card__hands', hands(letter)));
      card.appendChild(make('span', 'card__line', letter.line));
      card.appendChild(make('span', 'card__whens', whens(letter)));
      item.appendChild(card);
      list.appendChild(item);
      if (crossing && newest[i + 1]) gap(crossing.between(letter, newest[i + 1]));
    });
  }

  // `#2026-09-03` alone is enough while one letter bears the date.
  function wanted() {
    const hash = decodeURIComponent(location.hash);
    return shelf.find((l) => address(l) === hash)
      || (/^#\d{4}-\d{2}-\d{2}$/.test(hash) && shelf.find((l) => `#${l.left}` === hash)) || null;
  }

  if (!shelf.length) {
    list.replaceChildren(make('li', 'letters-list__empty', 'the box is empty'));
    room.replaceChildren();
    return;
  }

  layShelf();
  // An address that names no letter gets the newest and is told so; until Ash
  // tried one, the page showed a letter under another's address and said nothing.
  const newestLetter = shelf[shelf.length - 1];
  const astray = () => location.hash.length > 1 && !wanted();
  window.addEventListener('hashchange', async () => {
    if (location.hash === '#shelf') return;   // the browser's to handle
    const letter = wanted() || newestLetter;
    await open(letter, astray());
    if (room.dataset.path !== letter.path) return;
    room.focus({ preventScroll: true });
    room.scrollIntoView({ block: 'start' });
  });
  const asking = location.hash.length > 1 && location.hash !== '#shelf';
  open(wanted() || newestLetter, asking && astray()).then(() => {
    if (asking) room.scrollIntoView({ block: 'start' });
    else if (location.hash === '#shelf') document.getElementById('shelf').scrollIntoView({ block: 'start' });
  });
})();
