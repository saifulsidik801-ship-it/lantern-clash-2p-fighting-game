// LANTERN CLASH — world: the fight itself. Two fighters, best of 3 rounds, 60s
// timer, moves with distinct reach and recovery, blockstun, chip damage, meter,
// combos, hitstop, screen shake, particles, damage numbers and crowd hype.
// Deterministic: a seeded RNG drives the crowd and the autopilot, so the
// screenshot scenes stage the same frame every time.
import { ARENAS, FIGHTERS, GROUND_Y, ROUND_TIME, ROUNDS_TO_WIN, STEP, VIEW_W } from './config.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const PHASE = { TITLE: 'title', SELECT: 'select', INTRO: 'intro', FIGHT: 'fight', ROUND_END: 'round_end', MATCH_END: 'match_end' };

function makeFighter(def, side, x) {
  return {
    def, side, x, y: GROUND_Y, vx: 0, vy: 0, facing: side === 0 ? 1 : -1,
    hp: 100, meter: 0, rounds: 0, combo: 0, comboTimer: 0,
    state: 'idle', stateT: 0, attack: null, attackHasHit: false,
    blocking: false, crouching: false, onGround: true, hitstun: 0, blockstun: 0,
    flash: 0, walkPhase: Math.random() * 6, ko: false, wins: 0,
  };
}

export function createWorld(seed = 1234) {
  const rng = mulberry32(seed);
  const world = {
    seed, rng, phase: PHASE.TITLE, phaseT: 0,
    arena: ARENAS[0], arenaList: ARENAS, allFighters: FIGHTERS, fighterDefs: [FIGHTERS[0], FIGHTERS[1]],
    sel: [0, 1], arenaSel: 0, mode: '2P',
    fighters: [], timer: ROUND_TIME, round: 1, banner: '', bannerSub: '', bannerT: 0,
    hitstop: 0, shake: 0, shakeMag: 0, particles: [], floats: [], projectiles: [],
    crowdHype: 0.4, crowdPop: 0, winner: null, loser: null, matchWinner: null,
    time: 0, log: [], embers: [], crowd: [], ai: [false, false],
  };
  for (let i = 0; i < 46; i++) {
    world.embers.push({ x: rng() * VIEW_W, y: rng() * 720, s: 0.5 + rng() * 1.6, v: 6 + rng() * 14, drift: (rng() - 0.5) * 12, a: 0.25 + rng() * 0.5 });
  }
  for (let i = 0; i < 30; i++) {
    world.crowd.push({ x: 30 + rng() * (VIEW_W - 60), baseY: 0, bounce: rng() * 6.28, speed: 1 + rng() * 2, hue: Math.floor(rng() * 360), arm: rng() * 6.28, excite: 0 });
  }
  return world;
}

export function startMatch(world) {
  world.fighters = [
    makeFighter(world.fighterDefs[0], 0, 380),
    makeFighter(world.fighterDefs[1], 1, 900),
  ];
  world.round = 1;
  world.fighters[0].rounds = 0; world.fighters[1].rounds = 0;
  world.crowdHype = 0.4; world.matchWinner = null; world.winner = null;
  startRound(world);
}

export function startRound(world) {
  const [a, b] = world.fighters;
  a.x = 380; b.x = 900; a.y = GROUND_Y; b.y = GROUND_Y;
  a.vx = 0; b.vx = 0; a.vy = 0; b.vy = 0;
  a.hp = 100; b.hp = 100; a.meter = Math.min(a.meter, 100); b.meter = Math.min(b.meter, 100);
  a.state = 'idle'; b.state = 'idle'; a.ko = false; b.ko = false;
  a.combo = 0; b.combo = 0;
  world.timer = ROUND_TIME;
  world.phase = PHASE.INTRO; world.phaseT = 0;
  world.banner = `ROUND ${world.round}`; world.bannerSub = `${world.arena.name} · FIRST TO ${ROUNDS_TO_WIN}`;
  world.bannerT = 0; world.particles = []; world.floats = []; world.projectiles = [];
}

