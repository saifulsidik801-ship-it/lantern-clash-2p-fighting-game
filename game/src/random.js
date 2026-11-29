// random.js — a tiny seeded RNG so every screenshot is reproducible.
// One job: deterministic pseudo-random numbers from a seed. The game
// never calls Math.random for anything visible in a shot; shots pass a
// seed and the crowd, the stage and the floats all come out identical.

// mulberry32: small, fast, good enough for decoration.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// pick one item from a list with the rng.
export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

// a number in [min, max).
export function range(rng, min, max) {
  return min + rng() * (max - min);
}
