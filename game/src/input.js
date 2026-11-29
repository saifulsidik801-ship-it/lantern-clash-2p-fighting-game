// input.js — keyboard state for two players plus mouse clicks.
// One job: turn raw key events into per-frame held/pressed answers, and
// hand the game a click position when the player taps the canvas.

const held = new Set();
const pressed = new Set();
let click = null;

export function initInput(canvas) {
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    held.add(e.code);
    pressed.add(e.code);
  });
  window.addEventListener('keyup', (e) => held.delete(e.code));
  canvas.addEventListener('pointerdown', (e) => {
    const r = canvas.getBoundingClientRect();
    click = { x: (e.clientX - r.left) * (canvas.width / r.width), y: (e.clientY - r.top) * (canvas.height / r.height) };
  });
}

export function isHeld(code) { return held.has(code); }
export function wasPressed(code) { return pressed.has(code); }

// readInputs: called once per rendered frame by main.js — a pressed key
// counts for exactly the frame it arrived in, so holding a key never
// machine-guns a punch.
export function readInputs() { pressed.clear(); }
export function endFrame() { /* kept for the main loop's shape */ }

// takeClick: returns the click since the last frame, or null.
export function takeClick() {
  const c = click;
  click = null;
  return c;
}
