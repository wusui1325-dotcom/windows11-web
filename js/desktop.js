import { t, onLangChange, applyStaticTranslations } from './i18n.js?v=20261130c';
import { listFolder, createFile, onFSChange } from './fs.js?v=20261130c';
import { getUserProfile, resetOobe, runBootSequence } from './oobe.js?v=20261130c';
import { playStartupChime, playNotifySound, playShutdownSound } from './sounds.js?v=20261130c';
import { ICONS } from './icons.js?v=20261130c';
import { triggerWallpaperFlash } from './fx.js?v=20261130c';

const THEME_KEY = 'win11_wusper_theme_v1';
const WP_KEY = 'win11_wusper_wp_v1';
const ACCENT_KEY = 'win11_wusper_accent_v1';
const PREFS_KEY = 'win11_wusper_prefs_v1';

export const WALLPAPERS = [
  { id: 'bloom-light', name: 'Windows 11 Bloom (淺色)', src: 'assets/wallpapers/bloom-light.jpg' },
  { id: 'bloom-dark', name: 'Windows 11 Bloom (深色)', src: 'assets/wallpapers/bloom-dark.jpg' },
  { id: 'glow', name: 'Glow', src: 'assets/wallpapers/glow.jpg' },
  { id: 'motion', name: 'Captured Motion', src: 'assets/wallpapers/motion.jpg' },
  { id: 'sunrise', name: 'Sunrise', src: 'assets/wallpapers/sunrise.jpg' },
  { id: 'flow', name: 'Flow', src: 'assets/wallpapers/flow.jpg' }
];

export const ACCENT_COLORS = [
  { name: 'Windows 藍', hex: '#0067c0' },
  { name: '天空藍', hex: '#0078d4' },
  { name: '靛紫', hex: '#6b69d6' },
  { name: '翡翠綠', hex: '#107c10' },
  { name: '珊瑚紅', hex: '#d13438' },
  { name: '琥珀橘', hex: '#ca5010' },
  { name: '玫瑰粉', hex: '#c239b3' },
  { name: '石墨灰', hex: '#4c566a' }
];

const notifications = [];
let openAppFn = null;

export function getPrefs() {
  try {
    return {
      clock24h: true,
      taskbarAlign: 'center',
      showWidgets: true,
      showSearch: true,
      showTaskView: true,
      notifyEnabled: true,
      chromeProxyDefault: true,
      ...JSON.parse(localStorage.getItem(PREFS_KEY) || '{}')
    };
  } catch {
    return { clock24h: true, taskbarAlign: 'center', showWidgets: true, showSearch: true, showTaskView: true, notifyEnabled: true, chromeProxyDefault: true };
  }
}

export function savePrefs(patch) {
  const next = { ...getPrefs(), ...patch };
  localStorage.setItem(PREFS_KEY, JSON.stringify(next));
  applyPrefs(next);
  return next;
}

export function applyPrefs(p = getPrefs()) {
  const tb = document.getElementById('taskbar');
  const wBtn = document.getElementById('tb-widgets-btn');
  const sBtn = document.getElementById('tb-search-btn');
  const tvBtn = document.getElementById('tb-taskview-btn');
  if (wBtn) wBtn.style.display = p.showWidgets ? '' : 'none';
  if (sBtn) sBtn.style.display = p.showSearch ? '' : 'none';
  if (tvBtn) tvBtn.style.display = p.showTaskView ? '' : 'none';
  if (tb) {
    tb.style.gridTemplateColumns = p.taskbarAlign === 'left' ? 'auto 1fr auto' : '1fr auto 1fr';
    const center = document.getElementById('tb-center');
    if (center) center.style.justifyContent = p.taskbarAlign === 'left' ? 'flex-start' : 'center';
  }
}

export function getAccent() {
  return localStorage.getItem(ACCENT_KEY) || '#0067c0';
}

export function setAccent(hex) {
  localStorage.setItem(ACCENT_KEY, hex);
  document.documentElement.style.setProperty('--accent', hex);
  document.documentElement.style.setProperty('--accent-hover', hex);
}

export function getTheme() {
  return localStorage.getItem(THEME_KEY) || 'light';
}

