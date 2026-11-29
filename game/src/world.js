// world.js — the fight itself: state, movement, attacks, blocking,
// hitstop, rounds, and the little CPU brain. One job: the rules. It
// knows nothing about pixels; render.js turns this state into pictures.

import { VIEW_W, GROUND_Y, FIGHTERS, ARENAS, MAX_HP, MAX_METER, ROUND_TIME, WALK_SPEED, JUMP_V, GRAVITY, PHASE } from './config.js';
import { makeRng } from './random.js';
import { makeCrowd } from './crowd.js';
import { sfxHit, sfxBlock, sfxSpecial, sfxKo } from './audio.js';

export { PHASE };

function makeFighter(def, x, facing) {
  return {
    def, x, y: GROUND_Y, vx: 0, vy: 0, facing,
    hp: MAX_HP, meter: 0, state: 'idle', stateT: 0,
    roundsWon: 0, combo: 0, comboT: 0, flashT: 0, blockT: 0,
    attack: null, // {move, hasHit}
    projectile: null, // {x, y, vx, dmg, move}
    onGround: true,
  };
}

export function createWorld(seed) {
  const rng = makeRng(seed);
  const world = {
    seed, rng, phase: PHASE.TITLE, phaseT: 0,
    arena: ARENAS[0], crowd: null,
    fighters: [makeFighter(FIGHTERS[0], 420, 1), makeFighter(FIGHTERS[1], 860, -1)],
    sel: [0, 1], arenaSel: 0, mode: '2P',
    timer: ROUND_TIME, timerAcc: 0, round: 1,
    hitstop: 0, shake: 0, winner: -1, taunt: '',
    floats: [], particles: [], hype: 0.5,
    cpuA: null, cpuB: null,
  };
  world.crowd = makeCrowd(rng, world.arena.crowd);
  return world;
}

export function startMatch(world) {
  const [a, b] = world.fighters;
  a.x = 420; b.x = 860;
  for (const f of world.fighters) {
    f.y = GROUND_Y; f.vx = 0; f.vy = 0; f.hp = MAX_HP; f.meter = 0;
    f.state = 'idle'; f.stateT = 0; f.roundsWon = 0; f.combo = 0;
    f.attack = null; f.projectile = null; f.flashT = 0; f.blockT = 0;
  }
  a.facing = 1; b.facing = -1;
  world.timer = ROUND_TIME; world.round = 1; world.winner = -1; world.taunt = '';
  world.floats = []; world.particles = []; world.hype = 0.5;
  world.phase = PHASE.INTRO; world.phaseT = 0;
}

function startRound(world) {
  const [a, b] = world.fighters;
  a.x = 420; b.x = 860;
  for (const f of world.fighters) {
    f.y = GROUND_Y; f.vx = 0; f.vy = 0; f.hp = MAX_HP;
    f.state = 'idle'; f.stateT = 0; f.attack = null; f.projectile = null; f.flashT = 0;
  }
  a.facing = 1; b.facing = -1;
  world.timer = ROUND_TIME; world.winner = -1; world.taunt = '';
  world.floats = []; world.particles = [];
  world.phase = PHASE.INTRO; world.phaseT = 0;
}

function addFloat(world, x, y, text, kind) {
  world.floats.push({ x, y, text, kind, t: 0, life: kind === 'dmg' ? 0.8 : 1.1 });
}

function burst(world, x, y, n, color) {
  for (let i = 0; i < n; i++) {
    const ang = world.rng() * Math.PI * 2;
    const sp = 90 + world.rng() * 260;
    world.particles.push({ x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 60, t: 0, life: 0.35 + world.rng() * 0.35, color, r: 2 + world.rng() * 3 });
  }
}

// tryAttack — begin a move if the fighter is free and (for a special)
// the meter is full.
function tryAttack(f, moveIdx) {
  if (f.state !== 'idle' && f.state !== 'walk' && f.state !== 'jump') return;
  const move = f.def.moves[moveIdx];
  if (move.special && f.meter < MAX_METER) return;
  if (move.special) f.meter = 0;
  f.attack = { move, hasHit: false };
  f.state = move.special ? 'special' : (moveIdx === 0 ? 'punch' : 'kick');
  f.stateT = 0;
  if (move.special) sfxSpecial();
}

// hurtbox: the opponent's body, roughly a tall capsule.
function inReach(att, def) {
  const reach = att.attack.move.reach;
  const dx = (def.x - att.x) * att.facing;
  return dx > -30 && dx < reach && Math.abs(def.y - att.y) < 190;
}

