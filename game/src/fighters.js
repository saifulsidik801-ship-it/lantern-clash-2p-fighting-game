// fighters.js — the fighters themselves, drawn from real illustrated
// sprite sheets (see sprites.js). One job: draw a fighter in any state
// so it reads as an illustrated character, not a geometric shape. The
// sheets are anime art — Mei the lantern dancer, Bara the satay
// grillmaster — five poses each (idle, punch, kick, block, KO), with
// real faces, costumes, shading and highlights baked into the art.
//
// The game states map onto the five sprite poses: the punch and kick
// poses carry the fighter's weapon (Mei's fan, Bara's skewer) already
// in the art, so no code-drawn weapon is needed on the body. A hit
// leans the whole sprite back around the feet; a win stands tall.
// The hit flash is the sprite's silhouette in the fighter's accent
// colour, never a white blob. Faces right by default; the caller
// mirrors for player two.

import { GROUND_Y } from './config.js';
import { drawSpritePose, spritesReady } from './sprites.js';

// state -> sprite pose index (0 idle, 1 punch, 2 kick, 3 block, 4 KO)
const STATE_SPRITE = {
  idle: 0,
  walk: 0,
  jump: 2,
  punch: 1,
  kick: 2,
  special: 1,
  block: 3,
  blockstun: 3,
  hit: 0,
  win: 0,
  ko: 4,
};

// state -> lean around the feet, radians (+ leans into the opponent).
// A hit throws the sprite backwards; a punch and a special drive in.
const STATE_LEAN = {
  idle: 0,
  walk: 0.05,
  jump: -0.05,
  punch: 0.07,
  kick: -0.04,
  special: 0.09,
  block: -0.06,
  blockstun: -0.12,
  hit: -0.22,
  win: -0.05,
  ko: 0,
};

// drawFighter(ctx, fighter, time) — fighter is a world fighter object
// (def, x, y, facing, state, stateT, flashT, meter). time is the global
// clock for the idle bounce. Draws the fighter standing on GROUND_Y.
export function drawFighter(ctx, f, time) {
  const def = f.def;
  // Fighters are drawn 22% larger than life so they read at contact-
  // sheet scale; the scale is around the feet, so the ground contact
  // never moves.
  const S = 1.22;
  ctx.save();
  ctx.translate(f.x, GROUND_Y);
  ctx.scale(f.facing * S, S);

  // ground shadow (drawn in world space, so undo the mirror first)
  ctx.save();
  ctx.scale(f.facing, 1);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 62, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // idle bounce + walk bob, applied to the whole sprite
  let bob = 0;
  if (f.state === 'idle') bob = Math.sin(time * 2.4 + f.x) * 3;
  if (f.state === 'walk') bob = Math.abs(Math.sin(time * 9)) * -4;

  const pose = STATE_SPRITE[f.state] ?? 0;
  const lean = STATE_LEAN[f.state] ?? 0;
  if (spritesReady()) {
    drawSpritePose(ctx, def.id, pose, {
      lean,
      bob,
      flash: f.flashT || 0,
      accent: def.accent,
    });
  }
  ctx.restore();
}

// drawFanProjectile — the special's fan disc in flight, with ribs and
// a glowing rim. effects.js moves it; this draws it.
export function drawFanProjectile(ctx, x, y, def, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(t * 9);
  ctx.fillStyle = def.fan;
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = def.fanEdge;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = def.fanRib;
  ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * 30, Math.sin(a) * 30);
    ctx.stroke();
  }
  ctx.fillStyle = def.fanRib;
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
