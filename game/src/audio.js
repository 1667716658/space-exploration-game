// Synthesised sound: no audio files. A soft cabin hum plus event chimes.
let ctx = null, master = null, muted = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    const hum = ctx.createOscillator(), humGain = ctx.createGain();
    hum.type = 'sine'; hum.frequency.value = 72; humGain.gain.value = 0.035;
    hum.connect(humGain); humGain.connect(master); hum.start();
  } catch { ctx = null; }
}
export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
function tone(freq, dur, type = 'sine', vol = 0.16, when = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + when;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
}
export function playEvent(type) {
  if (!ctx) return;
  if (type === 'scan') { tone(880, 0.35, 'sine', 0.12); tone(1320, 0.4, 'sine', 0.08, 0.12); }
  else if (type === 'discovery') [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.5, 'triangle', 0.15, i * 0.11));
  else if (type === 'survey-open') tone(440, 0.3, 'triangle', 0.12);
  else if (type === 'hit') tone(90, 0.35, 'sawtooth', 0.2);
  else if (type === 'cache') { tone(660, 0.2, 'triangle', 0.14); tone(990, 0.3, 'triangle', 0.12, 0.1); }
  else if (type === 'flare') tone(196, 0.8, 'sawtooth', 0.1);
  else if (type === 'win') [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.7, 'triangle', 0.16, i * 0.14));
  else if (type === 'lose') [330, 262, 196].forEach((f, i) => tone(f, 0.7, 'sine', 0.14, i * 0.22));
  else if (type === 'start') { tone(523, 0.3, 'triangle', 0.12); tone(784, 0.4, 'triangle', 0.12, 0.12); }
}
