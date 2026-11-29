// render.js — LANTERN CLASH v5 drawing
// Everything on the 1280x720 stage. v3 headline changes vs v2:
//   * fighters ~240px tall (1/3 of frame) with every body detail scaled by
//     FIGHTER_SCALE, so they dominate the lower two-thirds of the frame;
//   * banners live in a dedicated pill in the sky band — no title text ever
//     touches a stall sign, a fighter, or the crowd;
//   * a real impact star + bigger sparks on heavy hits, bigger damage numbers;
//   * the winner strikes a victory pose and throws a taunt line;
//   * character-select cards are bigger, and the selected fighter pops.
// v5 headline changes vs v4 (Sidik: the v4 fighters were ugly stick figures):
//   * fighters redrawn from scratch — chunky outlined bodies, shaded torsos,
//     real faces (two eyes, brows, mouth by state), costumes (Mei's dancer
//     top + skirt, Bara's grill apron), hands, feet, and props that read;
//   * hit flash is a translucent wash + white outline, never a white body;
//   * the KO loser is a sprawled fighter, not a log;
//   * long special banners shrink to a slim pill; taunts and combo counters
//     sit on solid dark chips, never bare over the lanterns.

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
  // v5: every body part gets a dark outline so the fighters separate from
  // the busy stage. limb() draws a thick stroke with an outline (two
  // passes); disc() draws an outlined circle.
  const OUTLINE = '#1c0f0a';
  const limb = (x1, y1, x2, y2, w, color) => {
    ctx.lineCap = 'round';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = w + 4 * S;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  };
  const disc = (x, y, r, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.5 * S;
    ctx.stroke();
  };

  ctx.save();
  ctx.translate(p.x, p.y);
  if (p.state === 'win') ctx.translate(0, -Math.abs(Math.sin(t * 6)) * 8);
  ctx.rotate(lean);

  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 44 * def.weight * S, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // K.O. pose (v5): a sprawled defeated fighter, not a log. The body lies
  // along the ground at a slight angle: tapered torso with the costume still
  // readable, head to the front with X eyes and an open mouth, one arm flung
  // out, one across the belly, legs bent at the knees with shoes on.
  if (p.state === 'ko') {
    ctx.rotate(dir * 0.06);
    ctx.translate(0, -10 * S);
    const bodyL = h * 0.80;
    const bodyY = -16 * S;
    const bodyH = 34 * S;
    const headX = dir * (bodyL / 2 + 6 * S);
    // Legs first (behind the torso): one knee bent up, one flat.
    limb(-dir * bodyL / 2, bodyY + 6 * S, -dir * (bodyL / 2 + 52 * S), bodyY - 26 * S, 15 * S, def.dark);
    limb(-dir * (bodyL / 2 + 52 * S), bodyY - 26 * S, -dir * (bodyL / 2 + 78 * S), bodyY + 2 * S, 14 * S, def.dark);
    limb(-dir * bodyL / 2, bodyY + 10 * S, -dir * (bodyL / 2 + 84 * S), bodyY + 10 * S, 15 * S, def.dark);
    // Shoes.
    disc(-dir * (bodyL / 2 + 82 * S), bodyY - 2 * S, 9 * S, '#2b1a12');
    disc(-dir * (bodyL / 2 + 88 * S), bodyY + 10 * S, 9 * S, '#2b1a12');
    // Torso: outlined, costume colour, sash stripe across the belly.
    ctx.fillStyle = def.color;
    rr(ctx, -bodyL / 2, bodyY - bodyH / 2, bodyL, bodyH, 14 * S);
    ctx.fill();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3 * S;
    ctx.stroke();
    ctx.fillStyle = def.accent;
    ctx.fillRect(-6 * S, bodyY - bodyH / 2, 12 * S, bodyH);
    // One arm flung out above the head, one across the belly.
    limb(dir * bodyL / 2 - 6 * S, bodyY - 4 * S, dir * (bodyL / 2 + 44 * S), bodyY - 34 * S, 12 * S, def.skin);
    disc(dir * (bodyL / 2 + 48 * S), bodyY - 36 * S, 8 * S, def.skin);
    limb(-dir * bodyL * 0.1, bodyY + 2 * S, dir * bodyL * 0.28, bodyY + 12 * S, 12 * S, def.skin);
    // Head: skin disc with hair, X eyes, open mouth.
    disc(headX, bodyY - 2 * S, 17 * S, def.skin);
    ctx.fillStyle = def.hair;
    ctx.beginPath();
    ctx.arc(headX, bodyY - 6 * S, 17 * S, Math.PI, 0);
    ctx.fill();
    if (def.id === 'bara') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(headX - 17 * S, bodyY - 12 * S, 34 * S, 5 * S);
    }
    ctx.strokeStyle = '#1a1a1a';
    ctx.lineWidth = 2.5 * S;
    for (const ex of [-6 * S, 6 * S]) {
      const ecx = headX + ex;
      const ecy = bodyY - 4 * S;
      ctx.beginPath();
      ctx.moveTo(ecx - 3.5 * S, ecy - 3.5 * S);
      ctx.lineTo(ecx + 3.5 * S, ecy + 3.5 * S);
      ctx.moveTo(ecx + 3.5 * S, ecy - 3.5 * S);
      ctx.lineTo(ecx - 3.5 * S, ecy + 3.5 * S);
      ctx.stroke();
    }
    ctx.fillStyle = '#5c1a1a';
    ctx.beginPath();
    ctx.ellipse(headX + 2 * S, bodyY + 8 * S, 5 * S, 3.5 * S, 0, 0, Math.PI * 2);
    ctx.fill();
    // Dizzy stars orbiting the head.
    ctx.fillStyle = '#ffd166';
    for (let i = 0; i < 3; i++) {
      const a = t * 2 + i * 2.1;
      ctx.beginPath();
      ctx.arc(headX + Math.cos(a) * 28 * S, bodyY - 22 * S + Math.sin(a) * 8, 3 * S, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  const legSwing = p.state === 'walk' ? Math.sin(p.walkPhase) * 10 * S
    : p.state === 'jump' ? 14 * S : 0;
  const walkSwing = p.state === 'walk' ? Math.sin(p.walkPhase) * 10 * S : 0;

  // v5: thick outlined legs with shoes, so the fighters have weight.
  // Mei dances bare-legged under her skirt; everyone else wears dark pants.
  const legColor = def.id === 'mei' ? def.skin : def.dark;
  const shoeColor = def.id === 'mei' ? '#ffd166' : '#2b1a12';

  // Legs.
  limb(0, hipY, -10 * S + legSwing, -2 * S, 16 * S, legColor);
  limb(0, hipY, 12 * S - legSwing, -2 * S, 16 * S, legColor);
  disc(-10 * S + legSwing, -2 * S, 9 * S, shoeColor);
  disc(12 * S - legSwing, -2 * S, 9 * S, shoeColor);

  // Kick extension + reach arc.
  if (p.state === 'attack' && p.attack === 'kick') {
    const mv = def.moves.kick;
    const ext = clamp((p.stateT * 60 - mv.startup + 2) / 4, 0, 1);
    const kx = dir * mv.range * 0.8 * ext;
    const ky = -h * 0.42;
    limb(0, hipY, kx, ky, 16 * S, legColor);
    disc(kx, ky, 9 * S, shoeColor);
    ctx.strokeStyle = 'rgba(255,209,102,0.55)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(0, hipY, mv.range * 0.8, dir === 1 ? -0.5 : Math.PI - 0.5, dir === 1 ? 0.5 : Math.PI + 0.5);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Torso + sash (v5): dark outline so the body separates from the stage,
  // a shaded rear side, a highlight on the chest, and the costume on top —
  // Mei's dancer top with gold trim and skirt flare, Bara's grill apron.
  const torsoTop = shoulderY - 8 * S;
  const torsoH = hipY - shoulderY + 16 * S;
  ctx.fillStyle = def.color;
  rr(ctx, -torsoW / 2, torsoTop, torsoW, torsoH, 12 * S);
  ctx.fill();
  // Shade the rear half, highlight the chest.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  rr(ctx, -torsoW / 2, torsoTop, torsoW * 0.42, torsoH, 12 * S);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  rr(ctx, dir * torsoW * 0.08, torsoTop + 6 * S, torsoW * 0.28, torsoH * 0.5, 8 * S);
  ctx.fill();
  // Costume: Mei's gold-trimmed top + skirt flare; Bara's apron panel.
  if (def.id === 'mei') {
    ctx.fillStyle = def.accent;
    ctx.fillRect(-torsoW / 2, torsoTop + 4 * S, torsoW, 5 * S);
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.moveTo(-torsoW * 0.42, hipY + 2 * S);
    ctx.lineTo(torsoW * 0.42, hipY + 2 * S);
    ctx.lineTo(torsoW * 0.62, hipY + 26 * S);
    ctx.lineTo(-torsoW * 0.62, hipY + 26 * S);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.5 * S;
    ctx.stroke();
    ctx.fillStyle = def.accent;
    ctx.fillRect(-torsoW / 2, hipY - 4 * S, torsoW, 9 * S);
  } else if (def.id === 'bara') {
    ctx.fillStyle = '#ffe8c9';
    rr(ctx, -torsoW * 0.32, torsoTop + 10 * S, torsoW * 0.64, torsoH - 18 * S, 8 * S);
    ctx.fill();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.5 * S;
    ctx.stroke();
    ctx.fillStyle = def.dark;
    ctx.beginPath();
    ctx.arc(-torsoW * 0.16, torsoTop + 26 * S, 3 * S, 0, Math.PI * 2);
    ctx.arc(torsoW * 0.16, torsoTop + 26 * S, 3 * S, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.accent;
    ctx.fillRect(-torsoW / 2, hipY - 4 * S, torsoW, 9 * S);
  } else {
    ctx.fillStyle = def.accent;
    ctx.fillRect(-torsoW / 2, hipY - 4 * S, torsoW, 9 * S);
  }
  // Outline last so it stays crisp over the shading and costume.
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3 * S;
  rr(ctx, -torsoW / 2, torsoTop, torsoW, torsoH, 12 * S);
  ctx.stroke();

  // Neck + head (v5): outlined, with a real face — two eyes, brows, and a
  // mouth that changes with the state (grin on attack, gasp on hit).
  ctx.fillStyle = def.skin;
  ctx.fillRect(-6 * S, shoulderY - 2 * S, 12 * S, 12 * S);
  disc(0, headY, headR, def.skin);

  // Hair per fighter — fuller, with the silhouette readable.
  ctx.fillStyle = def.hair;
  if (def.id === 'mei') {
    ctx.beginPath();
    ctx.arc(0, headY - 5 * S, headR + 1 * S, Math.PI * 0.95, Math.PI * 2.05);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-17 * S, headY - 4 * S, 7 * S, 0, Math.PI * 2);
    ctx.arc(17 * S, headY - 4 * S, 7 * S, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff4d6d';
    ctx.fillRect(-4 * S, headY - 26 * S, 8 * S, 8 * S);
  } else if (def.id === 'bara') {
    ctx.beginPath();
    ctx.arc(0, headY - 6 * S, headR, Math.PI * 0.95, Math.PI * 2.05);
    ctx.fill();
    // White headband, tied at the back with two short tails hanging down
    // (v5 fix: the old sideways triangle read as a white spike).
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-headR, headY - 10 * S, headR * 2, 6 * S);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4 * S;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-dir * headR, headY - 8 * S);
    ctx.lineTo(-dir * (headR + 9 * S), headY + 6 * S);
    ctx.moveTo(-dir * (headR - 2 * S), headY - 8 * S);
    ctx.lineTo(-dir * (headR + 5 * S), headY + 9 * S);
    ctx.stroke();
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

  // Face: two eyes with pupils, brows, mouth by state.
  const eyeY = headY - 2 * S;
  const frontEyeX = dir * 7 * S;
  const backEyeX = dir * -5 * S;
  for (const [ex, r] of [[frontEyeX, 4 * S], [backEyeX, 3.2 * S]]) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex, eyeY, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(ex + dir * 1.2 * S, eyeY, r * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = def.hair;
  ctx.lineWidth = 2 * S;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(frontEyeX - 4 * S, eyeY - 7 * S);
  ctx.lineTo(frontEyeX + 4 * S, eyeY - 8 * S);
  ctx.moveTo(backEyeX - 3 * S, eyeY - 6 * S);
  ctx.lineTo(backEyeX + 3 * S, eyeY - 7 * S);
  ctx.stroke();
  // Mouth: gasp on hit, grit on attack, smile otherwise.
  ctx.strokeStyle = '#7a3b2e';
  ctx.lineWidth = 2.2 * S;
  ctx.beginPath();
  if (p.state === 'hit') {
    ctx.arc(dir * 4 * S, headY + 9 * S, 4 * S, 0, Math.PI * 2);
  } else if (p.state === 'attack') {
    ctx.moveTo(dir * 1 * S, headY + 9 * S);
    ctx.lineTo(dir * 9 * S, headY + 9 * S);
  } else {
    ctx.arc(dir * 4 * S, headY + 6 * S, 5 * S, 0.15 * Math.PI, 0.85 * Math.PI);
  }
  ctx.stroke();

  // Arms (v5): thick outlined limbs with hands. The front hand carries the
  // fist (accent disc) on a punch; on a special the projectile fighters
  // thrust both arms forward while Bara raises both arms overhead for the
  // slam windup.
  const armY = shoulderY + 6 * S;
  const swing = p.state === 'walk' ? walkSwing * 0.6 : Math.sin(t * 3 + p.side * 2) * 3 * S;
  if (p.state === 'win') {
    // Victory pose: front arm punched straight up, rear arm on the hip.
    limb(0, armY, dir * 10 * S, headY - 34 * S, 13 * S, def.skin);
    disc(dir * 10 * S, headY - 34 * S, 8 * S, def.skin);
    limb(0, armY, -dir * 16 * S, armY + 22 * S, 13 * S, def.skin);
    disc(-dir * 16 * S, armY + 22 * S, 7 * S, def.skin);
  } else if (p.state === 'attack' && p.attack === 'punch') {
    const mv = def.moves.punch;
    const ext = clamp((p.stateT * 60 - mv.startup + 2) / 3, 0, 1);
    const fx = dir * mv.range * 0.85 * ext;
    limb(0, armY, fx, armY - 4 * S, 13 * S, def.skin);
    disc(fx, armY - 4 * S, 9 * S, def.accent);
    limb(0, armY, -dir * 8 * S, armY + 26 * S, 13 * S, def.skin);
    disc(-dir * 8 * S, armY + 26 * S, 7 * S, def.skin);
    ctx.strokeStyle = 'rgba(255,209,102,0.55)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(0, armY, mv.range * 0.85, dir === 1 ? -0.4 : Math.PI - 0.4, dir === 1 ? 0.4 : Math.PI + 0.4);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (p.state === 'block' || p.state === 'blockstun') {
    // Crossed forearms in front of the chest — the block reads as a guard.
    limb(0, armY, dir * 22 * S, armY - 26 * S, 13 * S, def.skin);
    limb(0, armY, dir * 20 * S, armY - 8 * S, 13 * S, def.skin);
    disc(dir * 22 * S, armY - 26 * S, 7 * S, def.skin);
    disc(dir * 20 * S, armY - 8 * S, 7 * S, def.skin);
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
    if (def.id === 'bara') {
      // Slam windup: both arms raised overhead.
      limb(0, armY, dir * 18 * S, headY - 40 * S, 13 * S, def.skin);
      disc(dir * 18 * S, headY - 40 * S, 8 * S, def.skin);
      limb(0, armY, -dir * 6 * S, headY - 42 * S, 13 * S, def.skin);
      disc(-dir * 6 * S, headY - 42 * S, 8 * S, def.skin);
    } else {
      // Projectile throw: both arms thrust forward, long and open.
      limb(0, armY, dir * 44 * S, armY - 10 * S, 13 * S, def.skin);
      disc(dir * 44 * S, armY - 10 * S, 8 * S, def.skin);
      limb(0, armY, dir * 40 * S, armY + 14 * S, 13 * S, def.skin);
      disc(dir * 40 * S, armY + 14 * S, 7 * S, def.skin);
    }
  } else {
    limb(0, armY, dir * 14 * S, armY + 24 * S + swing, 13 * S, def.skin);
    disc(dir * 14 * S, armY + 24 * S + swing, 7 * S, def.skin);
    limb(0, armY, -dir * 10 * S, armY + 24 * S - swing, 13 * S, def.skin);
    disc(-dir * 10 * S, armY + 24 * S - swing, 7 * S, def.skin);
  }

  // Props (v5): the fan and the skewer are the fighters' signatures — big,
  // pleated, and held in the hand that matches the pose.
  if (def.id === 'mei' && !(p.state === 'attack' && p.attack === 'special')) {
    // Fan position follows the pose: raised fist on win, hip otherwise.
    // (On a special the fan is the projectile in flight — hand stays empty.)
    let fx, fy, fr;
    if (p.state === 'win') { fx = dir * 10 * S; fy = headY - 34 * S; fr = -0.6; }
    else { fx = -dir * 12 * S; fy = armY + 24 * S; fr = dir * -0.5 + Math.sin(t * 2) * 0.1; }
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(fr);
    // Pleated fan: gold semicircle with pink ribs.
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 26 * S, -1.0, 1.0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2 * S;
    ctx.stroke();
    ctx.strokeStyle = '#c9184a';
    ctx.lineWidth = 1.8 * S;
    for (const a of [-0.75, -0.375, 0, 0.375, 0.75]) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * 24 * S, Math.sin(a) * 24 * S);
      ctx.stroke();
    }
    ctx.fillStyle = '#c9184a';
    ctx.beginPath();
    ctx.arc(0, 0, 5 * S, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (def.id === 'bara') {
    // Skewer: long stick with three meat cubes, held across the body — or
    // raised overhead on win / special (the slam windup).
    let sx, sy, ex, ey;
    if (p.state === 'win' || (p.state === 'attack' && p.attack === 'special')) {
      sx = dir * 8 * S; sy = armY - 10 * S; ex = dir * 30 * S; ey = headY - 44 * S;
    } else {
      sx = -dir * 10 * S; sy = armY + 20 * S; ex = dir * 30 * S; ey = armY - 6 * S;
    }
    limb(sx, sy, ex, ey, 5 * S, '#d9a05b');
    for (let i = 0; i < 3; i++) {
      const f = 0.3 + i * 0.25;
      const mx = sx + (ex - sx) * f;
      const my = sy + (ey - sy) * f;
      ctx.fillStyle = i === 1 ? '#ff8c42' : '#a34a00';
      ctx.beginPath();
      ctx.arc(mx, my, 6 * S, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 1.5 * S;
      ctx.stroke();
    }
  } else if (def.id === 'sari') {
    ctx.strokeStyle = def.accent;
    ctx.lineWidth = 3 * S;
    ctx.beginPath();
    ctx.moveTo(-dir * 10 * S, armY + 24 * S);
    ctx.quadraticCurveTo(-dir * 40 * S, armY + 40 * S + Math.sin(t * 4) * 6, -dir * 62 * S, armY + 18 * S);
    ctx.stroke();
  }

  // Hit flash (v5): the old code painted the whole body white, which made
  // a flashing fighter read as a blank blob. Now the fighter keeps its
  // colours and only takes a translucent white wash + a white outline.
  if (p.flash > 0) {
    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = '#ffffff';
    rr(ctx, -torsoW / 2, torsoTop, torsoW, torsoH, 12 * S);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, headY, headR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4 * S;
    rr(ctx, -torsoW / 2, torsoTop, torsoW, torsoH, 12 * S);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, headY, headR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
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
  // Combo counters (v5): on a solid dark chip so they never fight the
  // lanterns behind them.
  ctx.font = 'bold 34px monospace';
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#000000';
  if (a.combo >= 2) {
    const label = `${a.combo} HITS`;
    const tw = ctx.measureText(label).width;
    ctx.fillStyle = 'rgba(8,6,24,0.78)';
    rr(ctx, 22, 186, tw + 24, 48, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,209,102,0.5)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#000000';
    ctx.strokeText(label, 34, 210);
    ctx.fillStyle = '#ff4d6d';
    ctx.fillText(label, 34, 210);
  }
  if (b.combo >= 2) {
    const label = `${b.combo} HITS`;
    const tw = ctx.measureText(label).width;
    ctx.fillStyle = 'rgba(8,6,24,0.78)';
    rr(ctx, 1258 - tw - 24, 186, tw + 24, 48, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,209,102,0.5)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.textAlign = 'right';
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#000000';
    ctx.strokeText(label, 1246, 210);
    ctx.fillStyle = '#ff4d6d';
    ctx.fillText(label, 1246, 210);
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
  // v5: long titles shrink hard — the old formula kept a 20-char special at
  // 64px, a pill 830px wide that ate the whole sky band. Cap the pill at
  // ~530px wide; short titles (K.O.) still get the big treatment.
  const fs = Math.min(56, Math.floor(460 / (title.length * 0.6)));
  ctx.save();
  ctx.font = `bold ${fs}px monospace`;
  const titleW = ctx.measureText(title).width;
  ctx.font = 'bold 17px monospace';
  const subW = sub ? ctx.measureText(sub).width : 0;
  const pillW = Math.max(titleW, subW) + 72;
  const pillH = sub ? 64 : 50;
  const cx = VIEW_W / 2;
  const cy = 206;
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
  // v5: the taunt sits on a solid dark pill — bare gold text over the
  // lanterns was unreadable in the KO shot.
  ctx.font = 'bold 19px monospace';
  const tauntText = `“${world.taunt.text}”`;
  const tw = ctx.measureText(tauntText).width;
  rr(ctx, 640 - tw / 2 - 24, 268 - 19, tw + 48, 38, 10);
  ctx.fillStyle = 'rgba(8,6,24,0.82)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(0,0,0,0.85)';
  ctx.strokeText(tauntText, 640, 268);
  ctx.fillStyle = '#ffd166';
  ctx.fillText(tauntText, 640, 268);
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
