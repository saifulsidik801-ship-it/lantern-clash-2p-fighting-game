// render.js — LANTERN CLASH v3 drawing
// Everything on the 1280x720 stage. v3 headline changes vs v2:
//   * fighters ~240px tall (1/3 of frame) with every body detail scaled by
//     FIGHTER_SCALE, so they dominate the lower two-thirds of the frame;
//   * banners live in a dedicated pill in the sky band — no title text ever
//     touches a stall sign, a fighter, or the crowd;
//   * a real impact star + bigger sparks on heavy hits, bigger damage numbers;
//   * the winner strikes a victory pose and throws a taunt line;
//   * character-select cards are bigger, and the selected fighter pops.

import { VIEW_W, VIEW_H, GROUND_Y, FIGHTER_SCALE, FIGHTERS, ARENAS, MOVE_HELP } from './config.js';
import { PHASE } from './world.js';
import { crowdJumpHeight, crowdArmsUp } from './crowd.js';
import { tauntAlpha, victoryLine } from './taunts.js';

const S = FIGHTER_SCALE;

// ---------- small helpers ----------

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

// drawImpactStar — an 8-point gold starburst at a hit's contact point.
// v2 had no star shape at all; the hit read came only from particles.
function drawImpactStar(ctx, x, y, size, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath();
  const points = 8;
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? size : size * 0.38;
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---------- arena ----------

function drawLantern(ctx, x, y, size, color, glow, t) {
  const flick = 0.85 + Math.sin(t * 3 + x) * 0.15;
  ctx.save();
  ctx.globalAlpha = 0.35 * flick;
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, size * 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, size * 0.62, size, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.ellipse(x - size * 0.2, y - size * 0.3, size * 0.2, size * 0.32, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a1f1f';
  ctx.fillRect(x - size * 0.18, y - size - 4, size * 0.36, 5);
  ctx.fillRect(x - size * 0.18, y + size - 1, size * 0.36, 5);
  ctx.strokeStyle = 'rgba(255,220,120,0.5)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x, y - size - 4);
  ctx.lineTo(x, y - size - 12);
  ctx.stroke();
}

function drawSkyline(ctx, t) {
  ctx.fillStyle = 'rgba(10,8,28,0.55)';
  for (let i = 0; i < 14; i++) {
    const bx = i * 96 - 20;
    const bw = 60 + ((i * 53) % 70);
    const bh = 60 + ((i * 91) % 130);
    const top = 466 - bh;
    ctx.fillRect(bx, top, bw, bh + 130);
    ctx.fillStyle = 'rgba(255,209,102,0.5)';
    for (let w = 0; w < 3; w++) {
      for (let h = 0; h < 4; h++) {
        if ((i + w + h) % 3 === 0) ctx.fillRect(bx + 10 + w * 18, 466 - bh + 14 + h * 22, 8, 10);
      }
    }
    ctx.fillStyle = 'rgba(10,8,28,0.55)';
  }
}

const STALL_SIGNS = ['SATAY', 'NOODLES', 'KITES', 'BATIK', 'TEA'];

function drawStalls(ctx, arena) {
  for (let i = 0; i < 5; i++) {
    const sx = 60 + i * 250;
    ctx.fillStyle = 'rgba(20,12,30,0.85)';
    ctx.fillRect(sx, 330, 190, 130);
    ctx.fillStyle = arena.stallColors[i % arena.stallColors.length];
    ctx.beginPath();
    ctx.moveTo(sx - 8, 336);
    ctx.lineTo(sx + 198, 336);
    ctx.lineTo(sx + 182, 306);
    ctx.lineTo(sx + 8, 306);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    for (let s = 0; s < 5; s++) ctx.fillRect(sx + 8 + s * 38, 306, 14, 30);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 15px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(STALL_SIGNS[i], sx + 95, 392);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillRect(sx + 20, 408, 150, 6);
  }
}

function drawArena(ctx, world) {
  const a = world.arena;
  const t = world.time;
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, a.sky[0]);
  sky.addColorStop(0.55, a.sky[1]);
  sky.addColorStop(1, a.sky[2]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y + 2);
  // Moon + stars. v4: the moon moved out of the HUD panel (it sat on
  // Bara's name text) to the open sky at (290, 200), clear of the banner
  // pill, the fighters, and the "3 HITS" text.
  ctx.fillStyle = '#fff8dc';
  ctx.beginPath();
  ctx.arc(290, 200, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = a.sky[0];
  ctx.beginPath();
  ctx.arc(281, 195, 19, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = `rgba(255,255,255,${0.3 + ((i * 7) % 10) / 18})`;
    ctx.fillRect((i * 173) % VIEW_W, (i * 97) % 220, 2, 2);
  }
  drawSkyline(ctx, t);
  drawStalls(ctx, a);
  // Lantern strings, three sagging rows.
  for (let s = 0; s < 3; s++) {
    const y0 = 150 + s * 46;
    ctx.strokeStyle = 'rgba(0,0,0,0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, y0);
    ctx.quadraticCurveTo(640, y0 + 26, VIEW_W, y0);
    ctx.stroke();
    for (let i = 0; i < 9; i++) {
      const lx = 70 + i * 140 + s * 30;
      const ly = y0 + 14 + Math.sin((lx / VIEW_W) * Math.PI) * 12;
      drawLantern(ctx, lx, ly, 13 + (i % 3) * 2, a.lantern, a.lantern, t);
    }
  }
  // Rising embers.
  for (const e of world.embers) {
    ctx.globalAlpha = e.a;
    ctx.fillStyle = '#ffb703';
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Ground band + plank dashes.
  ctx.fillStyle = a.ground;
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = a.groundLine;
  ctx.fillRect(0, GROUND_Y, VIEW_W, 3);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let i = 0; i < 24; i++) {
    ctx.fillRect((i * 97) % VIEW_W, GROUND_Y + 18 + (i % 4) * 22, 40, 3);
  }
  drawCrowd(ctx, world);
}

function drawCrowd(ctx, world) {
  const t = world.time;
  for (const c of world.crowd) {
    const jump = crowdJumpHeight(c, world);
    const feetY = GROUND_Y - 8 - jump;
    ctx.save();
    ctx.translate(c.x, feetY);
    ctx.fillStyle = `hsl(${c.hue}, 60%, ${38 + c.excite * 20}%)`;
    rr(ctx, -14, -34, 28, 36, 8);
    ctx.fill();
    ctx.fillStyle = '#e8b98a';
    ctx.beginPath();
    ctx.arc(0, -42, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `hsl(${c.hue}, 70%, 25%)`;
    ctx.beginPath();
    ctx.arc(0, -45, 11, Math.PI, 0);
    ctx.fill();
    if (crowdArmsUp(c, world)) {
      const wave = Math.sin(t * 10 + c.arm) * 8;
      ctx.strokeStyle = '#e8b98a';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-12, -28);
      ctx.lineTo(-22, -58 + wave);
      ctx.moveTo(12, -28);
      ctx.lineTo(22, -58 - wave);
      ctx.stroke();
    }
    ctx.restore();
  }
  if (world.crowdPop > 0.3) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, world.crowdPop);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('OOH!!', 220, 500);
    ctx.fillText('WOW!!', 1060, 480);
    ctx.restore();
  }
}

