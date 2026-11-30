import { playWindowOpen, playWindowClose, playMinimizeSound, playRestoreSound } from './sounds.js?v=20261130b';
// Windows 11 Fluent Window Manager (Mouse + Touch Pointer Events, 8-Way Resize, Aero Snap, Snap Layouts)
const windows = new Map();
let zCounter = 200;
let winSeq = 1;
let focusedWinId = null;
const changeListeners = new Set();

const container = () => document.getElementById('windows-container');
const snapPreview = () => document.getElementById('snap-preview');

export function onWindowsChange(fn) {
  changeListeners.add(fn);
}

function emitChange() {
  changeListeners.forEach(fn => {
    try { fn(getWindows(), focusedWinId); } catch {}
  });
}

export function getWindows() {
  return Array.from(windows.values());
}

export function getFocusedWindowId() {
  return focusedWinId;
}

export function openWindow({ appId, title, icon, width = 880, height = 580, minWidth = 340, minHeight = 240, singleInstance = false, render }) {
  if (singleInstance) {
    const existing = getWindows().find(w => w.appId === appId);
    if (existing) {
      restoreAndFocus(existing.id);
      return existing;
    }
  }

  const id = `win_${winSeq++}`;
  const vw = window.innerWidth;
  const vh = window.innerHeight - 48;
  const w = Math.min(width, vw - 24);
  const h = Math.min(height, vh - 24);
  const offset = (windows.size % 6) * 24;
  const x = Math.max(12, Math.round((vw - w) / 2 + offset - 30));
  const y = Math.max(12, Math.round((vh - h) / 2 + offset - 24));

  const el = document.createElement('div');
  el.className = 'win-window';
  el.id = id;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  el.style.width = `${w}px`;
  el.style.height = `${h}px`;
  el.style.minWidth = `${minWidth}px`;
  el.style.minHeight = `${minHeight}px`;

  el.innerHTML = `
    <div class="win-titlebar">
      <div class="win-title-left">
        <img src="${icon}" alt="" />
        <span class="win-title-text">${title}</span>
      </div>
      <div class="win-controls">
        <button class="win-ctrl-btn min-btn" title="最小化" type="button">
          <svg viewBox="0 0 12 12" width="11" height="11"><line x1="1" y1="6" x2="11" y2="6" stroke="currentColor" stroke-width="1.2"/></svg>
        </button>
        <button class="win-ctrl-btn max-btn" title="最大化" type="button">
          <svg viewBox="0 0 12 12" width="11" height="11"><rect x="1.5" y="1.5" width="9" height="9" fill="none" stroke="currentColor" stroke-width="1.2" rx="1"/></svg>
        </button>
        <button class="win-ctrl-btn close-btn" title="關閉" type="button">
          <svg viewBox="0 0 12 12" width="11" height="11"><path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" stroke-width="1.25"/></svg>
        </button>
        <div class="snap-flyout">
          <div class="snap-layout-card" style="grid-template-columns:1fr 1fr;">
            <button class="snap-zone-btn" data-snap="left" title="貼齊左側" type="button"></button>
            <button class="snap-zone-btn" data-snap="right" title="貼齊右側" type="button"></button>
          </div>
          <div class="snap-layout-card" style="grid-template-columns:2fr 1fr;">
            <button class="snap-zone-btn" data-snap="left-wide" title="左 2/3" type="button"></button>
            <button class="snap-zone-btn" data-snap="right-narrow" title="右 1/3" type="button"></button>
          </div>
          <div class="snap-layout-card" style="grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;">
            <button class="snap-zone-btn" data-snap="left" style="grid-row:span 2;" title="左側" type="button"></button>
            <button class="snap-zone-btn" data-snap="top-right" title="右上" type="button"></button>
            <button class="snap-zone-btn" data-snap="bottom-right" title="右下" type="button"></button>
          </div>
        </div>
      </div>
    </div>
    <div class="win-body"></div>
    <div class="resize-handle rh-n" data-dir="n"></div>
    <div class="resize-handle rh-s" data-dir="s"></div>
    <div class="resize-handle rh-e" data-dir="e"></div>
    <div class="resize-handle rh-w" data-dir="w"></div>
    <div class="resize-handle rh-nw" data-dir="nw"></div>
    <div class="resize-handle rh-se" data-dir="se"></div>
    <div class="resize-handle rh-sw" data-dir="sw"></div>
  `;

  container().appendChild(el);

  const winObj = {
    id, appId, title, icon, el,
    body: el.querySelector('.win-body'),
    maximized: false,
    minimized: false,
    prevRect: { left: x, top: y, width: w, height: h },
    setTitle(newTitle) {
      this.title = newTitle;
      const tEl = el.querySelector('.win-title-text');
      if (tEl) tEl.textContent = newTitle;
      emitChange();
    }
  };

  windows.set(id, winObj);
  setupWindowInteractions(winObj);
  if (render) render(winObj.body, winObj);
  focusWindow(id);
  playWindowOpen();
  return winObj;
}

