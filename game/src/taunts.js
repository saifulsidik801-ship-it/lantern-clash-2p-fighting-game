// taunts.js — the winner's one-liner after a K.O. One job: the words.
// The world picks one at random when a round ends; render.js puts it
// on a solid dark pill so it never fights the lanterns behind it.

export const TAUNTS = [
  '“Too slow — the lanterns saw it first!”',
  '“The grill stays hot. You do not.”',
  '“My fan writes the ending.”',
  '“Next round, bring a bigger appetite.”',
  '“The night market remembers this one.”',
  '“That skewer was sharper than your guard.”',
];

export function pickTaunt(rng) {
  return TAUNTS[Math.floor(rng() * TAUNTS.length)];
}