function landHit(world, att, def) {
  const move = att.attack.move;
  const blocking = def.state === 'block' || def.state === 'blockstun';
  const contactX = att.x + att.facing * Math.min(move.reach, 150);
  const contactY = def.y - 130;
  if (blocking) {
    def.hp = Math.max(1, def.hp - 1); // chip damage
    def.state = 'blockstun'; def.stateT = 0; def.blockT = 0.55;
    addFloat(world, contactX, contactY - 70, 'BLOCK', 'block');
    burst(world, contactX, contactY, 10, '#7fd4ff');
    world.hitstop = 0.09; world.shake = 3; world.hype = Math.min(1, world.hype + 0.08);
    sfxBlock();
    return;
  }
  def.hp = Math.max(0, def.hp - move.dmg);
  def.state = 'hit'; def.stateT = 0; def.flashT = 0.22;
  def.vx = att.facing * 160; def.combo = 0;
  att.combo += 1; att.comboT = 1.2;
  att.meter = Math.min(MAX_METER, att.meter + move.meter);
  addFloat(world, contactX, contactY - 60, '-' + move.dmg, 'dmg');
  if (att.combo > 1) addFloat(world, att.x + att.facing * 40, att.y - 260, att.combo + ' HITS', 'hits');
  burst(world, contactX, contactY, 16, '#ffd23f');
  burst(world, contactX, contactY, 8, '#ff5d6c');
  world.hitstop = 0.11; world.shake = 5; world.hype = Math.min(1, world.hype + 0.12);
  sfxHit();
  if (move.special) {
    att.projectile = { x: att.x + att.facing * 90, y: att.y - 140, vx: att.facing * 520, dmg: move.dmg, move };
  }
}

function endRound(world, winnerIdx) {
  const [a, b] = world.fighters;
  const winner = world.fighters[winnerIdx];
  const loser = world.fighters[1 - winnerIdx];
  winner.roundsWon += 1;
  winner.state = 'win'; winner.stateT = 0;
  loser.state = 'ko'; loser.stateT = 0; loser.hp = 0;
  world.winner = winnerIdx;
  world.taunt = pickTaunt(world.rng);
  burst(world, loser.x, loser.y - 40, 22, '#cbb98a');
  world.shake = 7;
  sfxKo();
  if (winner.roundsWon >= 2) {
    world.phase = PHASE.MATCH_END; world.phaseT = 0;
  } else {
    world.phase = PHASE.ROUND_END; world.phaseT = 0;
  }
}

function pickTaunt(rng) {
  const lines = [
    '“Too slow — the lanterns saw it first!”',
    '“The grill stays hot. You do not.”',
    '“My fan writes the ending.”',
    '“Next round, bring a bigger appetite.”',
    '“The night market remembers this one.”',
  ];
  return lines[Math.floor(rng() * lines.length)];
}