export function focusWindow(id) {
  const win = windows.get(id);
  if (!win) return;
  windows.forEach(w => w.el.classList.remove('focused'));
  win.el.style.zIndex = ++zCounter;
  win.el.classList.add('focused');
  focusedWinId = id;
  emitChange();
}

export function restoreAndFocus(id) {
  const win = windows.get(id);
  if (!win) return;
  if (win.minimized) {
    clearTimeout(win._minTimer);
    win.minimized = false;
    win.el.classList.remove('minimized-hidden');
    win.el.offsetHeight;
    win.el.classList.add('animating');
    win.el.classList.remove('minimized');
    playRestoreSound();
    win._minTimer = setTimeout(() => win.el.classList.remove('animating'), 250);
  }
  focusWindow(id);
}

export function minimizeWindow(id) {
  const win = windows.get(id);
  if (!win) return;
  clearTimeout(win._minTimer);
  win.minimized = true;
  win.el.classList.add('animating', 'minimized');
  playMinimizeSound();
  win.el.classList.remove('focused');
  if (focusedWinId === id) focusedWinId = null;
  win._minTimer = setTimeout(() => {
    win.el.classList.remove('animating');
    if (win.minimized) win.el.classList.add('minimized-hidden');
  }, 240);
  emitChange();
}

export function minimizeAllWindows() {
  windows.forEach(w => {
    if (!w.minimized) minimizeWindow(w.id);
  });
}

export function toggleMaximize(id) {
  const win = windows.get(id);
  if (!win) return;
  win.el.classList.add('animating');
  if (!win.maximized) {
    win.prevRect = {
      left: win.el.offsetLeft,
      top: win.el.offsetTop,
      width: win.el.offsetWidth,
      height: win.el.offsetHeight
    };
    win.el.style.left = '0px';
    win.el.style.top = '0px';
    win.el.style.width = '100%';
    win.el.style.height = '100%';
    win.el.classList.add('maximized');
    win.maximized = true;
  } else {
    win.el.style.left = `${win.prevRect.left}px`;
    win.el.style.top = `${win.prevRect.top}px`;
    win.el.style.width = `${win.prevRect.width}px`;
    win.el.style.height = `${win.prevRect.height}px`;
    win.el.classList.remove('maximized');
    win.maximized = false;
  }
  setTimeout(() => win.el.classList.remove('animating'), 220);
  focusWindow(id);
}

export function snapWindow(id, zone) {
  const win = windows.get(id);
  if (!win) return;
  const vw = window.innerWidth;
  const vh = window.innerHeight - 48;
  if (!win.maximized) {
    win.prevRect = {
      left: win.el.offsetLeft,
      top: win.el.offsetTop,
      width: win.el.offsetWidth,
      height: win.el.offsetHeight
    };
  }
  win.el.classList.remove('maximized');
  win.maximized = false;
  win.el.classList.add('animating');

  const zones = {
    'left': { l: 0, t: 0, w: vw / 2, h: vh },
    'right': { l: vw / 2, t: 0, w: vw / 2, h: vh },
    'left-wide': { l: 0, t: 0, w: vw * 0.66, h: vh },
    'right-narrow': { l: vw * 0.66, t: 0, w: vw * 0.34, h: vh },
    'top-right': { l: vw / 2, t: 0, w: vw / 2, h: vh / 2 },
    'bottom-right': { l: vw / 2, t: vh / 2, w: vw / 2, h: vh / 2 }
  };
  const r = zones[zone];
  if (r) {
    win.el.style.left = `${Math.round(r.l)}px`;
    win.el.style.top = `${Math.round(r.t)}px`;
    win.el.style.width = `${Math.round(r.w)}px`;
    win.el.style.height = `${Math.round(r.h)}px`;
  }
  setTimeout(() => win.el.classList.remove('animating'), 220);
  focusWindow(id);
}

