import { runBootSequence, getUserProfile } from './oobe.js?v=20261130c';
import { openWindow, closeWindow, getFocusedWindowId, getWindows, restoreAndFocus } from './wm.js?v=20261130c';
import { initDesktop, showLockScreen, showToast } from './desktop.js?v=20261130c';
import { initTaskbar, closeAllFlyouts } from './taskbar.js?v=20261130c';
import { initSysInfo } from './sysinfo.js?v=20261130c';
import { initFxEngine, showOSD, showAltTabOverlay, hideAltTabOverlay } from './fx.js?v=20261130c';
import { registerBuiltinApps, getApp, getAllApps, installStoreApp, uninstallStoreApp } from './appStore.js?v=20261130c';
import { renderChrome } from './apps/chrome.js?v=20261130c';
import { renderExplorer } from './apps/explorer.js?v=20261130c';
import { renderSettings } from './apps/settings.js?v=20261130c';
import { renderNotepad } from './apps/notepad.js?v=20261130c';
import { renderCalculator } from './apps/calculator.js?v=20261130c';
import { renderTerminal } from './apps/terminal.js?v=20261130c';
import { renderStore } from './apps/store.js?v=20261130c';
import { renderEventViewer, renderDiskManager, renderAppearance, renderWinver, logSystemEvent } from './apps/sys_tools.js?v=20261130c';
import { renderPowerPoint, renderMarkdownStudio, renderConverter } from './apps/mega_pro.js?v=20261130c';
import { renderWord, renderExcel, renderToDo } from './apps/mega_office.js?v=20261130c';
import { renderDevToys, renderRegedit, renderBenchmark } from './apps/mega_sys.js?v=20261130c';
import { renderCamera, renderWeather, renderVoiceRecorder, triggerBSOD } from './apps/suite.js?v=20261130c';
import { renderMediaPlayer, renderStickyNotes } from './apps/extras.js?v=20261130c';
import { renderPaint, renderPhotos, renderClock, renderTaskManager } from './apps/tools.js?v=20261130c';

