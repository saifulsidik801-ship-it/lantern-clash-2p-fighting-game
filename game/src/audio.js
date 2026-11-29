// LANTERN CLASH — audio: every sound is synthesised with WebAudio, no files.
// A tiny pentatonic pluck loop runs under the fight; hits, blocks, specials and
// the KO gong are built from oscillators and filtered noise.
let ctx = null;
let musicTimer = null;
let muted = false;
let musicOn = false;

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function unlockAudio() { ac(); }
export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }

function tone(freq, dur, type, vol, slideTo, delay = 0) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const t0 = c.currentTime + delay;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(c.destination);
  o.start(t0); o.stop(t0 + dur + 0.02);
}

function noise(dur, vol, filterFreq, delay = 0) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const t0 = c.currentTime + delay;
  const len = Math.max(1, Math.floor(c.sampleRate * dur));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource(); src.buffer = buf;
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = filterFreq; f.Q.value = 0.8;
  const g = c.createGain(); g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f).connect(g).connect(c.destination);
  src.start(t0);
}

export const sfx = {
  punch() { noise(0.09, 0.5, 900); tone(160, 0.1, 'sine', 0.5, 60); },
  kick() { noise(0.14, 0.6, 500); tone(110, 0.16, 'sine', 0.6, 45); },
  block() { tone(1180, 0.08, 'square', 0.16); tone(1760, 0.06, 'square', 0.1, null, 0.02); },
  whiff() { noise(0.08, 0.18, 1800); },
  special() { tone(220, 0.35, 'sawtooth', 0.25, 880); noise(0.3, 0.3, 2400); },
  jump() { tone(300, 0.12, 'sine', 0.15, 520); },
  ko() {
    tone(98, 1.4, 'sine', 0.7, 49); tone(147, 1.2, 'sine', 0.4, 73);
    tone(196, 0.9, 'triangle', 0.3); noise(0.5, 0.25, 300);
  },
  round() { tone(660, 0.09, 'square', 0.2); tone(880, 0.14, 'square', 0.2, null, 0.1); },
  fight() { tone(523, 0.1, 'square', 0.25); tone(784, 0.22, 'square', 0.25, null, 0.1); },
  cheer() { noise(0.9, 0.35, 1200); noise(0.7, 0.25, 900, 0.15); },
  select() { tone(740, 0.07, 'triangle', 0.25); tone(988, 0.1, 'triangle', 0.25, null, 0.06); },
  count() { tone(440, 0.08, 'square', 0.2); },
};

// Pentatonic pluck loop: C D E G A, two bars, quiet under the fight.
const SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
const MELODY = [0, 2, 4, 3, 5, 4, 2, 1, 0, 2, 3, 4, 2, 0, -1, -1];
export function startMusic() {
  if (musicOn || muted) return;
  const c = ac(); if (!c) return;
  musicOn = true;
  let step = 0;
  const tick = () => {
    if (!musicOn) return;
    if (!muted) {
      const n = MELODY[step % MELODY.length];
      if (n >= 0) tone(SCALE[n], 0.5, 'triangle', 0.07);
      if (step % 4 === 0) tone(130.81, 0.6, 'sine', 0.1);
      if (step % 8 === 4) tone(196, 0.4, 'sine', 0.06);
    }
    step += 1;
    musicTimer = setTimeout(tick, 240);
  };
  tick();
}
export function stopMusic() { musicOn = false; if (musicTimer) clearTimeout(musicTimer); }
