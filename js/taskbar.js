import { t, getLang, onLangChange } from './i18n.js?v=20261130c';
import { getWindows, getFocusedWindowId, onWindowsChange, restoreAndFocus, minimizeWindow, minimizeAllWindows, closeWindow } from './wm.js?v=20261130c';
import { getTheme, setTheme, getPrefs, savePrefs, clearNotifications, triggerPowerAction, showToast, showContextMenu } from './desktop.js?v=20261130c';
import { setVolume, playClickSound } from './sounds.js?v=20261130c';
import { ICONS } from './icons.js?v=20261130c';
import { onSysInfoChange } from './sysinfo.js?v=20261130c';
import { getAllApps, onAppsChange } from './appStore.js?v=20261130c';

let calDate = new Date();
let focusMins = 30;
let focusTimerId = null;
let focusRemainSec = 0;

export function closeAllFlyouts() {
  ['start-menu', 'quick-settings', 'calendar-panel', 'widgets-panel', 'tray-overflow-panel', 'ime-panel'].forEach(id => {
    document.getElementById(id)?.classList.remove('open');
  });
  document.getElementById('power-popup')?.classList.add('hidden');
  document.getElementById('taskview-overlay')?.classList.add('hidden');
}

function toggleFlyout(id) {
  const el = document.getElementById(id);
  if (!el) return;
  const wasOpen = el.classList.contains('open');
  closeAllFlyouts();
  if (!wasOpen) el.classList.add('open');
  playClickSound();
}

