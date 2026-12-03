// audio.js — every sound is generated in code with WebAudio: an engine hum
// that follows the car's speed, countdown beeps, a pickup blip and a crash
// thud. No sound files, no network. Audio starts on the first key or click,
// so the browser's autoplay rules are never fought.

let ctx = null;
let engineOsc = null;
let engineGain = null;
let muted = false;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineOsc.frequency.value = 55;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 700;
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    engineOsc.connect(filter);
    filter.connect(engineGain);
    engineGain.connect(ctx.destination);
    engineOsc.start();
  } catch {
    ctx = null;
  }
}

export function setEngine(speedNorm, racing) {
  if (!ctx || !engineOsc || !engineGain) return;
  const target = muted || !racing ? 0 : 0.035 + speedNorm * 0.05;
  engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
  engineOsc.frequency.setTargetAtTime(55 + speedNorm * 165, ctx.currentTime, 0.08);
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function blip(freq, dur, type, vol) {
  if (!ctx || muted) return;
  try {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type || 'square';
    o.frequency.value = freq;
    g.gain.setValueAtTime(vol || 0.12, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    o.connect(g);
    g.connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + dur);
  } catch { /* sound is decoration, never a crash */ }
}

export function beep(final) {
  blip(final ? 1320 : 880, final ? 0.35 : 0.16, 'square', 0.14);
}

export function pickup() {
  blip(660, 0.09, 'sine', 0.16);
  setTimeout(() => blip(990, 0.12, 'sine', 0.16), 70);
}

export function crash() {
  if (!ctx || muted) return;
  try {
    const dur = 0.25;
    const buf = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    const g = ctx.createGain();
    g.gain.value = 0.3;
    src.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);
    src.start();
  } catch { /* sound is decoration */ }
}
