// Ojek Kilat — sounds: every effect is a small WebAudio synthesis, so the
// game ships no audio files. Audio starts only after a user gesture;
// in bot and shot modes it stays silent.
let context = null;
let muted = false;

function ensureContext() {
  if (context === null) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    context = new AudioContext();
  }
  if (context.state === 'suspended') void context.resume();
  return context;
}

export function unlockAudio() {
  ensureContext();
}

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

// One short tone: a frequency that slides to another over `duration`.
function tone(startFreq, endFreq, duration, type, gainValue, delay = 0) {
  if (muted) return;
  const ctx = ensureContext();
  if (ctx === null) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(startFreq, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFreq), t0 + duration);
  gain.gain.setValueAtTime(gainValue, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

// A burst of filtered noise, for crashes.
function noise(duration, gainValue) {
  if (muted) return;
  const ctx = ensureContext();
  if (ctx === null) return;
  const length = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(gainValue, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  source.connect(gain);
  gain.connect(ctx.destination);
  source.start();
}

export const sounds = {
  coin() {
    tone(880, 880, 0.07, 'sine', 0.16);
    tone(1318, 1318, 0.1, 'sine', 0.16, 0.06);
  },
  star() {
    tone(523, 523, 0.08, 'triangle', 0.18);
    tone(659, 659, 0.08, 'triangle', 0.18, 0.07);
    tone(784, 784, 0.14, 'triangle', 0.18, 0.14);
  },
  nearMiss() {
    tone(300, 900, 0.16, 'sine', 0.12);
  },
  crash() {
    noise(0.35, 0.3);
    tone(160, 40, 0.35, 'sawtooth', 0.22);
  },
  wave() {
    tone(392, 392, 0.09, 'triangle', 0.16);
    tone(523, 523, 0.09, 'triangle', 0.16, 0.09);
    tone(659, 659, 0.16, 'triangle', 0.16, 0.18);
  },
  boost() {
    tone(200, 700, 0.25, 'sawtooth', 0.08);
  },
  gameOver() {
    tone(392, 392, 0.16, 'triangle', 0.18);
    tone(330, 330, 0.16, 'triangle', 0.18, 0.16);
    tone(262, 196, 0.4, 'triangle', 0.18, 0.32);
  },
};
