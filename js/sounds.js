// Synthesized Windows 11 Fluent Audio via Web Audio API
let audioCtx = null;
let masterVolume = 0.75;

function getCtx() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function setVolume(v) {
  masterVolume = Math.max(0, Math.min(1, v / 100));
}

export function getVolume() {
  return Math.round(masterVolume * 100);
}

// Iconic warm Windows 11 startup chord (Db4 - F4 - Ab4 - C5 - Eb5)
export function playStartupChime() {
  if (masterVolume <= 0.01) return;
  try {
    const ctx = getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [277.18, 349.23, 415.30, 523.25, 622.25];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.085);
      gain.gain.setValueAtTime(0.0001, now + i * 0.085);
      gain.gain.exponentialRampToValueAtTime(0.11 * masterVolume, now + i * 0.085 + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.085 + 1.6);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.085);
      osc.stop(now + i * 0.085 + 1.65);
    });
  } catch {}
}

export function playNotifySound() {
  if (masterVolume <= 0.01) return;
  try {
    const ctx = getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [587.33, 880].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.09);
      gain.gain.setValueAtTime(0.0001, now + i * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.08 * masterVolume, now + i * 0.09 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.09 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.09);
      osc.stop(now + i * 0.09 + 0.38);
    });
  } catch {}
}
