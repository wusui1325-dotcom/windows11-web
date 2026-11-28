import { runBootSequence, getUserProfile } from './oobe.js?v=20261128e';
import { openWindow, closeWindow, getFocusedWindowId } from './wm.js?v=20261128e';
import { initDesktop, showLockScreen, showToast } from './desktop.js?v=20261128e';
import { initTaskbar, closeAllFlyouts } from './taskbar.js?v=20261128e';
import { renderChrome } from './apps/chrome.js?v=20261128e';
import { renderExplorer } from './apps/explorer.js?v=20261128e';
import { renderSettings } from './apps/settings.js?v=20261128e';
import { renderNotepad } from './apps/notepad.js?v=20261128e';
import { renderCalculator } from './apps/calculator.js?v=20261128e';
import { renderTerminal } from './apps/terminal.js?v=20261128e';
import { renderPaint, renderPhotos, renderClock, renderTaskManager } from './apps/tools.js?v=20261128e';

const APP_REGISTRY = {
  chrome: {
    id: 'chrome',
    title: 'Google Chrome',
    icon: 'assets/icons/chrome.svg',
    keywords: 'browser web internet 瀏覽器 上網 谷歌',
    width: 1040,
    height: 660,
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
  settings: {
    id: 'settings',
    title: '設定',
    icon: 'assets/icons/settings.png',
    keywords: 'system personalize dark wallpaper oobe 系統 個人化 桌布',
    width: 860,
    height: 560,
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
    keywords: 'cmd powershell shell cli 指令',
    width: 740,
    height: 460,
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
  }
};

export function openApp(appId, opts = {}) {
  const app = APP_REGISTRY[appId];
  if (!app) return;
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

// Initialize OS Shell
initDesktop(openApp);
initTaskbar(APP_REGISTRY, openApp);

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeAllFlyouts();
  } else if (e.altKey && e.key.toLowerCase() === 's') {
    e.preventDefault();
    document.getElementById('tb-start-btn')?.click();
  } else if (e.altKey && e.key === 'F4') {
    const fid = getFocusedWindowId();
    if (fid) {
      e.preventDefault();
      closeWindow(fid);
    }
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
        showToast('歡迎使用 Windows 11', `嗨 ${profile.name}！點擊桌面或工作列的 Chrome 即可開始瀏覽。`, 'assets/icons/start.png');
      }, 600);
    } else {
      showLockScreen();
    }
  }
});
