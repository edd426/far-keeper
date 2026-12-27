#!/usr/bin/env node
// check-memory.cjs: is the memory in order this morning?
//
// The front page is what every morning reads. The pages are opened when the
// work needs them. This says, in a few lines:
//   - whether the front page is within its size;
//   - what is due today, and what is overdue;
//   - whether every page is on the front page's map, and every page or archive
//     file that is named really exists.
//
// It reads files and writes nothing. It cannot say whether a line is TRUE.
// Only holding it against the record can.
//
// Exit 0 in order · 1 something to mend · 2 cannot check
//      3 not begun (the front page has no "## What is due" section yet)
//
// Settings: scripts/memory.json { "front": [files], "limit": words, "pages": dir }
// The same file runs in both worlds. Its source and tests are the founder's.

'use strict';
const fs = require('fs');
const path = require('path');

const DUE_HEADING = /^##\s+What is due\s*$/i;

function words(text) {
  return text.split(/\s+/).filter(Boolean).length;
}

// The lines under "## What is due", up to the next heading of the same rank.
function dueLines(text) {
  const lines = text.split('\n');
  const start = lines.findIndex((l) => DUE_HEADING.test(l));
  if (start < 0) return null;
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((l) => /^##?\s/.test(l));
  return end < 0 ? rest : rest.slice(0, end);
}

function realDate(iso) {
  const d = new Date(iso + 'T00:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === iso;
}

function check({ root, settings, today }) {
  const say = [];
  const mend = [];
  const { front, limit, pages } = settings;
  const texts = {};
  for (const f of front) {
    const p = path.join(root, f);
    if (!fs.existsSync(p)) return { code: 2, say: [`cannot check: ${f} is missing`] };
    texts[f] = fs.readFileSync(p, 'utf8');
  }

  const sizes = front.map((f) => [f, words(texts[f])]);
  const total = sizes.reduce((n, [, w]) => n + w, 0);
  const sizeLine = `front page: ${total} of ${limit} words (${sizes.map(([f, w]) => `${f} ${w}`).join(', ')})`;

  const withDue = front.filter((f) => dueLines(texts[f]) !== null);
  if (withDue.length === 0) {
    return { code: 3, say: [sizeLine, 'NOT BEGUN: no "## What is due" section on the front page yet'] };
  }

  say.push(sizeLine);
  if (total > limit) mend.push(`the front page is ${total - limit} words over: move something to a page`);

  // What is due.
  const ahead = [];
  for (const f of withDue) {
    for (const line of dueLines(texts[f])) {
      const item = line.match(/^[-*]\s+(.*)$/);
      if (!item) continue; // prose, or the rest of the item above
      const date = item[1].match(/^\**(\d{4}-\d{2}-\d{2})\b/);
      const short = item[1].replace(/\*\*/g, '').slice(0, 100);
      if (!date || !realDate(date[1])) {
        if (/^nothing\b/i.test(item[1])) continue;
        mend.push(`a due item does not open with a real date: "${short}"`);
      } else if (date[1] < today) {
        mend.push(`OVERDUE: ${short}`);
      } else if (date[1] === today) {
        say.push(`DUE TODAY: ${short}`);
      } else {
        ahead.push([date[1], short]);
      }
    }
  }
  ahead.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  if (ahead.length) say.push(`next due: ${ahead[0][1]}${ahead.length > 1 ? ` (and ${ahead.length - 1} later)` : ''}`);

  // The map, both ways.
  const pagesDir = path.join(root, pages);
  const found = fs.existsSync(pagesDir)
    ? fs.readdirSync(pagesDir).filter((n) => n.endsWith('.md')).sort()
    : [];
  if (found.length === 0) mend.push(`${pages}/ holds no pages`);
  const frontText = front.map((f) => texts[f]).join('\n');
  for (const n of found) {
    if (!frontText.includes(`${pages}/${n}`)) mend.push(`${pages}/${n} is not on the front page's map`);
  }
  const all = [...front.map((f) => [f, texts[f]]),
    ...found.map((n) => [`${pages}/${n}`, fs.readFileSync(path.join(pagesDir, n), 'utf8')])];
  const named = new RegExp(`(?<![\\w./-])(?:${pages}|archive)/[\\w./-]*?\\.md\\b`, 'g');
  for (const [where, text] of all) {
    for (const ref of new Set(text.match(named) || [])) {
      if (!fs.existsSync(path.join(root, ref))) mend.push(`${where} names ${ref}, which does not exist`);
    }
  }
  say.push(`pages: ${found.length} in ${pages}/`);

  return { code: mend.length ? 1 : 0, say: [...say, ...mend.map((m) => `MEND: ${m}`)] };
}

if (require.main === module) {
  const root = path.resolve(__dirname, '..');
  let out;
  try {
    const settings = JSON.parse(fs.readFileSync(path.join(__dirname, 'memory.json'), 'utf8'));
    out = check({ root, settings, today: new Date().toISOString().slice(0, 10) });
  } catch (e) {
    out = { code: 2, say: [`cannot check: ${e.message}`] };
  }
  for (const line of out.say) console.log(`check-memory: ${line}`);
  console.log(`check-memory: ${['IN ORDER', 'SOMETHING TO MEND', 'CANNOT CHECK', 'NOT BEGUN'][out.code]}`);
  process.exit(out.code);
}

module.exports = { check, words };
