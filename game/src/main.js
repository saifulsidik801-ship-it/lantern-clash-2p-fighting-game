// LANTERN CLASH — main: the game loop, screens and menus. Title -> character
// select -> best-of-3 fight -> winner screen. Keyboard + mouse. A ?shot=
// query stages one frozen screenshot scene instead of the live game.
import { ARENAS, FIGHTERS, STEP, VIEW_H, VIEW_W } from './config.js';
import { endFrame, initInput, isHeld, readInputs, takeClick, wasPressed } from './input.js';
import { render } from './render.js';
import { PHASE, createWorld, startMatch, startRound, updateWorld } from './world.js';
import { stageShot } from './shots.js';
import { sfx, startMusic, stopMusic, toggleMute, unlockAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = parseInt(params.get('seed') || '7', 10) || 7;

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = VIEW_W * dpr;
  canvas.height = VIEW_H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
fitCanvas();
window.addEventListener('resize', fitCanvas);
initInput(canvas);

let world;
let shotMode = false;
let lastHitA = 100; let lastHitB = 100;
let prevPhase = null;

if (shotName) {
  shotMode = true;
  const staged = stageShot(shotName, seed);
  world = staged.world;
  window.__gameReady = true;
  render(ctx, world);
} else {
  world = createWorld(20261129);
  world.arenaList = ARENAS;
  world.allFighters = FIGHTERS;
  requestAnimationFrame(loop);
}

function announce(text) { if (statusEl) statusEl.textContent = text; }

function clickIn(x, y, w, h, click) {
  return click && click.x >= x && click.x <= x + w && click.y >= y && click.y <= y + h;
}

function handleTitle(click) {
  if (wasPressed('Enter') || wasPressed('NumpadEnter')) { toSelect('2P'); return; }
  if (wasPressed('KeyM')) { toggleMute(); return; }
  if (!click) return;
  unlockAudio();
  if (clickIn(VIEW_W / 2 - 300, 326, 600, 58, click)) { toSelect('2P'); sfx.select(); }
  else if (clickIn(VIEW_W / 2 - 300, 406, 600, 58, click)) { toSelect('CPU'); sfx.select(); }
  else if (clickIn(VIEW_W / 2 - 300, 486, 600, 58, click)) { announce('Punch is fast, kick reaches further, special costs 50 meter. First to 2 rounds wins.'); }
}

function toSelect(mode) {
  world.mode = mode;
  world.phase = PHASE.SELECT;
  world.phaseT = 0;
  world.sel = [0, 1];
  world.arenaSel = 0;
  world.fighterDefs = [FIGHTERS[0], FIGHTERS[1]];
  world.arena = ARENAS[0];
  startMusic();
}

function handleSelect(click) {
  if (wasPressed('Tab')) { world.mode = world.mode === '2P' ? 'CPU' : '2P'; sfx.select(); }
  if (wasPressed('KeyA')) { world.sel[0] = (world.sel[0] + 3) % 4; sfx.select(); }
  if (wasPressed('KeyD')) { world.sel[0] = (world.sel[0] + 1) % 4; sfx.select(); }
  if (wasPressed('KeyF')) { world.fighterDefs[0] = FIGHTERS[world.sel[0]]; sfx.select(); }
  if (world.mode === '2P') {
    if (wasPressed('ArrowLeft')) { world.sel[1] = (world.sel[1] + 3) % 4; sfx.select(); }
    if (wasPressed('ArrowRight')) { world.sel[1] = (world.sel[1] + 1) % 4; sfx.select(); }
    if (wasPressed('Comma')) { world.fighterDefs[1] = FIGHTERS[world.sel[1]]; sfx.select(); }
  } else {
    world.sel[1] = (world.sel[0] + 2) % 4;
    world.fighterDefs[1] = FIGHTERS[world.sel[1]];
  }
  if (wasPressed('Digit1')) { world.arenaSel = 0; world.arena = ARENAS[0]; sfx.select(); }
  if (wasPressed('Digit2')) { world.arenaSel = 1; world.arena = ARENAS[1]; sfx.select(); }
  if (wasPressed('Digit3')) { world.arenaSel = 2; world.arena = ARENAS[2]; sfx.select(); }
  if (wasPressed('Escape')) { world.phase = PHASE.TITLE; return; }
  if (click) {
    // fighter cards
    const cw = 292, ch = 132, gap = 16;
    const x0 = (VIEW_W - (cw * 4 + gap * 3)) / 2;
    for (let i = 0; i < 4; i++) {
      if (clickIn(x0 + i * (cw + gap), 150, cw, ch, click)) {
        world.sel[0] = i; world.fighterDefs[0] = FIGHTERS[i]; sfx.select();
        if (world.mode === 'CPU') { world.sel[1] = (i + 2) % 4; world.fighterDefs[1] = FIGHTERS[world.sel[1]]; }
      }
    }
    // arena cards
    const aw = 300, ah = 96;
    const ax0 = (VIEW_W - (aw * 3 + gap * 2)) / 2;
    for (let i = 0; i < 3; i++) {
      if (clickIn(ax0 + i * (aw + gap), 346, aw, ah, click)) {
        world.arenaSel = i; world.arena = ARENAS[i]; sfx.select();
      }
    }
    // FIGHT button
    if (clickIn(VIEW_W / 2 - 220, 500, 440, 56, click)) {
      world.fighterDefs[0] = FIGHTERS[world.sel[0]];
      world.fighterDefs[1] = FIGHTERS[world.sel[1]];
      startMatch(world);
      sfx.fight();
      announce(`${world.fighterDefs[0].name} versus ${world.fighterDefs[1].name} at ${world.arena.name}`);
    }
  }
  if (wasPressed('Enter') || wasPressed('NumpadEnter')) {
    world.fighterDefs[0] = FIGHTERS[world.sel[0]];
    world.fighterDefs[1] = FIGHTERS[world.sel[1]];
    startMatch(world);
    sfx.fight();
    announce(`${world.fighterDefs[0].name} versus ${world.fighterDefs[1].name} at ${world.arena.name}`);
  }
}

function handleFight(dt) {
  const inputs = readInputs();
  if (world.mode === 'CPU') {
    const b = world.fighters[1]; const a = world.fighters[0];
    inputs[1] = cpuInput(a, b);
  }
  // Fixed-step accumulator: the fight runs at real-time speed even when a
  // slow renderer delivers few frames a second (headless SwiftShader runs
  // ~1-4 fps; a desktop browser runs 60). Cap steps per frame so a hitch
  // never spirals.
  acc += dt;
  let n = 0;
  while (acc >= STEP && n < 30) { updateWorld(world, inputs, STEP); acc -= STEP; n += 1; }
  if (n === 30) acc = 0;
  // sound hooks on hp changes and phase changes
  const [a, b] = world.fighters;
  if (a && b) {
    if (a.hp < lastHitA || b.hp < lastHitB) {
      const dmgA = lastHitA - a.hp; const dmgB = lastHitB - b.hp;
      if (dmgA >= 14 || dmgB >= 14) sfx.kick(); else sfx.punch();
      lastHitA = a.hp; lastHitB = b.hp;
    }
  }
  if (world.phase !== prevPhase) {
    if (world.phase === PHASE.FIGHT) sfx.fight();
    if (world.phase === PHASE.ROUND_END) { sfx.ko(); sfx.cheer(); }
    if (world.phase === PHASE.MATCH_END) { sfx.cheer(); stopMusic(); }
    prevPhase = world.phase;
  }
  if (wasPressed('KeyM')) toggleMute();
  if (wasPressed('KeyR')) { world.phase = PHASE.SELECT; world.phaseT = 0; }
}

function cpuInput(a, b) {
  // tiny inline autopilot (same idea as world.autopilot, kept local so the
  // live loop never imports the staging code path)
  const dist = Math.abs(b.x - a.x);
  const input = { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false };
  if (b.state === 'attack' || b.state === 'hit' || b.state === 'blockstun') return input;
  const dirTo = a.x > b.x ? 'right' : 'left';
  const r = Math.random();
  if (dist > 150) { input[dirTo] = true; if (r < 0.02) input.jump = true; }
  else if (dist > 110) { input[dirTo] = true; if (r < 0.22) input.kick = true; }
  else {
    if (r < 0.3) input.punch = true;
    else if (r < 0.5) input.kick = true;
    else if (r < 0.58 && b.meter >= 50) input.special = true;
    else if (r < 0.7) input.block = true;
    else if (r < 0.78) input.jump = true;
  }
  return input;
}

function handleMatchEnd() {
  if (wasPressed('Enter') || wasPressed('NumpadEnter')) {
    startMatch(world); sfx.fight(); startMusic();
    lastHitA = 100; lastHitB = 100;
  }
  if (wasPressed('KeyR')) { world.phase = PHASE.SELECT; world.phaseT = 0; startMusic(); }
}

let last = performance.now();
let acc = 0;
function loop(now) {
  const dt = Math.min(0.5, (now - last) / 1000);
  last = now;
  const click = takeClick();
  if (isHeld('KeyM') && wasPressed('KeyM')) toggleMute();
  switch (world.phase) {
    case PHASE.TITLE: handleTitle(click); break;
    case PHASE.SELECT: handleSelect(click); break;
    case PHASE.INTRO:
    case PHASE.FIGHT:
    case PHASE.ROUND_END: handleFight(dt); break;
    case PHASE.MATCH_END: handleMatchEnd(); break;
    default: break;
  }
  // the title and select screens have no fight to step, but the arena
  // (lantern flicker, drifting embers, bouncing crowd) must stay alive
  if (world.phase === PHASE.TITLE || world.phase === PHASE.SELECT || world.phase === PHASE.MATCH_END) world.time += dt;
  // intro countdown blips
  if (world.phase === PHASE.INTRO && Math.floor(world.phaseT * 2) !== Math.floor((world.phaseT - dt) * 2)) sfx.count();
  render(ctx, world);
  endFrame();
  requestAnimationFrame(loop);
}

// expose a tiny debug handle for playtesting in the console
window.__lanternClash = { world: () => world, startMatch: () => startMatch(world) };
