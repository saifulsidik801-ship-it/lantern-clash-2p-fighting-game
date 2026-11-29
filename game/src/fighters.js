// fighters.js — the fighters themselves, drawn from real illustrated
// sprite sheets (see sprites.js). One job: draw a fighter in any state
// so it reads as a body in motion, not a statue. The sheets are anime
// art — Mei the lantern dancer, Bara the satay grillmaster — six poses
// each (idle, punch, kick, block, KO, win), with real faces, costumes,
// shading and highlights baked into the art.
//
// The game states map onto the six sprite poses: the punch and kick
// poses carry the fighter's weapon (Mei's fan, Bara's skewer) already
// in the art, so no code-drawn weapon is needed on the body. On top of
// the pose, every state drives a dynamic transform around the feet —
// lean (the whole body tilts), squash (the body crouches or stretches)
// and skew (the torso twists). A punch lunges in, a hit is thrown back
// with a twist, a block crouches low, a win stretches tall with the
// weapon raised. The hit flash is the sprite's silhouette in the
// fighter's accent colour, never a white blob. Faces right by default;
// the caller mirrors for player two.

import { GROUND_Y } from './config.js';
import { drawSpritePose, spritesReady } from './sprites.js';

// state -> sprite pose index (0 idle, 1 punch, 2 kick, 3 block, 4 KO, 5 win)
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
  win: 5,
  ko: 4,
};

// state -> lean around the feet, radians (+ leans into the opponent).
// These are BIG on purpose — a punch drives the whole body forward,
// a hit throws it backwards. The v7 leans (0.07 punch, 0.09 special)
// were invisible: at 310px tall a 0.07 lean moves the head ~22px.
// A 0.17 lean moves it ~52px, which reads as a lunge.
const STATE_LEAN = {
  idle: 0,
  walk: 0.05,
  jump: -0.05,
  punch: 0.17,
  kick: 0.14,
  special: 0.20,
  block: -0.10,
  blockstun: -0.16,
  hit: -0.28,
  win: -0.06,
  ko: 0,
};

// state -> vertical squash around the feet (1 = normal). A block
// crouches low; a hit compresses as the body absorbs the blow; a win
// stretches tall, chest out.
const STATE_SQUASH = {
  idle: 1,
  walk: 1,
  jump: 1,
  punch: 1,
  kick: 1,
  special: 1,
  block: 0.86,
  blockstun: 0.87,
  hit: 0.93,
  win: 1.04,
  ko: 1,
};

// state -> torso twist (shear, + twists the top of the body away from
// the opponent). A punch twists into the blow; a hit twists away as
// the body is thrown back. Small values — 0.10 shears the head ~30px.
const STATE_SKEW = {
  idle: 0,
  walk: 0,
  jump: 0,
  punch: -0.05,
  kick: -0.06,
  special: -0.05,
  block: 0.04,
  blockstun: 0.06,
  hit: 0.10,
  win: 0,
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
  const squash = STATE_SQUASH[f.state] ?? 1;
  const skew = STATE_SKEW[f.state] ?? 0;
  if (spritesReady()) {
    drawSpritePose(ctx, def.id, pose, {
      lean,
      squash,
      skew,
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
