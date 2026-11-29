// effects.js — everything that makes a hit FEEL like a hit: the
// multi-layer starburst, the particle spray, the speed lines, the
// guard arc, the flying fan, and the floating combat text. One job:
// juice. The world decides when a hit lands; this decides what it
// looks like. Every float sits in clear sky or on a solid dark chip —
// never over a stall sign or a lantern.

import { drawFanProjectile } from './fighters.js';

// drawImpact — a layered starburst at (x,y): a bright core, an inner
// star, outer spikes, and a shockwave ring. `t` is 0..1 through the hit.
export function drawImpact(ctx, x, y, t, scale) {
  const s = scale || 1;
  const core = Math.max(0.1, 1 - t);
  // shockwave ring
  ctx.strokeStyle = `rgba(255,210,63,${0.8 * core})`;
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(x, y, (20 + t * 70) * s, 0, Math.PI * 2); ctx.stroke();
  // outer spikes
  ctx.fillStyle = `rgba(255,150,30,${0.9 * core})`;
  star(ctx, x, y, 8, (46 - t * 14) * s, (20 - t * 6) * s, t * 0.4);
  // inner star
  ctx.fillStyle = `rgba(255,210,63,${core})`;
  star(ctx, x, y, 6, (30 - t * 8) * s, (13 - t * 4) * s, -t * 0.3);
  // core
  ctx.fillStyle = `rgba(255,245,200,${core})`;
  ctx.beginPath(); ctx.arc(x, y, (14 - t * 5) * s, 0, Math.PI * 2); ctx.fill();
}

function star(ctx, x, y, points, outer, inner, rot) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i / (points * 2)) * Math.PI * 2 + rot;
    const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill();
}

// drawSpeedLines — short radial streaks around a hit, for motion.
export function drawSpeedLines(ctx, x, y, t) {
  ctx.strokeStyle = `rgba(255,255,255,${0.7 * (1 - t)})`;
  ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.4;
    const r0 = 52 + t * 26, r1 = 78 + t * 34;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0);
    ctx.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1);
    ctx.stroke();
  }
}

// drawGuard — the block that READS: a big bright arc in front of the
// blocker, with a rim and a spark where the fist lands.
export function drawGuard(ctx, x, y, facing, t) {
  const cx = x + facing * 52;
  const cy = y - 128;
  // arc glow
  ctx.strokeStyle = 'rgba(127,212,255,0.35)';
  ctx.lineWidth = 18;
  ctx.beginPath(); ctx.arc(cx, cy, 62, -1.1, 1.1); ctx.stroke();
  // arc rim
  ctx.strokeStyle = '#bfe9ff';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(cx, cy, 62, -1.1, 1.1); ctx.stroke();
  // inner arc
  ctx.strokeStyle = 'rgba(127,212,255,0.8)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, 46, -1.0, 1.0); ctx.stroke();
  // spark at the contact point
  const sx = cx + facing * 58, sy = cy;
  drawImpact(ctx, sx, sy, Math.min(1, t * 2), 0.55);
}

// drawProjectile — the fan disc in flight, with a spark trail behind it.
export function drawProjectile(ctx, pr, def, time) {
  // trail
  for (let i = 1; i <= 5; i++) {
    const tx = pr.x - Math.sign(pr.vx) * i * 18;
    const ty = pr.y + Math.sin(time * 6 + i) * 4;
    ctx.fillStyle = `rgba(255,143,176,${0.5 - i * 0.08})`;
    ctx.beginPath(); ctx.arc(tx, ty, 7 - i, 0, Math.PI * 2); ctx.fill();
  }
  drawFanProjectile(ctx, pr.x, pr.y, def, time);
}

// drawFloat — one floating combat label. kind: 'dmg' (gold, bold),
// 'block' (ice blue), 'hits' (pink, on a dark chip), 'taunt' (on a
// solid dark pill). x,y are the anchor; the text rises and fades.
export function drawFloat(ctx, fl) {
  const p = fl.t / fl.life;
  const y = fl.y - p * 46;
  const alpha = p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (fl.kind === 'dmg') {
    ctx.font = '900 44px Georgia, serif';
    const w = ctx.measureText(fl.text).width + 30;
    ctx.fillStyle = 'rgba(12,6,24,0.85)';
    roundRect(ctx, fl.x - w / 2, y - 30, w, 60, 10); ctx.fill();
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2.5;
    roundRect(ctx, fl.x - w / 2, y - 30, w, 60, 10); ctx.stroke();
    ctx.lineWidth = 7; ctx.strokeStyle = '#1c1410';
    ctx.strokeText(fl.text, fl.x, y);
    ctx.fillStyle = '#ffd23f';
    ctx.fillText(fl.text, fl.x, y);
  } else if (fl.kind === 'block') {
    ctx.font = '900 34px Georgia, serif';
    ctx.lineWidth = 6; ctx.strokeStyle = '#0a2030';
    ctx.strokeText(fl.text, fl.x, y);
    ctx.fillStyle = '#7fd4ff';
    ctx.fillText(fl.text, fl.x, y);
  } else if (fl.kind === 'hits') {
    ctx.font = '900 34px Georgia, serif';
    const w = ctx.measureText(fl.text).width + 28;
    ctx.fillStyle = 'rgba(12,6,24,0.88)';
    roundRect(ctx, fl.x - w / 2, y - 24, w, 48, 10); ctx.fill();
    ctx.strokeStyle = '#ff5d8f'; ctx.lineWidth = 3;
    roundRect(ctx, fl.x - w / 2, y - 24, w, 48, 10); ctx.stroke();
    ctx.fillStyle = '#ff8fb0';
    ctx.fillText(fl.text, fl.x, y);
  } else {
    ctx.font = 'italic bold 26px Georgia, serif';
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(fl.text, fl.x, y);
  }
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// drawParticles — the spray from a hit: small glowing dots with gravity.
export function drawParticles(ctx, particles) {
  for (const p of particles) {
    const a = 1 - p.t / p.life;
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
