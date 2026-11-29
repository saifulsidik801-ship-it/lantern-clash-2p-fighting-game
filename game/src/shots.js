// shots.js — LANTERN CLASH v3 staged screenshot scenes
// Each shot freezes one readable moment. The stage is deterministic: every
// staged value is forced after a seeded autopilot run, so the same seed always
// produces the same frame. Shots run MEI (P1, left) vs BARA (P2, right) in the
// NIGHT MARKET arena, seed 7 — the same cast as v2, restaged for the bigger
// fighters (wider stances, a real impact frame, a clean super banner).
//
// v3 staging notes:
//   * fight: the fighters stand further apart (480 / 800) because two 240px
//     bodies at the v2 gap (560 / 700) would overlap. BARA is caught in a
//     'hit' recoil instead of both fighters attacking — the frame reads as
//     "a heavy hit just landed", with a starburst at the contact point.
//   * special: wider stance (380 / 900) for the same reason; the banner is
//     Mei's own special, THOUSAND-LANTERN FAN, drawn by the new sky pill.
//   * ko: the winner is forced into the 'win' victory pose; the loser is down.
//
// v4 staging notes (cover is now the fight, not the select screen):
//   * block: NEW shot — Mei's punch lands on Bara's guard. Bara is forced
//     into 'blockstun' with the guard arc up, a spark burst on the arc and a
//     blue BLOCK chip float above his head. The fist tip (x 665) meets the
//     arc's front edge, so the block reads at a glance.
//   * special: Bara is now caught in 'hit' recoil with a white flash, so the
//     fan reads as a hit that just landed, not a disc floating past an idle
//     fighter. The projectile is bigger (r 34) and further along (x 760),
//     with a longer spark trail behind it.
//   * ko: 8 dust puffs are pushed around the loser AFTER the confetti loop,
//     so they are fresh and visible at render time.

import { PHASE, createWorld, startMatch, updateWorld, autopilot, spawnHitSpark, addFloat, stepParticles } from './world.js';
import { STEP, GROUND_Y } from './config.js';

// stepWithAI(world, seconds) — run the sim with both fighters on autopilot.
function stepWithAI(world, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i++) {
    const [a, b] = world.fighters;
    world.cpuA = autopilot(world, a, b);
    world.cpuB = autopilot(world, b, a);
    updateWorld(world, STEP);
  }
}

