// Every sound is synthesised with WebAudio: no audio files, nothing to load.
// Water laps on a slow loop, and each event gets a small honest noise.

let ctx = null;
let master = null;
let muted = false;
let waterStarted = false;

function ensure() {
  if (ctx) return true;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  return true;
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.5;
}

function tone(freq, dur, type = "sine", gain = 0.16, slideTo = null, delay = 0) {
  if (!ensure()) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur, filterFreq, gain = 0.2, delay = 0) {
  if (!ensure()) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = filterFreq;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

export function startWater() {
  if (waterStarted || !ensure()) return;
  waterStarted = true;
  const len = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    last = last * 0.98 + (Math.random() * 2 - 1) * 0.02;
    data[i] = last * 3;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 420;
  const g = ctx.createGain();
  g.gain.value = 0.12;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.14;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.05;
  lfo.connect(lfoGain).connect(g.gain);
  src.connect(filter).connect(g).connect(master);
  src.start();
  lfo.start();
}

export const sfx = {
  cast() { noise(0.35, 1400, 0.12); tone(520, 0.3, "sine", 0.05, 240); },
  splash() { noise(0.4, 900, 0.28); tone(300, 0.25, "sine", 0.08, 120); },
  nibble() { tone(880, 0.09, "sine", 0.07); },
  bite() { tone(1180, 0.16, "triangle", 0.18); noise(0.25, 1100, 0.2); },
  reel() { tone(1900 + Math.random() * 500, 0.05, "square", 0.025); },
  snap() { noise(0.15, 3000, 0.3); tone(1500, 0.3, "sawtooth", 0.08, 300); },
  escape() { noise(0.5, 700, 0.22); tone(420, 0.4, "sine", 0.08, 180); },
  catch(rare) {
    tone(523, 0.22, "triangle", 0.16);
    tone(659, 0.22, "triangle", 0.16, null, 0.12);
    tone(784, 0.34, "triangle", 0.18, null, 0.24);
    if (rare) tone(1046, 0.5, "triangle", 0.18, null, 0.38);
    noise(0.5, 800, 0.18);
  },
  coin() { tone(1568, 0.12, "square", 0.06); tone(2093, 0.2, "square", 0.06, null, 0.07); },
  dusk() { tone(392, 0.7, "sine", 0.12); tone(330, 0.9, "sine", 0.12, null, 0.35); },
};
