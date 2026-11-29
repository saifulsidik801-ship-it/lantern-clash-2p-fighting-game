// crowd.js — crowd reaction system (v3 NEW)
// The night-market crowd is not wallpaper: it surges on a K.O., gasps when a
// super fires, and rides the hype of every clean hit. The simulation calls
// these hooks; render.js reads the resulting excite / hype values per spectator.
//
// A spectator: { x, bounce, speed, hue, arm, excite }
//   x       — fixed horizontal slot along the ground line
//   bounce  — phase of the jump cycle (advanced by updateCrowd)
//   speed   — individual bounce tempo
//   hue     — shirt colour (0-359)
//   arm     — arm-wave phase
//   excite  — 0..1, how wildly this person is reacting right now (decays)

import { CROWD_TUNING } from './config.js';

// makeCrowd(rng, count) — build the crowd for an arena. Count comes from the
// arena definition now (26 market / 18 rooftop / 22 pier), so each arena
// genuinely feels different instead of all sharing a hardcoded 30.
export function makeCrowd(rng, count) {
  const crowd = [];
  for (let i = 0; i < count; i++) {
    crowd.push({
      x: 30 + rng() * 1220,
      bounce: rng() * 6.28,
      speed: 1 + rng() * 2,
      hue: Math.floor(rng() * 360),
      arm: rng() * 6.28,
      excite: 0,
    });
  }
  return crowd;
}

// crowdSurge(world) — K.O. moment: the whole crowd jumps at once.
export function crowdSurge(world) {
  for (const c of world.crowd) c.excite = Math.min(1, c.excite + CROWD_TUNING.surgeOnKO);
  world.crowdPop = 1;
  world.crowdHype = 1;
}

// crowdGasp(world) — a super just fired: heads turn, arms shoot up.
export function crowdGasp(world) {
  for (const c of world.crowd) c.excite = Math.min(1, c.excite + CROWD_TUNING.gaspOnSuper);
  world.crowdHype = Math.min(1, world.crowdHype + 0.25);
}

// crowdHit(world, dmg) — a clean hit lands: a ripple of excitement.
export function crowdHit(world, dmg) {
  world.crowdHype = Math.min(1, world.crowdHype + CROWD_TUNING.hypePerHit + dmg * CROWD_TUNING.hypePerDmg);
  for (const c of world.crowd) c.excite = Math.min(1, c.excite + CROWD_TUNING.hitExcite * 0.4);
}

// updateCrowd(world, dt) — advance bounce phases, decay excitement and hype.
export function updateCrowd(world, dt) {
  for (const c of world.crowd) {
    c.bounce += dt * (2 + world.crowdHype * 6) * c.speed * 0.5;
    c.excite = Math.max(0, c.excite - dt * 0.5);
  }
  if (world.crowdHype > 0.4) world.crowdHype = Math.max(0.4, world.crowdHype - dt * 0.02);
  if (world.crowdPop > 0) world.crowdPop = Math.max(0, world.crowdPop - dt * 0.4);
}

// crowdJumpHeight(c, world) — how high this spectator is bouncing right now.
// Base bounce plus hype and excitement multipliers; K.O. surges read as a wave.
export function crowdJumpHeight(c, world) {
  return Math.abs(Math.sin(c.bounce)) * (4 + world.crowdHype * 14 + c.excite * 16);
}

// crowdArmsUp(c, world) — should this spectator have both arms in the air?
export function crowdArmsUp(c, world) {
  return c.excite > 0.25 || world.crowdHype > 0.8;
}
