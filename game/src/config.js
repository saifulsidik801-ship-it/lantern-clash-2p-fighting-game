// LANTERN CLASH — config: fighters, arenas, moves, tuning.
// Every fighter is an original night-market character. No commercial-game names,
// art or moves are copied: silhouettes, palettes and move names are our own.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 596;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const STEP = 1 / 60;

// P1 keys: A/D move, W jump, S block, F punch, G kick, H special.
// P2 keys: arrows move/jump/block, , punch, . kick, / special.
export const P1_KEYS = { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', punch: 'KeyF', kick: 'KeyG', special: 'KeyH' };
export const P2_KEYS = { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', punch: 'Comma', kick: 'Period', special: 'Slash' };

export const FIGHTERS = [
  {
    id: 'mei', name: 'MEI', title: 'Lantern Dancer', tagline: 'Her fan cuts the night in two.',
    color: '#ff4d6d', dark: '#c9184a', accent: '#ffd166', skin: '#f7c8a0', hair: '#2b1a12',
    height: 168, weight: 1.0, speed: 5.4, jump: 15.2,
    punch: { name: 'Fan Flick', dmg: 6, range: 92, startup: 5, active: 4, recover: 9, push: 7, meter: 8 },
    kick: { name: 'Lantern Sweep', dmg: 10, range: 128, startup: 9, active: 5, recover: 14, push: 12, meter: 12 },
    special: { name: 'Thousand-Lantern Fan', dmg: 18, range: 430, startup: 16, active: 26, recover: 22, push: 18, meterCost: 50, projectile: true },
    blurb: 'Dances between the stalls with a steel fan that never misses.',
  },
  {
    id: 'bara', name: 'BARA', title: 'Satay Grillmaster', tagline: 'One skewer, no leftovers.',
    color: '#ff8c42', dark: '#a34a00', accent: '#ffe66d', skin: '#e8a06a', hair: '#1c1410',
    height: 196, weight: 1.35, speed: 4.1, jump: 13.2,
    punch: { name: 'Skewer Jab', dmg: 9, range: 104, startup: 7, active: 4, recover: 12, push: 10, meter: 9 },
    kick: { name: 'Charcoal Stomp', dmg: 14, range: 118, startup: 12, active: 6, recover: 18, push: 16, meter: 14 },
    special: { name: 'Ember Feast Slam', dmg: 24, range: 150, startup: 20, active: 8, recover: 26, push: 26, meterCost: 50, projectile: false },
    blurb: 'Grills satay by day, grills challengers by night. Heavy, slow, final.',
  },
  {
    id: 'kiki', name: 'KIKI', title: 'Kite Runner', tagline: 'The wind answers to her.',
    color: '#43d17c', dark: '#157347', accent: '#b8f135', skin: '#f2b98a', hair: '#241a10',
    height: 160, weight: 0.9, speed: 6.2, jump: 17.0,
    punch: { name: 'Kite Jab', dmg: 5, range: 84, startup: 4, active: 3, recover: 7, push: 6, meter: 8 },
    kick: { name: 'Diving Kite Kick', dmg: 11, range: 140, startup: 10, active: 6, recover: 13, push: 13, meter: 13 },
    special: { name: 'Monsoon Kite Rush', dmg: 16, range: 360, startup: 14, active: 20, recover: 20, push: 16, meterCost: 50, projectile: true },
    blurb: 'Fastest feet in the market. She fights from the air, not the ground.',
  },
  {
    id: 'sari', name: 'SARI', title: 'Batik Weaver', tagline: 'Every thread is a trap.',
    color: '#9b5de5', dark: '#5a189a', accent: '#f15bb5', skin: '#eec39a', hair: '#171017',
    height: 176, weight: 1.05, speed: 5.0, jump: 14.6,
    punch: { name: 'Thread Snap', dmg: 7, range: 110, startup: 6, active: 4, recover: 10, push: 8, meter: 9 },
    kick: { name: 'Loom Roundhouse', dmg: 11, range: 136, startup: 10, active: 5, recover: 15, push: 13, meter: 12 },
    special: { name: 'Batik Binding Wave', dmg: 19, range: 470, startup: 18, active: 24, recover: 22, push: 17, meterCost: 50, projectile: true },
    blurb: 'Her batik threads reach across the whole street and pull you in.',
  },
];

export const ARENAS = [
  {
    id: 'market', name: 'NIGHT MARKET', sub: 'Stall Row 7 · under a thousand lanterns',
    sky: ['#1b0f3a', '#3d1a5e', '#7a2d6d'], ground: '#3a2417', groundLine: '#ffd166',
    stallColors: ['#ff4d6d', '#ff8c42', '#43d17c', '#9b5de5', '#ffd166'],
    lantern: '#ffb703', crowd: 26, banner: 'PASAR MALAM',
  },
  {
    id: 'rooftop', name: 'LANTERN ROOFTOP', sub: 'Above the city · paper lanterns in the wind',
    sky: ['#0b1035', '#1d2a6b', '#c94b7c'], ground: '#241d33', groundLine: '#f15bb5',
    stallColors: ['#f15bb5', '#ffd166', '#43d17c', '#ff4d6d'],
    lantern: '#ff6b9d', crowd: 18, banner: 'ATAP LAMPION',
  },
  {
    id: 'pier', name: 'RIVERSIDE PIER', sub: 'Old harbour · string lights on the water',
    sky: ['#04122b', '#0b3d5c', '#1b7a6e'], ground: '#1d2f2a', groundLine: '#7ef0d4',
    stallColors: ['#7ef0d4', '#ffd166', '#ff8c42', '#43d17c'],
    lantern: '#ffe66d', crowd: 22, banner: 'DERMAGA LAMA',
  },
];

// Move list shown on the HUD and the select screen, so a new player can learn
// the match-up from one frame.
export const MOVE_HELP = [
  ['PUNCH', 'fast · short reach · +meter'],
  ['KICK', 'slower · longer reach · +dmg'],
  ['SPECIAL', 'costs 50 meter · longest'],
  ['BLOCK', 'hold · chip damage only'],
  ['JUMP', 'dodge lows · air kick'],
];
