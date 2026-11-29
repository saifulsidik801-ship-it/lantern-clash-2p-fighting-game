// render.js — the picture: stage, fighters, effects, HUD, banners.
// One job: turn the world into a frame. It draws back to front — sky,
// stalls, crowd, floor, fighters, projectiles, particles, floats, HUD,
// banners — and it keeps every label in clear sky or on a solid chip
// so nothing ever overlaps a stall sign or a lantern.

import { VIEW_W, VIEW_H, GROUND_Y, MAX_HP, MAX_METER, PHASE } from './config.js';
import { drawSky, drawStalls, drawFloor, drawCrowd } from './stage.js';
import { drawFighter } from './fighters.js';
import { drawImpact, drawSpeedLines, drawGuard, drawProjectile, drawFloat, drawParticles, roundRect } from './effects.js';

let clock = 0;

export function render(ctx, world) {
  clock += 1 / 60;
  const t = clock;
  ctx.save();
  // screen shake on big hits
  if (world.shake > 0.5) {
    ctx.translate((world.rng() - 0.5) * world.shake * 2, (world.rng() - 0.5) * world.shake * 2);
  }

  drawSky(ctx, world.rng, t);
  drawStalls(ctx, world.arena, t);
  drawCrowd(ctx, world.crowd, world.hype, t);
  drawFloor(ctx, t);

  const [a, b] = world.fighters;
  // draw the farther fighter first so the nearer one overlaps correctly
  const order = a.x < b.x ? [b, a] : [a, b];
  for (const f of order) drawFighter(ctx, f, t);

  // projectiles (fan discs in flight)
  for (const f of world.fighters) {
    if (f.projectile) drawProjectile(ctx, f.projectile, f.def, t);
  }

  // guard arcs for blockers
  for (const f of world.fighters) {
    if (f.state === 'block' || f.state === 'blockstun') {
      drawGuard(ctx, f.x, f.y, f.facing, f.stateT);
    }
  }

  // impact starbursts + speed lines on a fresh hit
  for (const f of world.fighters) {
    if (f.state === 'hit' && f.stateT < 0.22) {
      const cx = f.x - f.facing * 46, cy = f.y - 128;
      drawImpact(ctx, cx, cy, f.stateT / 0.22, 1);
      drawSpeedLines(ctx, cx, cy, f.stateT / 0.22);
    }
  }

  drawParticles(ctx, world.particles);

  // floats (damage numbers, BLOCK, HITS)
  for (const fl of world.floats) drawFloat(ctx, fl);

  drawHud(ctx, world);
  drawPanels(ctx, world);
  drawFooter(ctx);
  drawBanners(ctx, world);
  ctx.restore();
}

// ---- HUD: health bars, names, timer, super meters ----
function drawHud(ctx, world) {
  const [a, b] = world.fighters;
  ctx.textBaseline = 'middle';
  // top bar background
  ctx.fillStyle = 'rgba(10,5,22,0.92)';
  roundRect(ctx, 8, 8, VIEW_W - 16, 108, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,210,63,0.35)'; ctx.lineWidth = 2;
  roundRect(ctx, 8, 8, VIEW_W - 16, 108, 12); ctx.stroke();

  drawHealthBar(ctx, 28, 26, 470, 26, a, true);
  drawHealthBar(ctx, VIEW_W - 28 - 470, 26, 470, 26, b, false);

  // names + round pips
  ctx.font = '900 26px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff';
  ctx.fillText(a.def.name + '  ·  ' + a.def.title, 28, 76);
  ctx.textAlign = 'right';
  ctx.fillText(b.def.name + '  ·  ' + b.def.title, VIEW_W - 28, 76);
  drawPips(ctx, 28, 98, a.roundsWon);
  drawPips(ctx, VIEW_W - 28, 98, b.roundsWon, true);
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillStyle = '#ffd23f';
  ctx.textAlign = 'left'; ctx.fillText('ROUNDS WON', 28, 100);
  ctx.textAlign = 'right'; ctx.fillText('ROUNDS WON', VIEW_W - 28, 100);

  // timer
  ctx.fillStyle = '#1a0b2e';
  roundRect(ctx, VIEW_W / 2 - 58, 16, 116, 64, 10); ctx.fill();
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3;
  roundRect(ctx, VIEW_W / 2 - 58, 16, 116, 64, 10); ctx.stroke();
  ctx.font = '900 40px Georgia, serif';
  ctx.fillStyle = world.timer <= 10 ? '#ff5d6c' : '#fff';
  ctx.textAlign = 'center';
  ctx.fillText(String(world.timer), VIEW_W / 2, 50);
  ctx.font = 'bold 12px Georgia, serif';
  ctx.fillStyle = '#ffd23f';
  ctx.fillText('ROUND ' + world.round, VIEW_W / 2, 92);

  // super meters
  drawMeter(ctx, 28, 118, 470, 10, a);
  drawMeter(ctx, VIEW_W - 28 - 470, 118, 470, 10, b);
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillStyle = a.meter >= MAX_METER ? '#ffd23f' : '#cbb98a';
  ctx.textAlign = 'left';
  ctx.fillText(a.meter >= MAX_METER ? 'SUPER READY · ' + a.def.moves[2].name.toUpperCase() + '  (H / /)' : 'SUPER ' + a.meter + '/' + MAX_METER, 28, 142);
  ctx.fillStyle = b.meter >= MAX_METER ? '#ffd23f' : '#cbb98a';
  ctx.textAlign = 'right';
  ctx.fillText(b.meter >= MAX_METER ? 'SUPER READY · ' + b.def.moves[2].name.toUpperCase() + '  (H / /)' : 'SUPER ' + b.meter + '/' + MAX_METER, VIEW_W - 28, 142);

  // subtitle + crowd hype
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillStyle = '#e8dcc0';
  ctx.textAlign = 'center';
  ctx.fillText('NIGHT MARKET  ·  BEST OF 3  ·  2 PLAYERS', VIEW_W / 2, 152);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ff8fb0';
  ctx.fillText('CROWD HYPE', VIEW_W - 28, 178);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, VIEW_W - 148, 186, 120, 10, 5); ctx.fill();
  ctx.fillStyle = '#ff5d8f';
  roundRect(ctx, VIEW_W - 148, 186, 120 * world.hype, 10, 5); ctx.fill();
}

