// main.js — LANTERN CLASH v6 loop + menus + shot mode.
// Boots the game, runs the fixed-step loop, handles the title / select /
// fight / match-end screens, and renders exactly one frozen frame when
// the page is loaded with ?shot=<fight|block|special|ko>&seed=<n> (that
// mode is how the four dossier screenshots are produced; it sets
// window.__gameReady = true once the frame is on the canvas).

import { VIEW_W, VIEW_H, STEP, FIGHTERS, ARENAS, KEYS } from './config.js';
import { PHASE, createWorld, startMatch, updateWorld, autopilot } from './world.js';
import { makeCrowd } from './crowd.js';
import { stageShot } from './shots.js';
import { render } from './render.js';
import { loadSprites } from './sprites.js';
import { initInput, readInputs, endFrame, wasPressed, isHeld, takeClick } from './input.js';
import { startMusic, stopMusic, toggleMute, unlockAudio, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

// fitCanvas — the canvas always draws in 1280x720 logical pixels,
// scaled by devicePixelRatio (capped at 2) so it stays crisp on hidpi.
function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = VIEW_W * dpr;
  canvas.height = VIEW_H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function announce(msg) {
  if (statusEl) statusEl.textContent = msg;
}

// readPad(which) — build the {left,right,jump,block,punch,kick,special}
// input object for one side from the keyboard. Movement and block are
// held; jump and attacks are edge-triggered so holding a key does not
// machine-gun.
function readPad(which) {
  const k = KEYS[which];
  return {
    left: isHeld(k.left), right: isHeld(k.right),
    jump: wasPressed(k.up), block: isHeld(k.down),
    punch: wasPressed(k.punch), kick: wasPressed(k.kick), special: wasPressed(k.special),
  };
}

// applySelection(world) — commit the select screen's picks: swap the
// fighter definitions, switch arena (rebuilding its crowd), then start.
function applySelection(world) {
  world.fighters[0].def = FIGHTERS[world.sel[0]];
  world.fighters[1].def = FIGHTERS[world.sel[1]];
  world.arena = ARENAS[world.arenaSel];
  world.crowd = makeCrowd(world.rng, world.arena.crowd);
  startMatch(world);
  announce(`${world.fighters[0].def.name} versus ${world.fighters[1].def.name} — ${world.arena.name}`);
}

// Select-screen click regions (mirrors the card geometry in render.js).
// Two fighters, one arena: the loop bounds come from the config, so
// adding a fighter later needs no edit here.
function selectClick(world, cx, cy) {
  const cw = 292, ch = 150, gap = 16;
  const nF = FIGHTERS.length;
  const x0 = (VIEW_W - (cw * nF + gap * (nF - 1))) / 2;
  for (let i = 0; i < nF; i++) {
    const x = x0 + i * (cw + gap);
    if (cx >= x && cx <= x + cw && cy >= 140 && cy <= 140 + ch) {
      world.sel[0] = i;
      return true;
    }
  }
  const aw = 300, ah = 96;
  const nA = ARENAS.length;
  const ax0 = (VIEW_W - (aw * nA + gap * (nA - 1))) / 2;
  for (let i = 0; i < nA; i++) {
    const x = ax0 + i * (aw + gap);
    if (cx >= x && cx <= x + aw && cy >= 334 && cy <= 334 + ah) {
      world.arenaSel = i;
      return true;
    }
  }
  if (cx >= 420 && cx <= 860 && cy >= 482 && cy <= 538) {
    applySelection(world);
    return true;
  }
  return false;
}

async function boot() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seed = parseInt(params.get('seed') || '7', 10);

  // Sprites first: the fighters are illustrated PNGs now, and no frame
  // may render before they arrive — otherwise the fighters are missing.
  try {
    await loadSprites();
  } catch (err) {
    console.error('sprites failed to load', err);
  }

  // ---- shot mode: one frozen frame, then signal readiness ----
  if (shot) {
    const world = stageShot(shot, seed);
    render(ctx, world);
    window.__gameReady = true;
    window.__lanternClash = { world, render, shot };
    return;
  }

  // ---- live mode ----
  const world = createWorld(20261129);
  initInput(canvas);
  let musicOn = false;
  let last = performance.now();
  let acc = 0;

  function frame(now) {
    const dt = Math.min(0.25, (now - last) / 1000);
    last = now;
    unlockAudio();

    const click = takeClick();
    if (click && world.phase === PHASE.SELECT) selectClick(world, click.x, click.y);

    if (wasPressed('Enter')) {
      if (world.phase === PHASE.TITLE) {
        world.phase = PHASE.SELECT;
        world.phaseT = 0;
      } else if (world.phase === PHASE.SELECT) {
        applySelection(world);
      } else if (world.phase === PHASE.MATCH_END) {
        startMatch(world);
      }
    }
    if (wasPressed('KeyM')) {
      toggleMute();
      announce(isMuted() ? 'Sound muted' : 'Sound on');
    }

    if (world.phase === PHASE.SELECT) {
      if (wasPressed('KeyA')) world.sel[0] = (world.sel[0] + FIGHTERS.length - 1) % FIGHTERS.length;
      if (wasPressed('KeyD')) world.sel[0] = (world.sel[0] + 1) % FIGHTERS.length;
      if (wasPressed('ArrowLeft')) world.sel[1] = (world.sel[1] + FIGHTERS.length - 1) % FIGHTERS.length;
      if (wasPressed('ArrowRight')) world.sel[1] = (world.sel[1] + 1) % FIGHTERS.length;
      if (wasPressed('Digit1')) world.arenaSel = 0;
      if (wasPressed('Digit2') && ARENAS.length > 1) world.arenaSel = 1;
      if (wasPressed('Digit3') && ARENAS.length > 2) world.arenaSel = 2;
      if (wasPressed('Tab')) {
        world.mode = world.mode === 'CPU' ? '2P' : 'CPU';
        announce(world.mode === 'CPU' ? 'VS CPU mode' : '2 players mode');
      }
    }

    if (!musicOn && (world.phase === PHASE.FIGHT || world.phase === PHASE.INTRO)) {
      startMusic();
      musicOn = true;
    }
    if (musicOn && world.phase === PHASE.TITLE) {
      stopMusic();
      musicOn = false;
    }

    acc += dt;
    let steps = 0;
    while (acc >= STEP && steps < 30) {
      if (world.phase === PHASE.FIGHT || world.phase === PHASE.INTRO || world.phase === PHASE.ROUND_END) {
        const [a, b] = world.fighters;
        world.cpuA = world.phase === PHASE.FIGHT ? readPad('p1') : { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false };
        world.cpuB = world.mode === 'CPU'
          ? autopilot(world, b, a)
          : world.phase === PHASE.FIGHT ? readPad('p2') : { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false };
        updateWorld(world, STEP);
      }
      acc -= STEP;
      steps++;
    }

    render(ctx, world);
    readInputs();
    endFrame();
    requestAnimationFrame(frame);
  }

  window.__lanternClash = { world, render };
  requestAnimationFrame(frame);
}

boot();
