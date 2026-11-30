// ============================================================
// Windows 11 Fluent Motion, Visual Effects & Feedback Engine
// ============================================================

const FX_PREFS_KEY = 'win11_fx_prefs_v1';

const DEFAULT_FX_PREFS = {
  speed: 'normal',     // 'normal' | 'fast' | 'smooth' | 'reduced'
  ambience: 'aurora',  // 'aurora' | 'particles' | 'off'
  parallax: true,
  reveal: true,
  ripple: true,
  osd: true
};

export function getFxPrefs() {
  try {
    return { ...DEFAULT_FX_PREFS, ...JSON.parse(localStorage.getItem(FX_PREFS_KEY) || '{}') };
  } catch {
    return { ...DEFAULT_FX_PREFS };
  }
}

export function saveFxPrefs(patch) {
  const next = { ...getFxPrefs(), ...patch };
  localStorage.setItem(FX_PREFS_KEY, JSON.stringify(next));
  applyFxPrefs(next);
  return next;
}

export function applyFxPrefs(p = getFxPrefs()) {
  const html = document.documentElement;
  html.setAttribute('data-fx-speed', p.speed);
  html.setAttribute('data-fx-ambience', p.ambience);
  html.setAttribute('data-fx-parallax', p.parallax && p.speed !== 'reduced' ? 'on' : 'off');
  html.setAttribute('data-fx-reveal', p.reveal ? 'on' : 'off');
  if (!p.parallax || p.speed === 'reduced') {
    html.style.setProperty('--wp-px', '0px');
    html.style.setProperty('--wp-py', '0px');
  }
  syncParticlesState(p.ambience === 'particles' && p.speed !== 'reduced');
}

// ============================================================
// 1. WINDOWS 11 FLOATING OSD PILL (Volume / Brightness / Toggles)
// ============================================================
let osdTimer = null;

function ensureOsdEl() {
  let el = document.getElementById('win11-osd');
  if (!el) {
    el = document.createElement('div');
    el.id = 'win11-osd';
    el.innerHTML = `
      <div class="osd-icon" id="osd-icon"></div>
      <div class="osd-body">
        <div class="osd-head"><span id="osd-label"></span><span class="osd-val" id="osd-val"></span></div>
        <div class="osd-bar-track" id="osd-track"><div class="osd-bar-fill" id="osd-fill"></div></div>
      </div>
    `;
    document.body.appendChild(el);
  }
  return el;
}

const OSD_SVGS = {
  volume: '<svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8h3l4-3.5v11L6 12H3z"/><path d="M13.5 7.2a4.2 4.2 0 0 1 0 5.6"/><path d="M16 4.8a7.4 7.4 0 0 1 0 10.4"/></svg>',
  mute: '<svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8h3l4-3.5v11L6 12H3z"/><path d="M13.5 8l4 4M17.5 8l-4 4"/></svg>',
  brightness: '<svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="10" cy="10" r="3.4"/><path d="M10 2.2v2M10 15.8v2M2.2 10h2M15.8 10h2M4.5 4.5l1.4 1.4M14.1 14.1l1.4 1.4M15.5 4.5l-1.4 1.4M5.9 14.1l-1.4 1.4"/></svg>',
  spark: '<svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M10 2.5l1.9 5.6L17.5 10l-5.6 1.9L10 17.5l-1.9-5.6L2.5 10l5.6-1.9z"/></svg>',
  capslock: '<svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3.5l5.5 6h-3.2v4.2H7.7V9.5H4.5z"/><path d="M7.7 16.5h4.6"/></svg>'
};

export function showOSD({ icon = 'spark', label = '系統', value = null, text = '' }) {
  if (!getFxPrefs().osd) return;
  const el = ensureOsdEl();
  el.querySelector('#osd-icon').innerHTML = OSD_SVGS[icon] || OSD_SVGS.spark;
  el.querySelector('#osd-label').textContent = label;
  const valEl = el.querySelector('#osd-val');
  const track = el.querySelector('#osd-track');
  const fill = el.querySelector('#osd-fill');

  if (typeof value === 'number') {
    const pct = Math.max(0, Math.min(100, Math.round(value)));
    valEl.textContent = text || `${pct}%`;
    track.style.display = '';
    fill.style.width = `${pct}%`;
  } else {
    valEl.textContent = text;
    track.style.display = 'none';
  }

  el.classList.add('show');
  clearTimeout(osdTimer);
  osdTimer = setTimeout(() => el.classList.remove('show'), 1600);
}

