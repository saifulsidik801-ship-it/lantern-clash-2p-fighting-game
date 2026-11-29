// world.js — LANTERN CLASH v3 simulation
// Fixed-step fighting-game sim: movement, jumps, blocks, three attacks per
// fighter, projectiles, hitstop, screen shake, rounds, timer, and the crowd
// + taunt reactions that make a round feel alive. Deterministic given a seed:
// every random choice flows through the world's mulberry32 stream, except the
// cosmetic walk-phase jitter on each fighter (visually negligible).

import { VIEW_W, GROUND_Y, ROUND_TIME, ROUNDS_TO_WIN, STEP, FIGHTER_SCALE, ARENAS, FIGHTERS } from './config.js';
import { makeCrowd, crowdSurge, crowdGasp, crowdHit, updateCrowd } from './crowd.js';
import { armTaunt, updateTaunt } from './taunts.js';

export const PHASE = {
  TITLE: 'title', SELECT: 'select', INTRO: 'intro', FIGHT: 'fight',
  ROUND_END: 'round_end', MATCH_END: 'match_end',
};

const GRAVITY = 0.8;          // px per step^2, applied to airborne fighters
const PUSH_APART = 74;        // min centre distance between the two fighters
const HITSTOP_LIGHT = 0.05;   // seconds of freeze on a light hit
const HITSTOP_HEAVY = 0.11;   // seconds of freeze on a heavy hit (dmg >= 14)

// mulberry32 — small seeded PRNG; the whole match replays identically per seed.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// bodyHalfWidth(def) — half the hurtbox/torso width for a fighter definition.
// v3 scales the v2 26px half-width by FIGHTER_SCALE so the bigger bodies get
// proportionally wider hitboxes instead of tall thin ones.
export function bodyHalfWidth(def) {
  return 26 * def.weight * FIGHTER_SCALE;
}

// hurtBox(p) — the box other attacks test against: full height, scaled width.
export function hurtBox(p) {
  const hw = bodyHalfWidth(p.def);
  return { left: p.x - hw, right: p.x + hw, top: p.y - p.def.height, bottom: p.y };
}

function makeFighter(def, side) {
  return {
    def, side,
    x: side === 0 ? 380 : 900, y: GROUND_Y,
    vx: 0, vy: 0, facing: side === 0 ? 1 : -1,
    hp: 100, meter: 0, combo: 0, comboTimer: 0, rounds: 0,
    state: 'idle', stateT: 0, attack: null, attackHasHit: false,
    walkPhase: Math.random() * 6.28, flash: 0, onGround: true,
  };
}

// createWorld(seed) — fresh match state. Arena defaults to NIGHT MARKET;
// the crowd count now comes from the arena (26/18/22) instead of a constant.
export function createWorld(seed = 20261129) {
  const rng = mulberry32(seed);
  const arena = ARENAS[0];
  const world = {
    rng, arena, mode: '2P',
    phase: PHASE.TITLE, phaseT: 0, round: 1, timer: ROUND_TIME, time: 0,
    fighters: [makeFighter(FIGHTERS[0], 0), makeFighter(FIGHTERS[1], 1)],
    sel: [0, 1], arenaSel: 0,
    crowd: makeCrowd(rng, arena.crowd),
    crowdHype: 0.4, crowdPop: 0,
    embers: [], particles: [], floats: [], projectiles: [],
    shake: 0, shakeMag: 0, hitstop: 0,
    banner: '', bannerSub: '', bannerT: 99,
    taunt: null,
  };
  for (let i = 0; i < 46; i++) {
    world.embers.push({
      x: rng() * VIEW_W, y: rng() * 720,
      size: 0.5 + rng() * 1.6, v: 6 + rng() * 14,
      drift: (rng() - 0.5) * 12, a: 0.25 + rng() * 0.5,
    });
  }
  return world;
}

export function startMatch(world) {
  world.round = 1;
  world.fighters[0].rounds = 0;
  world.fighters[1].rounds = 0;
  startRound(world);
}

export function startRound(world) {
  const [a, b] = world.fighters;
  for (const [p, x, face] of [[a, 380, 1], [b, 900, -1]]) {
    p.x = x; p.y = GROUND_Y; p.vx = 0; p.vy = 0; p.facing = face;
    p.hp = 100; p.meter = Math.min(p.meter, 100); p.combo = 0; p.comboTimer = 0;
    p.state = 'idle'; p.stateT = 0; p.attack = null; p.flash = 0; p.onGround = true;
  }
  world.timer = ROUND_TIME;
  world.phase = PHASE.INTRO;
  world.phaseT = 0;
  world.banner = `ROUND ${world.round}`;
  world.bannerSub = world.arena.name;
  world.bannerT = 0;
  world.projectiles = [];
  world.particles = [];
  world.floats = [];
}

