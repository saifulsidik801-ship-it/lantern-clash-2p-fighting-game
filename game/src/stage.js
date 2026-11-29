// stage.js — the night market: sky, moon, string lights, five stalls,
// wooden floor, food smoke, and the warm glow that ties it together.
// One job: the arena. It never fights the fighters: the stalls sit
// behind them, the sky is dark enough for white text, and the floor is
// a calm band so the fighters' feet read.

import { VIEW_W, VIEW_H, GROUND_Y } from './config.js';

// drawSky — deep purple gradient, stars, a crescent moon, and two
// catenary strings of glowing paper lanterns.
export function drawSky(ctx, rng, time) {
  const g = ctx.createLinearGradient(0, 0, 0, 620);
  g.addColorStop(0, '#1a0b2e');
  g.addColorStop(0.55, '#2d1650');
  g.addColorStop(1, '#3d1e63');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, 620);

  // stars
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 70; i++) {
    const x = (i * 173 + 41) % VIEW_W;
    const y = (i * 97 + 23) % 190;
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(time * 1.3 + i));
    ctx.globalAlpha = tw * 0.8;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;

  // crescent moon, top-left, clear of the HUD
  ctx.fillStyle = '#f5eeda';
  ctx.beginPath(); ctx.arc(258, 208, 24, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2d1650';
  ctx.beginPath(); ctx.arc(268, 200, 21, 0, Math.PI * 2); ctx.fill();

  // string lights: two sagging wires with paper lanterns
  drawLanternString(ctx, 0, 130, VIEW_W, 205, 14, time);
  drawLanternString(ctx, 0, 210, VIEW_W, 285, 12, time + 2);
}

function drawLanternString(ctx, x0, y0, x1, y1, n, time) {
  ctx.strokeStyle = 'rgba(20,10,30,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    const x = x0 + (x1 - x0) * t;
    const y = y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * 46;
    ctx.lineTo(x, y);
  }
  ctx.stroke();
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const x = x0 + (x1 - x0) * t;
    const y = y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * 46;
    const sway = Math.sin(time * 0.9 + i * 1.7) * 3;
    drawLantern(ctx, x + sway, y + 16, 15 + (i % 3) * 2, time + i);
  }
}

