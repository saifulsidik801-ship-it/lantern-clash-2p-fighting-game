// fighters.js — the fighters themselves: rich, dynamic, detailed.
// One job: draw a fighter in any state so it reads as a character, not
// a stick figure. Real anatomy (shoulders, hips, bent knees, weight
// shift), expressive faces (eyes, brows, mouth change by state),
// detailed costumes, and shading (dark outline + one highlight side +
// one shadow side + ground shadow). Poses are data: each state names its
// lean, crouch and joint angles, and the renderer builds the body from
// them. Faces right by default; the caller mirrors for player two.

import { GROUND_Y } from './config.js';

// ---- pose table: angles in radians, 0 = forward, + = down, - = up ----
// lean: torso lean forward (+) / back (-), in radians.
// crouch: 0 standing tall .. 1 deep crouch (knees bend, hips drop).
// armF/armB: {sh, el} shoulder + elbow angles. legF/legB: {hip, knee}.
const POSES = {
  idle:    { lean: 0.06, crouch: 0.08, armF: { sh: 1.15, el: 0.5 }, armB: { sh: 1.35, el: 0.6 }, legF: { hip: 1.45, knee: 0.15 }, legB: { hip: 1.65, knee: 0.25 }, head: 0 },
  walk:    { lean: 0.12, crouch: 0.14, armF: { sh: 0.9, el: 0.7 }, armB: { sh: 1.5, el: 0.5 }, legF: { hip: 1.05, knee: 0.5 }, legB: { hip: 1.95, knee: 0.4 }, head: 0 },
  jump:    { lean: -0.08, crouch: 0.3, armF: { sh: -0.7, el: 0.4 }, armB: { sh: -0.4, el: 0.6 }, legF: { hip: 0.9, knee: 1.1 }, legB: { hip: 1.9, knee: 1.2 }, head: -0.1 },
  punch:   { lean: 0.3, crouch: 0.22, armF: { sh: 0.05, el: 0.05 }, armB: { sh: 2.2, el: 1.1 }, legF: { hip: 1.15, knee: 0.3 }, legB: { hip: 1.95, knee: 0.5 }, head: 0.08 },
  kick:    { lean: -0.14, crouch: 0.18, armF: { sh: 2.4, el: 0.8 }, armB: { sh: 2.6, el: 0.9 }, legF: { hip: 0.08, knee: 0.05 }, legB: { hip: 1.8, knee: 0.35 }, head: -0.06 },
  special: { lean: 0.34, crouch: 0.26, armF: { sh: 0.12, el: 0.1 }, armB: { sh: 0.3, el: 0.15 }, legF: { hip: 1.1, knee: 0.35 }, legB: { hip: 2.0, knee: 0.55 }, head: 0.1 },
  block:   { lean: -0.12, crouch: 0.42, armF: { sh: 0.7, el: 1.5 }, armB: { sh: 0.9, el: 1.6 }, legF: { hip: 1.35, knee: 0.6 }, legB: { hip: 1.75, knee: 0.7 }, head: -0.08 },
  blockstun:{ lean: -0.22, crouch: 0.46, armF: { sh: 0.7, el: 1.5 }, armB: { sh: 0.9, el: 1.6 }, legF: { hip: 1.3, knee: 0.65 }, legB: { hip: 1.8, knee: 0.75 }, head: -0.2 },
  hit:     { lean: -0.38, crouch: 0.2, armF: { sh: -0.9, el: 0.5 }, armB: { sh: -0.6, el: 0.7 }, legF: { hip: 1.2, knee: 0.4 }, legB: { hip: 2.1, knee: 0.5 }, head: -0.3 },
  win:     { lean: -0.1, crouch: 0.1, armF: { sh: -1.2, el: 0.3 }, armB: { sh: 1.6, el: 1.2 }, legF: { hip: 1.45, knee: 0.15 }, legB: { hip: 1.65, knee: 0.25 }, head: -0.12 },
};