export function updateWorld(world, dt) {
  world.phaseT += dt;
  // floats and particles always animate, even in hitstop.
  for (const f of world.floats) f.t += dt;
  world.floats = world.floats.filter((f) => f.t < f.life);
  for (const p of world.particles) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 500 * dt; }
  world.particles = world.particles.filter((p) => p.t < p.life);
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 22);
  if (world.hitstop > 0) { world.hitstop -= dt; return; }

  if (world.phase === PHASE.INTRO) {
    if (world.phaseT > 1.1) { world.phase = PHASE.FIGHT; world.phaseT = 0; }
    return;
  }
  if (world.phase === PHASE.ROUND_END) {
    if (world.phaseT > 2.2) { world.round += 1; startRound(world); }
    return;
  }
  if (world.phase === PHASE.MATCH_END || world.phase === PHASE.TITLE || world.phase === PHASE.SELECT) return;

  // --- FIGHT ---
  world.timerAcc += dt;
  if (world.timerAcc >= 1) { world.timerAcc -= 1; world.timer = Math.max(0, world.timer - 1); }
  if (world.timer <= 0) {
    const [a, b] = world.fighters;
    endRound(world, a.hp >= b.hp ? 0 : 1);
    return;
  }

  const [a, b] = world.fighters;
  const inputs = [world.cpuA, world.cpuB];
  for (let i = 0; i < 2; i++) {
    const f = world.fighters[i];
    const foe = world.fighters[1 - i];
    const inp = inputs[i] || { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false };
    f.facing = foe.x >= f.x ? 1 : -1;
    if (f.flashT > 0) f.flashT -= dt;
    if (f.comboT > 0) { f.comboT -= dt; if (f.comboT <= 0) f.combo = 0; }
    if (f.state === 'hit' || f.state === 'ko' || f.state === 'win') {
      f.stateT += dt;
      if (f.state === 'hit' && f.stateT > 0.34) { f.state = 'idle'; f.stateT = 0; }
    } else if (f.state === 'blockstun') {
      f.stateT += dt;
      if (f.stateT > 0.3) { f.state = 'idle'; f.stateT = 0; }
    } else if (f.state === 'punch' || f.state === 'kick' || f.state === 'special') {
      f.stateT += dt;
      const mv = f.attack.move;
      const total = (mv.startup + mv.recovery) / 60;
      const active = f.stateT * 60 >= mv.startup && f.stateT * 60 < mv.startup + 8;
      if (active && !f.attack.hasHit && inReach(f, foe)) {
        f.attack.hasHit = true;
        landHit(world, f, foe);
      }
      if (f.stateT >= total) { f.state = 'idle'; f.stateT = 0; f.attack = null; }
    } else {
      // free: move, jump, block, attack.
      f.stateT += dt;
      if (inp.block && f.onGround) {
        f.state = 'block'; f.stateT = 0;
      } else if (inp.punch) tryAttack(f, 0);
      else if (inp.kick) tryAttack(f, 1);
      else if (inp.special) tryAttack(f, 2);
      else if (inp.jump && f.onGround) { f.vy = -JUMP_V; f.onGround = false; f.state = 'jump'; f.stateT = 0; }
      else {
        const dir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
        f.vx = dir * WALK_SPEED;
        f.state = dir !== 0 ? 'walk' : 'idle';
      }
    }
    if (f.state === 'block' && !inp.block) { f.state = 'idle'; f.stateT = 0; }
    // gravity + ground
    f.vy += GRAVITY * dt;
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    if (f.y >= GROUND_Y) { f.y = GROUND_Y; f.vy = 0; f.onGround = true; if (f.state === 'jump') { f.state = 'idle'; f.stateT = 0; } }
    f.x = Math.max(70, Math.min(VIEW_W - 70, f.x));
    // never overlap: push apart.
    if (Math.abs(a.x - b.x) < 74) {
      const mid = (a.x + b.x) / 2;
      a.x = Math.max(70, mid - 37); b.x = Math.min(VIEW_W - 70, mid + 37);
    }
    // projectile
    if (f.projectile) {
      const pr = f.projectile;
      pr.x += pr.vx * dt;
      if (Math.abs(pr.x - foe.x) < 60 && Math.abs((pr.y) - (foe.y - 130)) < 110 && foe.state !== 'ko') {
        foe.hp = Math.max(0, foe.hp - Math.ceil(pr.dmg / 2));
        foe.state = 'hit'; foe.stateT = 0; foe.flashT = 0.22;
        addFloat(world, pr.x, pr.y - 50, '-' + Math.ceil(pr.dmg / 2), 'dmg');
        burst(world, pr.x, pr.y, 12, '#ff8fb0');
        world.hitstop = 0.1; world.shake = 4;
        f.projectile = null;
      }
      if (pr.x < -60 || pr.x > VIEW_W + 60) f.projectile = null;
    }
    // KO check
    if (foe.hp <= 0 && world.phase === PHASE.FIGHT) { endRound(world, i); return; }
  }
  world.hype = Math.max(0.25, Math.min(1, world.hype - dt * 0.015));
}

// autopilot — a simple CPU: walk in, punch when close, block sometimes,
// jump occasionally. Enough to make a 2P game feel alive in CPU mode.
export function autopilot(world, me, foe) {
  const rng = world.rng;
  const dx = foe.x - me.x;
  const dist = Math.abs(dx);
  const out = { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false };
  if (me.state !== 'idle' && me.state !== 'walk') return out;
  if (foe.state === 'punch' || foe.state === 'kick') {
    if (rng() < 0.3) { out.block = true; return out; }
  }
  if (dist > 170) {
    if (dx > 0) out.right = true; else out.left = true;
    if (rng() < 0.01) out.jump = true;
  } else if (dist > 120) {
    if (rng() < 0.06) out.kick = true;
    else if (dx > 0) out.right = true; else out.left = true;
  } else {
    const r = rng();
    if (r < 0.1) out.punch = true;
    else if (r < 0.14) out.kick = true;
    else if (r < 0.16 && me.meter >= MAX_METER) out.special = true;
    else if (r < 0.2) out.block = true;
  }
  return out;
}
