/* ============================================================
   characters.js  (PER DECK)
   One author, redrawn by every tool she passes through.
   The same pixel map is re-inked per era: full colour for the
   adventure-game room, 1-bit for the card stack, flat "vector"
   fills for the timeline. The other eras (turtle, the word
   YOURSELF, a passage box, an 8x8 sprite, a cursor) are drawn
   by the rooms themselves.
   ============================================================ */

const AUTHOR_BASE = {
  name: 'THE AUTHOR',
  width: 16,
  head: [
    '.....HHHHH......',
    '...HHHHHHHHH....',
    '..HHHHhHHHHHH...',
    '..HHHHHHHHHHHH..',
    '..HHHHHHHSSSSH..',
    '..HHHHHHSSSSSS..',
    '..HHHHHHGGGGGG..',
    '..HHHHHHSSEGES..',
    '..HHHHHHSSSSSS..',
    '..HHHHHHsSSSSS..',
    '..HHHHHH.sSMS...',
    '...HHHH..sSS....',
    '..........sS....',
  ],
  torso: [
    '......YYYYY.....',
    '.....JYYYYYJ....',
    '.....JJJyJJJJ...',
    '.....JJJyJJJJ...',
    '.....JJJJJJJJ...',
    '.....JJJJJJJJ...',
    '.....JJJJJJJJ...',
    '.....jJJJJJJj...',
    '.....jjjjjjjj...',
  ],
  legs: { length: 8, hipX: 9, width: 3, back: 'p', front: 'P', shade: 'p', boot: 'O', bootHi: 'o' },
  arm: { shoulder: [8, 15], length: 6, sleeve: 'j', edge: 'K', hand: 'S', handShade: 's' },
  blink: [[10, 7, 'S']],
  speed: 30,
  bob: true,
};

const authorAs = (name, palette, extra) => Object.assign({}, AUTHOR_BASE, { name, palette }, extra || {});

const CHARACTERS = {
  // Adventure Game Studio: the full-colour walk-cycle hero
  author: authorAs('THE AUTHOR', {
    K: '#120d16', H: '#2a1c2e', h: '#6a4a8a', S: '#f0c8a0', s: '#c89878', E: '#1a1a2a',
    G: '#a8c4e8', M: '#a05a5a', J: '#2e7a78', j: '#1f5554', Y: '#e0b040', y: '#b88a28',
    P: '#2c2c48', p: '#1e1e34', O: '#1a1214', o: '#4a3a3a',
  }, { quips: ['Sixteen colours, one walkable area. I have everything I need.'] }),

  // HyperCard: black and white, nothing else
  author1bit: authorAs('THE AUTHOR, 1-BIT', {
    K: '#000000', H: '#000000', h: '#ffffff', S: '#ffffff', s: '#ffffff', E: '#000000',
    G: '#000000', M: '#000000', J: '#ffffff', j: '#000000', Y: '#000000', y: '#ffffff',
    P: '#000000', p: '#000000', O: '#000000', o: '#ffffff',
  }, { speed: 22, quips: ['I am one bit deep. It is enough.'] }),

  // Flash: flat fills, a symbol on a stage
  authorflat: authorAs('SYMBOL 1', {
    K: '#333340', H: '#4a2d7a', h: '#4a2d7a', S: '#ffd0a8', s: '#ffd0a8', E: '#333340',
    G: '#ffffff', M: '#e0567a', J: '#ff6a3d', j: '#ff6a3d', Y: '#ffd23f', y: '#ffd23f',
    P: '#2f6fde', p: '#2f6fde', O: '#333340', o: '#333340',
  }, { speed: 46, cadence: 9, quips: ['I am a movie clip. Do not break me apart.'] }),
};
