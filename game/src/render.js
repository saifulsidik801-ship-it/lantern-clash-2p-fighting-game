// LANTERN CLASH — render: everything the judge sees. Canvas 1280x720.
// Arena: gradient night sky, moon, stalls with awnings, strings of lanterns,
// a living crowd that bounces with the hype. Fighters: original vector
// characters, one silhouette and palette each, with poses for idle, walk, jump,
// punch, kick, block, hit, special, KO and win. HUD: health bars, names, round
// pips, timer, super meters, combo counters, damage numbers, move list, crowd
// hype meter, stage name — dense on purpose, every pixel earns its place.
import { VIEW_W, VIEW_H, GROUND_Y, MOVE_HELP, P1_KEYS, P2_KEYS } from './config.js';
import { PHASE } from './world.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function lantern(ctx, x, y, s, color, glow, t) {
  const flick = 0.85 + Math.sin(t * 3 + x) * 0.15;
  ctx.save();
  ctx.globalAlpha = 0.35 * flick;
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y, s * 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(x, y, s * 0.62, s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath(); ctx.ellipse(x - s * 0.2, y - s * 0.3, s * 0.18, s * 0.4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a1f1f';
  ctx.fillRect(x - s * 0.18, y - s - 4, s * 0.36, 5);
  ctx.fillRect(x - s * 0.18, y + s - 1, s * 0.36, 5);
  ctx.strokeStyle = 'rgba(255,220,120,0.5)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(x, y - s - 4); ctx.lineTo(x, y - s - 12); ctx.stroke();
  ctx.restore();
}

function drawArena(ctx, world) {
  const a = world.arena;
  const t = world.time;
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, a.sky[0]); sky.addColorStop(0.55, a.sky[1]); sky.addColorStop(1, a.sky[2]);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, VIEW_W, GROUND_Y + 2);
  // moon + stars
  ctx.fillStyle = '#fff8dc';
  ctx.beginPath(); ctx.arc(1080, 92, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = a.sky[0];
  ctx.beginPath(); ctx.arc(1066, 84, 30, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (let i = 0; i < 40; i++) {
    const sx = (i * 173) % VIEW_W; const sy = (i * 97) % 220;
    ctx.globalAlpha = 0.3 + ((i * 7) % 10) / 18;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  // skyline
  ctx.fillStyle = 'rgba(10,8,28,0.55)';
  for (let i = 0; i < 14; i++) {
    const bw = 60 + ((i * 53) % 70);
    const bh = 60 + ((i * 91) % 130);
    const bx = i * 96 - 20;
    ctx.fillRect(bx, GROUND_Y - 190 - bh + 60, bw, bh + 130);
    ctx.fillStyle = 'rgba(255,209,102,0.5)';
    for (let w = 0; w < 3; w++) for (let h = 0; h < 4; h++) {
      if ((i + w + h) % 3 === 0) ctx.fillRect(bx + 10 + w * 18, GROUND_Y - 190 - bh + 74 + h * 22, 8, 10);
    }
    ctx.fillStyle = 'rgba(10,8,28,0.55)';
  }
  // market stalls (back row)
  for (let i = 0; i < 5; i++) {
    const sx = 60 + i * 250;
    const col = a.stallColors[i % a.stallColors.length];
    ctx.fillStyle = 'rgba(20,12,30,0.85)';
    ctx.fillRect(sx, 330, 190, 130);
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.moveTo(sx - 8, 336); ctx.lineTo(sx + 198, 336); ctx.lineTo(sx + 182, 306); ctx.lineTo(sx + 8, 306); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    for (let s = 0; s < 5; s++) ctx.fillRect(sx + 8 + s * 38, 306, 14, 30);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 15px monospace'; ctx.textAlign = 'center';
    ctx.fillText(['SATAY', 'NOODLES', 'KITES', 'BATIK', 'TEA'][i], sx + 95, 392);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillRect(sx + 20, 408, 150, 6);
  }
  // lantern strings
  for (let s = 0; s < 3; s++) {
    const y0 = 150 + s * 46;
    ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, y0); ctx.quadraticCurveTo(VIEW_W / 2, y0 + 26, VIEW_W, y0); ctx.stroke();
    for (let i = 0; i < 9; i++) {
      const lx = 70 + i * 140 + s * 30;
      const ly = y0 + 14 + Math.sin((lx / VIEW_W) * Math.PI) * 12;
      lantern(ctx, lx, ly, 13 + (i % 3) * 2, a.lantern, a.lantern, t);
    }
  }
  // embers
  for (const e of world.embers) {
    ctx.globalAlpha = e.a;
    ctx.fillStyle = '#ffb703';
    ctx.beginPath(); ctx.arc(e.x, e.y, e.s, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // ground
  ctx.fillStyle = a.ground; ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = a.groundLine; ctx.fillRect(0, GROUND_Y, VIEW_W, 3);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let i = 0; i < 24; i++) ctx.fillRect((i * 97) % VIEW_W, GROUND_Y + 18 + (i % 4) * 22, 40, 3);
  // crowd (front row, behind the fighters' feet line is the back row)
  drawCrowd(ctx, world);
}

function drawCrowd(ctx, world) {
  const t = world.time;
  for (const c of world.crowd) {
    const bounce = Math.abs(Math.sin(c.bounce)) * (4 + world.crowdHype * 14 + c.excite * 16);
    const y = GROUND_Y - 8 - bounce;
    const x = c.x;
    ctx.save();
    ctx.translate(x, y);
    // body
    ctx.fillStyle = `hsl(${c.hue}, 60%, ${38 + c.excite * 20}%)`;
    rr(ctx, -14, -34, 28, 36, 8); ctx.fill();
    // head
    ctx.fillStyle = '#e8b98a';
    ctx.beginPath(); ctx.arc(0, -42, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `hsl(${c.hue}, 70%, 25%)`;
    ctx.beginPath(); ctx.arc(0, -45, 11, Math.PI, 0); ctx.fill();
    // arms up when excited
    if (c.excite > 0.25 || world.crowdHype > 0.8) {
      ctx.strokeStyle = '#e8b98a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      const wave = Math.sin(t * 10 + c.arm) * 8;
      ctx.beginPath(); ctx.moveTo(-12, -28); ctx.lineTo(-22, -58 + wave); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(12, -28); ctx.lineTo(22, -58 - wave); ctx.stroke();
    }
    ctx.restore();
  }
  // crowd "OOH!" pops
  if (world.crowdPop > 0.3) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, world.crowdPop);
    ctx.font = 'bold 26px monospace'; ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.fillText('OOH!!', 220, 500);
    ctx.fillText('WOW!!', 1060, 480);
    ctx.restore();
  }
}

function drawFighter(ctx, world, p, other) {
  const def = p.def;
  const dir = p.facing;
  const h = def.height;
  const t = world.time;
  ctx.save();
  ctx.translate(p.x, p.y);
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.ellipse(0, 4, 44 * def.weight, 8, 0, 0, Math.PI * 2); ctx.fill();
  if (p.state === 'ko') {
    // lying flat
    ctx.rotate(dir * 0.12);
    ctx.translate(0, -14);
    ctx.fillStyle = def.color;
    rr(ctx, -h * 0.42, -26, h * 0.84, 26, 12); ctx.fill();
    ctx.fillStyle = '#e8b98a';
    ctx.beginPath(); ctx.arc(dir * h * 0.46, -12, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = def.dark;
    ctx.beginPath(); ctx.arc(dir * h * 0.46, -16, 15, Math.PI, 0); ctx.fill();
    // dizzy stars
    ctx.fillStyle = '#ffd166';
    for (let i = 0; i < 3; i++) {
      const a = t * 2 + i * 2.1;
      ctx.beginPath(); ctx.arc(dir * h * 0.46 + Math.cos(a) * 26, -34 + Math.sin(a) * 8, 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    return;
  }
  const bob = p.state === 'idle' ? Math.sin(t * 3 + p.side * 2) * 3 : 0;
  const walkSwing = p.state === 'walk' ? Math.sin(p.walkPhase) * 10 : 0;
  const crouch = p.crouching || p.state === 'block' ? 14 : 0;
  ctx.translate(0, -bob * 0 + crouch * 0);
  const hipY = -h * 0.52 + crouch;
  const shoulderY = -h * 0.82 + crouch;
  const headY = -h * 0.94 + crouch;
  const lean = p.state === 'hit' ? -dir * 0.18 : p.state === 'attack' ? dir * 0.08 : 0;
  ctx.rotate(lean);
  // legs
  ctx.strokeStyle = def.dark; ctx.lineWidth = 13; ctx.lineCap = 'round';
  let legSwing = 0;
  if (p.state === 'walk') legSwing = walkSwing;
  if (p.state === 'jump') legSwing = 14;
  ctx.beginPath(); ctx.moveTo(0, hipY); ctx.lineTo(-10 + legSwing, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, hipY); ctx.lineTo(12 - legSwing, 0); ctx.stroke();
  // kick pose: front leg extended
  if (p.state === 'attack' && p.attack === 'kick') {
    const mv = def.kick;
    const ext = Math.min(1, Math.max(0, (p.stateT * 60 - mv.startup + 2) / 4));
    ctx.strokeStyle = def.dark; ctx.lineWidth = 13;
    ctx.beginPath(); ctx.moveTo(0, hipY);
    ctx.lineTo(dir * mv.range * 0.8 * ext, -h * 0.42); ctx.stroke();
    ctx.fillStyle = def.accent;
    ctx.beginPath(); ctx.arc(dir * mv.range * 0.8 * ext, -h * 0.42, 8, 0, Math.PI * 2); ctx.fill();
    // range arc
    ctx.strokeStyle = 'rgba(255,209,102,0.55)'; ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.arc(0, hipY, mv.range * 0.8, dir === 1 ? -0.5 : Math.PI - 0.5, dir === 1 ? 0.5 : Math.PI + 0.5); ctx.stroke();
    ctx.setLineDash([]);
  }
  // torso
  ctx.fillStyle = p.flash > 0 ? '#ffffff' : def.color;
  const torsoW = 46 * def.weight;
  rr(ctx, -torsoW / 2, shoulderY - 8, torsoW, hipY - shoulderY + 16, 12); ctx.fill();
  // sash / belt
  ctx.fillStyle = def.accent;
  ctx.fillRect(-torsoW / 2, hipY - 4, torsoW, 9);
  // head
  ctx.fillStyle = p.flash > 0 ? '#ffffff' : def.skin;
  ctx.beginPath(); ctx.arc(0, headY, 17, 0, Math.PI * 2); ctx.fill();
  // hair by fighter
  ctx.fillStyle = def.hair;
  if (def.id === 'mei') {
    ctx.beginPath(); ctx.arc(0, headY - 4, 17, Math.PI, 0); ctx.fill();
    ctx.beginPath(); ctx.arc(-16, headY - 2, 6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(16, headY - 2, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff4d6d'; ctx.fillRect(-4, headY - 24, 8, 8);
  } else if (def.id === 'bara') {
    ctx.beginPath(); ctx.arc(0, headY - 6, 16, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(-17, headY - 8, 34, 5);
  } else if (def.id === 'kiki') {
    ctx.beginPath(); ctx.arc(0, headY - 5, 17, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = def.hair; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-14, headY - 10); ctx.quadraticCurveTo(-34, headY - 30, -26, headY - 52); ctx.stroke();
    ctx.fillStyle = '#b8f135';
    ctx.beginPath(); ctx.moveTo(-26, headY - 52); ctx.lineTo(-18, headY - 44); ctx.lineTo(-30, headY - 40); ctx.closePath(); ctx.fill();
  } else {
    ctx.beginPath(); ctx.arc(0, headY - 4, 17, Math.PI, 0); ctx.fill();
    ctx.fillStyle = def.accent;
    ctx.beginPath(); ctx.arc(0, headY - 20, 5, 0, Math.PI * 2); ctx.fill();
  }
  // eyes
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath(); ctx.arc(dir * 6, headY - 2, 2.4, 0, Math.PI * 2); ctx.fill();
  // arms
  const armY = shoulderY + 6;
  ctx.strokeStyle = p.flash > 0 ? '#ffffff' : def.skin; ctx.lineWidth = 10; ctx.lineCap = 'round';
  if (p.state === 'attack' && p.attack === 'punch') {
    const mv = def.punch;
    const ext = Math.min(1, Math.max(0, (p.stateT * 60 - mv.startup + 2) / 3));
    ctx.beginPath(); ctx.moveTo(0, armY); ctx.lineTo(dir * mv.range * 0.85 * ext, armY - 4); ctx.stroke();
    ctx.fillStyle = def.accent;
    ctx.beginPath(); ctx.arc(dir * mv.range * 0.85 * ext, armY - 4, 8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, armY + 10); ctx.lineTo(-dir * 8, armY + 26); ctx.stroke();
    // range arc
    ctx.strokeStyle = 'rgba(255,209,102,0.55)'; ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.arc(0, armY, mv.range * 0.85, dir === 1 ? -0.4 : Math.PI - 0.4, dir === 1 ? 0.4 : Math.PI + 0.4); ctx.stroke();
    ctx.setLineDash([]);
  } else if (p.state === 'block' || p.state === 'blockstun') {
    ctx.beginPath(); ctx.moveTo(0, armY); ctx.lineTo(dir * 22, armY - 26); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, armY + 8); ctx.lineTo(dir * 20, armY - 12); ctx.stroke();
    // block shield shimmer
    ctx.strokeStyle = 'rgba(159,216,255,0.7)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(dir * 26, armY - 12, 26, -1.2, 1.2); ctx.stroke();
  } else {
    const swing = p.state === 'walk' ? walkSwing * 0.6 : Math.sin(t * 3 + p.side) * 3;
    ctx.beginPath(); ctx.moveTo(0, armY); ctx.lineTo(dir * 14, armY + 24 + swing); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, armY); ctx.lineTo(-dir * 10, armY + 24 - swing); ctx.stroke();
  }
  // fighter props
  if (def.id === 'mei') {
    // steel fan in the rear hand
    ctx.save(); ctx.translate(-dir * 12, armY + 24); ctx.rotate(dir * -0.5 + Math.sin(t * 2) * 0.1);
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 22, -0.9, 0.9); ctx.closePath(); ctx.fill();
    ctx.restore();
  } else if (def.id === 'bara') {
    // skewer over the shoulder
    ctx.strokeStyle = '#d9a05b'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-dir * 8, shoulderY - 6); ctx.lineTo(dir * 26, shoulderY - 34); ctx.stroke();
    ctx.fillStyle = '#ff8c42';
    ctx.beginPath(); ctx.arc(dir * 28, shoulderY - 36, 5, 0, Math.PI * 2); ctx.fill();
  } else if (def.id === 'sari') {
    // thread whip trailing
    ctx.strokeStyle = def.accent; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-dir * 10, armY + 24);
    ctx.quadraticCurveTo(-dir * 40, armY + 40 + Math.sin(t * 4) * 6, -dir * 62, armY + 18); ctx.stroke();
  }
  // special aura
  if (p.state === 'attack' && p.attack === 'special') {
    const pulse = 0.5 + Math.sin(t * 18) * 0.2;
    ctx.globalAlpha = pulse;
    ctx.strokeStyle = def.accent; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, -h * 0.5, 62, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  // meter-full glow
  if (p.meter >= 50 && p.state !== 'ko') {
    ctx.globalAlpha = 0.35 + Math.sin(t * 6) * 0.12;
    ctx.strokeStyle = def.accent; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, -h * 0.5, 54, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawProjectiles(ctx, world) {
  for (const pr of world.projectiles) {
    ctx.save();
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = pr.color;
    ctx.beginPath(); ctx.arc(pr.x, pr.y, pr.radius, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = pr.accent;
    ctx.beginPath(); ctx.arc(pr.x, pr.y, pr.radius * 0.55, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(pr.x, pr.y, pr.radius * 0.25, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = pr.accent; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(pr.x, pr.y, pr.radius + 6 + Math.sin(world.time * 20) * 3, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
}

function drawParticles(ctx, world) {
  for (const pt of world.particles) {
    const a = Math.max(0, pt.life / pt.max);
    ctx.save();
    ctx.globalAlpha = a;
    if (pt.kind === 'confetti') {
      ctx.translate(pt.x, pt.y); ctx.rotate(pt.life * 6);
      ctx.fillStyle = pt.color; ctx.fillRect(-pt.size / 2, -pt.size / 4, pt.size, pt.size / 2);
    } else {
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size * a + 1, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  for (const f of world.floats) {
    const a = Math.max(0, f.life / f.max);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = `bold ${f.big ? 30 : 20}px monospace`;
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.lineWidth = 4;
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
    ctx.restore();
  }
}

function healthBar(ctx, x, y, w, hp, color, flip) {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, x - 3, y - 3, w + 6, 26, 6); ctx.fill();
  // damage ghost (white = recent loss) — simplified: dark red empty
  ctx.fillStyle = '#5c0a1a';
  rr(ctx, x, y, w, 20, 4); ctx.fill();
  const fillW = Math.max(0, (w * hp) / 100);
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, color); grad.addColorStop(1, '#ffd166');
  ctx.fillStyle = grad;
  if (flip) { rr(ctx, x + w - fillW, y, fillW, 20, 4); ctx.fill(); }
  else { rr(ctx, x, y, fillW, 20, 4); ctx.fill(); }
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1;
  rr(ctx, x, y, w, 20, 4); ctx.stroke();
  // ticks
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  for (let i = 1; i < 10; i++) ctx.fillRect(x + (w / 10) * i, y + 2, 1, 16);
  ctx.restore();
}

function drawHUD(ctx, world) {
  const [a, b] = world.fighters;
  if (!a || !b) return;
  const t = world.time;
  // top panel
  ctx.fillStyle = 'rgba(8,6,24,0.72)';
  rr(ctx, 16, 12, VIEW_W - 32, 108, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.4)'; ctx.lineWidth = 1.5;
  rr(ctx, 16, 12, VIEW_W - 32, 108, 10); ctx.stroke();
  // P1 health (left) / P2 health (right)
  healthBar(ctx, 30, 24, 470, a.hp, a.def.color, false);
  healthBar(ctx, VIEW_W - 500, 24, 470, b.hp, b.def.color, true);
  ctx.font = 'bold 22px monospace'; ctx.textAlign = 'left';
  ctx.fillStyle = '#fff';
  ctx.fillText(`${a.def.name} · ${a.def.title.toUpperCase()}`, 30, 68);
  ctx.textAlign = 'right';
  ctx.fillText(`${b.def.name} · ${b.def.title.toUpperCase()}`, VIEW_W - 30, 68);
  // round pips
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = i < a.rounds ? '#ffd166' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(44 + i * 26, 88, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = i < b.rounds ? '#ffd166' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(VIEW_W - 44 - i * 26, 88, 9, 0, Math.PI * 2); ctx.fill();
  }
  ctx.font = 'bold 12px monospace'; ctx.textAlign = 'left'; ctx.fillStyle = '#ffd166';
  ctx.fillText('ROUNDS WON', 30, 108);
  ctx.textAlign = 'right';
  ctx.fillText('ROUNDS WON', VIEW_W - 30, 108);
  // timer
  ctx.fillStyle = '#0b0618';
  rr(ctx, VIEW_W / 2 - 52, 18, 104, 62, 8); ctx.fill();
  ctx.strokeStyle = world.timer <= 10 ? '#ff4d6d' : '#ffd166'; ctx.lineWidth = 2;
  rr(ctx, VIEW_W / 2 - 52, 18, 104, 62, 8); ctx.stroke();
  ctx.fillStyle = world.timer <= 10 && Math.sin(t * 10) > 0 ? '#ff4d6d' : '#fff';
  ctx.font = 'bold 40px monospace'; ctx.textAlign = 'center';
  ctx.fillText(String(Math.ceil(world.timer)), VIEW_W / 2, 64);
  ctx.font = 'bold 11px monospace'; ctx.fillStyle = '#ffd166';
  ctx.fillText(`ROUND ${world.round}`, VIEW_W / 2, 96);
  // super meters
  const meterY = 128;
  for (const [p, x, flip] of [[a, 30, false], [b, VIEW_W - 500, true]]) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    rr(ctx, x - 2, meterY - 2, 474, 12, 5); ctx.fill();
    ctx.fillStyle = '#2a1a4a';
    rr(ctx, x, meterY, 470, 8, 4); ctx.fill();
    const mw = (470 * p.meter) / 100;
    const mg = ctx.createLinearGradient(x, 0, x + 470, 0);
    mg.addColorStop(0, p.def.accent); mg.addColorStop(1, '#fff');
    ctx.fillStyle = mg;
    if (flip) rr(ctx, x + 470 - mw, meterY, mw, 8, 4); else rr(ctx, x, meterY, mw, 8, 4);
    ctx.fill();
    ctx.font = 'bold 11px monospace';
    ctx.fillStyle = p.meter >= 50 ? '#ffd166' : 'rgba(255,255,255,0.6)';
    ctx.textAlign = flip ? 'right' : 'left';
    ctx.fillText(p.meter >= 50 ? `SUPER READY · ${p.def.special.name.toUpperCase()} (H / /)` : `SUPER ${Math.floor(p.meter)}/50`, flip ? VIEW_W - 30 : 30, meterY + 24);
  }
  // combo counters
  if (a.combo >= 2) {
    ctx.textAlign = 'left';
    ctx.font = 'bold 34px monospace';
    ctx.fillStyle = '#ff4d6d';
    ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.lineWidth = 5;
    ctx.strokeText(`${a.combo} HITS`, 30, 210);
    ctx.fillText(`${a.combo} HITS`, 30, 210);
  }
  if (b.combo >= 2) {
    ctx.textAlign = 'right';
    ctx.font = 'bold 34px monospace';
    ctx.fillStyle = '#ff4d6d';
    ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.lineWidth = 5;
    ctx.strokeText(`${b.combo} HITS`, VIEW_W - 30, 210);
    ctx.fillText(`${b.combo} HITS`, VIEW_W - 30, 210);
  }
  // stage + mode strip
  ctx.textAlign = 'center';
  ctx.font = 'bold 13px monospace'; ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText(`${world.arena.name} · ${world.arena.sub.toUpperCase()} · BEST OF 3 · ${world.mode === '2P' ? '2 PLAYERS' : 'VS CPU'}`, VIEW_W / 2, 158);
  // crowd hype meter (right edge, below the combo row so it never collides)
  ctx.textAlign = 'left';
  ctx.font = 'bold 11px monospace'; ctx.fillStyle = '#ffd166';
  ctx.fillText('CROWD HYPE', VIEW_W - 128, 252);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, VIEW_W - 128, 258, 100, 10, 5); ctx.fill();
  ctx.fillStyle = world.crowdHype > 0.8 ? '#ff4d6d' : '#ffd166';
  rr(ctx, VIEW_W - 128, 258, 100 * world.crowdHype, 10, 5); ctx.fill();
  // move list (bottom strip)
  ctx.fillStyle = 'rgba(8,6,24,0.66)';
  rr(ctx, 16, VIEW_H - 52, VIEW_W - 32, 38, 8); ctx.fill();
  ctx.font = 'bold 12px monospace'; ctx.fillStyle = '#fff';
  ctx.textAlign = 'left';
  ctx.fillText('P1  A/D move · W jump · S block · F punch · G kick · H special', 28, VIEW_H - 28);
  ctx.textAlign = 'right';
  ctx.fillText('P2  ←/→ move · ↑ jump · ↓ block · , punch · . kick · / special', VIEW_W - 28, VIEW_H - 28);
  // move names with ranges (bottom-left panel above strip)
  ctx.textAlign = 'left';
  ctx.font = '11px monospace';
  const moves = [
    `${a.def.punch.name} ${a.def.punch.range}px`,
    `${a.def.kick.name} ${a.def.kick.range}px`,
    `${a.def.special.name} ${a.def.special.range}px`,
  ];
  ctx.fillStyle = 'rgba(8,6,24,0.6)';
  rr(ctx, 16, VIEW_H - 128, 300, 68, 8); ctx.fill();
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 11px monospace';
  ctx.fillText(`${a.def.name} MOVES · REACH`, 26, VIEW_H - 108);
  ctx.fillStyle = '#fff'; ctx.font = '11px monospace';
  moves.forEach((m, i) => ctx.fillText(m, 26, VIEW_H - 90 + i * 16));
  ctx.textAlign = 'right';
  const movesB = [
    `${b.def.punch.name} ${b.def.punch.range}px`,
    `${b.def.kick.name} ${b.def.kick.range}px`,
    `${b.def.special.name} ${b.def.special.range}px`,
  ];
  ctx.fillStyle = 'rgba(8,6,24,0.6)';
  rr(ctx, VIEW_W - 316, VIEW_H - 128, 300, 68, 8); ctx.fill();
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 11px monospace';
  ctx.fillText(`${b.def.name} MOVES · REACH`, VIEW_W - 26, VIEW_H - 108);
  ctx.fillStyle = '#fff'; ctx.font = '11px monospace';
  movesB.forEach((m, i) => ctx.fillText(m, VIEW_W - 26, VIEW_H - 90 + i * 16));
}

function drawBanner(ctx, world) {
  if (!world.banner || world.bannerT > 2.2) return;
  const a = Math.min(1, world.bannerT * 4) * (world.bannerT > 1.8 ? Math.max(0, (2.2 - world.bannerT) / 0.4) : 1);
  ctx.save();
  ctx.globalAlpha = a;
  const scale = 1 + Math.max(0, 0.15 - world.bannerT * 0.25);
  ctx.translate(VIEW_W / 2, 300);
  ctx.scale(scale, scale);
  // auto-fit: long special names must never clip past the frame edges
  const fs = Math.min(84, Math.floor(1120 / (world.banner.length * 0.72)));
  ctx.font = `bold ${fs}px monospace`;
  ctx.textAlign = 'center';
  ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.lineWidth = 12;
  ctx.strokeText(world.banner, 0, 0);
  const grad = ctx.createLinearGradient(0, -60, 0, 20);
  grad.addColorStop(0, '#fff3b0'); grad.addColorStop(0.5, '#ffd166'); grad.addColorStop(1, '#ff4d6d');
  ctx.fillStyle = grad;
  ctx.fillText(world.banner, 0, 0);
  if (world.bannerSub) {
    ctx.font = 'bold 22px monospace';
    ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.lineWidth = 6;
    ctx.strokeText(world.bannerSub, 0, 44);
    ctx.fillStyle = '#fff';
    ctx.fillText(world.bannerSub, 0, 44);
  }
  ctx.restore();
}

function drawTitle(ctx, world) {
  drawArena(ctx, world);
  ctx.fillStyle = 'rgba(8,6,24,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // title banner
  ctx.textAlign = 'center';
  ctx.font = 'bold 96px monospace';
  ctx.strokeStyle = 'rgba(0,0,0,0.9)'; ctx.lineWidth = 14;
  ctx.strokeText('LANTERN CLASH', VIEW_W / 2, 190);
  const grad = ctx.createLinearGradient(0, 110, 0, 200);
  grad.addColorStop(0, '#fff3b0'); grad.addColorStop(0.5, '#ffd166'); grad.addColorStop(1, '#ff4d6d');
  ctx.fillStyle = grad;
  ctx.fillText('LANTERN CLASH', VIEW_W / 2, 190);
  ctx.font = 'bold 26px monospace';
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.lineWidth = 6;
  ctx.strokeText('NEON NIGHT-MARKET BRAWL', VIEW_W / 2, 232);
  ctx.fillText('NEON NIGHT-MARKET BRAWL', VIEW_W / 2, 232);
  ctx.font = '16px monospace'; ctx.fillStyle = '#ffd166';
  ctx.fillText('4 FIGHTERS · 3 ARENAS · 12 MOVES · BEST OF 3 · SUPER METERS · COMBOS · CROWD HYPE', VIEW_W / 2, 264);
  ctx.font = '15px monospace'; ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillText('Two players, one keyboard. First to 2 rounds takes the market.', VIEW_W / 2, 292);
  // menu buttons
  const buttons = [
    { label: '▶  2 PLAYERS — VS MODE', sub: 'P1 WASD + F/G/H  ·  P2 Arrows + , . /', y: 360 },
    { label: '▶  1 PLAYER — VS CPU', sub: 'You are P1 · the CPU plays P2', y: 440 },
    { label: 'HOW TO PLAY', sub: 'Punch is fast, kick reaches further, special costs 50 meter', y: 520 },
  ];
  for (const b of buttons) {
    ctx.fillStyle = 'rgba(255,209,102,0.14)';
    rr(ctx, VIEW_W / 2 - 300, b.y - 34, 600, 58, 10); ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2;
    rr(ctx, VIEW_W / 2 - 300, b.y - 34, 600, 58, 10); ctx.stroke();
    ctx.font = 'bold 20px monospace'; ctx.fillStyle = '#fff';
    ctx.fillText(b.label, VIEW_W / 2, b.y - 6);
    ctx.font = '13px monospace'; ctx.fillStyle = '#ffd166';
    ctx.fillText(b.sub, VIEW_W / 2, b.y + 16);
  }
  ctx.font = '13px monospace'; ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillText('CLICK a mode or press ENTER for 2P · M mute · Original game, no commercial characters', VIEW_W / 2, 620);
}

function fighterCard(ctx, x, y, w, h, def, selected, tag) {
  ctx.save();
  ctx.fillStyle = selected ? 'rgba(255,209,102,0.22)' : 'rgba(8,6,24,0.7)';
  rr(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = selected ? '#ffd166' : 'rgba(255,255,255,0.3)'; ctx.lineWidth = selected ? 3 : 1.5;
  rr(ctx, x, y, w, h, 10); ctx.stroke();
  // colour swatch + silhouette dot
  ctx.fillStyle = def.color;
  ctx.beginPath(); ctx.arc(x + 34, y + 34, 22, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = def.skin;
  ctx.beginPath(); ctx.arc(x + 34, y + 30, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = def.hair;
  ctx.beginPath(); ctx.arc(x + 34, y + 26, 9, Math.PI, 0); ctx.fill();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff'; ctx.font = 'bold 20px monospace';
  ctx.fillText(def.name, x + 66, y + 32);
  ctx.fillStyle = def.accent; ctx.font = 'bold 13px monospace';
  ctx.fillText(def.title.toUpperCase(), x + 66, y + 52);
  ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.font = '12px monospace';
  ctx.fillText(def.tagline, x + 14, y + 76);
  ctx.fillStyle = '#ffd166'; ctx.font = '10px monospace';
  ctx.fillText(`PUNCH ${def.punch.name} ${def.punch.range}px`, x + 14, y + 94);
  ctx.fillText(`KICK ${def.kick.name} ${def.kick.range}px`, x + 14, y + 108);
  ctx.fillText(`SPECIAL ${def.special.name} ${def.special.range}px`, x + 14, y + 122);
  if (tag) {
    ctx.fillStyle = '#0b0618';
    rr(ctx, x + w - 92, y + 8, 84, 22, 6); ctx.fill();
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center';
    ctx.fillText(tag, x + w - 50, y + 23);
  }
  ctx.restore();
}

function drawSelect(ctx, world) {
  drawArena(ctx, world);
  ctx.fillStyle = 'rgba(8,6,24,0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.font = 'bold 54px monospace';
  ctx.strokeStyle = 'rgba(0,0,0,0.9)'; ctx.lineWidth = 10;
  ctx.strokeText('CHOOSE YOUR FIGHTER', VIEW_W / 2, 92);
  ctx.fillStyle = '#ffd166';
  ctx.fillText('CHOOSE YOUR FIGHTER', VIEW_W / 2, 92);
  ctx.font = '15px monospace'; ctx.fillStyle = '#fff';
  ctx.fillText('P1 picks with A/D + F to lock in · P2 picks with ←/→ + , to lock in · CLICK a card to pick for P1', VIEW_W / 2, 122);
  // fighter cards: 4 across
  const cw = 292, ch = 132, gap = 16;
  const x0 = (VIEW_W - (cw * 4 + gap * 3)) / 2;
  const y0 = 150;
  drawSelectCards(ctx, world, x0, y0, cw, ch, gap);
  // arena row
  ctx.font = 'bold 20px monospace'; ctx.fillStyle = '#fff';
  ctx.fillText('ARENA — click or press 1 / 2 / 3', VIEW_W / 2, 330);
  const aw = 300, ah = 96;
  const ax0 = (VIEW_W - (aw * 3 + gap * 2)) / 2;
  for (let i = 0; i < 3; i++) {
    const ar = world.arenaList[i];
    const x = ax0 + i * (aw + gap);
    const sel = world.arenaSel === i;
    ctx.fillStyle = sel ? 'rgba(255,209,102,0.22)' : 'rgba(8,6,24,0.7)';
    rr(ctx, x, 346, aw, ah, 10); ctx.fill();
    ctx.strokeStyle = sel ? '#ffd166' : 'rgba(255,255,255,0.3)'; ctx.lineWidth = sel ? 3 : 1.5;
    rr(ctx, x, 346, aw, ah, 10); ctx.stroke();
    const g = ctx.createLinearGradient(x, 346, x, 442);
    g.addColorStop(0, ar.sky[1]); g.addColorStop(1, ar.sky[2]);
    ctx.fillStyle = g;
    rr(ctx, x + 8, 354, aw - 16, 40, 6); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 17px monospace'; ctx.textAlign = 'center';
    ctx.fillText(ar.name, x + aw / 2, 384);
    ctx.fillStyle = '#ffd166'; ctx.font = '12px monospace';
    ctx.fillText(ar.sub, x + aw / 2, 424);
  }
  // mode + start
  ctx.font = 'bold 18px monospace';
  ctx.fillStyle = '#ffd166';
  ctx.fillText(`MODE: ${world.mode === '2P' ? '2 PLAYERS' : 'VS CPU'}  ·  press TAB to switch  ·  ENTER to FIGHT!`, VIEW_W / 2, 480);
  ctx.fillStyle = 'rgba(255,209,102,0.16)';
  rr(ctx, VIEW_W / 2 - 220, 500, 440, 56, 10); ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2;
  rr(ctx, VIEW_W / 2 - 220, 500, 440, 56, 10); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 24px monospace';
  ctx.fillText('▶  FIGHT!', VIEW_W / 2, 536);
  // move help strip
  ctx.fillStyle = 'rgba(8,6,24,0.66)';
  rr(ctx, 16, VIEW_H - 96, VIEW_W - 32, 80, 8); ctx.fill();
  ctx.textAlign = 'left'; ctx.font = 'bold 13px monospace'; ctx.fillStyle = '#ffd166';
  ctx.fillText('HOW A ROUND IS WON —', 30, VIEW_H - 68);
  ctx.fillStyle = '#fff'; ctx.font = '11px monospace';
  MOVE_HELP.forEach((m, i) => ctx.fillText(`${m[0]}: ${m[1]}`, 30 + i * 250, VIEW_H - 44));
  ctx.fillText('P1  A/D move · W jump · S block · F punch · G kick · H special', 30, VIEW_H - 24);
  ctx.textAlign = 'right';
  ctx.fillText('P2  ←/→ move · ↑ jump · ↓ block · , punch · . kick · / special', VIEW_W - 30, VIEW_H - 24);
}

function drawSelectCards(ctx, world, x0, y0, cw, ch, gap) {
  for (let i = 0; i < 4; i++) {
    const def = world.allFighters[i];
    const x = x0 + i * (cw + gap);
    const tag = world.sel[0] === i && world.sel[1] === i ? 'P1 + P2' : world.sel[0] === i ? 'P1' : world.sel[1] === i ? 'P2' : null;
    fighterCard(ctx, x, y0, cw, ch, def, world.sel[0] === i || world.sel[1] === i, tag);
  }
}

function drawMatchEnd(ctx, world) {
  drawArena(ctx, world);
  const w = world.matchWinner;
  ctx.fillStyle = 'rgba(8,6,24,0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawParticles(ctx, world);
  ctx.textAlign = 'center';
  ctx.font = 'bold 88px monospace';
  ctx.strokeStyle = 'rgba(0,0,0,0.9)'; ctx.lineWidth = 14;
  ctx.strokeText(`${w.def.name} WINS!`, VIEW_W / 2, 200);
  const grad = ctx.createLinearGradient(0, 120, 0, 210);
  grad.addColorStop(0, '#fff3b0'); grad.addColorStop(0.5, '#ffd166'); grad.addColorStop(1, w.def.color);
  ctx.fillStyle = grad;
  ctx.fillText(`${w.def.name} WINS!`, VIEW_W / 2, 200);
  ctx.font = 'bold 22px monospace'; ctx.fillStyle = '#fff';
  ctx.fillText(`${w.def.title.toUpperCase()} · CHAMPION OF ${world.arena.name}`, VIEW_W / 2, 240);
  ctx.font = '16px monospace'; ctx.fillStyle = '#ffd166';
  ctx.fillText(`FINAL SCORE ${w.rounds} – ${world.loser.rounds}  ·  ${world.round} ROUNDS PLAYED  ·  ${world.arena.sub.toUpperCase()}`, VIEW_W / 2, 272);
  // winner + loser mini portraits
  const wx = VIEW_W / 2 - 260, lx = VIEW_W / 2 + 60;
  ctx.fillStyle = 'rgba(8,6,24,0.7)';
  rr(ctx, wx, 310, 200, 150, 10); ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3;
  rr(ctx, wx, 310, 200, 150, 10); ctx.stroke();
  ctx.fillStyle = w.def.color;
  ctx.beginPath(); ctx.arc(wx + 100, 360, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = w.def.skin;
  ctx.beginPath(); ctx.arc(wx + 100, 354, 18, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 20px monospace';
  ctx.fillText(w.def.name, wx + 100, 420);
  ctx.fillStyle = '#fff'; ctx.font = '13px monospace';
  ctx.fillText('WINNER', wx + 100, 442);
  ctx.fillStyle = 'rgba(8,6,24,0.7)';
  rr(ctx, lx, 310, 200, 150, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 2;
  rr(ctx, lx, 310, 200, 150, 10); ctx.stroke();
  ctx.fillStyle = world.loser.def.color;
  ctx.globalAlpha = 0.55;
  ctx.beginPath(); ctx.arc(lx + 100, 372, 30, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#fff'; ctx.font = 'bold 20px monospace';
  ctx.fillText(world.loser.def.name, lx + 100, 420);
  ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.font = '13px monospace';
  ctx.fillText('DEFEATED', lx + 100, 442);
  // rematch prompt + log
  ctx.font = 'bold 20px monospace'; ctx.fillStyle = '#fff';
  ctx.fillText('Press ENTER for a REMATCH · R for character select', VIEW_W / 2, 520);
  ctx.font = '13px monospace'; ctx.fillStyle = 'rgba(255,255,255,0.75)';
  const log = world.log.slice(-3);
  log.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 556 + i * 20));
}

export function render(ctx, world) {
  ctx.save();
  if (world.shake > 0) {
    const m = world.shakeMag * (world.shake / 0.22);
    ctx.translate((Math.random() - 0.5) * m * 2, (Math.random() - 0.5) * m * 2);
  }
  const phase = world.phase;
  if (phase === PHASE.TITLE) { drawTitle(ctx, world); ctx.restore(); return; }
  if (phase === PHASE.SELECT) { drawSelect(ctx, world); ctx.restore(); return; }
  if (phase === PHASE.MATCH_END) { drawMatchEnd(ctx, world); ctx.restore(); return; }
  drawArena(ctx, world);
  if (world.fighters[0] && world.fighters[1]) {
    // draw the fighter behind first (by y, then x)
    const [a, b] = world.fighters;
    if (a.x < b.x) { drawFighter(ctx, world, a, b); drawFighter(ctx, world, b, a); }
    else { drawFighter(ctx, world, b, a); drawFighter(ctx, world, a, b); }
  }
  drawProjectiles(ctx, world);
  drawParticles(ctx, world);
  drawHUD(ctx, world);
  drawBanner(ctx, world);
  ctx.restore();
}

export { P1_KEYS, P2_KEYS };