// startAttack(world, p, kind) — begin a punch/kick/special if the fighter is
// free to act and (for specials) has 50 meter banked.
export function startAttack(world, p, kind) {
  if (p.state !== 'idle' && p.state !== 'walk') return false;
  const mv = p.def.moves[kind];
  if (!mv) return false;
  if (kind === 'special') {
    if (p.meter < mv.meterCost) return false;
    p.meter -= mv.meterCost;
    crowdGasp(world);
  }
  p.state = 'attack';
  p.attack = kind;
  p.stateT = 0;
  p.attackHasHit = false;
  if (kind === 'special' && mv.projectile) spawnProjectileBurst(world, p, mv);
  return true;
}

// spawnProjectileBurst(world, p, mv) — the special's projectile leaves from
// the fighter's outstretched hand: a little under one body-height ahead.
function spawnProjectileBurst(world, p, mv) {
  world.projectiles.push({
    owner: p.side,
    x: p.x + p.facing * p.def.height * 0.9,
    y: p.y - p.def.height * 0.55,
    vx: p.facing * 620, dmg: mv.dmg, life: 0.9,
    radius: 26, color: p.def.color, accent: p.def.accent, name: mv.name,
  });
}

// spawnHitSpark(world, x, y, big) — the burst of light on a clean hit, plus a
// puff of dust where the defender's feet are. Bigger hits burst harder.
export function spawnHitSpark(world, x, y, big) {
  const n = big ? 30 : 14;
  const palette = ['#ffd166', '#fff3b0', '#ff8c42', '#ffffff'];
  for (let i = 0; i < n; i++) {
    const ang = world.rng() * 6.283;
    const spd = (big ? 300 : 180) * (0.4 + world.rng() * 0.8);
    world.particles.push({
      kind: 'spark', x, y,
      vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 60,
      life: 0.35 + world.rng() * 0.3, max: 0.65,
      size: (big ? 5 : 3) + world.rng() * (big ? 6 : 4),
      color: palette[Math.floor(world.rng() * palette.length)],
    });
  }
  for (let i = 0; i < 6; i++) {
    world.particles.push({
      kind: 'dust', x: x + (world.rng() - 0.5) * 40, y: GROUND_Y + 4,
      vx: (world.rng() - 0.5) * 60, vy: -20 - world.rng() * 30,
      life: 0.4 + world.rng() * 0.2, max: 0.6, size: 4 + world.rng() * 4, color: '#b08968',
    });
  }
  // The impact star: a short-lived white-gold starburst at the contact point.
  world.particles.push({
    kind: 'star', x, y, vx: 0, vy: 0,
    life: 0.22, max: 0.22, size: big ? 46 : 32, color: '#fff3b0',
  });
}

// addFloat(world, x, y, text, big, color) — a rising damage/combo number.
export function addFloat(world, x, y, text, big, color) {
  world.floats.push({ x, y, text, big: !!big, color: color || '#ffd166', life: 0.9, max: 0.9 });
}

function applyHit(world, attacker, defender, mv, blocked) {
  const big = mv.dmg >= 14;
  const hitX = defender.x - defender.facing * 24;
  const hitY = defender.y - defender.def.height * 0.55;
  if (blocked) {
    const chip = Math.max(1, Math.floor(mv.dmg * 0.15));
    defender.hp = Math.max(0, defender.hp - chip);
    defender.state = 'blockstun';
    defender.stateT = 0;
    spawnHitSpark(world, defender.x - defender.facing * 20, defender.y - defender.def.height * 0.6, false);
    addFloat(world, defender.x, defender.y - defender.def.height - 24, `BLOCK ${chip}`, false, '#9fd8ff');
    world.shake = 0.12; world.shakeMag = 5;
    return;
  }
  defender.hp = Math.max(0, defender.hp - mv.dmg);
  defender.state = 'hit';
  defender.stateT = 0;
  defender.flash = 0.18;
  defender.x += attacker.facing * mv.push;
  attacker.meter = Math.min(100, attacker.meter + mv.meter);
  attacker.combo += 1;
  attacker.comboTimer = 2;
  spawnHitSpark(world, hitX, hitY, big);
  addFloat(world, defender.x, defender.y - defender.def.height - 26, `-${mv.dmg}`, big, '#ffd166');
  if (attacker.combo >= 2) {
    addFloat(world, attacker.x, attacker.y - attacker.def.height - 52, `${attacker.combo} HITS!`, true, '#ff4d6d');
  }
  crowdHit(world, mv.dmg);
  world.shake = 0.22;
  world.shakeMag = big ? 12 : 7;
  world.hitstop = big ? HITSTOP_HEAVY : HITSTOP_LIGHT;
  if (defender.hp <= 0) endRound(world, attacker, defender);
}

