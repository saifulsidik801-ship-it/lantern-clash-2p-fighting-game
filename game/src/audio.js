// audio.js — tiny WebAudio sound: hit thuds, block clinks, the super
// shimmer, and a quiet pentatonic loop under the fight. One job: sound
// only; the game never depends on it (muted by default until a key).

let ctx = null;
let muted = false;
let musicTimer = null;

export function unlockAudio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

export function isMuted() { return muted; }
export function toggleMute() { muted = !muted; if (muted) stopMusic(); }

function tone(freq, dur, type, gain) {
  if (!ctx || muted) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(gain, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  o.connect(g); g.connect(ctx.destination);
  o.start(); o.stop(ctx.currentTime + dur);
}

export function sfxHit() { tone(140, 0.12, 'square', 0.25); tone(70, 0.18, 'sine', 0.35); }
export function sfxBlock() { tone(880, 0.06, 'triangle', 0.2); tone(1320, 0.08, 'triangle', 0.12); }
export function sfxSpecial() { tone(523, 0.1, 'sine', 0.2); tone(784, 0.12, 'sine', 0.2); tone(1046, 0.2, 'sine', 0.18); }
export function sfxKo() { tone(220, 0.3, 'sawtooth', 0.25); tone(110, 0.5, 'sine', 0.3); }

const SCALE = [262, 294, 330, 392, 440, 523];
export function startMusic() {
  if (!ctx || muted || musicTimer) return;
  let i = 0;
  musicTimer = setInterval(() => {
    if (muted) return;
    tone(SCALE[i % SCALE.length], 0.4, 'triangle', 0.05);
    i += (i % 3 === 2) ? 2 : 1;
  }, 420);
}

export function stopMusic() {
  if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
}
