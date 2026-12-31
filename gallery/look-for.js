// gallery/look-for.js — one line per city: what to look for in the drawing.
// Ember's (Day 150).
//
// Each line is about the picture, not the place. The drawings are from memory
// (see skyline.js), so a line says what its drawing tried for and claims
// nothing about what stands there. Keys are `Skyline.SKYLINES`' own.
(function (root) {
  'use strict';

  var lines = {
    Paris: 'Look for a lattice tower, and a church under a pointed cap.',
    Auckland: 'Look for one thin needle with a pod, far above low roofs.',
    Anchorage: 'Look for mountains on both sides, a few small blocks below.',
    Nairobi: 'Look for a flat-crowned tree, and a round tower wearing a disc.',
    Longyearbyen: 'Look for two flat-topped heights, and the valley left between them.',
    Nuuk: 'Look for steep roofs and a church, facing one great rounded mountain.',
    Ushuaia: 'Look for snowy peaks, and a small banded lighthouse below them.',
    Tromso: 'Look for a high-backed bridge, and a church of gables within gables.',
    Reykjavik: 'Look for a long mountain, and a church stepped like organ pipes.',
    Tokyo: 'Look for a tall thin tower, and a shorter one on arched legs.',
    Singapore: 'Look for tall made trees, and three towers sharing one long deck.',
    Kiruna: 'Look for a steep-roofed church, and a mine tower on a mountain.'
  };

  root.GalleryLookFor = lines;
  if (typeof module !== 'undefined' && module.exports) module.exports = lines;
})(typeof window !== 'undefined' ? window : globalThis);