// ============================================================
// 2. WALLPAPER AMBIENT LAYERS (Aurora + Interactive Particles)
// ============================================================
let particleRaf = null;
let particlesRunning = false;
let particles = [];
let mouseX = -999;
let mouseY = -999;

function ensureAmbientLayers() {
  const wp = document.getElementById('wallpaper-layer');
  if (!wp) return;
  if (!wp.querySelector('.fx-aurora-layer')) {
    const aurora = document.createElement('div');
    aurora.className = 'fx-aurora-layer';
    aurora.innerHTML = '<div class="fx-aurora-orb orb-1"></div><div class="fx-aurora-orb orb-2"></div><div class="fx-aurora-orb orb-3"></div>';
    wp.appendChild(aurora);
  }
  if (!wp.querySelector('#fx-particles-canvas')) {
    const canvas = document.createElement('canvas');
    canvas.id = 'fx-particles-canvas';
    wp.appendChild(canvas);
  }
}

function syncParticlesState(shouldRun) {
  if (shouldRun && !particlesRunning) {
    startParticles();
  } else if (!shouldRun && particlesRunning) {
    particlesRunning = false;
    if (particleRaf) cancelAnimationFrame(particleRaf);
    particleRaf = null;
  }
}

function startParticles() {
  const canvas = document.getElementById('fx-particles-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const resize = () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  };
  resize();
  window.addEventListener('resize', resize, { passive: true });

  const count = Math.min(44, Math.max(22, Math.floor(window.innerWidth / 34)));
  particles = Array.from({ length: count }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    r: 1.4 + Math.random() * 2.4,
    vx: (Math.random() - 0.5) * 0.35,
    vy: -0.15 - Math.random() * 0.32,
    alpha: 0.22 + Math.random() * 0.45,
    phase: Math.random() * Math.PI * 2
  }));

  particlesRunning = true;
  const tick = (t) => {
    if (!particlesRunning) return;
    if (document.hidden) {
      particleRaf = requestAnimationFrame(tick);
      return;
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const baseRgb = isDark ? '140, 215, 255' : '255, 255, 255';

    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      if (mouseX > 0) {
        const dx = p.x - mouseX;
        const dy = p.y - mouseY;
        const dist = Math.hypot(dx, dy);
        if (dist < 110 && dist > 1) {
          p.x += (dx / dist) * 0.65;
          p.y += (dy / dist) * 0.65;
        }
      }
      if (p.y < -10) { p.y = canvas.height + 10; p.x = Math.random() * canvas.width; }
      if (p.x < -10) p.x = canvas.width + 10;
      if (p.x > canvas.width + 10) p.x = -10;

      const glow = p.alpha * (0.65 + 0.35 * Math.sin(t * 0.002 + p.phase));
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${baseRgb}, ${glow.toFixed(3)})`;
      ctx.fill();
    }
    particleRaf = requestAnimationFrame(tick);
  };
  particleRaf = requestAnimationFrame(tick);
}

export function triggerWallpaperFlash() {
  if (getFxPrefs().speed === 'reduced') return;
  let el = document.querySelector('.fx-wp-flash');
  if (!el) {
    el = document.createElement('div');
    el.className = 'fx-wp-flash';
    document.body.appendChild(el);
  }
  el.classList.add('active');
  setTimeout(() => el.classList.remove('active'), 260);
}

// ============================================================
// 3. VISUAL ALT+TAB SWITCHER OVERLAY
// ============================================================
let altTabHideTimer = null;

export function showAltTabOverlay(wins, selectedIdx, onSelect) {
  let overlay = document.getElementById('win11-alttab-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'win11-alttab-overlay';
    overlay.innerHTML = '<div class="alttab-tray" id="alttab-tray"></div>';
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) hideAltTabOverlay();
    });
    document.body.appendChild(overlay);
  }

  const tray = overlay.querySelector('#alttab-tray');
  tray.innerHTML = wins.map((w, i) => `
    <div class="alttab-card ${i === selectedIdx ? 'selected' : ''}" data-idx="${i}">
      <div class="alttab-card-head">
        <img src="${w.icon}" alt="" />
        <span>${w.title}</span>
      </div>
      <div class="alttab-card-preview">
        <img src="${w.icon}" alt="" />
        ${w.minimized ? '<span class="alttab-card-badge">已最小化</span>' : ''}
      </div>
    </div>
  `).join('');

  tray.querySelectorAll('.alttab-card').forEach(card => {
    card.onclick = () => {
      const idx = Number(card.dataset.idx);
      onSelect(wins[idx]);
      hideAltTabOverlay();
    };
  });

  overlay.classList.add('open');
  clearTimeout(altTabHideTimer);
  altTabHideTimer = setTimeout(() => hideAltTabOverlay(), 1450);
}

export function hideAltTabOverlay() {
  const overlay = document.getElementById('win11-alttab-overlay');
  if (overlay) overlay.classList.remove('open');
}

// ============================================================
// 4. GLOBAL POINTER EFFECTS (Reveal Light, Ripple, Bounce, Parallax)
// ============================================================
export function bounceTaskbarButton(el) {
  if (!el || getFxPrefs().speed === 'reduced') return;
  el.classList.remove('fx-bouncing');
  void el.offsetWidth;
  el.classList.add('fx-bouncing');
  setTimeout(() => el.classList.remove('fx-bouncing'), 500);
}

export function initFxEngine() {
  ensureAmbientLayers();
  applyFxPrefs();

  // Throttled Reveal Light & Wallpaper Parallax
  let moveQueued = false;
  let lastEv = null;
  const REVEAL_SELECTOR = '.qs-tile, .start-app-item, .set-card, .desktop-icon';

  document.addEventListener('pointermove', (e) => {
    lastEv = e;
    mouseX = e.clientX;
    mouseY = e.clientY;
    if (moveQueued) return;
    moveQueued = true;
    requestAnimationFrame(() => {
      moveQueued = false;
      if (!lastEv) return;
      const prefs = getFxPrefs();

      if (prefs.parallax && prefs.speed !== 'reduced') {
        const nx = (lastEv.clientX / Math.max(1, window.innerWidth) - 0.5) * -14;
        const ny = (lastEv.clientY / Math.max(1, window.innerHeight) - 0.5) * -10;
        document.documentElement.style.setProperty('--wp-px', `${nx.toFixed(1)}px`);
        document.documentElement.style.setProperty('--wp-py', `${ny.toFixed(1)}px`);
      }

      if (prefs.reveal) {
        const card = lastEv.target?.closest?.(REVEAL_SELECTOR);
        if (card) {
          const rect = card.getBoundingClientRect();
          card.style.setProperty('--rx', `${(lastEv.clientX - rect.left).toFixed(0)}px`);
          card.style.setProperty('--ry', `${(lastEv.clientY - rect.top).toFixed(0)}px`);
        }
      }
    });
  }, { passive: true });

  // Tactile Ripple & Taskbar Icon Bounce
  document.addEventListener('pointerdown', (e) => {
    const prefs = getFxPrefs();
    if (prefs.speed === 'reduced') return;

    const tbBtn = e.target?.closest?.('.tb-btn, .tb-app-btn');
    if (tbBtn) bounceTaskbarButton(tbBtn);

    if (prefs.ripple) {
      const hit = e.target?.closest?.('button, .qs-tile, .start-app-item, .desktop-icon, .ctx-item, .tb-btn, .tb-app-btn');
      if (hit) {
        const dot = document.createElement('span');
        dot.className = 'fx-ripple-dot';
        dot.style.left = `${e.clientX}px`;
        dot.style.top = `${e.clientY}px`;
        document.body.appendChild(dot);
        setTimeout(() => dot.remove(), 520);
      }
    }
  }, { passive: true });

  // Hook Quick Settings Sliders & Toggles for Live OSD Feedback
  const brightSlider = document.getElementById('qs-brightness');
  if (brightSlider) {
    brightSlider.addEventListener('input', () => {
      showOSD({ icon: 'brightness', label: '螢幕亮度', value: Number(brightSlider.value) });
    });
  }
  const volSlider = document.getElementById('qs-volume');
  if (volSlider) {
    volSlider.addEventListener('input', () => {
      const v = Number(volSlider.value);
      showOSD({ icon: v === 0 ? 'mute' : 'volume', label: '系統音量', value: v });
    });
  }
  document.querySelectorAll('.qs-tile').forEach(tile => {
    tile.addEventListener('click', () => {
      setTimeout(() => {
        const name = tile.querySelector('span')?.textContent?.trim() || '快速設定';
        const active = tile.classList.contains('active');
        showOSD({ icon: 'spark', label: name, text: active ? '已開啟' : '已關閉' });
      }, 20);
    });
  });

  // CapsLock OSD Feedback
  document.addEventListener('keydown', (e) => {
    if (e.key === 'CapsLock') {
      setTimeout(() => {
        const on = e.getModifierState && e.getModifierState('CapsLock');
        showOSD({ icon: 'capslock', label: 'Caps Lock', text: on ? '大寫鎖定：開啟' : '大寫鎖定：關閉' });
      }, 10);
    }
  });
}