export function setTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem(THEME_KEY, theme);
  const darkTile = document.querySelector('[data-qs="darkmode"]');
  if (darkTile) darkTile.classList.toggle('active', theme === 'dark');
  const curWp = getWallpaper();
  if (theme === 'dark' && curWp === 'assets/wallpapers/bloom-light.jpg') {
    setWallpaper('assets/wallpapers/bloom-dark.jpg');
  } else if (theme === 'light' && curWp === 'assets/wallpapers/bloom-dark.jpg') {
    setWallpaper('assets/wallpapers/bloom-light.jpg');
  }
}

export function getWallpaper() {
  return localStorage.getItem(WP_KEY) || 'assets/wallpapers/bloom-light.jpg';
}

export function setWallpaper(src) {
  localStorage.setItem(WP_KEY, src);
  const el = document.getElementById('wallpaper-layer');
  if (el) {
    el.style.backgroundImage = `url('${src}')`;
    triggerWallpaperFlash();
  }
}

export function showToast(title, message, icon = 'assets/icons/start.png') {
  if (!getPrefs().notifyEnabled) return;
  playNotifySound();
  notifications.unshift({ title, message, time: new Date().toLocaleTimeString('zh-HK', { hour: '2-digit', minute: '2-digit' }) });
  renderNotifications();

  const wrap = document.getElementById('toast-container');
  if (!wrap) return;
  const el = document.createElement('div');
  el.className = 'win-toast';
  el.innerHTML = `<img src="${icon}" alt="" /><div class="win-toast-body"><strong>${title}</strong><p>${message}</p></div>`;
  wrap.appendChild(el);
  setTimeout(() => {
    el.style.transition = 'opacity 0.25s ease, transform 0.25s ease';
    el.style.opacity = '0';
    el.style.transform = 'translateX(30px)';
    setTimeout(() => el.remove(), 260);
  }, 4200);
}

export function renderNotifications() {
  const list = document.getElementById('notif-list');
  if (!list) return;
  if (!notifications.length) {
    list.innerHTML = '<div class="notif-empty">沒有新通知</div>';
    return;
  }
  list.innerHTML = notifications.map(n => `
    <div class="notif-card">
      <strong>${n.title} <span style="float:right;font-weight:400;opacity:0.6;">${n.time}</span></strong>
      <span>${n.message}</span>
    </div>
  `).join('');
}

export function clearNotifications() {
  notifications.length = 0;
  renderNotifications();
}

export function showContextMenu(x, y, items) {
  const menu = document.getElementById('context-menu');
  menu.innerHTML = '';
  items.forEach(item => {
    if (item === 'sep') {
      const sep = document.createElement('div');
      sep.className = 'ctx-sep';
      menu.appendChild(sep);
      return;
    }
    const btn = document.createElement('button');
    btn.className = 'ctx-item';
    btn.type = 'button';
    btn.innerHTML = `<span style="display:flex;align-items:center;opacity:0.85;">${item.icon || ''}</span><span>${item.label}</span>`;
    btn.onclick = () => {
      hideContextMenu();
      item.action();
    };
    menu.appendChild(btn);
  });
  menu.classList.remove('hidden');
  const mw = menu.offsetWidth || 210;
  const mh = menu.offsetHeight || 220;
  menu.style.left = `${Math.min(x, window.innerWidth - mw - 8)}px`;
  menu.style.top = `${Math.min(y, window.innerHeight - mh - 56)}px`;
}

export function hideContextMenu() {
  document.getElementById('context-menu')?.classList.add('hidden');
}

export function showLockScreen() {
  const lock = document.getElementById('lock-screen');
  const login = document.getElementById('lock-login');
  const profile = getUserProfile();
  document.getElementById('login-username').textContent = profile.name;
  document.getElementById('start-user-name').textContent = profile.name;
  lock.classList.remove('hidden', 'login-mode');
  login.classList.add('hidden');
  document.getElementById('login-pin-input').value = '';
}