// tryHit(world, attacker, defender, mv) — test the active frames of an attack
// against the defender's hurtbox. Called once per step while attacking.
function tryHit(world, attacker, defender, mv) {
  if (attacker.attackHasHit) return;
  const box = hurtBox(defender);
  const reach = attacker.x + attacker.facing * mv.range;
  const front = attacker.facing === 1 ? reach >= box.left && attacker.x <= box.right
    : reach <= box.right && attacker.x >= box.left;
  const vertical = attacker.y - attacker.def.height * 0.8 < box.bottom
    && attacker.y > box.top - 40;
  if (!front || !vertical) return;
  attacker.attackHasHit = true;
  const blocking = defender.state === 'block'
    && defender.facing === -attacker.facing;
  applyHit(world, attacker, defender, mv, blocking);
}

// updateFighter(world, p, other, dt, input) — one fighter's step: movement,
// jumping, blocking, attack timing, hit detection, timers.
export function updateFighter(world, p, other, dt, input) {
  p.stateT += dt;
  if (p.flash > 0) p.flash -= dt;
  if (p.comboTimer > 0) {
    p.comboTimer -= dt;
    if (p.comboTimer <= 0) p.combo = 0;
  }
  const mv = p.attack ? p.def.moves[p.attack] : null;
  const frame = p.stateT * 60;

  if (p.state === 'hit' && frame > 14) { p.state = 'idle'; p.stateT = 0; }
  else if (p.state === 'blockstun' && frame > 12) { p.state = 'idle'; p.stateT = 0; }
  else if (p.state === 'attack' && mv) {
    const total = mv.startup + mv.active + mv.recover;
    if (frame >= mv.startup && frame < mv.startup + mv.active) tryHit(world, p, other, mv);
    if (frame >= total) { p.state = 'idle'; p.stateT = 0; p.attack = null; }
  }

  // Facing always tracks the opponent while standing.
  if (p.state === 'idle' || p.state === 'walk') {
    p.facing = other.x >= p.x ? 1 : -1;
  }

  if ((p.state === 'idle' || p.state === 'walk') && input) {
    let moving = false;
    if (input.left) { p.x -= p.def.speed; p.state = 'walk'; moving = true; }
    if (input.right) { p.x += p.def.speed; p.state = 'walk'; moving = true; }
    if (input.jump && p.onGround) {
      p.vy = -p.def.jump; p.onGround = false; p.state = 'jump'; p.stateT = 0;
    }
    if (input.block) { p.state = 'block'; p.stateT = 0; }
    if (input.punch) startAttack(world, p, 'punch');
    else if (input.kick) startAttack(world, p, 'kick');
    else if (input.special) startAttack(world, p, 'special');
    if (!moving && p.state === 'walk') { p.state = 'idle'; p.stateT = 0; }
    if (moving) p.walkPhase += dt * 14;
  }

  // Gravity + landing.
  if (!p.onGround) {
    p.vy += GRAVITY;
    p.y += p.vy;
    if (p.y >= GROUND_Y) {
      p.y = GROUND_Y; p.vy = 0; p.onGround = true;
      if (p.state === 'jump') { p.state = 'idle'; p.stateT = 0; }
    }
  }

  // Keep fighters on stage and apart.
  const hw = bodyHalfWidth(p.def);
  p.x = Math.max(70 + hw, Math.min(VIEW_W - 70 - hw, p.x));
  const gap = other.x - p.x;
  if (Math.abs(gap) < PUSH_APART) {
    const push = (PUSH_APART - Math.abs(gap)) / 2;
    const dir = gap >= 0 ? 1 : -1;
    p.x -= dir * push;
    other.x += dir * push;
  }
}

// autopilot(world, p, other) — the CPU brain: close distance, strike in range,
// block sometimes, jump occasionally. All choices use the seeded rng.
export function autopilot(world, p, other) {
  const rng = world.rng;
  const dist = Math.abs(other.x - p.x);
  const input = { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false };
  if (p.state !== 'idle' && p.state !== 'walk') return input;
  const towardRight = other.x > p.x;
  if (dist > 190) {
    if (towardRight) input.right = true; else input.left = true;
    if (rng() < 0.02) input.jump = true;
  } else if (dist > 130) {
    if (towardRight) input.right = true; else input.left = true;
    if (rng() < 0.12) input.kick = true;
  } else {
    const roll = rng();
    if (roll < 0.3) input.punch = true;
    else if (roll < 0.45) input.kick = true;
    else if (roll < 0.55 && p.meter >= 50) input.special = true;
    else if (roll < 0.65) input.block = true;
    else if (roll < 0.72) input.jump = true;
  }
  return input;
}

