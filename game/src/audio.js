// Harbor Lights Soccer — synthesized sound effects.
// One job: every sound the game makes, built with WebAudio oscillators and
// filtered noise. No audio files, no network: the page stays fully offline.

let audioContext = null;
let muted = false;

function ensureContext() {
  if (audioContext) {
    if (audioContext.state === 'suspended') void audioContext.resume();
    return audioContext;
  }
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  audioContext = new Ctor();
  return audioContext;
}

// Call from a user gesture (kick-off click / key press) so the browser
// allows audio. Safe to call repeatedly.
export function unlockAudio() {
  ensureContext();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone({ frequency, endFrequency, duration, type = 'sine', gain = 0.2, delay = 0 }) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, t0);
  if (endFrequency !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), t0 + duration);
  }
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.05);
}

function noiseBurst({ duration, gain = 0.25, delay = 0, lowpass = 1200 }) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.08);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  source.connect(filter).connect(amp).connect(ctx.destination);
  source.start(t0);
  source.stop(t0 + duration + 0.05);
}

// A soft thump when a foot meets the ball. Louder for a shot.
export function playKick(power = 0.5) {
  tone({ frequency: 150, endFrequency: 70, duration: 0.09, type: 'triangle', gain: 0.1 + power * 0.22 });
  noiseBurst({ duration: 0.06, gain: 0.05 + power * 0.1, lowpass: 900 });
}

// A crisp pass: a short click rather than a thump.
export function playPass() {
  tone({ frequency: 520, endFrequency: 340, duration: 0.06, type: 'square', gain: 0.06 });
}

// Referee's whistle. blasts = 1 for kick-off, 3 for full time.
export function playWhistle(blasts = 1) {
  for (let i = 0; i < blasts; i++) {
    const at = i * 0.32;
    tone({ frequency: 2350, duration: 0.22, type: 'square', gain: 0.055, delay: at });
    tone({ frequency: 2480, duration: 0.22, type: 'square', gain: 0.04, delay: at });
  }
}

// The crowd erupts: a noise swell with a rising cheer underneath.
export function playGoalCheer() {
  noiseBurst({ duration: 1.6, gain: 0.3, lowpass: 1600 });
  tone({ frequency: 392, endFrequency: 784, duration: 0.9, type: 'sine', gain: 0.07, delay: 0.05 });
  tone({ frequency: 523, endFrequency: 1046, duration: 0.9, type: 'sine', gain: 0.05, delay: 0.15 });
  tone({ frequency: 659, endFrequency: 1318, duration: 0.7, type: 'sine', gain: 0.04, delay: 0.25 });
}

// A dull knock when the ball hits a post.
export function playPostClang() {
  tone({ frequency: 1180, endFrequency: 900, duration: 0.18, type: 'triangle', gain: 0.14 });
  tone({ frequency: 1760, duration: 0.1, type: 'sine', gain: 0.06 });
}