const BUILTIN_APPS = {
  chrome: {
    id: 'chrome',
    title: 'Google Chrome',
    icon: 'assets/icons/chrome.svg',
    keywords: 'browser web internet 瀏覽器 上網 谷歌',
    width: 1060,
    height: 670,
    render: (body, win, opts) => renderChrome(body, win, opts?.url || '')
  },
  explorer: {
    id: 'explorer',
    title: '檔案總管',
    icon: 'assets/icons/explorer.png',
    keywords: 'file folder 本機 資料夾 檔案',
    width: 860,
    height: 540,
    render: (body, win, opts) => renderExplorer(body, win, openApp, opts)
  },
  store: {
    id: 'store',
    title: 'Microsoft Store',
    icon: 'assets/icons/store.png',
    keywords: 'store shop app install 商店 應用商店 下載',
    width: 920,
    height: 600,
    singleInstance: true,
    render: (body, win) => renderStore(body, win, openApp)
  },
  settings: {
    id: 'settings',
    title: '設定',
    icon: 'assets/icons/settings.png',
    keywords: 'system personalize dark wallpaper oobe 系統 個人化 桌布',
    width: 880,
    height: 580,
    singleInstance: true,
    render: (body, win, opts) => renderSettings(body, win, opts)
  },
  notepad: {
    id: 'notepad',
    title: '記事本',
    icon: 'assets/icons/notepad.png',
    keywords: 'text editor note 文字 筆記',
    width: 680,
    height: 480,
    render: (body, win, opts) => renderNotepad(body, win, opts)
  },
  calculator: {
    id: 'calculator',
    title: '小算盤',
    icon: 'assets/icons/calculator.png',
    keywords: 'math calc 計算機',
    width: 340,
    height: 500,
    minWidth: 320,
    minHeight: 460,
    render: (body) => renderCalculator(body)
  },
  terminal: {
    id: 'terminal',
    title: '終端機',
    icon: 'assets/icons/terminal.png',
    keywords: 'cmd powershell shell cli python node 指令',
    width: 780,
    height: 480,
    render: (body, win) => renderTerminal(body, win, openApp)
  },
  paint: {
    id: 'paint',
    title: '小畫家',
    icon: 'assets/icons/paint.png',
    keywords: 'draw canvas art 畫畫 繪圖',
    width: 840,
    height: 560,
    render: (body) => renderPaint(body)
  },
  photos: {
    id: 'photos',
    title: '相片',
    icon: 'assets/icons/photos.png',
    keywords: 'image gallery picture 圖片 照片',
    width: 820,
    height: 560,
    render: (body, win, opts) => renderPhotos(body, win, opts)
  },
  clock: {
    id: 'clock',
    title: '時鐘',
    icon: 'assets/icons/clock.png',
    keywords: 'time stopwatch timer 碼錶 時間',
    width: 440,
    height: 420,
    singleInstance: true,
    render: (body, win) => renderClock(body, win)
  },
  taskmanager: {
    id: 'taskmanager',
    title: '工作管理員',
    icon: 'assets/icons/taskmanager.png',
    keywords: 'cpu ram process monitor 效能',
    width: 660,
    height: 480,
    singleInstance: true,
    render: (body, win) => renderTaskManager(body, win)
  },
  mediaplayer: {
    id: 'mediaplayer',
    title: '媒體播放器',
    icon: 'assets/icons/music.png',
    keywords: 'music audio mp3 player 音樂 播放器',
    width: 760,
    height: 490,
    singleInstance: true,
    render: (body, win) => renderMediaPlayer(body, win)
  },
  notes: {
    id: 'notes',
    title: '便利貼',
    icon: 'assets/icons/notes.png',
    keywords: 'sticky notes memo 便簽 便利貼',
    width: 720,
    height: 500,
    singleInstance: true,
    render: (body) => renderStickyNotes(body)
  },
  camera: {
    id: 'camera',
    title: '相機',
    icon: 'assets/icons/camera.png',
    keywords: 'camera photo selfie 相機 拍照',
    width: 780,
    height: 540,
    singleInstance: true,
    render: (body, win) => renderCamera(body, win)
  },
  weather: {
    id: 'weather',
    title: '天氣',
    icon: 'assets/icons/weather.png',
    keywords: 'weather forecast temp 天氣 預報 氣溫',
    width: 840,
    height: 560,
    singleInstance: true,
    render: (body) => renderWeather(body)
  },
  recorder: {
    id: 'recorder',
    title: '錄音機',
    icon: 'assets/icons/snip.png',
    keywords: 'voice audio record mic 錄音 麥克風',
    width: 480,
    height: 460,
    singleInstance: true,
    render: (body, win) => renderVoiceRecorder(body, win)
  },
  word: {
    id: 'word',
    title: 'Word',
    icon: 'assets/icons/word.png',
    keywords: 'word doc office document 文件 排版',
    width: 860,
    height: 600,
    render: (body) => renderWord(body)
  },
  excel: {
    id: 'excel',
    title: 'Excel',
    icon: 'assets/icons/excel.png',
    keywords: 'excel sheet spreadsheet csv 試算表 表格',
    width: 900,
    height: 580,
    render: (body) => renderExcel(body)
  },
  todo: {
    id: 'todo',
    title: 'To Do',
    icon: 'assets/icons/calendar.png',
    keywords: 'todo task list 待辦 任務',
    width: 660,
    height: 520,
    singleInstance: true,
    render: (body) => renderToDo(body)
  },
  devtoys: {
    id: 'devtoys',
    title: 'DevToys',
    icon: 'assets/icons/vscode.png',
    keywords: 'json base64 uuid qr password 開發者 工具',
    width: 820,
    height: 540,
    singleInstance: true,
    render: (body) => renderDevToys(body)
  },
  regedit: {
    id: 'regedit',
    title: '登錄編輯程式',
    icon: 'assets/icons/defender.png',
    keywords: 'regedit registry 登錄檔',
    width: 740,
    height: 440,
    singleInstance: true,
    render: (body) => renderRegedit(body)
  },
  benchmark: {
    id: 'benchmark',
    title: '硬體跑分',
    icon: 'assets/icons/taskmanager.png',
    keywords: 'benchmark cpu gpu hardware 跑分 效能',
    width: 620,
    height: 420,
    singleInstance: true,
    render: (body) => renderBenchmark(body)
  },
  powerpoint: {
    id: 'powerpoint',
    title: 'PowerPoint',
    icon: 'assets/icons/powerpoint.png',
    keywords: 'ppt slides presentation 簡報 投影片',
    width: 920,
    height: 600,
    render: (body) => renderPowerPoint(body)
  },
  markdown: {
    id: 'markdown',
    title: 'Markdown Studio',
    icon: 'assets/icons/notepad.png',
    keywords: 'markdown md editor preview 編輯器',
    width: 880,
    height: 560,
    render: (body) => renderMarkdownStudio(body)
  },
  converter: {
    id: 'converter',
    title: '單位換算與測速',
    icon: 'assets/icons/calculator.png',
    keywords: 'unit currency speedtest ping 換算 匯率 測速',
    width: 560,
    height: 460,
    singleInstance: true,
    render: (body) => renderConverter(body)
  },
  eventviewer: {
    id: 'eventviewer',
    title: '事件檢視器',
    icon: 'assets/icons/defender.png',
    keywords: 'event log viewer 事件 日誌',
    width: 780,
    height: 480,
    singleInstance: true,
    render: (body) => renderEventViewer(body)
  },
  diskmgr: {
    id: 'diskmgr',
    title: '磁碟與備份管理',
    icon: 'assets/icons/disk.png',
    keywords: 'disk storage backup restore 磁碟 備份 還原',
    width: 700,
    height: 520,
    singleInstance: true,
    render: (body) => renderDiskManager(body)
  },
  appearance: {
    id: 'appearance',
    title: '外觀調校與快捷鍵',
    icon: 'assets/icons/themes.png',
    keywords: 'font scale radius shortcut 外觀 縮放 圓角 快捷鍵',
    width: 660,
    height: 460,
    singleInstance: true,
    render: (body) => renderAppearance(body)
  },
  winver: {
    id: 'winver',
    title: '關於 Windows',
    icon: 'assets/icons/start.png',
    keywords: 'winver about version 關於 版本',
    width: 450,
    height: 310,
    minWidth: 400,
    minHeight: 280,
    singleInstance: true,
    render: (body, win) => renderWinver(body, win)
  },
  run: {
    id: 'run',
    title: '執行',
    icon: 'assets/icons/terminal.png',
    keywords: 'run exec 執行',
    width: 430,
    height: 220,
    minWidth: 380,
    minHeight: 200,
    singleInstance: true,
    render: (body, win) => {
      body.innerHTML = `
        <div style="padding:18px 20px;display:flex;flex-direction:column;gap:14px;height:100%;">
          <div style="font-size:12.5px;color:var(--text-secondary);">輸入程式、資料夾、文件或網際網路資源的名稱，Windows 會為你開啟。</div>
          <form id="run-form" style="display:flex;align-items:center;gap:10px;">
            <label style="font-size:13px;white-space:nowrap;">開啟(O):</label>
            <input id="run-inp" class="oobe-input" style="margin:0;flex:1;padding:7px 10px;font-size:13px;" placeholder="例如：chrome、cmd、notepad、store、https://wusper.com" autocomplete="off" />
          </form>
          <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:auto;">
            <button id="run-ok" class="set-btn primary" type="button">確定</button>
            <button id="run-cancel" class="set-btn" type="button">取消</button>
          </div>
        </div>
      `;
      const inp = body.querySelector('#run-inp');
      setTimeout(() => inp.focus(), 60);
      const exec = () => {
        const v = inp.value.trim().toLowerCase();
        if (!v) return;
        if (v === 'bsod') { triggerBSOD(); closeWindow(win.id); return; }
        const aliases = { cmd: 'terminal', winword: 'word', powerpnt: 'powerpoint', ppt: 'powerpoint', eventvwr: 'eventviewer', diskmgmt: 'diskmgr', winver: 'winver', regedit: 'regedit', bench: 'benchmark', powershell: 'terminal', pwsh: 'terminal', calc: 'calculator', mspaint: 'paint', taskmgr: 'taskmanager', 'ms-settings:': 'settings' };
        if (aliases[v]) openApp(aliases[v]);
        else if (getApp(v)) openApp(v);
        else if (/^https?:\/\/|\./.test(v)) openApp('chrome', { url: inp.value.trim() });
        else showToast('執行', `Windows 找不到「${inp.value.trim()}」。`, 'assets/icons/start.png');
        closeWindow(win.id);
      };
      body.querySelector('#run-form').onsubmit = (e) => { e.preventDefault(); exec(); };
      body.querySelector('#run-ok').onclick = exec;
      body.querySelector('#run-cancel').onclick = () => closeWindow(win.id);
    }
  }
};

