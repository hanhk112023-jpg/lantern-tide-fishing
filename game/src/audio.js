// Tiny WebAudio synth: cast whoosh, plop, bite blip, reel clicks, catch chime.
// No audio files; everything is oscillators and filtered noise.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, dur, type = "sine", gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const t = a.currentTime + delay;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(a.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}

function noise(dur, filterFreq, gain = 0.1, delay = 0) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const t = a.currentTime + delay;
  const len = Math.max(1, Math.floor(a.sampleRate * dur));
  const buf = a.createBuffer(1, len, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.createBufferSource(); src.buffer = buf;
  const filter = a.createBiquadFilter();
  filter.type = "bandpass"; filter.frequency.value = filterFreq; filter.Q.value = 0.8;
  const g = a.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(a.destination);
  src.start(t);
}

export const sfx = {
  cast()  { noise(0.35, 900, 0.08); tone(320, 0.3, "sine", 0.03, 640); },
  plop()  { tone(420, 0.16, "sine", 0.14, 120); noise(0.12, 500, 0.06); },
  nibble(){ tone(880, 0.07, "triangle", 0.05); },
  bite()  { tone(1180, 0.1, "square", 0.06); tone(1560, 0.14, "square", 0.06, null, 0.09); noise(0.2, 1400, 0.08); },
  reel()  { noise(0.05, 2400, 0.035); },
  splash(){ noise(0.4, 700, 0.14); tone(300, 0.3, "sine", 0.08, 90); },
  snap()  { tone(1400, 0.12, "sawtooth", 0.08, 200); },
  catch() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.28, "triangle", 0.11, null, i * 0.09)); },
  coin()  { tone(1320, 0.09, "square", 0.05); tone(1760, 0.16, "square", 0.05, null, 0.07); },
  buy()   { tone(784, 0.12, "triangle", 0.1); tone(1047, 0.2, "triangle", 0.1, null, 0.09); },
};
