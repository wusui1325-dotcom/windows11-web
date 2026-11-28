import { getWindows, getFocusedWindowId, onWindowsChange, restoreAndFocus, minimizeWindow, minimizeAllWindows } from './wm.js';
import { getTheme, setTheme, clearNotifications, triggerPowerAction, showToast } from './desktop.js';
import { setVolume } from './sounds.js';

let calDate = new Date();
let openAppRef = null;
let appRegistryRef = null;

export function closeAllFlyouts() {
  ['start-menu', 'quick-settings', 'calendar-panel', 'widgets-panel'].forEach(id => {
    document.getElementById(id)?.classList.remove('open');
  });
  document.getElementById('power-popup')?.classList.add('hidden');
  document.getElementById('taskview-overlay')?.classList.add('hidden');
}

function toggleFlyout(id) {
  const el = document.getElementById(id);
  const wasOpen = el.classList.contains('open');
  closeAllFlyouts();
  if (!wasOpen) el.classList.add('open');
}

export function initTaskbar(appRegistry, openApp) {
  appRegistryRef = appRegistry;
  openAppRef = openApp;

  const pinnedIds = ['explorer', 'chrome', 'settings', 'notepad', 'calculator', 'terminal', 'paint'];

  function renderTaskbarApps() {
    const wrap = document.getElementById('tb-apps');
    const wins = getWindows();
    const focusedId = getFocusedWindowId();

    const activeAppIds = [...new Set([...pinnedIds, ...wins.map(w => w.appId)])];
    wrap.innerHTML = '';

    activeAppIds.forEach(appId => {
      const app = appRegistry[appId];
      if (!app) return;
      const appWins = wins.filter(w => w.appId === appId);
      const isRunning = appWins.length > 0;
      const isFocused = appWins.some(w => w.id === focusedId && !w.minimized);

      const btn = document.createElement('button');
      btn.className = `tb-icon-btn ${isRunning ? 'running' : ''} ${isFocused ? 'focused active' : ''}`;
      btn.title = app.title;
      btn.type = 'button';
      btn.innerHTML = `<img src="${app.icon}" alt="${app.title}" />`;
      btn.onclick = () => {
        closeAllFlyouts();
        if (!isRunning) {
          openApp(appId);
        } else if (isFocused) {
          minimizeWindow(appWins[appWins.length - 1].id);
        } else {
          restoreAndFocus(appWins[appWins.length - 1].id);
        }
      };
      wrap.appendChild(btn);
    });
  }

  onWindowsChange(renderTaskbarApps);
  renderTaskbarApps();

  // Start Menu pinned & all apps
  const pinnedGrid = document.getElementById('start-pinned-grid');
  const allAppsList = document.getElementById('start-all-apps-list');
  const recGrid = document.getElementById('start-recommended-grid');

  Object.values(appRegistry).forEach(app => {
    const tile = document.createElement('button');
    tile.className = 'start-app-tile';
    tile.type = 'button';
    tile.innerHTML = `<img src="${app.icon}" alt="" /><span>${app.title}</span>`;
    tile.onclick = () => { closeAllFlyouts(); openApp(app.id); };
    pinnedGrid.appendChild(tile);

    const row = document.createElement('button');
    row.className = 'start-list-row';
    row.type = 'button';
    row.innerHTML = `<img src="${app.icon}" alt="" /><span>${app.title}</span>`;
    row.onclick = () => { closeAllFlyouts(); openApp(app.id); };
    allAppsList.appendChild(row);
  });

  const recItems = [
    { title: 'Google Chrome', sub: '最近新增 · 瀏覽器', icon: 'assets/icons/chrome.svg', app: 'chrome' },
    { title: '歡迎使用 Windows 11.txt', sub: '桌面 · 文字文件', icon: 'assets/icons/txt.svg', app: 'notepad' },
    { title: '系統設定', sub: '個人化與深色模式', icon: 'assets/icons/settings.png', app: 'settings' },
    { title: 'Windows 終端機', sub: 'PowerShell / CMD', icon: 'assets/icons/terminal.png', app: 'terminal' }
  ];
  recGrid.innerHTML = '';
  recItems.forEach(item => {
    const btn = document.createElement('button');
    btn.className = 'start-rec-item';
    btn.type = 'button';
    btn.innerHTML = `<img src="${item.icon}" alt="" /><div class="start-rec-info"><strong>${item.title}</strong><small>${item.sub}</small></div>`;
    btn.onclick = () => { closeAllFlyouts(); openApp(item.app); };
    recGrid.appendChild(btn);
  });

  // Start menu view toggles & search
  const mainView = document.getElementById('start-main-view');
  const allView = document.getElementById('start-all-apps-view');
  const searchRes = document.getElementById('start-search-results');
  const searchInput = document.getElementById('start-search-input');

  document.getElementById('start-all-apps-btn').onclick = () => {
    mainView.classList.add('hidden');
    allView.classList.remove('hidden');
  };
  document.getElementById('start-back-btn').onclick = () => {
    allView.classList.add('hidden');
    mainView.classList.remove('hidden');
  };

  searchInput.oninput = () => {
    const q = searchInput.value.trim().toLowerCase();
    if (!q) {
      searchRes.classList.add('hidden');
      mainView.classList.remove('hidden');
      allView.classList.add('hidden');
      return;
    }
    mainView.classList.add('hidden');
    allView.classList.add('hidden');
    searchRes.classList.remove('hidden');
    const matches = Object.values(appRegistry).filter(a =>
      a.title.toLowerCase().includes(q) || a.id.includes(q) || (a.keywords || '').toLowerCase().includes(q)
    );
    searchRes.innerHTML = matches.length
      ? matches.map(a => `<button class="start-list-row" data-app="${a.id}" type="button"><img src="${a.icon}" alt="" /><span>${a.title}</span></button>`).join('')
      : `<div style="padding:20px;color:var(--text-muted);text-align:center;">找不到符合「${q}」的應用程式</div>`;
    searchRes.querySelectorAll('[data-app]').forEach(b => {
      b.onclick = () => { closeAllFlyouts(); openApp(b.dataset.app); };
    });
  };

  // Start / Search / Widgets / Quick Settings / Calendar / Show Desktop buttons
  document.getElementById('tb-start-btn').onclick = (e) => {
    e.stopPropagation();
    toggleFlyout('start-menu');
    searchInput.value = '';
    searchInput.oninput();
  };
  document.getElementById('tb-search-btn').onclick = (e) => {
    e.stopPropagation();
    toggleFlyout('start-menu');
    setTimeout(() => searchInput.focus(), 80);
  };
  document.getElementById('tb-widgets-btn').onclick = (e) => {
    e.stopPropagation();
    toggleFlyout('widgets-panel');
  };
  document.getElementById('tb-quick-btn').onclick = (e) => {
    e.stopPropagation();
    toggleFlyout('quick-settings');
  };
  document.getElementById('tb-clock-btn').onclick = (e) => {
    e.stopPropagation();
    renderCalendar();
    toggleFlyout('calendar-panel');
  };
  document.getElementById('tb-show-desktop').onclick = () => {
    closeAllFlyouts();
    minimizeAllWindows();
  };

  // Task View
  document.getElementById('tb-taskview-btn').onclick = (e) => {
    e.stopPropagation();
    const ov = document.getElementById('taskview-overlay');
    const wasOpen = !ov.classList.contains('hidden');
    closeAllFlyouts();
    if (!wasOpen) {
      const grid = document.getElementById('taskview-grid');
      const wins = getWindows();
      grid.innerHTML = wins.length ? '' : '<div style="color:#ddd;">目前沒有開啟的視窗</div>';
      wins.forEach(w => {
        const card = document.createElement('div');
        card.className = 'tv-card';
        card.innerHTML = `<div class="tv-card-head"><img src="${w.icon}" alt="" /><span>${w.title}</span></div><div class="tv-card-body">${w.minimized ? '已最小化' : '執行中'} — 點擊切換</div>`;
        card.onclick = () => {
          ov.classList.add('hidden');
          restoreAndFocus(w.id);
        };
        grid.appendChild(card);
      });
      ov.classList.remove('hidden');
    }
  };
  document.getElementById('taskview-overlay').onclick = (e) => {
    if (e.target.id === 'taskview-overlay') e.target.classList.add('hidden');
  };

  // Language switcher
  const langBtn = document.getElementById('tb-lang-btn');
  langBtn.onclick = () => {
    const cur = langBtn.querySelector('span').textContent;
    langBtn.querySelector('span').textContent = cur === '中' ? 'ENG' : '中';
  };

  // Power popup in Start Menu
  const powerPopup = document.getElementById('power-popup');
  document.getElementById('start-power-btn').onclick = (e) => {
    e.stopPropagation();
    powerPopup.classList.toggle('hidden');
  };
  powerPopup.querySelectorAll('[data-power]').forEach(btn => {
    btn.onclick = () => {
      closeAllFlyouts();
      triggerPowerAction(btn.dataset.power);
    };
  });

  // Quick Settings Tiles & Sliders
  document.querySelectorAll('.qs-tile').forEach(tile => {
    tile.onclick = () => {
      const key = tile.dataset.qs;
      if (key === 'darkmode') {
        setTheme(getTheme() === 'dark' ? 'light' : 'dark');
        return;
      }
      tile.classList.toggle('active');
      if (key === 'nightlight') {
        document.getElementById('nightlight-overlay').style.opacity = tile.classList.contains('active') ? '1' : '0';
      } else if (key === 'airplane' && tile.classList.contains('active')) {
        document.querySelector('[data-qs="wifi"]')?.classList.remove('active');
        showToast('飛航模式', '已開啟飛航模式，無線網路已暫停。');
      }
    };
  });

  document.getElementById('qs-brightness').oninput = (e) => {
    const val = Number(e.target.value);
    document.getElementById('brightness-overlay').style.opacity = String((100 - val) / 100);
  };
  document.getElementById('qs-volume').oninput = (e) => {
    const val = Number(e.target.value);
    setVolume(val);
    document.getElementById('qs-vol-icon').textContent = val === 0 ? '🔇' : val < 45 ? '🔉' : '🔊';
  };
  document.getElementById('qs-open-settings').onclick = () => { closeAllFlyouts(); openApp('settings'); };
  document.getElementById('clear-notifs-btn').onclick = clearNotifications;

  // Widgets quick launch buttons
  document.querySelectorAll('[data-open-app]').forEach(btn => {
    btn.onclick = () => { closeAllFlyouts(); openApp(btn.dataset.openApp); };
  });

  // Calendar nav
  document.getElementById('cal-prev').onclick = () => { calDate.setMonth(calDate.getMonth() - 1); renderCalendar(); };
  document.getElementById('cal-next').onclick = () => { calDate.setMonth(calDate.getMonth() + 1); renderCalendar(); };

  // Close flyouts when clicking outside
  document.addEventListener('mousedown', (e) => {
    if (!e.target.closest('.flyout-panel') && !e.target.closest('.taskbar')) {
      closeAllFlyouts();
    }
  });

  // Live Clock & System monitor in Widgets
  updateClock();
  setInterval(updateClock, 1000);
  setInterval(() => {
    const cpu = 12 + Math.floor(Math.random() * 22);
    const ram = 38 + Math.floor(Math.random() * 10);
    const cb = document.getElementById('w-cpu-bar');
    const rb = document.getElementById('w-ram-bar');
    if (cb) { cb.style.width = `${cpu}%`; document.getElementById('w-cpu-val').textContent = `${cpu}%`; }
    if (rb) { rb.style.width = `${ram}%`; document.getElementById('w-ram-val').textContent = `${ram}%`; }
  }, 2400);
}