export function triggerPowerAction(action) {
  const power = document.getElementById('power-screen');
  const text = document.getElementById('power-screen-text');
  if (action === 'lock' || action === 'sleep') {
    showLockScreen();
    return;
  }
  playShutdownSound();
  power.classList.remove('hidden');
  text.textContent = action === 'restart' ? '正在重新啟動' : '正在關機';
  setTimeout(() => {
    if (action === 'restart') {
      power.classList.add('hidden');
      runBootSequence({ forceOobe: false, onComplete: () => showLockScreen() });
    } else {
      text.textContent = '已關機 — 按一下任意處重新開機';
      power.querySelector('.win11-spinner').style.display = 'none';
      const wake = () => {
        power.removeEventListener('click', wake);
        power.querySelector('.win11-spinner').style.display = '';
        power.classList.add('hidden');
        runBootSequence({ forceOobe: false, onComplete: () => showLockScreen() });
      };
      power.addEventListener('click', wake);
    }
  }, 1800);
}

export function initDesktop(openApp) {
  openAppFn = openApp;
  setTheme(getTheme());
  setAccent(getAccent());
  setWallpaper(getWallpaper());
  applyPrefs();
  applyStaticTranslations();
  onLangChange(() => renderDesktopIcons());

  const oobeBar = document.getElementById('oobe-bottom-bar');
  if (oobeBar) {
    oobeBar.innerHTML = `<span title="網路已連線">${ICONS.wifi}</span><span title="音量">${ICONS.volumeHigh}</span>`;
  }

  const profile = getUserProfile();
  document.getElementById('start-user-name').textContent = profile.name;
  document.getElementById('login-username').textContent = profile.name;

  const lock = document.getElementById('lock-screen');
  const lockCover = document.getElementById('lock-cover');
  const lockLogin = document.getElementById('lock-login');
  const revealLogin = () => {
    if (lock.classList.contains('hidden') || lock.classList.contains('login-mode')) return;
    lock.classList.add('login-mode');
    lockLogin.classList.remove('hidden');
    setTimeout(() => document.getElementById('login-pin-input')?.focus(), 200);
  };
  lockCover.onclick = revealLogin;
  let lockSwipeY = null;
  lockCover.addEventListener('pointerdown', (e) => { lockSwipeY = e.clientY; });
  lockCover.addEventListener('pointerup', (e) => {
    if (lockSwipeY !== null && lockSwipeY - e.clientY > 40) revealLogin();
    lockSwipeY = null;
  });
  document.addEventListener('keydown', (e) => {
    if (!lock.classList.contains('hidden') && !lock.classList.contains('login-mode')) {
      revealLogin();
    } else if (!lock.classList.contains('hidden') && e.key === 'Enter') {
      unlockDesktop();
    }
  });

  function unlockDesktop() {
    lock.style.opacity = '0';
    playStartupChime();
    setTimeout(() => {
      lock.classList.add('hidden');
      lock.style.opacity = '';
      document.getElementById('desktop-env').classList.remove('hidden');
    }, 450);
  }

  document.getElementById('login-submit-btn').onclick = unlockDesktop;
  document.getElementById('login-signin-btn').onclick = unlockDesktop;
  document.getElementById('lock-power-btn').onclick = () => triggerPowerAction('restart');
  document.getElementById('lock-replay-oobe').onclick = () => {
    resetOobe();
    lock.classList.add('hidden');
    runBootSequence({
      forceOobe: true,
      onComplete: () => {
        document.getElementById('desktop-env').classList.remove('hidden');
        document.getElementById('start-user-name').textContent = getUserProfile().name;
      }
    });
  };

  renderDesktopIcons();
  onFSChange(renderDesktopIcons);

  const area = document.getElementById('desktop-area');
  const marquee = document.getElementById('marquee-box');

  area.addEventListener('mousedown', (e) => {
    hideContextMenu();
    if (e.target.closest('.desktop-icon')) return;
    document.querySelectorAll('.desktop-icon.selected').forEach(el => el.classList.remove('selected'));
    if (e.button !== 0) return;

    const sx = e.clientX;
    const sy = e.clientY;
    marquee.classList.remove('hidden');
    marquee.style.left = `${sx}px`;
    marquee.style.top = `${sy}px`;
    marquee.style.width = '0px';
    marquee.style.height = '0px';

    const onMove = (ev) => {
      const l = Math.min(sx, ev.clientX);
      const t = Math.min(sy, ev.clientY);
      const w = Math.abs(ev.clientX - sx);
      const h = Math.abs(ev.clientY - sy);
      Object.assign(marquee.style, { left: `${l}px`, top: `${t}px`, width: `${w}px`, height: `${h}px` });
      const mr = { left: l, top: t, right: l + w, bottom: t + h };
      document.querySelectorAll('.desktop-icon').forEach(ic => {
        const r = ic.getBoundingClientRect();
        const hit = !(r.right < mr.left || r.left > mr.right || r.bottom < mr.top || r.top > mr.bottom);
        ic.classList.toggle('selected', hit);
      });
    };
    const onUp = () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      marquee.classList.add('hidden');
    };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  });

  area.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    showContextMenu(e.clientX, e.clientY, [
      { icon: ICONS.refresh, label: t('refresh'), action: () => renderDesktopIcons() },
      'sep',
      { icon: ICONS.globe, label: t('openChrome'), action: () => openAppFn('chrome') },
      { icon: ICONS.terminal, label: t('openTerminal'), action: () => openAppFn('terminal') },
      { icon: ICONS.apps, label: t('openStore'), action: () => openAppFn('store') },
      { icon: ICONS.forward, label: t('run') + ' (Alt+R)', action: () => openAppFn('run') },
      { icon: ICONS.file, label: t('newTextFile'), action: () => {
        const f = createFile('Desktop', { name: `新增文件 ${Date.now().toString().slice(-3)}.txt`, type: 'text', content: '' });
        openAppFn('notepad', { folder: 'Desktop', file: f });
      }},
      'sep',
      { icon: ICONS.darkmode, label: getTheme() === 'dark' ? '切換至淺色模式' : '切換至深色模式', action: () => setTheme(getTheme() === 'dark' ? 'light' : 'dark') },
      { icon: ICONS.personalize, label: t('personalize'), action: () => openAppFn('settings', { tab: 'personalize' }) },
      { icon: ICONS.system, label: t('displaySettings'), action: () => openAppFn('settings', { tab: 'system' }) }
    ]);
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('#context-menu')) hideContextMenu();
  });
}