function spawnHitSpark(world, x, y, big) {
  const n = big ? 22 : 12;
  for (let i = 0; i < n; i++) {
    const a = world.rng() * Math.PI * 2;
    const sp = (big ? 260 : 160) * (0.4 + world.rng() * 0.8);
    world.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, life: 0.35 + world.rng() * 0.3,
      max: 0.6, size: big ? 5 + world.rng() * 5 : 3 + world.rng() * 4,
      color: ['#ffd166', '#fff3b0', '#ff8c42', '#ffffff'][Math.floor(world.rng() * 4)], kind: 'spark',
    });
  }
  for (let i = 0; i < 6; i++) {
    world.particles.push({
      x: x + (world.rng() - 0.5) * 30, y: GROUND_Y + 4, vx: (world.rng() - 0.5) * 120, vy: -20 - world.rng() * 60,
      life: 0.4, max: 0.4, size: 3 + world.rng() * 3, color: '#b08968', kind: 'dust',
    });
  }
}

function spawnProjectileBurst(world, p, move) {
  const dir = p.facing;
  const x = p.x + dir * (move.range * 0.55);
  const y = p.y - p.def.height * 0.55;
  world.projectiles.push({
    owner: p.side, x, y, vx: dir * 620, dmg: move.dmg, life: 0.9, radius: 26,
    color: p.def.color, accent: p.def.accent, name: move.name,
  });
  for (let i = 0; i < 14; i++) {
    world.particles.push({
      x, y, vx: (world.rng() - 0.5) * 200, vy: (world.rng() - 0.5) * 200, life: 0.4, max: 0.4,
      size: 3 + world.rng() * 4, color: p.def.accent, kind: 'spark',
    });
  }
}

function addFloat(world, x, y, text, color, big) {
  world.floats.push({ x, y, text, color, life: 0.9, max: 0.9, big: !!big });
}

function hurtBox(p) {
  const w = 46 * p.def.weight;
  return { x: p.x - w / 2, w, top: p.y - p.def.height, bottom: p.y };
}

function tryHit(world, attacker, defender, move) {
  if (attacker.attackHasHit) return false;
  const reach = move.range;
  const ax = attacker.x + attacker.facing * reach;
  const hb = hurtBox(defender);
  const inRange = attacker.facing === 1 ? (ax >= hb.x && attacker.x <= hb.x + hb.w) : (ax <= hb.x + hb.w && attacker.x >= hb.x);
  const vertical = defender.y - defender.def.height < attacker.y - 20 && defender.y > attacker.y - attacker.def.height - 60;
  if (!inRange || !vertical) return false;
  attacker.attackHasHit = true;
  const blocked = defender.blocking && defender.onGround && defender.facing === -attacker.facing;
  const chip = Math.ceil(move.dmg * 0.15);
  if (blocked) {
    defender.hp = Math.max(0, defender.hp - chip);
    defender.blockstun = move.recover * 0.6;
    defender.state = 'blockstun'; defender.stateT = 0;
    defender.vx = attacker.facing * 140;
    spawnHitSpark(world, defender.x - defender.facing * 20, defender.y - defender.def.height * 0.6, false);
    addFloat(world, defender.x, defender.y - defender.def.height - 24, `BLOCK ${chip}`, '#9fd8ff', false);
    world.log.push(`${defender.def.name} blocks ${move.name} (-${chip} chip)`);
    return 'block';
  }
  defender.hp = Math.max(0, defender.hp - move.dmg);
  defender.hitstun = 14 + move.dmg;
  defender.state = 'hit'; defender.stateT = 0;
  defender.vx = attacker.facing * move.push * 14;
  defender.flash = 0.18;
  attacker.combo += 1; attacker.comboTimer = 2.2;
  attacker.meter = Math.min(100, attacker.meter + move.meter);
  defender.meter = Math.min(100, defender.meter + 4);
  world.hitstop = move.dmg >= 14 ? 0.09 : 0.05;
  world.shake = 0.22; world.shakeMag = move.dmg >= 14 ? 9 : 5;
  world.crowdHype = Math.min(1, world.crowdHype + 0.08 + move.dmg * 0.004);
  for (const c of world.crowd) c.excite = Math.min(1, c.excite + 0.5);
  spawnHitSpark(world, defender.x - defender.facing * 24, defender.y - defender.def.height * 0.55, move.dmg >= 14);
  addFloat(world, defender.x, defender.y - defender.def.height - 26, `-${move.dmg}`, '#ffd166', move.dmg >= 14);
  if (attacker.combo >= 2) addFloat(world, attacker.x, attacker.y - attacker.def.height - 52, `${attacker.combo} HITS!`, '#ff4d6d', true);
  world.log.push(`${attacker.def.name} lands ${move.name} on ${defender.def.name} (-${move.dmg}, combo ${attacker.combo})`);
  if (defender.hp <= 0) endRound(world, attacker, defender, 'K.O.');
  return 'hit';
}