// stageShot(name, seed) — build the world for one screenshot.
export function stageShot(name, seed = 7) {
  const world = createWorld(seed);
  if (name === 'select') {
    world.phase = PHASE.SELECT;
    world.sel = [0, 1];
    world.arenaSel = 0;
    world.mode = '2P';
    return world;
  }

  startMatch(world);

  if (name === 'fight') {
    stepWithAI(world, 7.5);
    if (world.phase === PHASE.FIGHT) {
      const [a, b] = world.fighters;
      // Wide stance for the bigger bodies; a clean heavy punch landing.
      a.x = 480; b.x = 800; a.y = 596; b.y = 596;
      a.state = 'attack'; a.stateT = 0.12; a.attack = 'punch';
      b.state = 'hit'; b.stateT = 0.08; b.flash = 0.18;
      a.hp = 78; b.hp = 71; a.meter = 62; b.meter = 44;
      a.combo = 3; a.comboTimer = 2;
      world.timer = 47;
      world.crowdHype = 0.85;
      // Impact frame: starburst + spark burst + big damage number at the
      // contact point on Bara's chest.
      spawnHitSpark(world, 770, 460, true);
      addFloat(world, 770, 388, '-14', true, '#ffd166');
      world.banner = '';
      world.bannerT = 9;
    }
    return world;
  }

  if (name === 'block') {
    stepWithAI(world, 6);
    if (world.phase === PHASE.FIGHT) {
      const [a, b] = world.fighters;
      // Mei's punch meets Bara's guard: her fist tip (560 + 105 = 665) lands
      // on the front edge of his guard arc, so the block reads at a glance.
      a.x = 560; b.x = 720; a.y = 596; b.y = 596;
      a.state = 'attack'; a.stateT = 0.12; a.attack = 'punch';
      b.state = 'blockstun'; b.stateT = 0.05;
      a.hp = 100; b.hp = 99; a.meter = 38; b.meter = 52;
      a.combo = 0; b.combo = 0; a.comboTimer = 0; b.comboTimer = 0;
      world.timer = 54;
      world.crowdHype = 0.9;
      // Guard impact: spark burst on the arc (680, 400 is the fist/arc
      // contact point) + blue BLOCK chip float in clear sky above Bara's
      // head (v5: the old y 330 sat on the KITES stall sign).
      spawnHitSpark(world, 680, 400, false);
      addFloat(world, 720, 285, 'BLOCK 1', false, '#9fd8ff');
      world.banner = '';
      world.bannerT = 9;
    }
    return world;
  }

  if (name === 'special') {
    stepWithAI(world, 5);
    if (world.phase === PHASE.FIGHT) {
      const [a, b] = world.fighters;
      a.x = 380; b.x = 900; a.y = 596; b.y = 596;
      a.meter = 50; b.meter = 80; a.hp = 84; b.hp = 66;
      a.state = 'attack'; a.stateT = 0.3; a.attack = 'special';
      a.attackHasHit = true;
      a.combo = 2; a.comboTimer = 2;
      // Bara is caught in hit recoil with a white flash — the fan reads as
      // a hit that just landed, not a disc floating past an idle fighter.
      b.state = 'hit'; b.stateT = 0.08; b.flash = 0.18;
      world.timer = 52;
      world.crowdHype = 0.95;
      // Mei's fan projectile further along and bigger, with a longer spark
      // trail behind it.
      world.projectiles = [{
        owner: 0, x: 760, y: 470, vx: 620, dmg: 18, life: 0.9,
        radius: 34, color: '#ff4d6d', accent: '#ffd166', name: 'Thousand-Lantern Fan',
      }];
      for (let i = 0; i < 24; i++) {
        world.particles.push({
          kind: 'spark',
          x: 480 + world.rng() * 280, y: 420 + world.rng() * 120,
          vx: (world.rng() - 0.5) * 120, vy: -40 - world.rng() * 80,
          life: 0.4 + world.rng() * 0.25, max: 0.65,
          size: 3 + world.rng() * 4,
          color: ['#ffd166', '#fff3b0', '#ff8c42', '#ffffff'][Math.floor(world.rng() * 4)],
        });
      }
      // The banner is Mei's special — drawn by the sky pill, never over the
      // stalls or the fighters.
      world.banner = 'THOUSAND-LANTERN FAN';
      world.bannerSub = 'SUPER MOVE · 50 METER';
      world.bannerT = 0.5;
    }
    return world;
  }

  if (name === 'ko') {
    // Let the seeded autopilot fight play out until somebody wins a round.
    let guard = 0;
    while (world.phase !== PHASE.ROUND_END && world.phase !== PHASE.MATCH_END && guard < 7200) {
      const [a, b] = world.fighters;
      world.cpuA = autopilot(world, a, b);
      world.cpuB = autopilot(world, b, a);
      updateWorld(world, STEP);
      guard++;
    }
    const winner = world.fighters[0].rounds > world.fighters[1].rounds
      ? world.fighters[0] : world.fighters[1];
    const loser = winner === world.fighters[0] ? world.fighters[1] : world.fighters[0];
    // Winner in the big victory pose, loser flat on the ground.
    winner.rounds = 1;
    winner.x = 520; winner.y = 596;
    winner.state = 'win'; winner.stateT = 0.5;
    loser.x = 800; loser.y = 596;
    loser.state = 'ko';
    world.bannerT = 0.35;
    world.phaseT = 0.4;
    // Let the K.O. confetti fall into frame (it spawns above the screen) and
    // hold the taunt line at full opacity — it was just armed (fading in).
    for (let i = 0; i < 60; i++) stepParticles(world, STEP);
    if (world.taunt) world.taunt.t = 1.8;
    // Dust puffs around the loser, pushed AFTER the confetti loop so they
    // are fresh and visible at render time (they would die inside it).
    for (let i = 0; i < 8; i++) {
      world.particles.push({
        kind: 'dust',
        x: loser.x + (world.rng() - 0.5) * 140, y: GROUND_Y + 4,
        vx: (world.rng() - 0.5) * 60, vy: -20 - world.rng() * 30,
        life: 0.4 + world.rng() * 0.2, max: 0.6,
        size: 4 + world.rng() * 4, color: '#b08968',
      });
    }
    return world;
  }

  return world;
}
