// LANTERN CLASH v3 — tuning + roster + arenas
// All sizes are logical pixels on a 1280x720 stage. Fighters were ~24% of frame
// height in v2; v3 makes them the biggest subject on screen (~1/3 of frame).

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 596;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const STEP = 1 / 60;

// One master scale for the fighter bodies. v2 drew fighters ~170-200px tall with
// fixed 17px heads and 13px limbs. v3 scales every body detail by the same
// factor so the bigger fighters stay chunky instead of stretched thin.
export const FIGHTER_SCALE = 1.43;

// Target drawn height for every fighter: ~240px = one third of the 720px frame.
// (drawn height = 0.94 * height + head radius, so height 237 lands at ~240px.)
export const FIGHTER_HEIGHT = 237;

// Melee reach grows with the fighters so extended arms and legs still connect
// visually with the range arcs. Projectile specials keep their v2 ranges —
// their flight is governed by speed/lifetime, not by arm length.
export const MELEE_RANGE_SCALE = 1.35;

export const KEYS = {
  p1: { left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS', punch: 'KeyF', kick: 'KeyG', special: 'KeyH' },
  p2: { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown', punch: 'Comma', kick: 'Period', special: 'Slash' },
};

// Aliases kept for input.js, which reads the per-player maps directly.
export const P1_KEYS = KEYS.p1;
export const P2_KEYS = KEYS.p2;

// scaleMelee(range) — apply the v3 reach bump to a v2 melee range.
function scaleMelee(range) { return Math.round(range * MELEE_RANGE_SCALE); }

export const FIGHTERS = [
  {
    id: 'mei', name: 'MEI', title: 'Lantern Dancer',
    tagline: 'Her fan cuts the night in two.',
    color: '#ff4d6d', dark: '#c9184a', accent: '#ffd166',
    skin: '#f7c8a0', hair: '#2b1a12',
    height: FIGHTER_HEIGHT, weight: 1.0, speed: 5.4, jump: 15.2,
    taunt: 'Too slow — the lanterns saw it first!',
    victory: 'The night market bows to the dancer.',
    moves: {
      punch:   { name: 'Fan Flick',        dmg: 6,  range: scaleMelee(92),  startup: 5,  active: 4,  recover: 9,  push: 7,  meter: 8 },
      kick:    { name: 'Lantern Sweep',    dmg: 10, range: scaleMelee(128), startup: 9,  active: 5,  recover: 14, push: 12, meter: 12 },
      special: { name: 'Thousand-Lantern Fan', dmg: 18, range: 430, startup: 16, active: 26, recover: 22, push: 18, meterCost: 50, projectile: true },
    },
  },
  {
    id: 'bara', name: 'BARA', title: 'Satay Grillmaster',
    tagline: 'One skewer, no leftovers.',
    color: '#ff8c42', dark: '#a34a00', accent: '#ffe66d',
    skin: '#e8a06a', hair: '#1c1410',
    height: FIGHTER_HEIGHT, weight: 1.35, speed: 4.1, jump: 13.2,
    taunt: 'Still hungry? Come get seconds!',
    victory: 'Grillmaster takes the whole market.',
    moves: {
      punch:   { name: 'Skewer Jab',      dmg: 9,  range: scaleMelee(104), startup: 7,  active: 4,  recover: 12, push: 10, meter: 9 },
      kick:    { name: 'Charcoal Stomp',  dmg: 14, range: scaleMelee(118), startup: 12, active: 6,  recover: 18, push: 16, meter: 14 },
      special: { name: 'Ember Feast Slam', dmg: 24, range: 205, startup: 20, active: 8,  recover: 26, push: 26, meterCost: 50, projectile: false },
    },
  },
  {
    id: 'kiki', name: 'KIKI', title: 'Kite Runner',
    tagline: 'The wind answers to her.',
    color: '#43d17c', dark: '#157347', accent: '#b8f135',
    skin: '#f2b98a', hair: '#241a10',
    height: FIGHTER_HEIGHT, weight: 0.9, speed: 6.2, jump: 17.0,
    taunt: 'Catch the wind if you can!',
    victory: 'The kite flies highest tonight.',
    moves: {
      punch:   { name: 'Kite Jab',          dmg: 5,  range: scaleMelee(84),  startup: 4,  active: 3,  recover: 7,  push: 6,  meter: 8 },
      kick:    { name: 'Diving Kite Kick',  dmg: 11, range: scaleMelee(140), startup: 10, active: 6,  recover: 13, push: 13, meter: 13 },
      special: { name: 'Monsoon Kite Rush', dmg: 16, range: 360, startup: 14, active: 20, recover: 20, push: 16, meterCost: 50, projectile: true },
    },
  },
  {
    id: 'sari', name: 'SARI', title: 'Batik Weaver',
    tagline: 'Every thread is a trap.',
    color: '#9b5de5', dark: '#5a189a', accent: '#f15bb5',
    skin: '#eec39a', hair: '#171017',
    height: FIGHTER_HEIGHT, weight: 1.05, speed: 5.0, jump: 14.6,
    taunt: 'Tangled already? I barely started.',
    victory: 'Every thread led here. Every one.',
    moves: {
      punch:   { name: 'Thread Snap',       dmg: 7,  range: scaleMelee(110), startup: 6,  active: 4,  recover: 10, push: 8,  meter: 9 },
      kick:    { name: 'Loom Roundhouse',   dmg: 11, range: scaleMelee(136), startup: 10, active: 5,  recover: 15, push: 13, meter: 12 },
      special: { name: 'Batik Binding Wave', dmg: 19, range: 470, startup: 18, active: 24, recover: 22, push: 17, meterCost: 50, projectile: true },
    },
  },
];

export const ARENAS = [
  {
    id: 'market', name: 'NIGHT MARKET', sub: 'Stall Row 7 · under a thousand lanterns',
    sky: ['#1b0f3a', '#3d1a5e', '#7a2d6d'], ground: '#3a2417', groundLine: '#ffd166',
    lantern: '#ffb703', stallColors: ['#ff4d6d', '#ff8c42', '#43d17c', '#9b5de5', '#ffd166'],
    crowd: 26, banner: 'PASAR MALAM',
  },
  {
    id: 'rooftop', name: 'LANTERN ROOFTOP', sub: 'Above the city · paper lanterns in the wind',
    sky: ['#0b1035', '#1d2a6b', '#c94b7c'], ground: '#241d33', groundLine: '#f15bb5',
    lantern: '#ff6b9d', stallColors: ['#f15bb5', '#ffd166', '#43d17c', '#ff4d6d'],
    crowd: 18, banner: 'ATAP LAMPION',
  },
  {
    id: 'pier', name: 'RIVERSIDE PIER', sub: 'Old harbour · string lights on the water',
    sky: ['#04122b', '#0b3d5c', '#1b7a6e'], ground: '#1d2f2a', groundLine: '#7ef0d4',
    lantern: '#ffe66d', stallColors: ['#7ef0d4', '#ffd166', '#ff8c42', '#43d17c'],
    crowd: 22, banner: 'DERMAGA LAMA',
  },
];

export const MOVE_HELP = [
  'PUNCH: fast · short reach · +meter',
  'KICK: slower · longer reach · +dmg',
  'SPECIAL: costs 50 meter · longest',
  'BLOCK: hold · chip damage only',
  'JUMP: dodge lows · air kick',
];

// Crowd reaction tuning (crowd.js): how hard the crowd surges and gasps.
export const CROWD_TUNING = {
  surgeOnKO: 1.0,      // excite added to every spectator on a K.O.
  gaspOnSuper: 0.9,    // excite added when a super fires
  hitExcite: 0.5,      // excite added per clean hit
  hypePerHit: 0.08,    // crowdHype added per clean hit (+dmg * hypePerDmg)
  hypePerDmg: 0.004,
};