function endRound(world, winner, loser, how) {
  world.phase = PHASE.ROUND_END; world.phaseT = 0;
  world.winner = winner; world.loser = loser;
  winner.rounds += 1; winner.wins += 1;
  loser.ko = true; loser.state = 'ko'; loser.stateT = 0;
  winner.state = 'win'; winner.stateT = 0;
  world.banner = how; world.bannerSub = `${winner.def.name} TAKES ROUND ${world.round}`;
  world.bannerT = 0;
  world.crowdHype = 1; world.crowdPop = 1;
  for (const c of world.crowd) c.excite = 1;
  for (let i = 0; i < 60; i++) {
    world.particles.push({
      x: 60 + world.rng() * (VIEW_W - 120), y: -20 - world.rng() * 120, vx: (world.rng() - 0.5) * 60,
      vy: 60 + world.rng() * 120, life: 1.6 + world.rng(), max: 2.4,
      size: 4 + world.rng() * 5, color: ['#ff4d6d', '#ffd166', '#43d17c', '#9b5de5', '#f15bb5'][Math.floor(world.rng() * 5)],
      kind: 'confetti',
    });
  }
  world.log.push(`ROUND ${world.round} ends: ${winner.def.name} wins by ${how}`);
}

function endMatch(world) {
  world.phase = PHASE.MATCH_END; world.phaseT = 0;
  world.matchWinner = world.winner;
  world.banner = `${world.winner.def.name} WINS!`;
  world.bannerSub = `${world.winner.def.name} · ${world.winner.def.title} · ${world.winner.rounds}–${world.loser.rounds} · CHAMPION OF ${world.arena.name}`;
  world.bannerT = 0;
  world.log.push(`MATCH: ${world.winner.def.name} wins ${world.winner.rounds}–${world.loser.rounds}`);
}

function startAttack(world, p, kind) {
  if (p.state === 'attack' || p.state === 'hit' || p.state === 'blockstun' || p.state === 'ko' || !p.onGround && kind === 'special') return false;
  const move = p.def[kind];
  if (!move) return false;
  if (kind === 'special' && p.meter < move.meterCost) return false;
  if (kind === 'special') p.meter -= move.meterCost;
  p.state = 'attack'; p.stateT = 0; p.attack = kind; p.attackHasHit = false;
  p.blocking = false;
  return true;
}

