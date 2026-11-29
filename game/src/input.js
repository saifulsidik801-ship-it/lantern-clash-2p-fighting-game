// LANTERN CLASH — input: keyboard state with edge-triggered attacks, plus mouse
// clicks for the title and select screens. Attack keys fire once per press
// (edge), movement keys are held. Prevents the page scrolling on arrows/space.
import { P1_KEYS, P2_KEYS } from './config.js';

const held = new Set();
const pressed = new Set();
let mouse = { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 };

export function initInput(canvas) {
  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Tab'].includes(e.code)) e.preventDefault();
    if (!e.repeat) pressed.add(e.code);
    held.add(e.code);
  });
  window.addEventListener('keyup', (e) => held.delete(e.code));
  window.addEventListener('blur', () => { held.clear(); pressed.clear(); });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - r.left) / r.width) * 1280;
    mouse.y = ((e.clientY - r.top) / r.height) * 720;
  });
  canvas.addEventListener('mousedown', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.clickX = ((e.clientX - r.left) / r.width) * 1280;
    mouse.clickY = ((e.clientY - r.top) / r.height) * 720;
    mouse.clicked = true;
  });
}

function keysToInput(map) {
  return {
    left: held.has(map.left), right: held.has(map.right),
    jump: held.has(map.jump), block: held.has(map.block),
    punch: pressed.has(map.punch), kick: pressed.has(map.kick), special: pressed.has(map.special),
  };
}

export function readInputs() {
  const p1 = keysToInput(P1_KEYS);
  const p2 = keysToInput(P2_KEYS);
  return [p1, p2];
}

export function endFrame() { pressed.clear(); mouse.clicked = false; }

export function wasPressed(code) { return pressed.has(code); }
export function isHeld(code) { return held.has(code); }

export function takeClick() {
  if (!mouse.clicked) return null;
  mouse.clicked = false;
  return { x: mouse.clickX, y: mouse.clickY };
}

export function mousePos() { return { x: mouse.x, y: mouse.y }; }