// endRound(world, winner, loser) — K.O.: confetti, crowd surge, winner's taunt.
export function endRound(world, winner, loser) {
  winner.rounds += 1;
  loser.state = 'ko';
  loser.stateT = 0;
  world.phase = PHASE.ROUND_END;
  world.phaseT = 0;
  world.banner = 'K.O.';
  world.bannerSub = `${winner.def.name} TAKES ROUND ${world.round}`;
  world.bannerT = 0;
  const confettiColors = ['#ff4d6d', '#ffd166', '#43d17c', '#9b5de5', '#f15bb5'];
  for (let i = 0; i < 80; i++) {
    world.particles.push({
      kind: 'confetti', x: world.rng() * VIEW_W, y: -20 - world.rng() * 140,
      vx: (world.rng() - 0.5) * 40, vy: 30 + world.rng() * 50,
      life: 1.6 + world.rng(), max: 2.6,
      size: 4 + world.rng() * 5,
      color: confettiColors[Math.floor(world.rng() * confettiColors.length)],
    });
  }
  crowdSurge(world);
  armTaunt(world, winner);
  if (winner.rounds >= ROUNDS_TO_WIN) {
    world.phase = PHASE.MATCH_END;
    world.phaseT = 0;
  }
}

function endMatchTimeout(world) {
  const [a, b] = world.fighters;
  const winner = a.hp === b.hp ? (a.x < b.x ? a : b) : (a.hp > b.hp ? a : b);
  const loser = winner === a ? b : a;
  loser.hp = 0; // a timeout win still reads as a K.O. — show an empty bar.
  endRound(world, winner, loser);
}

// stepParticles(world, dt) — advance embers, particles and floats by dt.
// Used by updateWorld every step; shots.js also calls it to let staged
// confetti fall into frame before the frozen KO render.
export function stepParticles(world, dt) {
  for (const e of world.embers) {
    e.y -= e.v * dt;
    e.x += e.drift * dt;
    if (e.y < -10) { e.y = 730; e.x = world.rng() * VIEW_W; }
  }
  for (const pt of world.particles) {
    pt.life -= dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    if (pt.kind === 'spark') pt.vy += 300 * dt;
    if (pt.kind === 'confetti') pt.x += Math.sin(world.time * 6 + pt.y * 0.05) * 20 * dt;
  }
  world.particles = world.particles.filter((pt) => pt.life > 0);
  for (const f of world.floats) { f.life -= dt; f.y -= 42 * dt; }
  world.floats = world.floats.filter((f) => f.life > 0);
}

// updateWorld(world, dt) — one fixed step of the whole match.
export function updateWorld(world, dt) {
  world.time += dt;
  world.bannerT += dt;
  world.phaseT += dt;
  if (world.hitstop > 0) { world.hitstop -= dt; return; }

  updateCrowd(world, dt);
  updateTaunt(world, dt);
  stepParticles(world, dt);

  // Projectiles fly and test the opponent.
  for (const pr of world.projectiles) {
    pr.life -= dt;
    pr.x += pr.vx * dt;
    const target = world.fighters[1 - pr.owner];
    const box = hurtBox(target);
    if (pr.x > box.left - pr.radius && pr.x < box.right + pr.radius
      && pr.y > box.top - pr.radius && pr.y < box.bottom + pr.radius) {
      pr.life = 0;
      const mv = { dmg: pr.dmg, push: 16 };
      const blocking = target.state === 'block' && target.facing === -Math.sign(pr.vx);
      applyHit(world, world.fighters[pr.owner], target, mv, blocking);
      world.shake = 0.2; world.shakeMag = 10;
    }
  }
  world.projectiles = world.projectiles.filter((pr) => pr.life > 0);

  if (world.shake > 0) world.shake -= dt;

  if (world.phase === PHASE.INTRO) {
    if (world.phaseT >= 1.6) {
      world.phase = PHASE.FIGHT;
      world.phaseT = 0;
      world.banner = 'FIGHT!';
      world.bannerSub = '';
      world.bannerT = 0;
    }
    return;
  }
  if (world.phase === PHASE.ROUND_END) {
    if (world.phaseT >= 2.4) {
      if (world.fighters[0].rounds >= ROUNDS_TO_WIN || world.fighters[1].rounds >= ROUNDS_TO_WIN) {
        world.phase = PHASE.MATCH_END;
        world.phaseT = 0;
      } else {
        world.round += 1;
        startRound(world);
      }
    }
    return;
  }
  if (world.phase !== PHASE.FIGHT) return;

  world.timer -= dt;
  if (world.timer <= 0) {
    world.timer = 0;
    endMatchTimeout(world);
    return;
  }
  const [a, b] = world.fighters;
  updateFighter(world, a, b, dt, world.cpuA);
  updateFighter(world, b, a, dt, world.cpuB);
}