function updateFighter(world, p, other, input, dt) {
  const def = p.def;
  p.stateT += dt;
  if (p.flash > 0) p.flash -= dt;
  if (p.comboTimer > 0) { p.comboTimer -= dt; if (p.comboTimer <= 0) p.combo = 0; }
  if (p.hitstun > 0) p.hitstun -= dt * 60;
  if (p.blockstun > 0) p.blockstun -= dt * 60;
  if (p.hitstun <= 0 && p.state === 'hit') { p.state = 'idle'; p.stateT = 0; }
  if (p.blockstun <= 0 && p.state === 'blockstun') { p.state = 'idle'; p.stateT = 0; }

  const attacking = p.state === 'attack';
  const busy = attacking || p.state === 'hit' || p.state === 'blockstun' || p.state === 'ko' || p.state === 'win';

  if (!busy) {
    p.facing = other.x >= p.x ? 1 : -1;
    p.blocking = !!input.block && p.onGround;
    p.crouching = !!input.block && p.onGround;
    if (input.jump && p.onGround) { p.vy = -def.jump * 22; p.onGround = false; p.state = 'jump'; p.stateT = 0; }
    else if (input.punch) startAttack(world, p, 'punch');
    else if (input.kick) startAttack(world, p, 'kick');
    else if (input.special) startAttack(world, p, 'special');
    else if (input.left || input.right) {
      const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      p.vx = dir * def.speed * 60 * (p.blocking ? 0 : 1);
      p.state = p.onGround ? 'walk' : 'jump';
      p.walkPhase += dt * 14;
    } else {
      p.vx = 0;
      if (p.onGround) p.state = p.blocking ? 'block' : 'idle';
    }
  } else if (attacking) {
    const move = def[p.attack];
    const total = (move.startup + move.active + move.recover) / 60;
    const t = p.stateT;
    if (t >= move.startup / 60 && t <= (move.startup + move.active) / 60) {
      if (p.attack === 'special' && move.projectile && !p.attackHasHit) {
        spawnProjectileBurst(world, p, move);
        p.attackHasHit = true;
      } else if (p.attack !== 'special' || !move.projectile) {
        tryHit(world, p, other, move);
      }
    }
    if (t >= total) { p.state = 'idle'; p.stateT = 0; p.attack = null; }
    p.vx = 0;
  }

  // gravity + ground
  if (!p.onGround) { p.vy += 2400 * dt; p.y += p.vy * dt; if (p.y >= GROUND_Y) { p.y = GROUND_Y; p.vy = 0; p.onGround = true; if (p.state === 'jump') { p.state = 'idle'; p.stateT = 0; } spawnDust(world, p.x); } }
  p.x += p.vx * dt;
  const halfW = 26 * def.weight;
  p.x = Math.max(70 + halfW, Math.min(VIEW_W - 70 - halfW, p.x));
  // push apart
  const minDist = 52;
  if (Math.abs(p.x - other.x) < minDist && Math.abs(p.y - other.y) < 80) {
    const push = (minDist - Math.abs(p.x - other.x)) / 2;
    const dir = p.x < other.x ? -1 : 1;
    p.x += dir * push * 0.5; other.x -= dir * push * 0.5;
  }
}

function spawnDust(world, x) {
  for (let i = 0; i < 5; i++) {
    world.particles.push({
      x: x + (world.rng() - 0.5) * 40, y: GROUND_Y + 2, vx: (world.rng() - 0.5) * 90, vy: -10 - world.rng() * 40,
      life: 0.35, max: 0.35, size: 3 + world.rng() * 3, color: '#b08968', kind: 'dust',
    });
  }
}

// Simple autopilot: walk toward the foe, punch/kick in range, block sometimes,
// jump occasionally. Used for VS CPU and for staging screenshot scenes.
export function autopilot(world, p, other, t) {
  const dist = Math.abs(other.x - p.x);
  const r = world.rng;
  const input = { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false };
  const dirTo = other.x > p.x ? 'right' : 'left';
  if (p.state === 'attack' || p.state === 'hit' || p.state === 'blockstun') return input;
  if (dist > 150) { input[dirTo] = true; if (r() < 0.02) input.jump = true; }
  else if (dist > 110) { input[dirTo] = true; if (r() < 0.25) input.kick = true; }
  else {
    const roll = r();
    if (roll < 0.3) input.punch = true;
    else if (roll < 0.5) input.kick = true;
    else if (roll < 0.58 && p.meter >= 50) input.special = true;
    else if (roll < 0.7) input.block = true;
    else if (roll < 0.78) input.jump = true;
  }
  if (r() < 0.03) input.block = true;
  return input;
}