// ---------- fighters ----------

function drawFighter(ctx, world, p, other) {
  const def = p.def;
  const h = def.height;
  const t = world.time;
  const dir = p.facing;
  const torsoW = 46 * def.weight * S;
  const headR = 17 * S;
  const hipY = -h * 0.52;
  const shoulderY = -h * 0.82;
  const headY = -h * 0.94;
  const crouch = (p.state === 'block' || p.state === 'blockstun') ? 14 * S : 0;
  const lean = p.state === 'hit' ? -dir * 0.18 : p.state === 'attack' ? dir * 0.08 : 0;

  ctx.save();
  ctx.translate(p.x, p.y);
  if (p.state === 'win') ctx.translate(0, -Math.abs(Math.sin(t * 6)) * 8);
  ctx.rotate(lean);

  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 44 * def.weight * S, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // K.O. pose: flat on the ground, dizzy stars orbiting the head.
  if (p.state === 'ko') {
    ctx.rotate(dir * 0.12);
    ctx.translate(0, -14 * S);
    ctx.fillStyle = def.color;
    rr(ctx, -h * 0.42, -26 * S, h * 0.84, 26 * S, 12 * S);
    ctx.fill();
    ctx.fillStyle = def.skin;
    ctx.beginPath();
    ctx.arc(dir * h * 0.46, -12 * S, 15 * S, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.dark;
    ctx.beginPath();
    ctx.arc(dir * h * 0.46, -16 * S, 15 * S, Math.PI, 0);
    ctx.fill();
    // v4: the loser reads as a defeated fighter, not a flat log — bent legs
    // kicking up from the tail end, one arm flopped across the body, an
    // accent sash stripe, and X eyes on the face.
    ctx.strokeStyle = def.dark;
    ctx.lineWidth = 11 * S;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-dir * h * 0.40, -10 * S);
    ctx.lineTo(-dir * h * 0.52, -36 * S);
    ctx.lineTo(-dir * h * 0.60, -8 * S);
    ctx.moveTo(-dir * h * 0.40, -8 * S);
    ctx.lineTo(-dir * h * 0.62, -4 * S);
    ctx.stroke();
    ctx.strokeStyle = def.skin;
    ctx.lineWidth = 9 * S;
    ctx.beginPath();
    ctx.moveTo(0, -14 * S);
    ctx.lineTo(dir * 34 * S, -4 * S);
    ctx.stroke();
    ctx.fillStyle = def.accent;
    ctx.fillRect(-h * 0.08, -26 * S, 12 * S, 26 * S);
    ctx.strokeStyle = '#1a1a1a';
    ctx.lineWidth = 2.5 * S;
    for (const ex of [-6 * S, 6 * S]) {
      const ecx = dir * h * 0.46 + ex;
      const ecy = -14 * S;
      ctx.beginPath();
      ctx.moveTo(ecx - 3.5 * S, ecy - 3.5 * S);
      ctx.lineTo(ecx + 3.5 * S, ecy + 3.5 * S);
      ctx.moveTo(ecx + 3.5 * S, ecy - 3.5 * S);
      ctx.lineTo(ecx - 3.5 * S, ecy + 3.5 * S);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffd166';
    for (let i = 0; i < 3; i++) {
      const a = t * 2 + i * 2.1;
      ctx.beginPath();
      ctx.arc(dir * h * 0.46 + Math.cos(a) * 26 * S, -34 * S + Math.sin(a) * 8, 3 * S, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  const legSwing = p.state === 'walk' ? Math.sin(p.walkPhase) * 10 * S
    : p.state === 'jump' ? 14 * S : 0;
  const walkSwing = p.state === 'walk' ? Math.sin(p.walkPhase) * 10 * S : 0;

  // Legs.
  ctx.strokeStyle = def.dark;
  ctx.lineWidth = 13 * S;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, hipY);
  ctx.lineTo(-10 * S + legSwing, 0);
  ctx.moveTo(0, hipY);
  ctx.lineTo(12 * S - legSwing, 0);
  ctx.stroke();

  // Kick extension + reach arc.
  if (p.state === 'attack' && p.attack === 'kick') {
    const mv = def.moves.kick;
    const ext = clamp((p.stateT * 60 - mv.startup + 2) / 4, 0, 1);
    ctx.strokeStyle = def.dark;
    ctx.lineWidth = 13 * S;
    ctx.beginPath();
    ctx.moveTo(0, hipY);
    ctx.lineTo(dir * mv.range * 0.8 * ext, -h * 0.42);
    ctx.stroke();
    ctx.fillStyle = def.accent;
    ctx.beginPath();
    ctx.arc(dir * mv.range * 0.8 * ext, -h * 0.42, 8 * S, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,209,102,0.55)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(0, hipY, mv.range * 0.8, dir === 1 ? -0.5 : Math.PI - 0.5, dir === 1 ? 0.5 : Math.PI + 0.5);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Torso + sash.
  ctx.fillStyle = p.flash > 0 ? '#ffffff' : def.color;
  rr(ctx, -torsoW / 2, shoulderY - 8 * S, torsoW, hipY - shoulderY + 16 * S, 12 * S);
  ctx.fill();
  ctx.fillStyle = def.accent;
  ctx.fillRect(-torsoW / 2, hipY - 4 * S, torsoW, 9 * S);

  // Head.
  ctx.fillStyle = p.flash > 0 ? '#ffffff' : def.skin;
  ctx.beginPath();
  ctx.arc(0, headY, headR, 0, Math.PI * 2);
  ctx.fill();

  // Hair per fighter.
  ctx.fillStyle = def.hair;
  if (def.id === 'mei') {
    ctx.beginPath();
    ctx.arc(0, headY - 4 * S, headR, Math.PI, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-16 * S, headY - 2 * S, 6 * S, 0, Math.PI * 2);
    ctx.arc(16 * S, headY - 2 * S, 6 * S, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff4d6d';
    ctx.fillRect(-4 * S, headY - 24 * S, 8 * S, 8 * S);
  } else if (def.id === 'bara') {
    ctx.beginPath();
    ctx.arc(0, headY - 6 * S, headR * 0.94, Math.PI * 0.95, Math.PI * 2.05);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-17 * S, headY - 8 * S, 34 * S, 5 * S);
  } else if (def.id === 'kiki') {
    ctx.beginPath();
    ctx.arc(0, headY - 5 * S, headR, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = def.hair;
    ctx.lineWidth = 5 * S;
    ctx.beginPath();
    ctx.moveTo(-14 * S, headY - 10 * S);
    ctx.quadraticCurveTo(-34 * S, headY - 30 * S, -26 * S, headY - 52 * S);
    ctx.stroke();
    ctx.fillStyle = '#b8f135';
    ctx.beginPath();
    ctx.moveTo(-26 * S, headY - 52 * S);
    ctx.lineTo(-18 * S, headY - 44 * S);
    ctx.lineTo(-30 * S, headY - 40 * S);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(0, headY - 4 * S, headR, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = def.accent;
    ctx.beginPath();
    ctx.arc(0, headY - 20 * S, 5 * S, 0, Math.PI * 2);
    ctx.fill();
  }

  // Eye.
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(dir * 6 * S, headY - 2 * S, 2.4 * S, 0, Math.PI * 2);
  ctx.fill();

  // Arms.
  const armY = shoulderY + 6 * S;
  const swing = p.state === 'walk' ? walkSwing * 0.6 : Math.sin(t * 3 + p.side * 2) * 3 * S;
  ctx.strokeStyle = def.skin;
  ctx.lineWidth = 10 * S;
  ctx.lineCap = 'round';
  if (p.state === 'win') {
    // Victory pose: front arm punched straight up, rear arm on the hip.
    ctx.beginPath();
    ctx.moveTo(0, armY);
    ctx.lineTo(dir * 10 * S, headY - 34 * S);
    ctx.moveTo(0, armY);
    ctx.lineTo(-dir * 16 * S, armY + 22 * S);
    ctx.stroke();
    ctx.fillStyle = def.accent;
    ctx.beginPath();
    ctx.arc(dir * 10 * S, headY - 34 * S, 9 * S, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.state === 'attack' && p.attack === 'punch') {
    const mv = def.moves.punch;
    const ext = clamp((p.stateT * 60 - mv.startup + 2) / 3, 0, 1);
    ctx.beginPath();
    ctx.moveTo(0, armY);
    ctx.lineTo(dir * mv.range * 0.85 * ext, armY - 4 * S);
    ctx.moveTo(0, armY);
    ctx.lineTo(-dir * 8 * S, armY + 26 * S);
    ctx.stroke();
    ctx.fillStyle = def.accent;
    ctx.beginPath();
    ctx.arc(dir * mv.range * 0.85 * ext, armY - 4 * S, 8 * S, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,209,102,0.55)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(0, armY, mv.range * 0.85, dir === 1 ? -0.4 : Math.PI - 0.4, dir === 1 ? 0.4 : Math.PI + 0.4);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (p.state === 'block' || p.state === 'blockstun') {
    ctx.beginPath();
    ctx.moveTo(0, armY);
    ctx.lineTo(dir * 22 * S, armY - 26 * S);
    ctx.moveTo(0, armY);
    ctx.lineTo(dir * 20 * S, armY - 12 * S);
    ctx.stroke();
    // v4: bigger, brighter guard arc (34·S, #bfe6ff) so the block reads at
    // contact-sheet scale, plus a white impact dot where the attack lands.
    ctx.strokeStyle = '#bfe6ff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(dir * 26 * S, armY - 12 * S, 34 * S, -1.2, 1.2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(dir * 55, armY - 4 * S, 5 * S, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.state === 'attack' && p.attack === 'special') {
    // v4: special throw — both arms thrust forward. (The fan itself is the
    // projectile in flight; the rear-hand prop stays where it is.)
    ctx.beginPath();
    ctx.moveTo(0, armY);
    ctx.lineTo(dir * 30 * S, armY - 6 * S);
    ctx.moveTo(0, armY);
    ctx.lineTo(dir * 26 * S, armY + 14 * S);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(0, armY);
    ctx.lineTo(dir * 14 * S, armY + 24 * S + swing);
    ctx.moveTo(0, armY);
    ctx.lineTo(-dir * 10 * S, armY + 24 * S - swing);
    ctx.stroke();
  }

  // Props.
  if (def.id === 'mei') {
    ctx.save();
    ctx.translate(-dir * 12 * S, armY + 24 * S);
    ctx.rotate(dir * -0.5 + Math.sin(t * 2) * 0.1);
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 22 * S, -0.9, 0.9);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (def.id === 'bara') {
    ctx.strokeStyle = '#d9a05b';
    ctx.lineWidth = 5 * S;
    ctx.beginPath();
    ctx.moveTo(-dir * 8 * S, shoulderY - 6 * S);
    ctx.lineTo(dir * 26 * S, shoulderY - 34 * S);
    ctx.stroke();
    ctx.fillStyle = '#ff8c42';
    ctx.beginPath();
    ctx.arc(dir * 28 * S, shoulderY - 36 * S, 5 * S, 0, Math.PI * 2);
    ctx.fill();
  } else if (def.id === 'sari') {
    ctx.strokeStyle = def.accent;
    ctx.lineWidth = 3 * S;
    ctx.beginPath();
    ctx.moveTo(-dir * 10 * S, armY + 24 * S);
    ctx.quadraticCurveTo(-dir * 40 * S, armY + 40 * S + Math.sin(t * 4) * 6, -dir * 62 * S, armY + 18 * S);
    ctx.stroke();
  }

  // Special aura + meter-full glow.
  if (p.state === 'attack' && p.attack === 'special') {
    ctx.save();
    ctx.globalAlpha = 0.5 + Math.sin(t * 18) * 0.2;
    ctx.strokeStyle = def.accent;
    ctx.lineWidth = 4 * S;
    ctx.beginPath();
    ctx.arc(0, -h * 0.5, 62 * S, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  if (p.meter >= 50 && p.state !== 'ko') {
    ctx.save();
    ctx.globalAlpha = 0.35 + Math.sin(t * 6) * 0.12;
    ctx.strokeStyle = def.accent;
    ctx.lineWidth = 3 * S;
    ctx.beginPath();
    ctx.arc(0, -h * 0.5, 54 * S, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

// ---------- projectiles / particles / floats ----------

function drawProjectiles(ctx, world) {
  for (const pr of world.projectiles) {
    ctx.save();
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = pr.color;
    ctx.beginPath();
    ctx.arc(pr.x, pr.y, pr.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pr.accent;
    ctx.beginPath();
    ctx.arc(pr.x, pr.y, pr.radius * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(pr.x, pr.y, pr.radius * 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = pr.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(pr.x, pr.y, pr.radius + 6 + Math.sin(world.time * 20) * 3, 0, Math.PI * 2);
    ctx.stroke();
    // v4: spiked fan/shuriken rim — 8 triangular spikes in accent color at
    // radius·1.5, so the projectile reads as a thrown weapon, not a disc.
    ctx.fillStyle = pr.accent;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + world.time * 6;
      const sx = pr.x + Math.cos(a) * pr.radius * 1.5;
      const sy = pr.y + Math.sin(a) * pr.radius * 1.5;
      ctx.beginPath();
      ctx.moveTo(sx + Math.cos(a) * 10, sy + Math.sin(a) * 10);
      ctx.lineTo(sx + Math.cos(a + 0.35) * 4, sy + Math.sin(a + 0.35) * 4);
      ctx.lineTo(sx + Math.cos(a - 0.35) * 4, sy + Math.sin(a - 0.35) * 4);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawParticles(ctx, world) {
  for (const pt of world.particles) {
    const a = clamp(pt.life / pt.max, 0, 1);
    if (pt.kind === 'star') {
      drawImpactStar(ctx, pt.x, pt.y, pt.size * (0.6 + a * 0.4), a);
      continue;
    }
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size * a + 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const f of world.floats) {
    const a = clamp(f.life / f.max, 0, 1);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = `bold ${f.big ? 36 : 22}px monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(0,0,0,0.8)';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
    ctx.restore();
  }
}

// ---------- HUD ----------

function healthBar(ctx, x, y, w, hp, color, flip) {
  rr(ctx, x - 3, y - 3, w + 6, 26, 6);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fill();
  rr(ctx, x, y, w, 20, 4);
  ctx.fillStyle = '#5c0a1a';
  ctx.fill();
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, color);
  grad.addColorStop(1, '#ffd166');
  ctx.fillStyle = grad;
  const fw = (w * hp) / 100;
  if (flip) {
    rr(ctx, x + w - fw, y, fw, 20, 4);
  } else {
    rr(ctx, x, y, fw, 20, 4);
  }
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  rr(ctx, x, y, w, 20, 4);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 1; i < 10; i++) ctx.fillRect(x + (w / 10) * i, y + 2, 1, 16);
}

function drawHUD(ctx, world) {
  const [a, b] = world.fighters;
  ctx.save();
  // Top panel.
  rr(ctx, 16, 12, 1248, 108, 10);
  ctx.fillStyle = 'rgba(8,6,24,0.72)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.4)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Health bars + names + round pips.
  healthBar(ctx, 30, 24, 470, a.hp, a.def.color, false);
  healthBar(ctx, 780, 24, 470, b.hp, b.def.color, true);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${a.def.name} · ${a.def.title.toUpperCase()}`, 30, 68);
  ctx.textAlign = 'right';
  ctx.fillText(`${b.def.name} · ${b.def.title.toUpperCase()}`, 1250, 68);
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = i < a.rounds ? '#ffd166' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(44 + i * 26, 88, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < b.rounds ? '#ffd166' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(1236 - i * 26, 88, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('ROUNDS WON', 30, 108);
  ctx.textAlign = 'right';
  ctx.fillText('ROUNDS WON', 1250, 108);
  // Timer.
  rr(ctx, 588, 18, 104, 62, 8);
  ctx.fillStyle = '#0b0618';
  ctx.fill();
  ctx.strokeStyle = world.timer <= 10 ? '#ff4d6d' : '#ffd166';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = world.timer <= 10 && Math.sin(world.time * 10) > 0 ? '#ff4d6d' : '#ffffff';
  ctx.font = 'bold 40px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.ceil(world.timer)), 640, 64);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 11px monospace';
  ctx.fillText(`ROUND ${world.round}`, 640, 96);
  // Super meters.
  const meterBar = (x, p, flip) => {
    rr(ctx, x - 2, 126, 474, 12, 5);
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fill();
    rr(ctx, x, 128, 470, 8, 4);
    ctx.fillStyle = '#2a1a4a';
    ctx.fill();
    const grad = ctx.createLinearGradient(x, 0, x + 470, 0);
    grad.addColorStop(0, p.def.accent);
    grad.addColorStop(1, '#ffffff');
    ctx.fillStyle = grad;
    const fw = (470 * p.meter) / 100;
    if (flip) rr(ctx, x + 470 - fw, 128, fw, 8, 4); else rr(ctx, x, 128, fw, 8, 4);
    ctx.fill();
    ctx.font = 'bold 12px monospace';
    ctx.textBaseline = 'middle';
    if (p.meter >= 50) {
      ctx.fillStyle = '#ffd166';
      ctx.textAlign = flip ? 'right' : 'left';
      ctx.fillText(`SUPER READY · ${p.def.moves.special.name.toUpperCase()} (H / /)`, flip ? 1250 : 30, 152);
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.textAlign = flip ? 'right' : 'left';
      ctx.fillText(`SUPER ${Math.floor(p.meter)}/50`, flip ? 1250 : 30, 152);
    }
  };
  meterBar(30, a, false);
  meterBar(780, b, true);
  // Combo counters.
  ctx.font = 'bold 34px monospace';
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#000000';
  if (a.combo >= 2) {
    ctx.textAlign = 'left';
    ctx.strokeText(`${a.combo} HITS`, 30, 210);
    ctx.fillStyle = '#ff4d6d';
    ctx.fillText(`${a.combo} HITS`, 30, 210);
  }
  if (b.combo >= 2) {
    ctx.textAlign = 'right';
    ctx.strokeText(`${b.combo} HITS`, 1250, 210);
    ctx.fillStyle = '#ff4d6d';
    ctx.fillText(`${b.combo} HITS`, 1250, 210);
  }
  // Stage strip — short on purpose: the super-meter labels sit at y 152 on
  // both sides, so a long strip would collide with them (v2 defect).
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`${world.arena.name} · BEST OF 3 · ${world.mode === 'CPU' ? 'VS CPU' : '2 PLAYERS'}`, 640, 158);
  // Crowd hype.
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('CROWD HYPE', 1152, 252);
  rr(ctx, 1152, 258, 100, 10, 5);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fill();
  ctx.fillStyle = world.crowdHype > 0.8 ? '#ff4d6d' : '#ffd166';
  rr(ctx, 1152, 258, 100 * world.crowdHype, 10, 5);
  ctx.fill();
  // Move panels. v4: taller (84px) with 13px text so the moves stay
  // legible when the contact sheet shrinks the shot.
  const movePanel = (x, p, flip) => {
    rr(ctx, x, 580, 300, 84, 8);
    ctx.fillStyle = 'rgba(8,6,24,0.6)';
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = flip ? 'right' : 'left';
    const tx = flip ? x + 274 : x + 10;
    ctx.fillText(`${p.def.name} MOVES · REACH`, tx, 600);
    ctx.fillStyle = '#ffffff';
    ctx.font = '13px monospace';
    const lines = [
      `${p.def.moves.punch.name} ${p.def.moves.punch.range}px`,
      `${p.def.moves.kick.name} ${p.def.moves.kick.range}px`,
      `${p.def.moves.special.name} ${p.def.moves.special.range}px`,
    ];
    lines.forEach((line, i) => ctx.fillText(line, tx, 620 + i * 17));
  };
  movePanel(16, a, false);
  movePanel(964, b, true);
  // Bottom control strip.
  rr(ctx, 16, 668, 1248, 38, 8);
  ctx.fillStyle = 'rgba(8,6,24,0.66)';
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('P1  A/D move · W jump · S block · F punch · G kick · H special', 28, 692);
  ctx.textAlign = 'right';
  ctx.fillText('P2  ←/→ move · ↑ jump · ↓ block · , punch · . kick · / special', 1252, 692);
  ctx.restore();
}

// ---------- banner (dedicated sky pill — never over the scene) ----------

function drawBanner(ctx, world) {
  if (!world.banner || world.bannerT > 2.2) return;
  const title = world.banner;
  const sub = world.bannerSub || '';
  const fs = Math.min(64, Math.floor(1120 / (title.length * 0.72)));
  ctx.save();
  ctx.font = `bold ${fs}px monospace`;
  const titleW = ctx.measureText(title).width;
  ctx.font = 'bold 17px monospace';
  const subW = sub ? ctx.measureText(sub).width : 0;
  const pillW = Math.max(titleW, subW) + 72;
  const pillH = sub ? 88 : 72;
  const cx = VIEW_W / 2;
  const cy = 215;
  const alpha = Math.min(1, world.bannerT * 4) * (world.bannerT > 1.8 ? (2.2 - world.bannerT) / 0.4 : 1);
  ctx.globalAlpha = clamp(alpha, 0, 1);
  rr(ctx, cx - pillW / 2, cy - pillH / 2, pillW, pillH, 14);
  ctx.fillStyle = 'rgba(8,6,24,0.86)';
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.font = `bold ${fs}px monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const grad = ctx.createLinearGradient(0, cy - 30, 0, cy + 10);
  grad.addColorStop(0, '#fff3b0');
  grad.addColorStop(0.55, '#ffd166');
  grad.addColorStop(1, '#ff4d6d');
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(0,0,0,0.85)';
  ctx.strokeText(title, cx, sub ? cy - 14 : cy);
  ctx.fillStyle = grad;
  ctx.fillText(title, cx, sub ? cy - 14 : cy);
  if (sub) {
    ctx.font = 'bold 17px monospace';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(0,0,0,0.85)';
    ctx.strokeText(sub, cx, cy + 26);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(sub, cx, cy + 26);
  }
  ctx.restore();
}

// ---------- taunt line ----------

function drawTaunt(ctx, world) {
  if (!world.taunt) return;
  const a = tauntAlpha(world);
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.font = 'bold 19px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(0,0,0,0.85)';
  ctx.strokeText(`“${world.taunt.text}”`, 640, 268);
  ctx.fillStyle = '#ffd166';
  ctx.fillText(`“${world.taunt.text}”`, 640, 268);
  ctx.restore();
}

// ---------- title / select / match end ----------

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(8,6,24,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 84px monospace';
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(0,0,0,0.85)';
  ctx.strokeText('LANTERN CLASH', 640, 260);
  const grad = ctx.createLinearGradient(0, 210, 0, 300);
  grad.addColorStop(0, '#fff3b0');
  grad.addColorStop(0.55, '#ffd166');
  grad.addColorStop(1, '#ff4d6d');
  ctx.fillStyle = grad;
  ctx.fillText('LANTERN CLASH', 640, 260);
  ctx.font = 'bold 24px monospace';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('NEON NIGHT-MARKET BRAWL', 640, 320);
  ctx.font = '16px monospace';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('4 fighters · 3 arenas · 12 moves · best of 3 rounds', 640, 360);
  ctx.font = 'bold 22px monospace';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('PRESS ENTER TO FIGHT', 640, 440);
  ctx.restore();
}

function fighterCard(ctx, x, y, w, h, fighter, tag, selected) {
  ctx.save();
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = selected ? 'rgba(255,209,102,0.22)' : 'rgba(8,6,24,0.7)';
  ctx.fill();
  ctx.strokeStyle = selected ? '#ffd166' : 'rgba(255,255,255,0.3)';
  ctx.lineWidth = selected ? 3 : 1.5;
  ctx.stroke();
  // Portrait disc, bigger in v3 so the fighter reads at a glance.
  ctx.fillStyle = fighter.color;
  ctx.beginPath();
  ctx.arc(x + 40, y + 40, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = fighter.skin;
  ctx.beginPath();
  ctx.arc(x + 40, y + 36, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = fighter.hair;
  ctx.beginPath();
  ctx.arc(x + 40, y + 31, 12, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(fighter.name, x + 82, y + 32);
  ctx.fillStyle = fighter.accent;
  ctx.font = 'bold 14px monospace';
  ctx.fillText(fighter.title.toUpperCase(), x + 82, y + 56);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '12px monospace';
  ctx.fillText(fighter.tagline, x + 14, y + 84);
  ctx.fillStyle = '#ffd166';
  ctx.font = '11px monospace';
  ctx.fillText(`PUNCH ${fighter.moves.punch.name} ${fighter.moves.punch.range}px`, x + 14, y + 104);
  ctx.fillText(`KICK ${fighter.moves.kick.name} ${fighter.moves.kick.range}px`, x + 14, y + 120);
  ctx.fillText(`SPECIAL ${fighter.moves.special.name} ${fighter.moves.special.range}px`, x + 14, y + 136);
  if (tag) {
    rr(ctx, x + w - 96, y + 8, 88, 24, 6);
    ctx.fillStyle = 'rgba(8,6,24,0.85)';
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(tag, x + w - 52, y + 21);
  }
  ctx.restore();
}

function drawSelect(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,6,24,0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 54px monospace';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(0,0,0,0.85)';
  ctx.strokeText('CHOOSE YOUR FIGHTER', 640, 92);
  ctx.fillStyle = '#ffd166';
  ctx.fillText('CHOOSE YOUR FIGHTER', 640, 92);
  ctx.font = '15px monospace';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('P1 picks with A/D + F to lock in · P2 picks with ←/→ + , to lock in · CLICK a card to pick for P1', 640, 122);
  // Fighter cards — bigger portraits, selected fighter pops with gold.
  const cw = 292, ch = 150, gap = 16;
  const x0 = (VIEW_W - (cw * 4 + gap * 3)) / 2;
  FIGHTERS.forEach((f, i) => {
    const tag = world.sel[0] === i && world.sel[1] === i ? 'P1 + P2'
      : world.sel[0] === i ? 'P1' : world.sel[1] === i ? 'P2' : '';
    const selected = world.sel[0] === i || world.sel[1] === i;
    fighterCard(ctx, x0 + i * (cw + gap), 140, cw, ch, f, tag, selected);
  });
  // Arena row.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('ARENA — click or press 1 / 2 / 3', 640, 318);
  const aw = 300, ah = 96;
  const ax0 = (VIEW_W - (aw * 3 + gap * 2)) / 2;
  ARENAS.forEach((ar, i) => {
    const x = ax0 + i * (aw + gap);
    rr(ctx, x, 334, aw, ah, 8);
    ctx.fillStyle = 'rgba(8,6,24,0.7)';
    ctx.fill();
    ctx.strokeStyle = world.arenaSel === i ? '#ffd166' : 'rgba(255,255,255,0.3)';
    ctx.lineWidth = world.arenaSel === i ? 3 : 1.5;
    ctx.stroke();
    const sw = ctx.createLinearGradient(x, 342, x, 382);
    sw.addColorStop(0, ar.sky[0]);
    sw.addColorStop(1, ar.sky[2]);
    ctx.fillStyle = sw;
    rr(ctx, x + 8, 342, aw - 16, 40, 6);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 17px monospace';
    ctx.fillText(ar.name, x + aw / 2, 400);
    ctx.fillStyle = '#ffd166';
    ctx.font = '11px monospace';
    ctx.fillText(ar.sub, x + aw / 2, 420);
  });
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 18px monospace';
  ctx.fillText(`MODE: ${world.mode === 'CPU' ? 'VS CPU' : '2 PLAYERS'}  ·  press TAB to switch  ·  ENTER to FIGHT!`, 640, 462);
  rr(ctx, 420, 482, 440, 56, 10);
  ctx.fillStyle = 'rgba(255,209,102,0.16)';
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px monospace';
  ctx.fillText('▶  FIGHT!', 640, 512);
  // Help strip.
  rr(ctx, 16, 624, 1248, 80, 8);
  ctx.fillStyle = 'rgba(8,6,24,0.66)';
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('HOW A ROUND IS WON —', 30, 652);
  ctx.fillStyle = '#ffffff';
  ctx.font = '11px monospace';
  MOVE_HELP.forEach((line, i) => ctx.fillText(line, 30 + i * 250, 676));
  ctx.fillText('P1  A/D move · W jump · S block · F punch · G kick · H special', 30, 696);
  ctx.textAlign = 'right';
  ctx.fillText('P2  ←/→ move · ↑ jump · ↓ block · , punch · . kick · / special', 1250, 696);
  ctx.restore();
}

function drawMatchEnd(ctx, world) {
  const winner = world.fighters[0].rounds > world.fighters[1].rounds
    ? world.fighters[0] : world.fighters[1];
  const loser = winner === world.fighters[0] ? world.fighters[1] : world.fighters[0];
  ctx.save();
  ctx.fillStyle = 'rgba(8,6,24,0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 72px monospace';
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(0,0,0,0.85)';
  ctx.strokeText(`${winner.def.name} WINS!`, 640, 220);
  const grad = ctx.createLinearGradient(0, 180, 0, 260);
  grad.addColorStop(0, '#fff3b0');
  grad.addColorStop(0.55, '#ffd166');
  grad.addColorStop(1, '#ff4d6d');
  ctx.fillStyle = grad;
  ctx.fillText(`${winner.def.name} WINS!`, 640, 220);
  ctx.font = 'bold 22px monospace';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(victoryLine(winner), 640, 280);
  ctx.font = 'bold 26px monospace';
  ctx.fillStyle = '#ffd166';
  ctx.fillText(`${winner.rounds} — ${loser.rounds}`, 640, 340);
  ctx.font = '16px monospace';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('PRESS ENTER FOR A REMATCH', 640, 400);
  ctx.restore();
}

// ---------- main entry ----------

export function render(ctx, world) {
  ctx.save();
  if (world.shake > 0) {
    const m = world.shakeMag * (world.shake / 0.22);
    ctx.translate((Math.random() - 0.5) * m * 2, (Math.random() - 0.5) * m * 2);
  }
  drawArena(ctx, world);
  if (world.phase === PHASE.TITLE) {
    drawTitle(ctx, world);
  } else if (world.phase === PHASE.SELECT) {
    drawSelect(ctx, world);
  } else {
    const [a, b] = world.fighters;
    const first = a.x <= b.x ? a : b;
    const second = first === a ? b : a;
    drawFighter(ctx, world, first, second);
    drawFighter(ctx, world, second, first);
    drawProjectiles(ctx, world);
    drawParticles(ctx, world);
    drawHUD(ctx, world);
    drawTaunt(ctx, world);
    drawBanner(ctx, world);
    if (world.phase === PHASE.MATCH_END) drawMatchEnd(ctx, world);
  }
  ctx.restore();
}
