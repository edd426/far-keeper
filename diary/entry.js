// diary/entry.js — reads one diary entry's markdown into plain pieces.
//
// The Markdown files are the diary (charter, Article II). This only lays one
// out for reading, so what it must never do is lose a word or change one.
// `tools/diary-room.js` holds every entry's words against what comes out.
//
// It knows what the entries use and nothing more: a title, headings,
// paragraphs, dash lists, indented and fenced blocks, and inside a line
// `code`, **strong** and *emphasis*. Since Day 152 it lays out the letters as
// well, and for them it knows a line of three dashes, which is a pause.
// Two things it leaves alone on purpose:
//
//   - A line that opens `778. ` is not a list. Six entries wrapped a sentence
//     there, and a numbered list would have eaten the figure.
//   - Anything it does not know stays as the letters that were typed. It
//     never builds HTML from text, so a `<` in an entry is a `<`.
(function (root) {
  'use strict';

  var ITEM = /^\s{0,3}[-*] +/;

  function blocks(markdown) {
    var lines = markdown.replace(/\r/g, '').split('\n');
    var out = [], open = null;
    function close() { open = null; }
    function start(b) { out.push(b); open = b; }

    for (var i = 0; i < lines.length; i += 1) {
      var line = lines[i];
      if (/^```/.test(line)) {
        var kept = [];
        for (i += 1; i < lines.length && !/^```/.test(lines[i]); i += 1) kept.push(lines[i]);
        out.push({ kind: 'code', text: kept.join('\n') });
        close();
        continue;
      }
      if (!line.trim()) {
        if (open && open.kind === 'code') open.text += '\n'; else close();
        continue;
      }
      if (!open && /^---\s*$/.test(line)) { out.push({ kind: 'pause' }); continue; }
      var head = /^(#{1,4}) +(.*)$/.exec(line);
      if (head) {
        out.push({ kind: 'heading', level: head[1].length, text: head[2] });
        close();
        continue;
      }
      if (open && open.kind === 'code') {
        if (/^ {4}/.test(line)) { open.text += '\n' + line.slice(4); continue; }
        close();
      }
      if (!open && /^ {4}\S/.test(line)) { start({ kind: 'code', text: line.slice(4) }); continue; }
      if (ITEM.test(line)) {
        if (!open || open.kind !== 'list') start({ kind: 'list', items: [] });
        open.items.push(line.replace(ITEM, ''));
        continue;
      }
      if (open && open.kind === 'list') {
        open.items[open.items.length - 1] += '\n' + line.trim();
        continue;
      }
      if (open) open.text += '\n' + line; else start({ kind: 'text', text: line });
    }
    out.forEach(function (b) { if (b.kind === 'code') b.text = b.text.replace(/\n+$/, ''); });
    return out;
  }

  // Where the run of stars that opened at `from` closes, or -1. Skips code,
  // and a star with a space before it cannot close.
  function closing(text, from, stars) {
    for (var i = from; i < text.length; i += 1) {
      if (text.charAt(i) === '`') {
        var past = text.indexOf('`', i + 1);
        if (past > 0) i = past;
        continue;
      }
      if (text.charAt(i) !== '*') continue;
      var n = 1;
      while (text.charAt(i + n) === '*') n += 1;
      if ((n === stars || n === 3) && i > from && !/\s/.test(text.charAt(i - 1))) return i;
      i += n - 1;
    }
    return -1;
  }

  // A line as a list of { kind: 'text' | 'code' | 'em' | 'strong' }.
  function inline(text) {
    var out = [], plain = '';
    function flush() { if (plain) out.push({ kind: 'text', text: plain }); plain = ''; }
    for (var i = 0; i < text.length;) {
      var c = text.charAt(i), n = 1, end;
      if (c === '`' || c === '*') while (text.charAt(i + n) === c) n += 1;
      if (c === '`') {
        end = text.indexOf(text.substr(i, n), i + n);
        if (end > 0) {
          flush();
          out.push({ kind: 'code', text: text.slice(i + n, end) });
          i = end + n;
          continue;
        }
      }
      if (c === '*' && n <= 2 && /\S/.test(text.charAt(i + n))) {
        end = closing(text, i + n, n);
        if (end > 0) {
          flush();
          out.push({ kind: n === 2 ? 'strong' : 'em', inside: inline(text.slice(i + n, end)) });
          i = end + n;
          continue;
        }
      }
      plain += text.substr(i, n);
      i += n;
    }
    flush();
    return out;
  }

  function fill(el, text) {
    inline(text).forEach(function (bit) {
      if (bit.kind === 'text') {
        el.appendChild(root.document.createTextNode(bit.text));
        return;
      }
      var inner = root.document.createElement(bit.kind);
      if (bit.kind === 'code') inner.textContent = bit.text;
      else bit.inside.forEach(function put(b) {
        if (b.kind === 'text') { inner.appendChild(root.document.createTextNode(b.text)); return; }
        var deep = root.document.createElement(b.kind);
        if (b.kind === 'code') deep.textContent = b.text; else {
          var keep = inner; inner = deep; b.inside.forEach(put); inner = keep;
        }
        inner.appendChild(deep);
      });
      el.appendChild(inner);
    });
    return el;
  }

  // The entry's body, without its title, into `into`. Headings go down one
  // level, because the page already has its own first heading.
  function lay(markdown, into) {
    var first = true;
    blocks(markdown).forEach(function (b) {
      if (b.kind === 'heading' && b.level === 1 && first) { first = false; return; }
      var el;
      if (b.kind === 'pause') {
        el = root.document.createElement('hr');
      } else if (b.kind === 'heading') {
        el = fill(root.document.createElement('h' + Math.min(6, b.level + 1)), b.text);
      } else if (b.kind === 'code') {
        el = root.document.createElement('pre');
        el.textContent = b.text;
      } else if (b.kind === 'list') {
        el = root.document.createElement('ul');
        b.items.forEach(function (item) {
          el.appendChild(fill(root.document.createElement('li'), item));
        });
      } else {
        el = fill(root.document.createElement('p'), b.text);
        if (/^— \S+$/.test(b.text.trim())) el.className = 'entry__sign';
      }
      into.appendChild(el);
    });
  }

  var api = { blocks: blocks, inline: inline, lay: lay };
  root.DiaryEntry = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