export function openApp(appId, opts = {}) {
  const app = getApp(appId);
  if (!app) return;
  logSystemEvent('Shell', `已啟動應用程式：${app.title} (${app.id})`, '資訊');
  openWindow({
    appId: app.id,
    title: app.title,
    icon: app.icon,
    width: app.width,
    height: app.height,
    minWidth: app.minWidth || 340,
    minHeight: app.minHeight || 240,
    singleInstance: !!app.singleInstance,
    render: (body, win) => app.render(body, win, opts)
  });
}

// Register built-in apps & expose public OS SDK for Store / future extensions
registerBuiltinApps(BUILTIN_APPS);
window.Win11OS = { triggerBSOD, openApp, getApp, getAllApps, installStoreApp, uninstallStoreApp, showToast, showOSD };

// Initialize OS Shell & Real Device Telemetry
initDesktop(openApp);
initTaskbar(openApp);
initSysInfo();
initFxEngine();


// Clipboard History (Alt+V) & Quick Window Switcher (Alt+Tab)
const clipHistory = ['https://windows.wusper.com', 'python3 -c "print(sum(range(101)))"'];
document.addEventListener('copy', () => {
  const sel = window.getSelection()?.toString()?.trim();
  if (sel && !clipHistory.includes(sel)) { clipHistory.unshift(sel); if (clipHistory.length > 15) clipHistory.pop(); }
});

