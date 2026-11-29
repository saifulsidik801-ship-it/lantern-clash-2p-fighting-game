// shots.js — the four dossier screenshots, staged as frozen frames.
// One job: set up a world that shows the game at its best, one frame
// per shot. The cover (1-fight) is the fight at its most readable:
// both fighters fully visible, the impact clear, the HUD complete.
// 2-block proves the block reads. 3-special shows the super. 4-ko
// ends the round with a winner. Every float sits in clear sky or on a
// solid chip — never over a stall sign or a lantern.

import { createWorld, startMatch, PHASE } from './world.js';
import { GROUND_Y } from './config.js';

// stageShot(shot, seed) — returns a world frozen in the named moment.
export function stageShot(shot, seed) {
  const world = createWorld(seed);
  startMatch(world);
  world.phase = PHASE.FIGHT;
  world.phaseT = 0;
  const [a, b] = world.fighters;

  if (shot === 'fight') {
    // Mei mid-punch: fist extended, Bara recoiling with a twist, the
    // impact star + "-14" + "3 HITS" chip all in clear air.
    a.x = 470; b.x = 760;
    a.state = 'punch'; a.stateT = 0.12; a.attack = { move: a.def.moves[0], hasHit: true };
    a.combo = 3; a.comboT = 1.2; a.meter = 50;
    b.state = 'hit'; b.stateT = 0.06; b.flashT = 0.2; b.hp = 78; b.meter = 44;
    world.timer = 47;
    world.floats = [
      { x: 815, y: 450, text: '-14', kind: 'dmg', t: 0, life: 0.8 },
      { x: 110, y: 180, text: '3 HITS', kind: 'hits', t: 0, life: 1.1 },
    ];
    world.particles = [];
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      world.particles.push({ x: 700, y: 420, vx: Math.cos(ang) * 180, vy: Math.sin(ang) * 180 - 40, t: 0.05, life: 0.5, color: i % 2 ? '#ffd23f' : '#ff5d6c', r: 3 });
    }
    world.hype = 0.85;
  } else if (shot === 'block') {
    // Mei's fist meets Bara's guard: the big arc + spark, "BLOCK 1"
    // floating in clear sky above the stalls.
    a.x = 520; b.x = 700;
    a.state = 'punch'; a.stateT = 0.12; a.attack = { move: a.def.moves[0], hasHit: true };
    a.meter = 38;
    b.state = 'blockstun'; b.stateT = 0.1; b.blockT = 0.55; b.meter = 50;
    world.timer = 54;
    world.floats = [
      { x: 640, y: 185, text: 'BLOCK 1', kind: 'block', t: 0, life: 1.1 },
    ];
    world.particles = [];
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      world.particles.push({ x: 660, y: 430, vx: Math.cos(ang) * 150, vy: Math.sin(ang) * 150 - 30, t: 0.05, life: 0.4, color: '#7fd4ff', r: 3 });
    }
    world.hype = 0.7;
  } else if (shot === 'special') {
    // Mei's super: both arms thrust, the fan disc mid-flight with its
    // spark trail, Bara recoiling, the slim banner pill up top.
    a.x = 420; b.x = 830;
    a.state = 'special'; a.stateT = 0.2; a.attack = { move: a.def.moves[2], hasHit: false };
    a.meter = 0; a.combo = 2; a.comboT = 1.2;
    a.projectile = { x: 640, y: GROUND_Y - 140, vx: 520, dmg: 22, move: a.def.moves[2] };
    b.state = 'hit'; b.stateT = 0.08; b.flashT = 0.2; b.hp = 62; b.meter = 50;
    world.timer = 52;
    world.floats = [
      { x: 110, y: 180, text: '2 HITS', kind: 'hits', t: 0, life: 1.1 },
    ];
    world.particles = [];
    for (let i = 0; i < 10; i++) {
      world.particles.push({ x: 600 + i * 8, y: GROUND_Y - 140 + Math.sin(i) * 8, vx: 40, vy: -20, t: 0.05, life: 0.5, color: '#ff8fb0', r: 3 });
    }
    world.hype = 0.9;
  } else if (shot === 'ko') {
    // The round ends: Bara sprawled as a defeated fighter (X eyes,
    // bent legs, arm flung out), Mei in her win pose with the fan
    // raised, the K.O. pill + taunt on solid pills, crowd going wild.
    // Mei wins on the far left so the K.O. pill and the taunt (both
    // centred) never cover her raised fan; Bara sprawls on the right.
    // x=300 keeps her fan (at ~310) clear of the taunt pill's left
    // edge (~376).
    a.x = 300; b.x = 800;
    a.state = 'win'; a.stateT = 0.4; a.meter = 12; a.roundsWon = 1;
    b.state = 'ko'; b.stateT = 0.5; b.hp = 0; b.meter = 9;
    world.phase = PHASE.ROUND_END;
    world.phaseT = 0.6;
    world.winner = 0; world.round = 1;
    world.taunt = '“Too slow — the lanterns saw it first!”';
    world.timer = 0;
    world.floats = [
      { x: 210, y: 500, text: 'OOH!!', kind: 'taunt', t: 0, life: 1.1 },
      { x: 1070, y: 480, text: 'WOW!!', kind: 'taunt', t: 0, life: 1.1 },
    ];
    world.particles = [];
    for (let i = 0; i < 14; i++) {
      world.particles.push({ x: 800 + (i % 7) * 20 - 60, y: GROUND_Y - 10, vx: (i % 3 - 1) * 30, vy: -40 - (i % 4) * 15, t: 0.05, life: 0.6, color: '#cbb98a', r: 4 });
    }
    world.hype = 1;
  }
  return world;
}