export function closeWindow(id) {
  const win = windows.get(id);
  if (!win) return;
  try { if (typeof win.onClose === 'function') win.onClose(); } catch {}
  win.el.classList.add('closing');
  playWindowClose();
  windows.delete(id);
  if (focusedWinId === id) {
    const rest = getWindows().filter(w => !w.minimized);
    focusedWinId = rest.length ? rest[rest.length - 1].id : null;
  }
  emitChange();
  setTimeout(() => {
    try { win.el.remove(); } catch {}
  }, 150);
}

function setupWindowInteractions(win) {
  const { el } = win;
  const titlebar = el.querySelector('.win-titlebar');
  const controls = el.querySelector('.win-controls');
  const minBtn = el.querySelector('.min-btn');
  const maxBtn = el.querySelector('.max-btn');
  const closeBtn = el.querySelector('.close-btn');
  const snapFlyout = el.querySelector('.snap-flyout');

  el.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('.win-controls')) focusWindow(win.id);
  });

  // Stop pointerdown from bubbling into titlebar drag when tapping control buttons
  controls.addEventListener('pointerdown', (e) => e.stopPropagation());

  minBtn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    minimizeWindow(win.id);
  });
  maxBtn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    snapFlyout.classList.remove('visible');
    toggleMaximize(win.id);
  });
  closeBtn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    closeWindow(win.id);
  });

  // Snap Layouts Hover Flyout (mouse only, never blocks touch tap!)
  let snapTimer = null;
  const showSnap = (e) => {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    clearTimeout(snapTimer);
    snapTimer = setTimeout(() => snapFlyout.classList.add('visible'), 280);
  };
  const hideSnap = () => {
    clearTimeout(snapTimer);
    snapTimer = setTimeout(() => snapFlyout.classList.remove('visible'), 180);
  };
  maxBtn.addEventListener('pointerenter', showSnap);
  maxBtn.addEventListener('pointerleave', hideSnap);
  snapFlyout.addEventListener('pointerenter', () => clearTimeout(snapTimer));
  snapFlyout.addEventListener('pointerleave', hideSnap);
  snapFlyout.querySelectorAll('.snap-zone-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      snapFlyout.classList.remove('visible');
      snapWindow(win.id, btn.dataset.snap);
    });
  });

  // Double-click titlebar to maximize
  titlebar.addEventListener('dblclick', (e) => {
    if (e.target.closest('.win-controls')) return;
    toggleMaximize(win.id);
  });

  // Unified Mouse + Touch Dragging + Aero Snap via Pointer Events
  titlebar.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (e.target.closest('.win-controls')) return;
    e.preventDefault();
    focusWindow(win.id);

    const startX = e.clientX;
    const startY = e.clientY;
    let initLeft = el.offsetLeft;
    let initTop = el.offsetTop;
    let activeSnap = null;
    const iframes = document.querySelectorAll('iframe');
    iframes.forEach(f => f.style.pointerEvents = 'none');

    try { titlebar.setPointerCapture(e.pointerId); } catch {}

    const onMove = (ev) => {
      if (win.maximized && (Math.abs(ev.clientX - startX) > 6 || Math.abs(ev.clientY - startY) > 6)) {
        const ratio = ev.clientX / window.innerWidth;
        win.maximized = false;
        el.classList.remove('maximized');
        el.style.width = `${win.prevRect.width}px`;
        el.style.height = `${win.prevRect.height}px`;
        initLeft = Math.round(ev.clientX - win.prevRect.width * ratio);
        initTop = Math.max(0, ev.clientY - 18);
      }
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      el.style.left = `${initLeft + dx}px`;
      el.style.top = `${Math.max(0, Math.min(window.innerHeight - 86, initTop + dy))}px`;

      const sp = snapPreview();
      if (ev.clientX <= 14) {
        activeSnap = 'left';
        sp.classList.remove('hidden');
        Object.assign(sp.style, { left: '6px', top: '6px', width: `${window.innerWidth / 2 - 12}px`, height: `${window.innerHeight - 60}px` });
      } else if (ev.clientX >= window.innerWidth - 14) {
        activeSnap = 'right';
        sp.classList.remove('hidden');
        Object.assign(sp.style, { left: `${window.innerWidth / 2 + 6}px`, top: '6px', width: `${window.innerWidth / 2 - 12}px`, height: `${window.innerHeight - 60}px` });
      } else if (ev.clientY <= 8) {
        activeSnap = 'max';
        sp.classList.remove('hidden');
        Object.assign(sp.style, { left: '6px', top: '6px', width: `${window.innerWidth - 12}px`, height: `${window.innerHeight - 60}px` });
      } else {
        activeSnap = null;
        sp.classList.add('hidden');
      }
    };

    const onUp = (ev) => {
      try { titlebar.releasePointerCapture(ev.pointerId); } catch {}
      titlebar.removeEventListener('pointermove', onMove);
      titlebar.removeEventListener('pointerup', onUp);
      titlebar.removeEventListener('pointercancel', onUp);
      iframes.forEach(f => f.style.pointerEvents = '');
      snapPreview().classList.add('hidden');
      if (activeSnap === 'max') toggleMaximize(win.id);
      else if (activeSnap) snapWindow(win.id, activeSnap);
    };

    titlebar.addEventListener('pointermove', onMove);
    titlebar.addEventListener('pointerup', onUp);
    titlebar.addEventListener('pointercancel', onUp);
  });

  // Unified Mouse + Touch 7-Direction Resizing via Pointer Events
  el.querySelectorAll('.resize-handle').forEach(handle => {
    handle.addEventListener('pointerdown', (e) => {
      if (win.maximized) return;
      e.preventDefault();
      e.stopPropagation();
      focusWindow(win.id);

      const dir = handle.dataset.dir;
      const startX = e.clientX;
      const startY = e.clientY;
      const startW = el.offsetWidth;
      const startH = el.offsetHeight;
      const startL = el.offsetLeft;
      const startT = el.offsetTop;
      const minW = parseInt(el.style.minWidth) || 320;
      const minH = parseInt(el.style.minHeight) || 220;
      const iframes = document.querySelectorAll('iframe');
      iframes.forEach(f => f.style.pointerEvents = 'none');

      try { handle.setPointerCapture(e.pointerId); } catch {}

      const onMove = (ev) => {
        const dx = ev.clientX - startX;
        const dy = ev.clientY - startY;
        if (dir.includes('e')) el.style.width = `${Math.max(minW, startW + dx)}px`;
        if (dir.includes('s')) el.style.height = `${Math.max(minH, startH + dy)}px`;
        if (dir.includes('w')) {
          const nw = Math.max(minW, startW - dx);
          el.style.width = `${nw}px`;
          el.style.left = `${startL + (startW - nw)}px`;
        }
        if (dir.includes('n')) {
          const nh = Math.max(minH, startH - dy);
          el.style.height = `${nh}px`;
          el.style.top = `${Math.max(0, startT + (startH - nh))}px`;
        }
      };

      const onUp = (ev) => {
        try { handle.releasePointerCapture(ev.pointerId); } catch {}
        handle.removeEventListener('pointermove', onMove);
        handle.removeEventListener('pointerup', onUp);
        handle.removeEventListener('pointercancel', onUp);
        iframes.forEach(f => f.style.pointerEvents = '');
      };

      handle.addEventListener('pointermove', onMove);
      handle.addEventListener('pointerup', onUp);
      handle.addEventListener('pointercancel', onUp);
    });
  });
}