function showClipboardPopup() {
  const existing = document.getElementById('win11-clip-popup');
  if (existing) { existing.remove(); return; }
  const el = document.createElement('div');
  el.id = 'win11-clip-popup';
  el.style.cssText = 'position:fixed;right:24px;bottom:64px;width:300px;max-height:360px;overflow-y:auto;background:var(--bg-acrylic-strong);backdrop-filter:blur(36px);border:1px solid var(--border-flyout);border-radius:10px;box-shadow:var(--shadow-flyout);padding:12px;z-index:8200;';
  el.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;font-weight:600;font-size:13px;"><span>剪貼簿歷史 (Alt+V)</span><button id="cl-x" style="border:none;background:none;cursor:pointer;font-size:15px;">×</button></div>` +
    clipHistory.map(txt => `<button class="set-card" style="width:100%;text-align:left;cursor:pointer;margin-bottom:6px;padding:8px 10px;font-size:12px;word-break:break-all;" type="button">${txt.slice(0, 120)}</button>`).join('');
  el.querySelector('#cl-x').onclick = () => el.remove();
  el.querySelectorAll('.set-card').forEach((b, i) => {
    b.onclick = () => { navigator.clipboard?.writeText(clipHistory[i]).catch(() => {}); showToast('剪貼簿', '已複製選取的內容。'); el.remove(); };
  });
  document.body.appendChild(el);
}

let altTabIdx = 0;
function cycleWindow() {
  const wins = getWindows();
  if (wins.length === 0) return;
  altTabIdx = (altTabIdx + 1) % wins.length;
  restoreAndFocus(wins[altTabIdx].id);
  showAltTabOverlay(wins, altTabIdx, (w) => restoreAndFocus(w.id));
}

// Global Keyboard Shortcuts
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeAllFlyouts();
    hideAltTabOverlay();
  } else if (e.altKey && e.key.toLowerCase() === 's') {
    e.preventDefault();
    document.getElementById('tb-start-btn')?.click();
  } else if (e.altKey && e.key.toLowerCase() === 'v') {
    e.preventDefault();
    showClipboardPopup();
  } else if (e.altKey && e.key === 'Tab') {
    e.preventDefault();
    cycleWindow();
  } else if (e.altKey && e.key.toLowerCase() === 'r') {
    e.preventDefault();
    openApp('run');
  } else if (e.altKey && e.key === 'F4') {
    const fid = getFocusedWindowId();
    if (fid) { e.preventDefault(); closeWindow(fid); }
  }
});

// Start Boot -> OOBE (first time) or Lock Screen (returning)
runBootSequence({
  forceOobe: false,
  onComplete: (mode) => {
    const profile = getUserProfile();
    document.getElementById('start-user-name').textContent = profile.name;
    document.getElementById('login-username').textContent = profile.name;
    if (mode === 'desktop') {
      document.getElementById('desktop-env').classList.remove('hidden');
      setTimeout(() => {
        showToast('歡迎使用 Windows 11', `嗨 ${profile.name}！已連線真實硬體與即時天氣資料。`, 'assets/icons/start.png');
      }, 600);
    } else {
      showLockScreen();
    }
  }
});
