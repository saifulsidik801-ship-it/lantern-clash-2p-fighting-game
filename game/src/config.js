// config.js — LANTERN CLASH v6 constants: view, fighters, moves, arenas, keys.
// One job: every number the rest of the game shares lives here, so a
// balance tweak is one edit in one file.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const STEP = 1 / 60;
export const GROUND_Y = 604;
export const FLOOR_TOP = 604;

// Fighters. Each one carries its silhouette palette, its costume notes
// (the art in fighters.js reads these), and its three moves. Reach is in
// pixels from the fighter's chest; damage in HP; startup/recovery in
// frames at 60fps; meter is the super gained on hit.
export const FIGHTERS = [
  {
    id: 'mei',
    name: 'MEI',
    title: 'LANTERN DANCER',
    // silhouette: hot pink + gold, slim dancer, fan in hand
    skin: '#f6c89a', skinShade: '#d9a06e', hair: '#2e1a24', hairPin: '#ff5d8f',
    top: '#ff4d7e', topDark: '#c22a58', topLight: '#ff8fb0',
    skirt: '#ff6b9d', sash: '#ffd23f', sashDark: '#e0a800',
    shoe: '#ffd23f', shoeDark: '#c9930a',
    fan: '#ffd23f', fanRib: '#ff4d7e', fanEdge: '#fff3c4',
    accent: '#ff8fb0',
    moves: [
      { name: 'Fan Flick', key: 'F', reach: 124, dmg: 8, startup: 6, recovery: 12, meter: 8 },
      { name: 'Lantern Sweep', key: 'G', reach: 173, dmg: 12, startup: 10, recovery: 18, meter: 12 },
      { name: 'Thousand-Lantern Fan', key: 'H', reach: 430, dmg: 22, startup: 14, recovery: 26, meter: 0, special: true },
    ],
  },
  {
    id: 'bara',
    name: 'BARA',
    title: 'SATAY GRILLMASTER',
    // silhouette: burnt orange + cream apron, broad grillmaster, skewer
    skin: '#e8a06a', skinShade: '#b97a45', hair: '#1c1410', hairPin: '#ffffff',
    top: '#e86a1c', topDark: '#a83f08', topLight: '#ff9a4d',
    skirt: '#8a5a2b', sash: '#fff3d6', sashDark: '#d9c48a',
    shoe: '#3a2a1c', shoeDark: '#1f1409',
    fan: '#c98a3a', fanRib: '#8a5a2b', fanEdge: '#ffe9b0',
    accent: '#ffb347',
    moves: [
      { name: 'Skewer Jab', key: ',', reach: 140, dmg: 9, startup: 7, recovery: 13, meter: 9 },
      { name: 'Charcoal Stomp', key: '.', reach: 159, dmg: 13, startup: 11, recovery: 19, meter: 13 },
      { name: 'Ember Feast Slam', key: '/', reach: 205, dmg: 24, startup: 15, recovery: 28, meter: 0, special: true },
    ],
  },
];

// Arenas. One night market tonight; the stalls and their awning colours
// are the stage's identity (stage.js draws them).
export const ARENAS = [
  {
    id: 'night-market',
    name: 'NIGHT MARKET',
    stalls: [
      { label: 'SATAY', awning: '#ff5d6c', goods: 'skewers' },
      { label: 'NOODLES', awning: '#ff9a3d', goods: 'bowls' },
      { label: 'KITES', awning: '#2ecc71', goods: 'kites' },
      { label: 'BATIK', awning: '#9b59d0', goods: 'cloth' },
      { label: 'TEA', awning: '#ffd23f', goods: 'cups' },
    ],
    crowd: 46,
  },
];

export const PHASE = { TITLE: 0, SELECT: 1, INTRO: 2, FIGHT: 3, ROUND_END: 4, MATCH_END: 5 };

// Keyboard. P1 on the left hand, P2 on the right hand.
export const KEYS = {
  p1: { left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS', punch: 'KeyF', kick: 'KeyG', special: 'KeyH' },
  p2: { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown', punch: 'Comma', kick: 'Period', special: 'Slash' },
};

export const MAX_HP = 100;
export const MAX_METER = 50;
export const ROUND_TIME = 60;
export const WALK_SPEED = 210;
export const JUMP_V = 620;
export const GRAVITY = 1500;
