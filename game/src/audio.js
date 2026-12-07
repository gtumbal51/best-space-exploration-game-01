// Procedural WebAudio: engine hum, scan ping, discovery chime. No audio files.
let ctx = null;
let muted = false;
let engineOsc = null;
let engineGain = null;

export function initAudio() {
  if (ctx) return;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    engineOsc = ctx.createOscillator();
    engineGain = ctx.createGain();
    engineOsc.type = 'sawtooth';
    engineOsc.frequency.value = 52;
    engineGain.gain.value = 0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 220;
    engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
    engineOsc.start();
  } catch { ctx = null; }
}
export function setEngine(level) {
  if (!ctx || muted) return;
  engineGain.gain.setTargetAtTime(level * 0.035, ctx.currentTime, 0.08);
  engineOsc.frequency.setTargetAtTime(52 + level * 46, ctx.currentTime, 0.08);
}
function tone(freq, dur, type = 'sine', vol = 0.08, when = 0, slide = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + when;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t); o.stop(t + dur + 0.02);
}
export const sfx = {
  scan: () => { tone(880, 0.5, 'sine', 0.06, 0, 660); tone(1320, 0.4, 'sine', 0.03, 0.12); },
  discover: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.35, 'triangle', 0.07, i * 0.09)),
  dock: () => { tone(196, 0.3, 'triangle', 0.08); tone(294, 0.4, 'triangle', 0.08, 0.14); },
  hurt: () => tone(110, 0.25, 'square', 0.06, 0, -60),
  buy: () => { tone(988, 0.12, 'square', 0.04); tone(1319, 0.2, 'square', 0.04, 0.09); },
  warn: () => tone(440, 0.18, 'square', 0.045),
  win: () => [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.6, 'triangle', 0.08, i * 0.13)),
};
export function toggleMute() { muted = !muted; if (muted && engineGain) engineGain.gain.value = 0; return muted; }
