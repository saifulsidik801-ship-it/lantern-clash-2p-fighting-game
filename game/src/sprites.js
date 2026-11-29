// sprites.js — real illustrated fighter sprites (generated PNG sheets).
// One job: load the two sprite sheets and draw one pose of a fighter.
// The sheets are anime illustrations (not code-drawn shapes): Mei the
// lantern dancer and Bara the satay grillmaster, 6 poses each in one
// row — idle, punch, kick, block, KO, win. The magenta background was keyed
// out to real alpha when the sheets were processed, so the PNGs draw
// cleanly over the night market with no chroma key at runtime.
//
// Each pose has a tight crop rect in sheet pixels plus an anchor: the
// fraction across the crop where the body's vertical axis sits (the
// hips, between the feet). The game draws the pose with that anchor at
// the fighter's x and the crop's bottom at the ground, so the fighter
// stands exactly where the world says it stands.

const RECTS = {
  mei: [
    { x: 74, y: 0, w: 158, h: 352, anchor: 0.437 },   // 0 idle
    { x: 312, y: 13, w: 330, h: 339, anchor: 0.376 }, // 1 punch (fan)
    { x: 682, y: 0, w: 331, h: 352, anchor: 0.44 },  // 2 kick
    { x: 1130, y: 6, w: 191, h: 346, anchor: 0.401 }, // 3 block
    { x: 1370, y: 101, w: 390, h: 190, anchor: 0.5 }, // 4 KO sprawled
    { x: 1770, y: 0, w: 223, h: 352, anchor: 0.48 },  // 5 win (fan raised)
  ],
  bara: [
    { x: 49, y: 0, w: 174, h: 352, anchor: 0.497 },   // 0 idle
    { x: 280, y: 13, w: 436, h: 339, anchor: 0.365 }, // 1 punch (skewer)
    { x: 728, y: 1, w: 297, h: 351, anchor: 0.342 },  // 2 kick
    { x: 1115, y: 1, w: 163, h: 351, anchor: 0.497 }, // 3 block
    { x: 1330, y: 156, w: 418, h: 175, anchor: 0.5 }, // 4 KO sprawled
    { x: 1770, y: 0, w: 161, h: 352, anchor: 0.447 }, // 5 win (skewer raised)
  ],
};

// on-screen size, in the game's pre-scale units (the caller scales by
// 1.22 around the feet, so a standing fighter lands ~310px tall on the
// 1280x720 canvas, exactly like the v6 code-drawn fighters). The KO
// sprawl is sized by width instead — it lies flat, so height follows.
const STAND_H = 254;
const KO_W = 214;

const SHEETS = { mei: null, bara: null };
const FLASH_CACHE = new Map();

// loadSprites() — fetch both sheets. Await before the first render;
// shot mode and live mode both wait on this in main.js.
export function loadSprites() {
  const jobs = Object.keys(SHEETS).map((id) => new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => { SHEETS[id] = img; resolve(); };
    img.onerror = () => reject(new Error(`sprite sheet missing: ${id}-sprites.png`));
    img.src = `./assets/${id}-sprites.png`;
  }));
  return Promise.all(jobs);
}

export function spritesReady() {
  return Boolean(SHEETS.mei && SHEETS.bara);
}

// flashSprite(id, pose, accent) — the pose's silhouette filled with the
// fighter's accent colour, for the hit flash. Built once per pose and
// cached; drawn over the normal sprite with an alpha.
function flashSprite(id, pose, accent) {
  const key = `${id}:${pose}:${accent}`;
  const hit = FLASH_CACHE.get(key);
  if (hit) return hit;
  const r = RECTS[id][pose];
  const c = document.createElement('canvas');
  c.width = r.w;
  c.height = r.h;
  const g = c.getContext('2d');
  g.drawImage(SHEETS[id], r.x, r.y, r.w, r.h, 0, 0, r.w, r.h);
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = accent;
  g.fillRect(0, 0, r.w, r.h);
  FLASH_CACHE.set(key, c);
  return c;
}

// drawSpritePose(ctx, id, pose, opts) — draw one pose with its anchor
// at (0,0) and its feet on y=0. The caller translates to the fighter's
// feet and mirrors for player two first. opts: lean (radians, + leans
// forward around the feet), squash (vertical scale around the feet —
// <1 crouches, >1 stretches tall), skew (shear, + twists the top of
// the body away from the opponent), bob (px up), flash (0..1), accent.
// Every transform pivots around the feet, so the ground contact never
// moves: a leaning fighter lunges, a crouching fighter sinks, a
// recoiling fighter is thrown back — none of them float or slide.
// Returns false when the sheet is not loaded yet.
export function drawSpritePose(ctx, id, pose, opts = {}) {
  const img = SHEETS[id];
  if (!img) return false;
  const r = RECTS[id][pose];
  const isKo = pose === 4;
  let dw;
  let dh;
  if (isKo) {
    dw = KO_W;
    dh = (KO_W * r.h) / r.w;
  } else {
    dh = STAND_H;
    dw = (STAND_H * r.w) / r.h;
  }
  const dx = -r.anchor * dw;
  const dy = -dh + (opts.bob || 0);
  ctx.save();
  if (opts.lean) ctx.rotate(opts.lean);
  if (opts.squash && opts.squash !== 1) ctx.scale(1, opts.squash);
  if (opts.skew) ctx.transform(1, 0, opts.skew, 1, 0, 0);
  ctx.drawImage(img, r.x, r.y, r.w, r.h, dx, dy, dw, dh);
  if (opts.flash > 0) {
    ctx.globalAlpha = Math.min(0.55, opts.flash * 2.2);
    ctx.drawImage(flashSprite(id, pose, opts.accent || '#ffd23f'), dx, dy, dw, dh);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  return true;
}
