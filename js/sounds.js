// Synthesized Windows 11 Fluent System Sounds via Web Audio API (Clear & Audible on all speakers)
let audioCtx = null;
let masterVolume = 0.8;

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

function tone(freq, startOffset, duration, type = 'sine', peak = 0.14, endFreq = null) {
  if (masterVolume <= 0.01) return;
  try {
    const ctx = getCtx();
    if (!ctx) return;
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak * masterVolume, now + Math.min(0.025, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.04);
  } catch {}
}

export function playStartupChime() {
  [277.18, 349.23, 415.30, 523.25, 622.25].forEach((f, i) => {
    tone(f, i * 0.085, 1.4, 'sine', 0.14);
  });
}

export function playShutdownSound() {
  [622.25, 523.25, 415.30, 349.23, 277.18].forEach((f, i) => {
    tone(f, i * 0.085, 0.85, 'sine', 0.14);
  });
}

export function playNotifySound() {
  tone(587.33, 0, 0.25, 'triangle', 0.13);
  tone(880.0, 0.085, 0.35, 'sine', 0.14);
}

export function playClickSound() {
  tone(960, 0, 0.045, 'sine', 0.05, 680);
}

export function playWindowOpen() {
  tone(440, 0, 0.13, 'sine', 0.07, 587.33);
}

export function playWindowClose() {
  tone(523.25, 0, 0.13, 'sine', 0.07, 349.23);
}

export function playMinimizeSound() {
  tone(640, 0, 0.12, 'sine', 0.06, 380);
}

export function playRestoreSound() {
  tone(380, 0, 0.12, 'sine', 0.06, 640);
}

// Clear, unmistakable Windows 11 Critical / Error double-chime (audible on tablet/laptop speakers!)
export function playErrorSound() {
  tone(466.16, 0, 0.16, 'triangle', 0.22, 415.3);
  tone(349.23, 0.01, 0.18, 'sine', 0.18, 311.13);
  tone(392.0, 0.16, 0.24, 'triangle', 0.22, 329.63);
  tone(293.66, 0.17, 0.26, 'sine', 0.18, 261.63);
}

export function playRecycleSound() {
  tone(784, 0, 0.08, 'triangle', 0.09, 520);
  tone(520, 0.06, 0.14, 'sine', 0.08, 340);
}