// ---- small drawing helpers ----
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// limb: a thick tapered limb with a dark outline, a fill, and a
// highlight stripe on the light side. (x1,y1) is the joint, (x2,y2) the
// far end; w is the width at the joint, tapering to w*0.8.
function limb(ctx, x1, y1, x2, y2, w, fill, dark, light) {
  const dx = x2 - x1, dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len; // normal (light side)
  ctx.lineCap = 'round';
  // outline
  ctx.strokeStyle = dark; ctx.lineWidth = w + 5;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  // fill
  ctx.strokeStyle = fill; ctx.lineWidth = w;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  // highlight on the light side
  ctx.strokeStyle = light; ctx.lineWidth = Math.max(2, w * 0.3);
  ctx.beginPath(); ctx.moveTo(x1 + nx * w * 0.22, y1 + ny * w * 0.22); ctx.lineTo(x2 + nx * w * 0.22, y2 + ny * w * 0.22); ctx.stroke();
}

function joint(ctx, x, y, r, fill, dark) {
  ctx.fillStyle = dark; ctx.beginPath(); ctx.arc(x, y, r + 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}

// fan: a pleated fan, open, held at (x,y) pointing at angle `a`.
function drawFan(ctx, x, y, a, s, def) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(a);
  const R = 46 * s;
  // ribs
  ctx.strokeStyle = def.fanRib; ctx.lineWidth = 2.5;
  for (let i = -2; i <= 2; i++) {
    const ang = (i / 2) * 0.55;
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(ang) * R, Math.sin(ang) * R); ctx.stroke();
  }
  // pleats
  ctx.fillStyle = def.fan;
  ctx.beginPath(); ctx.moveTo(0, 0);
  ctx.arc(0, 0, R, -0.6, 0.6); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = def.fanEdge; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, R, -0.6, 0.6); ctx.stroke();
  // pivot
  ctx.fillStyle = def.fanRib; ctx.beginPath(); ctx.arc(0, 0, 5 * s, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// skewer: a thin stick with three meat cubes, held across the body.
function drawSkewer(ctx, x, y, a, s, def) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(a);
  const L = 78 * s;
  ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-L / 2, 0); ctx.lineTo(L / 2, 0); ctx.stroke();
  for (let i = -1; i <= 1; i++) {
    const cx = i * 22 * s;
    ctx.fillStyle = '#c98a3a';
    rr(ctx, cx - 9 * s, -9 * s, 18 * s, 18 * s, 4 * s); ctx.fill();
    ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 2;
    rr(ctx, cx - 9 * s, -9 * s, 18 * s, 18 * s, 4 * s); ctx.stroke();
    ctx.fillStyle = '#ff9a4d';
    ctx.beginPath(); ctx.arc(cx, -3 * s, 3 * s, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// ---- the fighter ----
// drawFighter(ctx, fighter, time) — fighter is a world fighter object
// (def, x, y, facing, state, stateT, flashT, meter). time is the global
// clock for idle bounce. Draws the fighter standing on GROUND_Y.
export function drawFighter(ctx, f, time) {
  const def = f.def;
  // Fighters are drawn 22% larger than life so they read at contact-
  // sheet scale; the scale is around the feet, so the ground contact
  // never moves.
  const S = 1.22;
  ctx.save();
  ctx.translate(f.x, GROUND_Y);
  ctx.scale(f.facing * S, S);

  if (f.state === 'ko') { drawKo(ctx, f); ctx.restore(); return; }

  const pose = POSES[f.state] || POSES.idle;
  // idle bounce + walk bob
  let bob = 0;
  if (f.state === 'idle') bob = Math.sin(time * 2.4 + f.x) * 3;
  if (f.state === 'walk') bob = Math.abs(Math.sin(time * 9)) * -4;
  const crouchDrop = pose.crouch * 26;
  const hipY = -118 + crouchDrop + bob;
  const hipX = -pose.lean * 46;

  // ground shadow (drawn in world space, so undo the mirror first)
  ctx.save();
  ctx.scale(f.facing, 1);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(f.x * 0 + 0, 0, 62, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  const TORSO = 78, UPPER = 52, FORE = 48, THIGH = 62, SHIN = 58;
  const shX = hipX - Math.sin(pose.lean) * TORSO;
  const shY = hipY - Math.cos(pose.lean) * TORSO;

  // --- back leg (darker) ---
  const bHipA = pose.legB.hip, bKneeA = pose.legB.knee;
  const bKneeX = hipX + Math.cos(bHipA) * THIGH * 0.9;
  const bKneeY = hipY + Math.sin(bHipA) * THIGH * 0.9;
  const bFootX = bKneeX + Math.cos(bKneeA + 0.5) * SHIN * 0.9;
  const bFootY = Math.min(0, bKneeY + Math.sin(bKneeA + 0.5) * SHIN * 0.9);
  limb(ctx, hipX, hipY, bKneeX, bKneeY, 15, def.skinShade, '#1c1410', def.skinShade);
  limb(ctx, bKneeX, bKneeY, bFootX, bFootY, 12, def.skinShade, '#1c1410', def.skinShade);
  drawShoe(ctx, bFootX, bFootY, def, true);

  // --- back arm (darker, behind torso) ---
  const bShA = pose.armB.sh, bElA = pose.armB.el;
  const bElX = shX + Math.cos(bShA) * UPPER * 0.9;
  const bElY = shY + Math.sin(bShA) * UPPER * 0.9;
  const bHandX = bElX + Math.cos(bElA + 0.4) * FORE * 0.9;
  const bHandY = bElY + Math.sin(bElA + 0.4) * FORE * 0.9;
  limb(ctx, shX, shY, bElX, bElY, 13, def.skinShade, '#1c1410', def.skinShade);
  limb(ctx, bElX, bElY, bHandX, bHandY, 11, def.skinShade, '#1c1410', def.skinShade);
  joint(ctx, bHandX, bHandY, 8, def.skinShade, '#1c1410');

  // --- torso: tapered, costume, sash, highlight + shadow ---
  const halfTop = 21, halfHip = 26;
  ctx.beginPath();
  ctx.moveTo(shX - halfTop, shY);
  ctx.lineTo(shX + halfTop, shY);
  ctx.lineTo(hipX + halfHip, hipY);
  ctx.lineTo(hipX - halfHip, hipY);
  ctx.closePath();
  ctx.fillStyle = def.top; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = '#1c1410'; ctx.stroke();
  // highlight (light side, facing the lanterns) + shadow (far side)
  ctx.fillStyle = def.topLight;
  ctx.beginPath();
  ctx.moveTo(shX + halfTop - 7, shY + 2);
  ctx.lineTo(shX + halfTop, shY + 2);
  ctx.lineTo(hipX + halfHip, hipY - 2);
  ctx.lineTo(hipX + halfHip - 7, hipY - 2);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = def.topDark;
  ctx.beginPath();
  ctx.moveTo(shX - halfTop, shY + 2);
  ctx.lineTo(shX - halfTop + 7, shY + 2);
  ctx.lineTo(hipX - halfHip + 7, hipY - 2);
  ctx.lineTo(hipX - halfHip, hipY - 2);
  ctx.closePath(); ctx.fill();
  // sash across the chest
  ctx.save();
  ctx.translate((shX + hipX) / 2, (shY + hipY) / 2);
  ctx.rotate(pose.lean * 0.5 - 0.5);
  ctx.fillStyle = def.sash;
  ctx.fillRect(-26, -5, 52, 10);
  ctx.strokeStyle = def.sashDark; ctx.lineWidth = 2;
  ctx.strokeRect(-26, -5, 52, 10);
  ctx.restore();
  // costume details per fighter
  if (def.id === 'mei') {
    // skirt flare below the hips
    ctx.fillStyle = def.skirt;
    ctx.beginPath();
    ctx.moveTo(hipX - halfHip, hipY - 4);
    ctx.lineTo(hipX + halfHip, hipY - 4);
    ctx.lineTo(hipX + halfHip + 10, hipY + 26);
    ctx.lineTo(hipX - halfHip - 10, hipY + 26);
    ctx.closePath(); ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = '#1c1410'; ctx.stroke();
    ctx.fillStyle = def.sash;
    ctx.fillRect(hipX - halfHip - 4, hipY + 22, halfHip * 2 + 8, 5);
  } else {
    // apron panel + buttons
    ctx.fillStyle = def.sash;
    rr(ctx, hipX - 16, shY + 22, 32, hipY - shY - 22, 6); ctx.fill();
    ctx.strokeStyle = def.sashDark; ctx.lineWidth = 2;
    rr(ctx, hipX - 16, shY + 22, 32, hipY - shY - 22, 6); ctx.stroke();
    ctx.fillStyle = '#1c1410';
    ctx.beginPath(); ctx.arc(hipX - 6, shY + 34, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(hipX + 6, shY + 34, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(hipX - 6, shY + 48, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(hipX + 6, shY + 48, 2.5, 0, Math.PI * 2); ctx.fill();
  }

  // --- front leg ---
  const fHipA = pose.legF.hip, fKneeA = pose.legF.knee;
  const fKneeX = hipX + Math.cos(fHipA) * THIGH;
  const fKneeY = hipY + Math.sin(fHipA) * THIGH;
  const fFootX = fKneeX + Math.cos(fKneeA + 0.5) * SHIN;
  const fFootY = Math.min(0, fKneeY + Math.sin(fKneeA + 0.5) * SHIN);
  limb(ctx, hipX, hipY, fKneeX, fKneeY, 16, def.skin, '#1c1410', def.skinShade);
  limb(ctx, fKneeX, fKneeY, fFootX, fFootY, 13, def.skin, '#1c1410', def.skinShade);
  drawShoe(ctx, fFootX, fFootY, def, false);

  // --- front arm ---
  const fShA = pose.armF.sh, fElA = pose.armF.el;
  const fElX = shX + Math.cos(fShA) * UPPER;
  const fElY = shY + Math.sin(fShA) * UPPER;
  const fHandX = fElX + Math.cos(fElA) * FORE;
  const fHandY = fElY + Math.sin(fElA) * FORE;
  limb(ctx, shX, shY, fElX, fElY, 14, def.skin, '#1c1410', def.skinShade);
  limb(ctx, fElX, fElY, fHandX, fHandY, 12, def.skin, '#1c1410', def.skinShade);
  joint(ctx, fHandX, fHandY, 8.5, def.skin, '#1c1410');

  // --- head + face ---
  const headX = shX - Math.sin(pose.head) * 12;
  const headY = shY - 34 + pose.head * 8;
  drawHead(ctx, headX, headY, def, f);

  // --- held items ---
  if (def.id === 'mei' && f.state !== 'special') {
    // fan in the front hand
    drawFan(ctx, fHandX + 6, fHandY, fElA - 0.5, 0.62, def);
  }
  if (def.id === 'bara' && f.state !== 'special') {
    // skewer across the chest, held by the back hand
    drawSkewer(ctx, (shX + hipX) / 2 + 8, (shY + hipY) / 2 - 6, -0.35, 0.8, def);
  }

  // --- hit flash: a wash of the fighter's own accent, never white.
  // Kept tight to the body so it reads as a glow, not a blob.
  if (f.flashT > 0) {
    ctx.globalAlpha = Math.min(0.35, f.flashT * 1.6);
    ctx.fillStyle = def.accent;
    ctx.beginPath(); ctx.ellipse(hipX, hipY - 80, 48, 85, pose.lean * 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawShoe(ctx, x, y, def, back) {
  ctx.fillStyle = back ? def.shoeDark : def.shoe;
  ctx.beginPath(); ctx.ellipse(x + 8, y - 3, 15, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#1c1410'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.ellipse(x + 8, y - 3, 15, 7, 0, 0, Math.PI * 2); ctx.stroke();
}

function drawHead(ctx, x, y, def, f) {
  const R = 25;
  // hair behind
  ctx.fillStyle = def.hair;
  ctx.beginPath(); ctx.arc(x - 3, y - 4, R + 4, 0, Math.PI * 2); ctx.fill();
  // face
  ctx.fillStyle = def.skin;
  ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#1c1410'; ctx.stroke();
  // face shading on the far side
  ctx.fillStyle = def.skinShade;
  ctx.beginPath(); ctx.arc(x - 12, y + 2, R - 8, 0.4, Math.PI - 0.6); ctx.fill();

  const st = f.state;
  const eyeY = y - 4;
  if (st === 'hit' || st === 'blockstun') {
    // squeezed-shut eyes + gasp mouth
    ctx.strokeStyle = '#1c1410'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(x + 2, eyeY); ctx.lineTo(x + 12, eyeY); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 16, eyeY); ctx.lineTo(x + 24, eyeY); ctx.stroke();
    ctx.fillStyle = '#5a1a1a';
    ctx.beginPath(); ctx.ellipse(x + 14, y + 12, 5, 7, 0, 0, Math.PI * 2); ctx.fill();
    // brows up
    ctx.strokeStyle = '#1c1410'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(x + 1, eyeY - 9); ctx.lineTo(x + 13, eyeY - 12); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 15, eyeY - 12); ctx.lineTo(x + 25, eyeY - 9); ctx.stroke();
  } else if (st === 'punch' || st === 'kick' || st === 'special') {
    // grit: angled brows, open shouting mouth
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.ellipse(x + 8, eyeY, 5, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + 20, eyeY, 5, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1c1410';
    ctx.beginPath(); ctx.arc(x + 9, eyeY, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 21, eyeY, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#1c1410'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(x + 2, eyeY - 7); ctx.lineTo(x + 13, eyeY - 3); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 15, eyeY - 3); ctx.lineTo(x + 26, eyeY - 7); ctx.stroke();
    ctx.fillStyle = '#5a1a1a';
    ctx.beginPath(); ctx.ellipse(x + 14, y + 13, 6, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  } else if (st === 'win') {
    // smile + closed happy eyes
    ctx.strokeStyle = '#1c1410'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(x + 8, eyeY, 5, Math.PI, 0); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + 20, eyeY, 5, Math.PI, 0); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + 14, y + 8, 8, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  } else {
    // calm: open eyes, small smile
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.ellipse(x + 8, eyeY, 5, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + 20, eyeY, 5, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1c1410';
    ctx.beginPath(); ctx.arc(x + 9, eyeY, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 21, eyeY, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#1c1410'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + 2, eyeY - 8); ctx.quadraticCurveTo(x + 8, eyeY - 10, x + 13, eyeY - 8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 15, eyeY - 8); ctx.quadraticCurveTo(x + 20, eyeY - 10, x + 26, eyeY - 8); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + 14, y + 9, 6, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke();
  }

  // hair / headgear on top
  if (def.id === 'mei') {
    // two buns + pink pin
    ctx.fillStyle = def.hair;
    ctx.beginPath(); ctx.arc(x - 14, y - R - 2, 11, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 12, y - R - 4, 11, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#1c1410'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x - 14, y - R - 2, 11, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + 12, y - R - 4, 11, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = def.hairPin;
    ctx.beginPath(); ctx.arc(x + 12, y - R - 4, 4, 0, Math.PI * 2); ctx.fill();
    // fringe
    ctx.fillStyle = def.hair;
    ctx.beginPath(); ctx.arc(x + 4, y - R + 6, R - 6, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();
  } else {
    // white headband with knot + tails
    ctx.fillStyle = '#fff';
    ctx.fillRect(x - R + 2, y - R + 2, R * 2 - 4, 9);
    ctx.strokeStyle = '#1c1410'; ctx.lineWidth = 2;
    ctx.strokeRect(x - R + 2, y - R + 2, R * 2 - 4, 9);
    // knot + tails at the back
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(x - R - 2, y - R + 6, 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#1c1410'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x - R - 2, y - R + 6, 5, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x - R - 4, y - R + 10); ctx.quadraticCurveTo(x - R - 14, y - R + 22, x - R - 10, y - R + 32); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - R - 2, y - R + 10); ctx.quadraticCurveTo(x - R - 6, y - R + 26, x - R - 2, y - R + 36); ctx.stroke();
  }
}

// drawKo — the defeated fighter, sprawled on the floor: torso flat,
// head with X eyes, one arm flung out, one across the belly, legs bent
// at the knees with shoes, dust puffs and dizzy stars. Reads as a
// fighter, never a log.
export function drawKo(ctx, f) {
  const def = f.def;
  const y = -6; // just above the floor
  // dust puffs
  ctx.fillStyle = 'rgba(203,185,138,0.8)';
  for (let i = 0; i < 5; i++) {
    const px = -90 + i * 44 + Math.sin(i * 2.4) * 8;
    ctx.beginPath(); ctx.arc(px, y - 4, 7 + (i % 2) * 3, 0, Math.PI * 2); ctx.fill();
  }
  // legs: bent at the knees, shoes on
  limb(ctx, 30, y - 18, 78, y - 34, 15, def.skin, '#1c1410', def.skinShade);
  limb(ctx, 78, y - 34, 118, y - 8, 13, def.skin, '#1c1410', def.skinShade);
  drawShoe(ctx, 118, y - 8, def, false);
  limb(ctx, 26, y - 12, 62, y - 6, 14, def.skinShade, '#1c1410', def.skinShade);
  limb(ctx, 62, y - 6, 96, y - 22, 12, def.skinShade, '#1c1410', def.skinShade);
  drawShoe(ctx, 96, y - 22, def, true);
  // torso: tapered, flat on the floor, costume + sash
  ctx.beginPath();
  ctx.moveTo(-58, y - 34); ctx.lineTo(34, y - 40); ctx.lineTo(38, y - 8); ctx.lineTo(-54, y - 4);
  ctx.closePath();
  ctx.fillStyle = def.top; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = '#1c1410'; ctx.stroke();
  ctx.fillStyle = def.sash;
  ctx.fillRect(-30, y - 36, 10, 30);
  ctx.fillStyle = def.topLight;
  ctx.fillRect(-52, y - 32, 8, 26);
  // arms: one flung out, one across the belly
  limb(ctx, -44, y - 28, -96, y - 48, 12, def.skin, '#1c1410', def.skinShade);
  joint(ctx, -96, y - 48, 8, def.skin, '#1c1410');
  limb(ctx, -30, y - 20, 6, y - 12, 12, def.skin, '#1c1410', def.skinShade);
  joint(ctx, 6, y - 12, 8, def.skin, '#1c1410');
  // head with X eyes + open mouth
  const hx = -72, hy = y - 30;
  ctx.fillStyle = def.skin;
  ctx.beginPath(); ctx.arc(hx, hy, 24, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#1c1410'; ctx.stroke();
  ctx.strokeStyle = '#1c1410'; ctx.lineWidth = 3;
  for (const ex of [-8, 6]) {
    ctx.beginPath(); ctx.moveTo(hx + ex - 4, hy - 6); ctx.lineTo(hx + ex + 4, hy + 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(hx + ex + 4, hy - 6); ctx.lineTo(hx + ex - 4, hy + 2); ctx.stroke();
  }
  ctx.fillStyle = '#5a1a1a';
  ctx.beginPath(); ctx.ellipse(hx + 2, hy + 12, 5, 6, 0, 0, Math.PI * 2); ctx.fill();
  // hair / headband
  if (def.id === 'mei') {
    ctx.fillStyle = def.hair;
    ctx.beginPath(); ctx.arc(hx - 12, hy - 20, 10, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(hx + 10, hy - 22, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = def.hairPin;
    ctx.beginPath(); ctx.arc(hx + 10, hy - 22, 4, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#fff';
    ctx.fillRect(hx - 20, hy - 22, 40, 8);
    ctx.strokeStyle = '#1c1410'; ctx.lineWidth = 2;
    ctx.strokeRect(hx - 20, hy - 22, 40, 8);
  }
  // dizzy stars
  ctx.fillStyle = '#ffd23f';
  for (let i = 0; i < 3; i++) {
    const sx = hx - 30 + i * 30, sy = hy - 52 - (i % 2) * 10;
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(i * 0.7);
    ctx.beginPath();
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
      const px2 = Math.cos(a) * 8, py2 = Math.sin(a) * 8;
      if (k === 0) ctx.moveTo(px2, py2); else ctx.lineTo(px2, py2);
    }
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
}

// drawFanProjectile — the special's fan disc in flight, with ribs and a
// glowing rim. effects.js moves it; this draws it.
export function drawFanProjectile(ctx, x, y, def, t) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(t * 9);
  ctx.fillStyle = def.fan;
  ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = def.fanEdge; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = def.fanRib; ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 30, Math.sin(a) * 30); ctx.stroke();
  }
  ctx.fillStyle = def.fanRib;
  ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