function drawHealthBar(ctx, x, y, w, h, f, left) {
  const segs = 10;
  const frac = f.hp / MAX_HP;
  // empty track
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, x, y, w, h, 6); ctx.fill();
  // filled segments
  const filled = Math.ceil(frac * segs);
  for (let i = 0; i < filled; i++) {
    const sx = left ? x + 3 + i * ((w - 6) / segs) : x + w - 3 - (i + 1) * ((w - 6) / segs);
    const sw = (w - 6) / segs - 3;
    const hot = frac > 0.5;
    ctx.fillStyle = hot ? (i % 2 === 0 ? '#ff8a5c' : '#ffb347') : (i % 2 === 0 ? '#ff5d6c' : '#ff8a7a');
    ctx.fillRect(sx, y + 3, sw, h - 6);
  }
  // low-HP flash border
  if (frac <= 0.25) {
    ctx.strokeStyle = 'rgba(255,93,108,0.9)'; ctx.lineWidth = 2;
    roundRect(ctx, x, y, w, h, 6); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 6); ctx.stroke();
}

function drawPips(ctx, x, y, won, right) {
  for (let i = 0; i < 2; i++) {
    const px = right ? x - i * 22 : x + i * 22;
    ctx.fillStyle = i < won ? '#ffd23f' : 'rgba(255,255,255,0.2)';
    ctx.beginPath(); ctx.arc(px, y - 16, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(px, y - 16, 7, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawMeter(ctx, x, y, w, h, f) {
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, x, y, w, h, 5); ctx.fill();
  const frac = f.meter / MAX_METER;
  ctx.fillStyle = frac >= 1 ? '#ffd23f' : '#ffe9a8';
  if (frac > 0) {
    roundRect(ctx, x + 2, y + 2, Math.max(6, (w - 4) * frac), h - 4, 4); ctx.fill();
  }
}

// ---- move panels: bottom corners, move names + reaches ----
// Panels sit above the footer (footer starts at VIEW_H-40), so their
// bottom edge is 6px clear of it.
function drawPanels(ctx, world) {
  const [a, b] = world.fighters;
  drawPanel(ctx, 14, VIEW_H - 122, a, true);
  drawPanel(ctx, VIEW_W - 14 - 300, VIEW_H - 122, b, false);
}

function drawPanel(ctx, x, y, f, left) {
  ctx.fillStyle = 'rgba(10,5,22,0.82)';
  roundRect(ctx, x, y, 300, 78, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(255,210,63,0.25)'; ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, 300, 78, 10); ctx.stroke();
  ctx.textAlign = left ? 'left' : 'right';
  ctx.textBaseline = 'middle';
  ctx.font = '900 13px Georgia, serif';
  ctx.fillStyle = '#ffd23f';
  ctx.fillText(f.def.name + ' MOVES  ·  REACH', left ? x + 12 : x + 288, y + 14);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = '#fff';
  f.def.moves.forEach((m, i) => {
    ctx.fillText(m.name + '  ' + m.reach + 'px', left ? x + 12 : x + 288, y + 36 + i * 17);
  });
}

// ---- controls footer ----
function drawFooter(ctx) {
  ctx.fillStyle = 'rgba(10,5,22,0.92)';
  roundRect(ctx, 14, VIEW_H - 40, VIEW_W - 28, 30, 8); ctx.fill();
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillStyle = '#e8dcc0';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('P1   A/D move  ·  W jump  ·  S block  ·  F punch  ·  G kick  ·  H special', 28, VIEW_H - 25);
  ctx.textAlign = 'right';
  ctx.fillText('P2   ←/→ move  ·  ↑ jump  ·  ↓ block  ·  , punch  ·  . kick  ·  / special', VIEW_W - 28, VIEW_H - 25);
}

// ---- banners: INTRO "FIGHT!", special pill, K.O. ----
function drawBanners(ctx, world) {
  const [a, b] = world.fighters;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (world.phase === PHASE.INTRO) {
    const p = Math.min(1, world.phaseT / 0.3);
    ctx.globalAlpha = p;
    ctx.font = '900 72px Georgia, serif';
    ctx.lineWidth = 10; ctx.strokeStyle = '#1c1410';
    ctx.strokeText('FIGHT!', VIEW_W / 2, 300);
    ctx.fillStyle = '#ffd23f';
    ctx.fillText('FIGHT!', VIEW_W / 2, 300);
    ctx.globalAlpha = 1;
  }
  // special banner: a SLIM pill, never covering the sky
  const sp = world.fighters.find((f) => f.state === 'special');
  if (sp) {
    const name = sp.def.moves[2].name.toUpperCase();
    ctx.font = '900 34px Georgia, serif';
    const w = ctx.measureText(name).width + 56;
    const bx = VIEW_W / 2, by = 196;
    ctx.fillStyle = 'rgba(12,6,24,0.92)';
    roundRect(ctx, bx - w / 2, by - 26, w, 52, 12); ctx.fill();
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3;
    roundRect(ctx, bx - w / 2, by - 26, w, 52, 12); ctx.stroke();
    ctx.fillStyle = '#ffd23f';
    ctx.fillText(name, bx, by - 4);
    ctx.font = 'bold 14px Georgia, serif';
    ctx.fillStyle = '#e8dcc0';
    ctx.fillText('SUPER MOVE  ·  50 METER', bx, by + 16);
  }
  // K.O. banner + winner + taunt on a solid pill
  if (world.phase === PHASE.ROUND_END || world.phase === PHASE.MATCH_END) {
    const winner = world.fighters[world.winner];
    ctx.font = '900 64px Georgia, serif';
    const kw = 260;
    ctx.fillStyle = 'rgba(12,6,24,0.94)';
    roundRect(ctx, VIEW_W / 2 - kw / 2, 168, kw, 92, 14); ctx.fill();
    ctx.strokeStyle = '#ff5d6c'; ctx.lineWidth = 4;
    roundRect(ctx, VIEW_W / 2 - kw / 2, 168, kw, 92, 14); ctx.stroke();
    ctx.lineWidth = 8; ctx.strokeStyle = '#1c1410';
    ctx.strokeText('K.O.', VIEW_W / 2, 206);
    ctx.fillStyle = '#ffd23f';
    ctx.fillText('K.O.', VIEW_W / 2, 206);
    ctx.font = '900 20px Georgia, serif';
    ctx.fillStyle = '#fff';
    ctx.fillText(winner.def.name + ' TAKES ROUND ' + world.round, VIEW_W / 2, 242);
    // taunt on a solid dark pill
    if (world.taunt) {
      ctx.font = 'italic bold 24px Georgia, serif';
      const tw = ctx.measureText(world.taunt).width + 48;
      ctx.fillStyle = 'rgba(12,6,24,0.94)';
      roundRect(ctx, VIEW_W / 2 - tw / 2, 278, tw, 46, 12); ctx.fill();
      ctx.strokeStyle = 'rgba(255,210,63,0.5)'; ctx.lineWidth = 2;
      roundRect(ctx, VIEW_W / 2 - tw / 2, 278, tw, 46, 12); ctx.stroke();
      ctx.fillStyle = '#ffe9a8';
      ctx.fillText(world.taunt, VIEW_W / 2, 301);
    }
    if (world.phase === PHASE.MATCH_END) {
      ctx.font = '900 30px Georgia, serif';
      ctx.fillStyle = '#ffd23f';
      ctx.fillText(winner.def.name + ' WINS THE MATCH!', VIEW_W / 2, 350);
    }
  }
}