export function initTaskbar(openApp) {
  const pinnedIds = ['explorer', 'chrome', 'store', 'settings', 'notepad', 'calculator', 'terminal', 'paint'];

  // 1. Quick Settings Fluent SVG Icons
  const qsTilesEl = document.getElementById('qs-tiles');
  const qsDefs = [
    { key: 'wifi', tKey: 'qsWifi', icon: ICONS.wifi, active: navigator.onLine },
    { key: 'bluetooth', tKey: 'qsBt', icon: ICONS.bluetooth, active: true },
    { key: 'airplane', tKey: 'qsAirplane', icon: ICONS.airplane, active: false },
    { key: 'nightlight', tKey: 'qsNight', icon: ICONS.nightlight, active: false },
    { key: 'darkmode', tKey: 'qsDark', icon: ICONS.darkmode, active: getTheme() === 'dark' },
    { key: 'battery', tKey: 'qsBattery', icon: ICONS.battery, active: false }
  ];
  qsTilesEl.innerHTML = qsDefs.map(item => `
    <button class="qs-tile ${item.active ? 'active' : ''}" data-qs="${item.key}" type="button">
      <div class="qs-tile-btn">${item.icon}</div><span class="qs-lbl" data-tkey="${item.tKey}">${t(item.tKey)}</span>
    </button>
  `).join('');

  document.getElementById('qs-bright-icon').innerHTML = ICONS.brightness;
  document.getElementById('qs-vol-icon').innerHTML = ICONS.volumeHigh;
  document.getElementById('qs-battery-info').innerHTML = `${ICONS.battery}<span>偵測電量中...</span>`;
  document.getElementById('qs-open-settings').innerHTML = ICONS.settings;

  // Bind Real Device Telemetry (Battery, Wi-Fi/Network, Real Weather) to UI!
  onSysInfoChange((info) => {
    // Real Battery
    const batInfo = document.getElementById('qs-battery-info');
    if (batInfo) {
      if (info.battery.supported && info.battery.level !== null) {
        const chg = info.battery.charging ? '已插電' : '使用電池';
        batInfo.innerHTML = `${ICONS.battery}<span>${info.battery.level}% · ${chg}</span>`;
        // Also update Taskbar battery SVG fill rect width (max 13px)
        const batRect = document.querySelector('#tb-quick-btn svg:last-child rect:nth-of-type(2)');
        if (batRect) batRect.setAttribute('width', String(Math.max(1, Math.round((info.battery.level / 100) * 13))));
      } else {
        batInfo.innerHTML = `${ICONS.battery}<span>AC 電源</span>`;
      }
    }

    // Real Wi-Fi / Network Label
    const wifiTile = document.querySelector('[data-qs="wifi"]');
    if (wifiTile) {
      wifiTile.classList.toggle('active', info.network.online);
      const lbl = wifiTile.querySelector('.qs-lbl');
      if (lbl) {
        if (!info.network.online) lbl.textContent = '已離線';
        else if (info.network.effectiveType) lbl.textContent = `連線 (${info.network.effectiveType.toUpperCase()})`;
        else lbl.textContent = 'Wi-Fi';
      }
    }

    // Real Live Weather (Taskbar + Widgets + Lock Screen)
    if (info.weather.loaded) {
      const tbTemp = document.querySelector('.tb-temp');
      const tbCond = document.querySelector('.tb-cond');
      if (tbTemp) tbTemp.textContent = `${info.weather.temp}°C`;
      if (tbCond) tbCond.textContent = info.weather.desc;

      const wtLoc = document.querySelector('.wt-loc');
      const wtTemp = document.querySelector('.wt-temp');
      const wtDesc = document.querySelector('.widget-weather .wt-desc');
      if (wtLoc) wtLoc.textContent = info.weather.loc;
      if (wtTemp) wtTemp.textContent = `${info.weather.temp}°`;
      if (wtDesc) wtDesc.textContent = `${info.weather.desc} · 最高 ${info.weather.high}° / 最低 ${info.weather.low}°`;

      const lwTitle = document.querySelector('.lock-widget-card .lw-title');
      const lwVal = document.querySelector('.lock-widget-card .lw-val');
      if (lwTitle) lwTitle.textContent = `${info.weather.loc} • ${info.weather.desc}`;
      if (lwVal) lwVal.textContent = `${info.weather.temp}°C`;
    }
  });

  // 2. Hidden Icons Overflow Flyout (^)
  const trayOvGrid = document.getElementById('tray-overflow-grid');
  if (trayOvGrid) {
    const ovApps = [
      { label: '安全性', icon: 'assets/icons/defender.png', action: () => openApp('settings', { tab: 'privacy' }) },
      { label: 'Store', icon: 'assets/icons/store.png', action: () => openApp('store') },
      { label: '工作管理員', icon: 'assets/icons/taskmanager.png', action: () => openApp('taskmanager') },
      { label: 'Chrome', icon: 'assets/icons/chrome.svg', action: () => openApp('chrome') },
      { label: '終端機', icon: 'assets/icons/terminal.png', action: () => openApp('terminal') },
      { label: '執行', icon: 'assets/icons/settings.png', action: () => openApp('run') }
    ];
    trayOvGrid.innerHTML = '';
    ovApps.forEach(item => {
      const b = document.createElement('button');
      b.className = 'tray-ov-item';
      b.type = 'button';
      b.title = item.label;
      b.innerHTML = `<img src="${item.icon}" alt="" /><span>${item.label}</span>`;
      b.onclick = () => { closeAllFlyouts(); item.action(); };
      trayOvGrid.appendChild(b);
    });
  }

  // 3. IME / Language Flyout
  const imePanel = document.getElementById('ime-panel');
  const langBtn = document.getElementById('tb-lang-btn');
  const IME_OPTS = [
    { code: '中', title: '中文 (繁體，香港特別行政區)', sub: '微軟倉頡 / 速成' },
    { code: '注', title: '中文 (繁體，台灣)', sub: '微軟注音' },
    { code: 'ENG', title: 'English (United States)', sub: 'US Keyboard' },
    { code: 'あ', title: '日本語', sub: 'Microsoft IME' }
  ];
  let activeIme = '中';
  function renderImePanel() {
    if (!imePanel) return;
    imePanel.innerHTML = '';
    IME_OPTS.forEach(opt => {
      const btn = document.createElement('button');
      btn.className = `ime-opt ${opt.code === activeIme ? 'active' : ''}`;
      btn.type = 'button';
      btn.innerHTML = `<span class="ime-code">${opt.code}</span><div><div style="font-size:12.5px;">${opt.title}</div><div style="font-size:11px;color:var(--text-secondary);">${opt.sub}</div></div>`;
      btn.onclick = () => {
        activeIme = opt.code;
        langBtn.querySelector('span').textContent = opt.code;
        renderImePanel();
        closeAllFlyouts();
      };
      imePanel.appendChild(btn);
    });
  }
  renderImePanel();

  document.getElementById('tb-tray-chevron').onclick = (e) => { e.stopPropagation(); toggleFlyout('tray-overflow-panel'); };
  langBtn.onclick = (e) => { e.stopPropagation(); toggleFlyout('ime-panel'); };

  // 4. Power Popup
  const powerPopup = document.getElementById('power-popup');
  powerPopup.innerHTML = `
    <button data-power="lock" type="button" style="display:flex;align-items:center;gap:9px;">${ICONS.lock}<span>鎖定</span></button>
    <button data-power="sleep" type="button" style="display:flex;align-items:center;gap:9px;">${ICONS.nightlight}<span>睡眠</span></button>
    <button data-power="restart" type="button" style="display:flex;align-items:center;gap:9px;">${ICONS.refresh}<span>重新啟動</span></button>
    <button data-power="shutdown" type="button" style="display:flex;align-items:center;gap:9px;">${ICONS.power}<span>關機</span></button>
  `;

  function renderTaskbarApps() {
    const appRegistry = getAllApps();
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
        if (!isRunning) openApp(appId);
        else if (isFocused) minimizeWindow(appWins[appWins.length - 1].id);
        else restoreAndFocus(appWins[appWins.length - 1].id);
      };
      if (isRunning) {
        btn.addEventListener('pointerenter', (e) => {
          if (e.pointerType !== 'mouse') return;
          document.querySelectorAll('.tb-preview-card').forEach(x => x.remove());
          const w = appWins[appWins.length - 1];
          const card = document.createElement('div');
          card.className = 'tb-preview-card';
          const rect = btn.getBoundingClientRect();
          card.style.left = `${Math.max(8, Math.min(window.innerWidth - 220, rect.left - 85))}px`;
          card.innerHTML = `<div class="tb-pv-head"><div style="display:flex;align-items:center;gap:6px;overflow:hidden;"><img src="${w.icon}" alt="" /><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${w.title}</span></div><button class="tb-pv-close" type="button">×</button></div><div class="tb-pv-thumb"><img src="${w.icon}" alt="" /><span style="font-size:11px;color:var(--text-secondary);">${w.minimized ? '已最小化' : '點擊切換'}</span></div>`;
          card.querySelector('.tb-pv-close').onclick = (ev) => { ev.stopPropagation(); card.remove(); closeWindow(w.id); };
          card.querySelector('.tb-pv-thumb').onclick = () => { card.remove(); restoreAndFocus(w.id); };
          let leaveT = null;
          const rm = () => { leaveT = setTimeout(() => card.remove(), 220); };
          btn.addEventListener('pointerleave', rm, { once: true });
          card.addEventListener('pointerenter', () => clearTimeout(leaveT));
          card.addEventListener('pointerleave', rm);
          document.body.appendChild(card);
        });
      }
      wrap.appendChild(btn);
    });
  }

  function renderStartApps() {
    const appRegistry = getAllApps();
    const pinnedGrid = document.getElementById('start-pinned-grid');
    const allAppsList = document.getElementById('start-all-apps-list');
    pinnedGrid.innerHTML = '';
    allAppsList.innerHTML = '';

    Object.values(appRegistry).forEach(app => {
      const tile = document.createElement('button');
      tile.className = 'start-app-tile';
      tile.type = 'button';
      tile.innerHTML = `<img src="${app.icon}" alt="" /><span>${app.title}</span>`;
      tile.onclick = () => {
      playClickSound(); closeAllFlyouts(); openApp(app.id); };
      pinnedGrid.appendChild(tile);

      const row = document.createElement('button');
      row.className = 'start-list-row';
      row.type = 'button';
      row.innerHTML = `<img src="${app.icon}" alt="" /><span>${app.title}</span>`;
      row.onclick = () => { closeAllFlyouts(); openApp(app.id); };
      allAppsList.appendChild(row);
    });
  }

  onWindowsChange(renderTaskbarApps);
  onAppsChange(() => { renderStartApps(); renderTaskbarApps(); });
  renderStartApps();
  renderTaskbarApps();

  const recGrid = document.getElementById('start-recommended-grid');
  const recItems = [
    { title: 'Google Chrome', sub: '最近新增 · Edge 代理＋閱讀模式', icon: 'assets/icons/chrome.svg', app: 'chrome' },
    { title: 'Microsoft Store', sub: '安裝更多網頁與桌面應用', icon: 'assets/icons/store.png', app: 'store' },
    { title: '系統設定', sub: '真實硬體、電量與個人化', icon: 'assets/icons/settings.png', app: 'settings' },
    { title: 'Windows 終端機', sub: 'Python 3.12 / Node / 網路指令', icon: 'assets/icons/terminal.png', app: 'terminal' }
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

  const mainView = document.getElementById('start-main-view');
  const allView = document.getElementById('start-all-apps-view');
  const searchRes = document.getElementById('start-search-results');
  const searchInput = document.getElementById('start-search-input');

  document.getElementById('start-all-apps-btn').onclick = () => { mainView.classList.add('hidden'); allView.classList.remove('hidden'); };
  document.getElementById('start-back-btn').onclick = () => { allView.classList.add('hidden'); mainView.classList.remove('hidden'); };

  searchInput.oninput = () => {
    const q = searchInput.value.trim().toLowerCase();
    if (!q) { searchRes.classList.add('hidden'); mainView.classList.remove('hidden'); allView.classList.add('hidden'); return; }
    mainView.classList.add('hidden'); allView.classList.add('hidden'); searchRes.classList.remove('hidden');
    const matches = Object.values(getAllApps()).filter(a => a.title.toLowerCase().includes(q) || a.id.includes(q) || (a.keywords || '').toLowerCase().includes(q));
    searchRes.innerHTML = matches.length
      ? matches.map(a => `<button class="start-list-row" data-app="${a.id}" type="button"><img src="${a.icon}" alt="" /><span>${a.title}</span></button>`).join('')
      : `<div style="padding:20px;color:var(--text-muted);text-align:center;">找不到符合「${q}」的應用程式</div>`;
    searchRes.querySelectorAll('[data-app]').forEach(b => { b.onclick = () => { closeAllFlyouts(); openApp(b.dataset.app); }; });
  };

  document.getElementById('tb-start-btn').onclick = (e) => { e.stopPropagation(); toggleFlyout('start-menu'); searchInput.value = ''; searchInput.oninput(); };
  document.getElementById('tb-search-btn').onclick = (e) => { e.stopPropagation(); toggleFlyout('start-menu'); setTimeout(() => searchInput.focus(), 80); };
  document.getElementById('tb-widgets-btn').onclick = (e) => { e.stopPropagation(); toggleFlyout('widgets-panel'); };
  document.getElementById('tb-quick-btn').onclick = (e) => { e.stopPropagation(); toggleFlyout('quick-settings'); };
  document.getElementById('tb-clock-btn').onclick = (e) => { e.stopPropagation(); renderCalendar(); toggleFlyout('calendar-panel'); };

  // Win+X Power User Menu (Right-click Start button) & Taskbar Context Menu
  document.getElementById('tb-start-btn').addEventListener('contextmenu', (e) => {
    e.preventDefault();
    e.stopPropagation();
    closeAllFlyouts();
    showContextMenu(e.clientX, e.clientY - 310, [
      { icon: ICONS.apps, label: '已安裝的應用程式', action: () => openApp('settings', { tab: 'apps' }) },
      { icon: ICONS.system, label: '關於 Windows (winver)', action: () => openApp('winver') },
      { icon: ICONS.shield, label: '事件檢視器', action: () => openApp('eventviewer') },
      { icon: ICONS.devices, label: '磁碟與備份管理', action: () => openApp('diskmgr') },
      'sep',
      { icon: ICONS.terminal, label: '終端機 (系統管理員)', action: () => openApp('terminal') },
      { icon: ICONS.settings, label: '工作管理員', action: () => openApp('taskmanager') },
      { icon: ICONS.personalize, label: '外觀調校與快捷鍵', action: () => openApp('appearance') },
      'sep',
      { icon: ICONS.forward, label: '執行 (Alt+R)', action: () => openApp('run') },
      { icon: ICONS.power, label: '鎖定電腦', action: () => triggerPowerAction('lock') }
    ]);
  });

  document.getElementById('taskbar').addEventListener('contextmenu', (e) => {
    if (e.target.closest('#tb-start-btn')) return;
    e.preventDefault();
    closeAllFlyouts();
    const curAlign = getPrefs().taskbarAlign;
    showContextMenu(e.clientX, e.clientY - 140, [
      { icon: ICONS.system, label: '工作管理員', action: () => openApp('taskmanager') },
      { icon: ICONS.settings, label: '工作列設定', action: () => openApp('settings', { tab: 'personalize' }) },
      { icon: ICONS.apps, label: curAlign === 'center' ? '工作列靠左對齊' : '工作列置中對齊', action: () => savePrefs({ taskbarAlign: curAlign === 'center' ? 'left' : 'center' }) },
      'sep',
      { icon: ICONS.home, label: '顯示桌面', action: () => minimizeAllWindows() }
    ]);
  });

  document.getElementById('tb-show-desktop').onclick = () => { closeAllFlyouts(); minimizeAllWindows(); };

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
        card.onclick = () => { ov.classList.add('hidden'); restoreAndFocus(w.id); };
        grid.appendChild(card);
      });
      ov.classList.remove('hidden');
    }
  };
  document.getElementById('taskview-overlay').onclick = (e) => { if (e.target.id === 'taskview-overlay') e.target.classList.add('hidden'); };

  document.getElementById('start-power-btn').onclick = (e) => { e.stopPropagation(); powerPopup.classList.toggle('hidden'); };
  powerPopup.querySelectorAll('[data-power]').forEach(btn => { btn.onclick = () => { closeAllFlyouts(); triggerPowerAction(btn.dataset.power); }; });

  document.querySelectorAll('.qs-tile').forEach(tile => {
    tile.onclick = () => {
      playClickSound();
      const key = tile.dataset.qs;
      if (key === 'darkmode') { setTheme(getTheme() === 'dark' ? 'light' : 'dark'); return; }
      tile.classList.toggle('active');
      if (key === 'nightlight') {
        document.getElementById('nightlight-overlay').style.opacity = tile.classList.contains('active') ? '1' : '0';
      } else if (key === 'airplane' && tile.classList.contains('active')) {
        document.querySelector('[data-qs="wifi"]')?.classList.remove('active');
        showToast('飛航模式', '已開啟飛航模式。');
      }
    };
  });

  document.getElementById('qs-brightness').oninput = (e) => {
    document.getElementById('brightness-overlay').style.opacity = String((100 - Number(e.target.value)) / 100);
  };
  document.getElementById('qs-volume').oninput = (e) => {
    const val = Number(e.target.value);
    setVolume(val);
    document.getElementById('qs-vol-icon').innerHTML = val === 0 ? ICONS.volumeMute : ICONS.volumeHigh;
  };
  document.getElementById('qs-open-settings').onclick = () => { closeAllFlyouts(); openApp('settings'); };
  document.getElementById('clear-notifs-btn').onclick = clearNotifications;

  // Calendar Focus Timer
  const fMinus = document.getElementById('focus-minus');
  const fPlus = document.getElementById('focus-plus');
  const fLabel = document.getElementById('focus-mins');
  const fStart = document.getElementById('focus-start-btn');
  if (fMinus && fPlus && fStart) {
    fMinus.onclick = () => { if (!focusTimerId) { focusMins = Math.max(5, focusMins - 5); fLabel.textContent = `${focusMins} 分鐘`; } };
    fPlus.onclick = () => { if (!focusTimerId) { focusMins = Math.min(120, focusMins + 5); fLabel.textContent = `${focusMins} 分鐘`; } };
    fStart.onclick = () => {
      if (focusTimerId) {
        clearInterval(focusTimerId); focusTimerId = null;
        fStart.textContent = '專注'; fLabel.textContent = `${focusMins} 分鐘`; return;
      }
      focusRemainSec = focusMins * 60;
      fStart.textContent = '停止';
      showToast('專注工作階段', `已開始 ${focusMins} 分鐘專注計時。`, 'assets/icons/clock.png');
      focusTimerId = setInterval(() => {
        focusRemainSec--;
        const m = String(Math.floor(focusRemainSec / 60)).padStart(2, '0');
        const s = String(focusRemainSec % 60).padStart(2, '0');
        fLabel.textContent = `${m}:${s}`;
        if (focusRemainSec <= 0) {
          clearInterval(focusTimerId); focusTimerId = null;
          fStart.textContent = '專注'; fLabel.textContent = `${focusMins} 分鐘`;
          showToast('專注完成', '你的專注工作階段已結束！', 'assets/icons/clock.png');
        }
      }, 1000);
    };
  }

  document.querySelectorAll('[data-open-app]').forEach(btn => { btn.onclick = () => { closeAllFlyouts(); openApp(btn.dataset.openApp); }; });
  document.getElementById('cal-prev').onclick = () => { calDate.setMonth(calDate.getMonth() - 1); renderCalendar(); };
  document.getElementById('cal-next').onclick = () => { calDate.setMonth(calDate.getMonth() + 1); renderCalendar(); };

  document.addEventListener('mousedown', (e) => {
    if (!e.target.closest('.flyout-panel') && !e.target.closest('.taskbar')) closeAllFlyouts();
  });

  
  function refreshTaskbarI18n() {
    document.querySelectorAll('[data-tkey]').forEach(el => { el.textContent = t(el.dataset.tkey); });
    const pp = document.getElementById('power-popup');
    if (pp) {
      pp.innerHTML = `
        <button data-power="lock" type="button" style="display:flex;align-items:center;gap:9px;">${ICONS.lock}<span>${t('lock')}</span></button>
        <button data-power="sleep" type="button" style="display:flex;align-items:center;gap:9px;">${ICONS.nightlight}<span>${t('sleep')}</span></button>
        <button data-power="restart" type="button" style="display:flex;align-items:center;gap:9px;">${ICONS.refresh}<span>${t('restart')}</span></button>
        <button data-power="shutdown" type="button" style="display:flex;align-items:center;gap:9px;">${ICONS.power}<span>${t('shutdown')}</span></button>
      `;
      pp.querySelectorAll('[data-power]').forEach(btn => { btn.onclick = () => { closeAllFlyouts(); triggerPowerAction(btn.dataset.power); }; });
    }
    const fBtn = document.getElementById('focus-start-btn');
    if (fBtn && !focusTimerId) fBtn.textContent = t('focus');
    const fMin = document.getElementById('focus-mins');
    if (fMin && !focusTimerId) fMin.textContent = `${focusMins} ${t('mins')}`;
    const recHdr = document.querySelectorAll('#start-main-view .start-section-header span')[1];
    if (recHdr) recHdr.textContent = t('recommended');
    const moreBtn = document.querySelector('#start-main-view [data-open-app="explorer"]');
    if (moreBtn) moreBtn.textContent = t('more');
    updateClock();
  }
  onLangChange(refreshTaskbarI18n);
  refreshTaskbarI18n();

  setInterval(updateClock, 1000);

  // Real JS Heap / Active Windows telemetry in Widgets panel
  setInterval(() => {
    const mem = performance.memory;
    const ramPct = mem ? Math.min(98, Math.round((mem.usedJSHeapSize / mem.jsHeapSizeLimit) * 100)) : 28;
    const cpuPct = Math.min(95, 6 + getWindows().length * 5 + Math.floor(Math.random() * 6));
    const cb = document.getElementById('w-cpu-bar');
    const rb = document.getElementById('w-ram-bar');
    if (cb) { cb.style.width = `${cpuPct}%`; document.getElementById('w-cpu-val').textContent = `${cpuPct}%`; }
    if (rb) { rb.style.width = `${ramPct}%`; document.getElementById('w-ram-val').textContent = `${ramPct}%`; }
  }, 2400);
}