export function updateWorld(world, inputs, dt) {
  world.time += dt;
  world.phaseT += dt;
  if (world.bannerT < 10) world.bannerT += dt;
  if (world.hitstop > 0) { world.hitstop -= dt; return; }
  if (world.shake > 0) world.shake -= dt;

  // embers drift
  for (const e of world.embers) {
    e.y += e.v * dt; e.x += Math.sin(world.time * 0.7 + e.y * 0.01) * e.drift * dt;
    if (e.y > 730) { e.y = -10; e.x = world.rng() * VIEW_W; }
  }
  // crowd bounce follows hype
  for (const c of world.crowd) {
    c.bounce += dt * (2 + world.crowdHype * 6);
    if (c.excite > 0) c.excite = Math.max(0, c.excite - dt * 0.5);
  }
  if (world.crowdHype > 0.4) world.crowdHype = Math.max(0.4, world.crowdHype - dt * 0.02);
  if (world.crowdPop > 0) world.crowdPop = Math.max(0, world.crowdPop - dt * 0.4);

  // particles
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const pt = world.particles[i];
    pt.life -= dt;
    if (pt.life <= 0) { world.particles.splice(i, 1); continue; }
    pt.x += pt.vx * dt; pt.y += pt.vy * dt;
    if (pt.kind === 'spark') pt.vy += 300 * dt;
    if (pt.kind === 'confetti') { pt.vy += 40 * dt; pt.x += Math.sin(world.time * 6 + i) * 30 * dt; }
  }
  for (let i = world.floats.length - 1; i >= 0; i--) {
    const f = world.floats[i];
    f.life -= dt; f.y -= 42 * dt;
    if (f.life <= 0) world.floats.splice(i, 1);
  }
  // projectiles
  for (let i = world.projectiles.length - 1; i >= 0; i--) {
    const pr = world.projectiles[i];
    pr.x += pr.vx * dt; pr.life -= dt;
    const target = world.fighters[1 - pr.owner];
    let dead = pr.life <= 0 || pr.x < 20 || pr.x > VIEW_W - 20;
    if (target && !dead) {
      const hb = hurtBox(target);
      if (pr.x > hb.x - 10 && pr.x < hb.x + hb.w + 10 && pr.y > hb.top - 10 && pr.y < hb.bottom + 10) {
        const blocked = target.blocking && target.onGround;
        if (blocked) {
          target.hp = Math.max(0, target.hp - 3);
          target.blockstun = 10; target.state = 'blockstun'; target.stateT = 0;
          addFloat(world, target.x, target.y - target.def.height - 24, 'BLOCK 3', '#9fd8ff', false);
        } else {
          target.hp = Math.max(0, target.hp - pr.dmg);
          target.hitstun = 16 + pr.dmg; target.state = 'hit'; target.stateT = 0;
          target.vx = Math.sign(pr.vx) * 220; target.flash = 0.18;
          const owner = world.fighters[pr.owner];
          owner.combo += 1; owner.comboTimer = 2.2;
          owner.meter = Math.min(100, owner.meter + 12);
          world.hitstop = 0.08; world.shake = 0.2; world.shakeMag = 8;
          world.crowdHype = Math.min(1, world.crowdHype + 0.15);
          spawnHitSpark(world, target.x, pr.y, true);
          addFloat(world, target.x, target.y - target.def.height - 26, `-${pr.dmg}`, '#ffd166', true);
          world.log.push(`${owner.def.name}'s ${pr.name} hits ${target.def.name} (-${pr.dmg})`);
          if (target.hp <= 0) endRound(world, owner, target, 'K.O.');
        }
        dead = true;
      }
    }
    if (dead) {
      for (let k = 0; k < 10; k++) {
        world.particles.push({
          x: pr.x, y: pr.y, vx: (world.rng() - 0.5) * 260, vy: (world.rng() - 0.5) * 260,
          life: 0.3, max: 0.3, size: 3 + world.rng() * 3, color: pr.accent, kind: 'spark',
        });
      }
      world.projectiles.splice(i, 1);
    }
  }

  if (world.phase === PHASE.INTRO) {
    if (world.phaseT > 1.6) {
      world.phase = PHASE.FIGHT; world.phaseT = 0;
      world.banner = 'FIGHT!'; world.bannerSub = ''; world.bannerT = 0;
    }
    return;
  }
  if (world.phase === PHASE.FIGHT) {
    world.timer -= dt;
    if (world.timer <= 0) {
      world.timer = 0;
      const [a, b] = world.fighters;
      if (a.hp === b.hp) { // draw: both take a round
        endRound(world, a.hp >= b.hp ? a : b, a.hp >= b.hp ? b : a, 'TIME!');
      } else if (a.hp > b.hp) endRound(world, a, b, 'TIME!');
      else endRound(world, b, a, 'TIME!');
      return;
    }
    updateFighter(world, world.fighters[0], world.fighters[1], inputs[0], dt);
    updateFighter(world, world.fighters[1], world.fighters[0], inputs[1], dt);
    return;
  }
  if (world.phase === PHASE.ROUND_END) {
    if (world.phaseT > 2.4) {
      if (world.winner.rounds >= ROUNDS_TO_WIN) endMatch(world);
      else { world.round += 1; startRound(world); }
    }
    return;
  }
}