export function renderDesktopIcons() {
  const container = document.getElementById('desktop-icons');
  if (!container) return;
  const binItems = listFolder('RecycleBin');
  const desktopFiles = listFolder('Desktop');

  const fixedIcons = [
    { name: t('thisPc'), icon: 'assets/icons/thispc.png', action: () => openAppFn('explorer', { folder: 'Documents' }) },
    { name: t('recycleBin'), icon: binItems.length ? 'assets/icons/bin-full.png' : 'assets/icons/bin-empty.png', action: () => openAppFn('explorer', { folder: 'RecycleBin' }) },
    { name: 'Google Chrome', icon: 'assets/icons/chrome.svg', action: () => openAppFn('chrome') },
    { name: t('explorer'), icon: 'assets/icons/explorer.png', action: () => openAppFn('explorer') },
    { name: 'Microsoft Store', icon: 'assets/icons/store.png', action: () => openAppFn('store') },
    { name: t('settings'), icon: 'assets/icons/settings.png', action: () => openAppFn('settings') },
    { name: t('terminal'), icon: 'assets/icons/terminal.png', action: () => openAppFn('terminal') },
    { name: t('paint'), icon: 'assets/icons/paint.png', action: () => openAppFn('paint') }
  ];

  container.innerHTML = '';
  const all = [
    ...fixedIcons,
    ...desktopFiles.map(f => ({
      name: f.name,
      icon: f.type === 'image' ? f.src : 'assets/icons/txt.svg',
      action: () => {
        if (f.type === 'image') openAppFn('photos', { src: f.src });
        else openAppFn('notepad', { folder: 'Desktop', file: f });
      }
    }))
  ];

  all.forEach(item => {
    const el = document.createElement('div');
    el.className = 'desktop-icon';
    el.innerHTML = `<img src="${item.icon}" alt="" /><span>${item.name}</span>`;
    el.onclick = (e) => {
      e.stopPropagation();
      document.querySelectorAll('.desktop-icon.selected').forEach(n => n.classList.remove('selected'));
      el.classList.add('selected');
    };
    el.ondblclick = (e) => {
      e.stopPropagation();
      item.action();
    };
    container.appendChild(el);
  });
}