function updateClock() {
  const now = new Date();
  const timeStr = now.toLocaleTimeString('zh-HK', { hour: '2-digit', minute: '2-digit', hour12: false });
  const dateStr = `${now.getFullYear()}/${now.getMonth() + 1}/${now.getDate()}`;
  const weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

  const tbTime = document.getElementById('tb-time');
  const tbDate = document.getElementById('tb-date');
  const lockTime = document.getElementById('lock-time');
  const lockDate = document.getElementById('lock-date');
  if (tbTime) tbTime.textContent = timeStr;
  if (tbDate) tbDate.textContent = dateStr;
  if (lockTime) lockTime.textContent = timeStr;
  if (lockDate) lockDate.textContent = `${now.getMonth() + 1}月${now.getDate()}日 ${weekdays[now.getDay()]}`;

  const h = now.getHours();
  const greet = h < 12 ? '早安' : h < 18 ? '午安' : '晚安';
  const wg = document.getElementById('widgets-time-greeting');
  const wd = document.getElementById('widgets-date-sub');
  const wc = document.getElementById('widget-cal-day');
  if (wg) wg.textContent = greet;
  if (wd) wd.textContent = `${now.getMonth() + 1}月${now.getDate()}日 ${weekdays[now.getDay()]}`;
  if (wc) wc.textContent = String(now.getDate());
}

function renderCalendar() {
  const year = calDate.getFullYear();
  const month = calDate.getMonth();
  const today = new Date();
  document.getElementById('cal-month-label').textContent = `${year}年${month + 1}月`;

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevDays = new Date(year, month, 0).getDate();

  const daysEl = document.getElementById('cal-days');
  daysEl.innerHTML = '';

  for (let i = firstDay - 1; i >= 0; i--) {
    daysEl.innerHTML += `<div class="cal-day other-month">${prevDays - i}</div>`;
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const isToday = d === today.getDate() && month === today.getMonth() && year === today.getFullYear();
    daysEl.innerHTML += `<div class="cal-day ${isToday ? 'today' : ''}">${d}</div>`;
  }
}
