// crowd.js — the night-market crowd: a row of small cheering people
// behind the fighters, plus the hype they feed on. One job: build the
// crowd once per arena from the seeded rng, so it is identical every run.

import { pick, range } from './random.js';

const SHIRTS = ['#ff5d6c', '#2ecc71', '#3498db', '#f1c40f', '#9b59d0', '#ff9a3d', '#1abc9c', '#e74c3c', '#f5f0e6', '#7fb3ff'];
const SKINS = ['#f6c89a', '#e8a06a', '#c98a5a', '#8a5a30', '#ffd9b0'];

export function makeCrowd(rng, count) {
  const people = [];
  for (let i = 0; i < count; i++) {
    const x = 30 + (i / Math.max(1, count - 1)) * 1220 + range(rng, -14, 14);
    people.push({
      x,
      y: 566 + range(rng, -8, 8),
      s: range(rng, 0.85, 1.15),
      shirt: pick(rng, SHIRTS),
      skin: pick(rng, SKINS),
      arm: range(rng, 0, Math.PI * 2),
      cheer: range(rng, 0.6, 1.4),
      lantern: rng() < 0.18,
    });
  }
  return { people, hype: 0.5 };
}

// crowdExcitement — how hard the crowd is cheering right now (0..1).
// The render loop feeds it the world's hype so the arms pump harder
// after a big hit.
export function crowdExcitement(world) {
  return world.hype;
}
