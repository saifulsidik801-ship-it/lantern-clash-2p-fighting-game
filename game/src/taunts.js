// taunts.js — victory poses + taunts system (v3 NEW)
// A round that ends should READ as ended: the winner strikes a victory pose,
// throws a taunt line, and the crowd answers. The simulation sets the winner's
// state to 'win' and arms the taunt; render.js draws the pose and the line.
//
// Taunt state lives on the world: world.taunt = { text, t } where t counts
// down from TAUNT_TIME. While t > 0 the taunt line is drawn above the winner.

export const TAUNT_TIME = 2.4; // seconds the taunt line stays on screen

// armTaunt(world, winner) — call from endRound: winner strikes the pose and
// picks their taunt line. Returns the taunt text (also stored on the world).
export function armTaunt(world, winner) {
  winner.state = 'win';
  winner.stateT = 0;
  const text = winner.def.taunt || 'You fought well. The crowd disagrees.';
  world.taunt = { text, t: TAUNT_TIME };
  return text;
}

// victoryLine(world) — the line shown on the match-end screen: the winner's
// victory boast, not a generic "PLAYER 1 WINS".
export function victoryLine(winner) {
  return winner.def.victory || `${winner.def.name} takes the night.`;
}

// updateTaunt(world, dt) — tick the taunt timer down; clear when spent.
export function updateTaunt(world, dt) {
  if (!world.taunt) return;
  world.taunt.t -= dt;
  if (world.taunt.t <= 0) world.taunt = null;
}

// tauntAlpha(world) — fade the taunt line in fast, out over its last half-second.
export function tauntAlpha(world) {
  if (!world.taunt) return 0;
  const t = world.taunt.t;
  if (t > TAUNT_TIME - 0.15) return (TAUNT_TIME - t) / 0.15;
  if (t < 0.5) return t / 0.5;
  return 1;
}
