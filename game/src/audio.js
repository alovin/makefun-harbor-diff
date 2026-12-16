// Tiny WebAudio bleeps for Harbor Ledger. No audio files, no network:
// every sound is a short oscillator envelope made on the spot.

let ctx = null;
let enabled = true;

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, start, dur, type = 'sine', gain = 0.12) {
  const ac = ensureContext();
  if (!ac || !enabled) return;
  const t0 = ac.currentTime + start;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export const sound = {
  get enabled() {
    return enabled;
  },
  toggle() {
    enabled = !enabled;
    if (enabled) this.click();
    return enabled;
  },
  click() {
    tone(660, 0, 0.07, 'triangle', 0.06);
  },
  found(streak = 1) {
    const base = 523.25 * Math.pow(2, Math.min(streak - 1, 7) / 12);
    tone(base, 0, 0.16, 'sine', 0.14);
    tone(base * 1.5, 0.07, 0.22, 'sine', 0.12);
  },
  wrong() {
    tone(196, 0, 0.18, 'square', 0.05);
    tone(147, 0.05, 0.22, 'square', 0.045);
  },
  hint() {
    tone(880, 0, 0.12, 'triangle', 0.08);
    tone(1174.66, 0.09, 0.16, 'triangle', 0.07);
  },
  complete() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, i * 0.11, 0.3, 'triangle', 0.11));
  },
  tick() {
    tone(1046.5, 0, 0.05, 'sine', 0.05);
  },
};
