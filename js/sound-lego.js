// Small sound effects, made in the browser with Web Audio (no audio files, nothing to license or download).
// Each recipe only describes the sound: (audio context, output, start time, options).
const noiseCache = new WeakMap();
function noise(ctx) {
  if (!noiseCache.has(ctx)) {
    const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noiseCache.set(ctx, buffer);
  }
  return noiseCache.get(ctx);
}

/** Loudness that jumps up and fades out. */
function fade(ctx, out, at, peak, length, attack = 0.001) {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(peak, at + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  gain.connect(out);
  return gain;
}

function tone(ctx, out, at, { type = 'sine', from, to = from, peak, length }) {
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(from, at);
  osc.frequency.exponentialRampToValueAtTime(to, at + length);
  osc.connect(fade(ctx, out, at, peak, length));
  osc.start(at);
  osc.stop(at + length);
}

function hiss(ctx, out, at, { filter = 'bandpass', from, to = from, q = 1, peak, length, attack }) {
  const source = ctx.createBufferSource(), shape = ctx.createBiquadFilter();
  source.buffer = noise(ctx);
  shape.type = filter;
  shape.Q.value = q;
  shape.frequency.setValueAtTime(from, at);
  shape.frequency.exponentialRampToValueAtTime(to, at + length);
  source.connect(shape).connect(fade(ctx, out, at, peak, length, attack));
  source.start(at, Math.random() * 0.4);
  source.stop(at + length);
}

/** One plastic brick pressed onto another: a light touch, then the snap. */
function snap(ctx, out, at, pitch = 1) {
  hiss(ctx, out, at, { from: 3800 * pitch, q: 1.5, peak: 0.18, length: 0.018 });
  const hit = at + 0.028;
  hiss(ctx, out, hit, { from: 2600 * pitch, q: 1.2, peak: 0.6, length: 0.03 });
  tone(ctx, out, hit, { type: 'triangle', from: 1250 * pitch, to: 900 * pitch, peak: 0.22, length: 0.045 });
  tone(ctx, out, hit, { from: 300 * pitch, to: 170 * pitch, peak: 0.4, length: 0.07 });
}

export const recipes = {
  /** A landmark is built: a few bricks snap together, each a little higher. */
  build(ctx, out, at, { bricks = 4 } = {}) {
    for (let i = 0; i < bricks; i++) snap(ctx, out, at + i * 0.12 + Math.random() * 0.015, 0.9 + i * 0.07);
  },
  /** The globe turns: one tiny click, like a brick wheel passing a stud. */
  tick(ctx, out, at, { strength = 0.5 } = {}) {
    const pitch = 0.92 + Math.random() * 0.16;
    hiss(ctx, out, at, { from: 2200 * pitch, q: 2, peak: 0.22 + 0.3 * strength, length: 0.018 });
    tone(ctx, out, at, { type: 'triangle', from: 620 * pitch, to: 420 * pitch, peak: 0.12 + 0.14 * strength, length: 0.03 });
  },
  /** The pointer is on a landmark: a brick comes loose, then a soft note slides up as the landmark rises. */
  hover(ctx, out, at) {
    hiss(ctx, out, at, { from: 3200, q: 1.5, peak: 0.14, length: 0.016 });
    tone(ctx, out, at + 0.01, { from: 392, to: 587, peak: 0.2, length: 0.17 });
    tone(ctx, out, at + 0.01, { type: 'triangle', from: 784, to: 1175, peak: 0.05, length: 0.12 });
  },
  /** A landmark is chosen: a warm two-note pop, then soft air while the camera flies in. */
  open(ctx, out, at) {
    tone(ctx, out, at, { from: 523, peak: 0.42, length: 0.22 });
    tone(ctx, out, at + 0.09, { from: 784, peak: 0.4, length: 0.38 });
    hiss(ctx, out, at + 0.05, { filter: 'lowpass', from: 350, to: 1100, peak: 0.12, length: 0.95, attack: 0.4 });
  },
};

const KEY = 'sound-off';
let off = false;
try { off = !!localStorage.getItem(KEY); } catch { /* storage blocked */ }
let ctx, master;

export const isMuted = () => off;
export function setMuted(value) {
  off = value;
  if (master) master.gain.value = off ? 0 : 0.5;
  try { off ? localStorage.setItem(KEY, '1') : localStorage.removeItem(KEY); } catch { /* storage blocked */ }
}

/** Only call this after the user has done something: browsers block sound before that. */
export function play(name, options) {
  if (off) return;
  try {
    if (!ctx) {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    }
    const start = () => recipes[name](ctx, master, ctx.currentTime + 0.01, options);
    if (ctx.state === 'running') start();
    else ctx.resume().then(start, () => {});
  } catch (err) { console.warn('sound', err); } // a missing sound should never break the app
}
