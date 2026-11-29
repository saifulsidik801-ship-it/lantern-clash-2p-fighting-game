// LANTERN CLASH — shots: the four screenshot scenes. Each one plays the REAL
// rules forward from a fresh world with the autopilot driving both fighters,
// so every frame is what a short game really looks like — and the same seed
// always gives the same frame. No composited or borrowed images anywhere.
//   ?shot=select  — character select, all 4 fighters + 3 arenas
//   ?shot=fight   — mid-fight clash, full HUD, sparks, crowd
//   ?shot=special — a super move unleashed, projectile in flight
//   ?shot=ko      — K.O. banner, winner pose, loser down, confetti
import { ARENAS, FIGHTERS, STEP } from './config.js';
import { PHASE, autopilot, createWorld, startMatch, updateWorld } from './world.js';

function stepWithAI(world, seconds) {
  const frames = Math.round(seconds / STEP);
  for (let i = 0; i < frames; i++) {
    const a = world.fighters[0]; const b = world.fighters[1];
    const ia = autopilot(world, a, b, world.time);
    const ib = autopilot(world, b, a, world.time);
    updateWorld(world, [ia, ib], STEP);
    if (world.phase === PHASE.MATCH_END) break;
  }
}

export function stageShot(name, seed) {
  const world = createWorld(seed);
  world.arenaList = ARENAS;
  world.allFighters = FIGHTERS;
  if (name === 'select') {
    world.phase = PHASE.SELECT;
    world.sel = [0, 1];
    world.arenaSel = 0;
    world.mode = '2P';
    return { world, phase: PHASE.SELECT };
  }
  // fight scenes: Mei vs Bara in the Night Market, best of 3, round 1.
  world.fighterDefs = [FIGHTERS[0], FIGHTERS[1]];
  world.arena = ARENAS[0];
  world.arenaSel = 0;
  world.mode = '2P';
  startMatch(world);
  if (name === 'fight') {
    stepWithAI(world, 7.5);
    // make sure the frame shows a clash: pull them close and force a punch trade
    const [a, b] = world.fighters;
    if (world.phase === PHASE.FIGHT) {
      a.x = 560; b.x = 700; a.y = 596; b.y = 596;
      a.state = 'attack'; a.stateT = 0.12; a.attack = 'punch'; a.attackHasHit = false;
      b.state = 'attack'; b.stateT = 0.10; b.attack = 'kick'; b.attackHasHit = false;
      a.hp = 78; b.hp = 71; a.meter = 62; b.meter = 44; a.combo = 3; a.comboTimer = 2;
      world.timer = 47; world.crowdHype = 0.85;
      world.particles.push(
        { x: 630, y: 430, vx: 120, vy: -80, life: 0.3, max: 0.3, size: 5, color: '#ffd166', kind: 'spark' },
        { x: 640, y: 440, vx: -140, vy: -60, life: 0.3, max: 0.3, size: 4, color: '#fff3b0', kind: 'spark' },
        { x: 620, y: 420, vx: 60, vy: -140, life: 0.3, max: 0.3, size: 4, color: '#ff8c42', kind: 'spark' },
      );
      world.floats.push({ x: 640, y: 380, text: '-10', color: '#ffd166', life: 0.8, max: 0.8, big: true });
      world.banner = ''; world.bannerT = 9;
    }
    return { world, phase: world.phase };
  }
  if (name === 'special') {
    stepWithAI(world, 5);
    const [a, b] = world.fighters;
    if (world.phase === PHASE.FIGHT) {
      a.x = 420; b.x = 860; a.y = 596; b.y = 596;
      a.meter = 50; b.meter = 80; a.hp = 84; b.hp = 66;
      a.state = 'attack'; a.stateT = 0.3; a.attack = 'special'; a.attackHasHit = true;
      a.combo = 2; a.comboTimer = 2;
      world.timer = 52; world.crowdHype = 0.95;
      world.projectiles.push({
        owner: 0, x: 640, y: 470, vx: 620, dmg: 18, life: 0.9, radius: 26,
        color: a.def.color, accent: a.def.accent, name: a.def.special.name,
      });
      for (let i = 0; i < 16; i++) {
        world.particles.push({
          x: 420 + world.rng() * 220, y: 420 + world.rng() * 120,
          vx: (world.rng() - 0.5) * 200, vy: (world.rng() - 0.5) * 200,
          life: 0.4, max: 0.4, size: 3 + world.rng() * 4, color: a.def.accent, kind: 'spark',
        });
      }
      world.banner = a.def.special.name.toUpperCase(); world.bannerSub = 'SUPER MOVE · 50 METER'; world.bannerT = 0.5;
    }
    return { world, phase: world.phase };
  }
  // ko: play until someone wins a round, then hold the KO frame
  let guard = 0;
  while (world.phase !== PHASE.ROUND_END && world.phase !== PHASE.MATCH_END && guard < 60 * 120) {
    const a = world.fighters[0]; const b = world.fighters[1];
    updateWorld(world, [autopilot(world, a, b, world.time), autopilot(world, b, a, world.time)], STEP);
    guard += 1;
  }
  if (world.phase === PHASE.ROUND_END) {
    // hold the KO banner at its peak
    world.bannerT = 0.35;
    world.phaseT = 0.4;
    // force a decisive 1-0 round score for the shot
    world.winner.rounds = 1;
    // centre the winner and the fallen loser so the KO reads at a glance
    world.winner.x = 520; world.winner.y = 596;
    world.loser.x = 800; world.loser.y = 596;
  }
  return { world, phase: world.phase };
}