function updateClock() {
  const now = new Date();
  const is24h = getPrefs().clock24h;
  const timeStr = now.toLocaleTimeString('zh-HK', { hour: '2-digit', minute: '2-digit', hour12: !is24h });
  const dateStr = `${now.getFullYear()}/${now.getMonth() + 1}/${now.getDate()}`;
  const lang = getLang();
  const weekdays = lang === 'en'
    ? ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
    : ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

  const tbTime = document.getElementById('tb-time');
  const tbDate = document.getElementById('tb-date');
  const lockTime = document.getElementById('lock-time');
  const lockDate = document.getElementById('lock-date');
  if (tbTime) tbTime.textContent = timeStr;
  if (tbDate) tbDate.textContent = dateStr;
  if (lockTime) lockTime.textContent = timeStr;
  if (lockDate) lockDate.textContent = `${now.getMonth() + 1}月${now.getDate()}日 ${weekdays[now.getDay()]}`;

  const h = now.getHours();
  const greet = lang === 'en' ? (h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening') : (h < 12 ? '早安' : h < 18 ? '午安' : '晚安');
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

  for (let i = firstDay - 1; i >= 0; i--) daysEl.innerHTML += `<div class="cal-day other-month">${prevDays - i}</div>`;
  for (let d = 1; d <= daysInMonth; d++) {
    const isToday = d === today.getDate() && month === today.getMonth() && year === today.getFullYear();
    daysEl.innerHTML += `<div class="cal-day ${isToday ? 'today' : ''}">${d}</div>`;
  }
}
