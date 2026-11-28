// Synthesized Windows 11 Fluent System Sounds via Web Audio API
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

function tone(freq, startOffset, duration, type = 'sine', peak = 0.08, endFreq = null) {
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
    gain.gain.exponentialRampToValueAtTime(peak * masterVolume, now + Math.min(0.03, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  } catch {}
}

// 1. Windows 11 Startup Chord (Db4 - F4 - Ab4 - C5 - Eb5)
export function playStartupChime() {
  [277.18, 349.23, 415.30, 523.25, 622.25].forEach((f, i) => {
    tone(f, i * 0.085, 1.5, 'sine', 0.1);
  });
}

// 2. Windows 11 Shutdown / Logoff Descending Chord
export function playShutdownSound() {
  [622.25, 523.25, 415.30, 349.23, 277.18].forEach((f, i) => {
    tone(f, i * 0.09, 0.9, 'sine', 0.09);
  });
}

// 3. Windows 11 Notification Chime
export function playNotifySound() {
  tone(587.33, 0, 0.28, 'triangle', 0.075);
  tone(880.0, 0.085, 0.36, 'sine', 0.085);
}

// 4. Subtle Fluent UI Click / Toggle
export function playClickSound() {
  tone(920, 0, 0.045, 'sine', 0.035, 640);
}

// 5. Window Open (soft airy rising fifth)
export function playWindowOpen() {
  tone(440, 0, 0.14, 'sine', 0.045, 587.33);
}

// 6. Window Close (soft gentle descending tone)
export function playWindowClose() {
  tone(523.25, 0, 0.14, 'sine', 0.045, 349.23);
}

// 7. Window Minimize (gentle downward sweep)
export function playMinimizeSound() {
  tone(620, 0, 0.12, 'sine', 0.035, 360);
}

// 8. Window Restore (gentle upward sweep)
export function playRestoreSound() {
  tone(380, 0, 0.12, 'sine', 0.035, 640);
}

// 9. Windows 11 Critical / Error Double Tone
export function playErrorSound() {
  tone(220, 0, 0.16, 'triangle', 0.09, 195);
  tone(175, 0.14, 0.24, 'triangle', 0.09, 155);
}

// 10. Recycle Bin Delete / Empty Crisp Chime
export function playRecycleSound() {
  tone(784, 0, 0.07, 'triangle', 0.05, 520);
  tone(520, 0.06, 0.12, 'sine', 0.045, 330);
}