// drawLantern — one glowing paper lantern: halo, body, ribs, tassel.
export function drawLantern(ctx, x, y, r, time) {
  const glow = ctx.createRadialGradient(x, y, 2, x, y, r * 2.4);
  glow.addColorStop(0, 'rgba(255,190,60,0.55)');
  glow.addColorStop(1, 'rgba(255,190,60,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y, r * 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffb82e';
  ctx.beginPath(); ctx.ellipse(x, y, r * 0.72, r, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.ellipse(x, y, r * 0.4, r * 0.82, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(160,80,0,0.55)'; ctx.lineWidth = 1.5;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath(); ctx.ellipse(x + i * r * 0.28, y, r * 0.5, r * 0.94, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = '#c22a58';
  ctx.fillRect(x - 3, y + r - 2, 6, 9);
}

// drawStalls — five market stalls with striped awnings, signs, counters
// and goods. The fighters stand in front of them; the stalls are the
// stage's identity, so each one is distinct.
export function drawStalls(ctx, arena, time) {
  const n = arena.stalls.length;
  const w = 218, gap = 18;
  const total = n * w + (n - 1) * gap;
  let x = (VIEW_W - total) / 2;
  const top = 300, counterY = 440, counterH = 118;
  for (const stall of arena.stalls) {
    // back wall
    ctx.fillStyle = 'rgba(12,6,24,0.72)';
    ctx.fillRect(x, top + 52, w, counterH + 46);
    // awning: striped, scalloped edge
    const stripeW = w / 5;
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 === 0 ? stall.awning : 'rgba(255,255,255,0.92)';
      ctx.beginPath();
      ctx.moveTo(x + i * stripeW, top);
      ctx.lineTo(x + (i + 1) * stripeW, top);
      ctx.lineTo(x + (i + 1) * stripeW + 6, top + 46);
      ctx.lineTo(x + i * stripeW + 6, top + 46);
      ctx.closePath(); ctx.fill();
    }
    // sign
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 21px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(stall.label, x + w / 2, top + 78);
    // counter
    ctx.fillStyle = '#241534';
    ctx.fillRect(x, counterY, w, counterH);
    ctx.fillStyle = '#3a2350';
    ctx.fillRect(x, counterY, w, 8);
    drawGoods(ctx, stall.goods, x + w / 2, counterY + 52, time);
    // warm light under the awning
    const glow = ctx.createRadialGradient(x + w / 2, counterY + 20, 4, x + w / 2, counterY + 20, 130);
    glow.addColorStop(0, 'rgba(255,190,80,0.20)');
    glow.addColorStop(1, 'rgba(255,190,80,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 20, counterY - 30, w + 40, 170);
    x += w + gap;
  }
}

function drawGoods(ctx, kind, cx, cy, time) {
  ctx.save();
  ctx.translate(cx, cy);
  if (kind === 'skewers') {
    // grill with skewers + rising smoke
    ctx.fillStyle = '#1c1410';
    ctx.fillRect(-52, -6, 104, 26);
    ctx.fillStyle = '#ff7a1a';
    for (let i = 0; i < 4; i++) ctx.fillRect(-44 + i * 24, -10, 14, 6);
    ctx.strokeStyle = '#c98a3a'; ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(-40 + i * 36, -16); ctx.lineTo(-28 + i * 36, -16); ctx.stroke();
      ctx.fillStyle = '#a86a2a';
      ctx.fillRect(-38 + i * 36, -22, 8, 8);
      ctx.fillRect(-30 + i * 36, -22, 8, 8);
    }
    drawSmoke(ctx, 0, -30, time);
  } else if (kind === 'bowls') {
    for (let i = -1; i <= 1; i++) {
      ctx.fillStyle = '#f5f0e6';
      ctx.beginPath(); ctx.arc(i * 34, 4, 15, 0, Math.PI); ctx.fill();
      ctx.fillStyle = '#ff9a3d';
      ctx.beginPath(); ctx.arc(i * 34, 2, 11, 0, Math.PI); ctx.fill();
      drawSmoke(ctx, i * 34, -12, time + i);
    }
  } else if (kind === 'kites') {
    const cols = ['#ff5d6c', '#2ecc71', '#3498db'];
    for (let i = -1; i <= 1; i++) {
      ctx.fillStyle = cols[i + 1];
      ctx.save(); ctx.translate(i * 34, -6); ctx.rotate(i * 0.25);
      ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(13, 0); ctx.lineTo(0, 18); ctx.lineTo(-13, 0); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  } else if (kind === 'cloth') {
    const cols = ['#9b59d0', '#ff5d6c', '#ffd23f'];
    for (let i = -1; i <= 1; i++) {
      ctx.fillStyle = cols[i + 1];
      ctx.fillRect(i * 34 - 13, -18, 26, 36);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(i * 34 - 13, -6, 26, 5);
      ctx.fillRect(i * 34 - 13, 6, 26, 5);
    }
  } else {
    // tea cups
    for (let i = -1; i <= 1; i++) {
      ctx.fillStyle = '#7fb3ff';
      ctx.fillRect(i * 34 - 11, -8, 22, 18);
      ctx.fillStyle = '#d9a05a';
      ctx.fillRect(i * 34 - 11, -8, 22, 5);
      drawSmoke(ctx, i * 34, -14, time + i * 2);
    }
  }
  ctx.restore();
}

function drawSmoke(ctx, x, y, time) {
  ctx.strokeStyle = 'rgba(220,210,200,0.5)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    const ph = time * 0.7 + i * 2.1;
    ctx.beginPath();
    ctx.moveTo(x + Math.sin(ph) * 4, y - i * 8);
    ctx.quadraticCurveTo(x + Math.sin(ph + 1) * 8, y - i * 8 - 6, x + Math.sin(ph + 2) * 5, y - i * 8 - 12);
    ctx.stroke();
  }
}

// drawFloor — wooden planks with a warm glow line where the stalls end
// and the fight begins, plus soft shadows under the crowd.
export function drawFloor(ctx, time) {
  const g = ctx.createLinearGradient(0, GROUND_Y, 0, VIEW_H);
  g.addColorStop(0, '#4a2c14');
  g.addColorStop(1, '#241207');
  ctx.fillStyle = g;
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = 'rgba(255,190,80,0.35)';
  ctx.fillRect(0, GROUND_Y, VIEW_W, 3);
  ctx.strokeStyle = 'rgba(0,0,0,0.3)';
  ctx.lineWidth = 2;
  for (let y = GROUND_Y + 22; y < VIEW_H; y += 26) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VIEW_W, y); ctx.stroke();
  }
  for (let x = 60; x < VIEW_W; x += 140) {
    ctx.beginPath(); ctx.moveTo(x, GROUND_Y + 4); ctx.lineTo(x - 14, VIEW_H); ctx.stroke();
  }
}

// drawCrowd — the people behind the fighters, arms pumping with the
// hype. Each person is a small body with a head, a shirt and raised
// arms; a few hold lanterns.
export function drawCrowd(ctx, crowd, hype, time) {
  for (const p of crowd.people) {
    const pump = 0.5 + hype * 0.5;
    const wave = Math.sin(time * 2.2 * p.cheer + p.arm) * 8 * pump;
    const s = p.s;
    // body
    ctx.fillStyle = p.shirt;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 8 * s, 11 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    // head
    ctx.fillStyle = p.skin;
    ctx.beginPath(); ctx.arc(p.x, p.y - 10 * s, 8 * s, 0, Math.PI * 2); ctx.fill();
    // arms raised
    ctx.strokeStyle = p.skin; ctx.lineWidth = 4 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(p.x - 8 * s, p.y + 2 * s); ctx.lineTo(p.x - 16 * s, p.y - 16 * s + wave); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(p.x + 8 * s, p.y + 2 * s); ctx.lineTo(p.x + 16 * s, p.y - 16 * s - wave); ctx.stroke();
    if (p.lantern) {
      drawLantern(ctx, p.x + 20 * s, p.y - 22 * s, 8 * s, time);
    }
  }
}
