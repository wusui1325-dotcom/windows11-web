import { playRecycleSound } from './sounds.js?v=20261128k';
// Virtual File System backed by localStorage
const STORAGE_KEY = 'win11_wusper_vfs_v1';

const DEFAULT_VFS = {
  Desktop: [
    {
      id: 'welcome-txt',
      name: '歡迎使用 Windows 11.txt',
      type: 'text',
      content: `歡迎使用 Windows 11 Web Edition (windows.wusper.com)！\n\n這是一個運行於瀏覽器中的高擬真 Windows 11 體驗：\n• 支援完整開機引導 (OOBE) 與鎖定畫面\n• 支援 Google Chrome 多分頁瀏覽器\n• 支援視窗拖曳、8向縮放、邊緣貼齊 (Aero Snap) 與貼齊版面 (Snap Layouts)\n• 支援虛擬檔案系統（可新增、編輯並儲存檔案至本機）\n• 內建檔案總管、系統設定、記事本、小算盤、終端機、小畫家、相片、時鐘與工作管理員\n\n小提示：在「設定 > 系統」中可以隨時重新體驗開機引導 (OOBE)！\n`,
      updatedAt: Date.now()
    }
  ],
  Documents: [
    {
      id: 'readme-doc',
      name: '快速指南.txt',
      type: 'text',
      content: `Windows 11 快捷操作：\n- 點擊工作列「開始」或按 Alt+S 開啟開始功能表\n- 將滑鼠懸停於視窗「最大化」按鈕上，可使用 Windows 11 貼齊版面 (Snap Layouts)\n- 拖曳視窗至螢幕左、右或頂部邊緣可自動貼齊\n- 在桌面按右鍵可開啟 Windows 11 流暢設計選單\n- 在「終端機」中輸入 help 或 neofetch 試試看！\n`,
      updatedAt: Date.now()
    },
    {
      id: 'notes-doc',
      name: '待辦事項.txt',
      type: 'text',
      content: `1. 測試 Google Chrome 多分頁瀏覽\n2. 在「設定 > 個人化」切換深色模式與 Bloom 桌布\n3. 用小畫家畫一張圖並存檔到「圖片」\n`,
      updatedAt: Date.now()
    }
  ],
  Downloads: [
    {
      id: 'chrome-setup',
      name: 'ChromeSetup_Info.txt',
      type: 'text',
      content: 'Google Chrome 已安裝完成，請直接從桌面或工作列開啟。',
      updatedAt: Date.now()
    }
  ],
  Pictures: [
    { id: 'pic-bloom-l', name: 'Bloom Light.jpg', type: 'image', src: 'assets/wallpapers/bloom-light.jpg', updatedAt: Date.now() },
    { id: 'pic-bloom-d', name: 'Bloom Dark.jpg', type: 'image', src: 'assets/wallpapers/bloom-dark.jpg', updatedAt: Date.now() },
    { id: 'pic-glow', name: 'Windows Glow.jpg', type: 'image', src: 'assets/wallpapers/glow.jpg', updatedAt: Date.now() },
    { id: 'pic-motion', name: 'Captured Motion.jpg', type: 'image', src: 'assets/wallpapers/motion.jpg', updatedAt: Date.now() },
    { id: 'pic-sunrise', name: 'Sunrise.jpg', type: 'image', src: 'assets/wallpapers/sunrise.jpg', updatedAt: Date.now() },
    { id: 'pic-flow', name: 'Flow.jpg', type: 'image', src: 'assets/wallpapers/flow.jpg', updatedAt: Date.now() }
  ],
  Music: [],
  Videos: [],
  RecycleBin: []
};

let vfs = null;
const listeners = new Set();

function loadVFS() {
  if (vfs) return vfs;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      vfs = JSON.parse(raw);
      for (const k of Object.keys(DEFAULT_VFS)) {
        if (!Array.isArray(vfs[k])) vfs[k] = [];
      }
      return vfs;
    }
  } catch {}
  vfs = JSON.parse(JSON.stringify(DEFAULT_VFS));
  saveVFS();
  return vfs;
}

function saveVFS() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(vfs));
  } catch {}
  listeners.forEach(fn => fn());
}

export function onFSChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function listFolder(folder) {
  const db = loadVFS();
  return db[folder] ? [...db[folder]] : [];
}

export function createFile(folder, { name, type = 'text', content = '', src = '' }) {
  const db = loadVFS();
  if (!db[folder]) db[folder] = [];
  const item = {
    id: 'f_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
    name,
    type,
    content,
    src,
    updatedAt: Date.now()
  };
  db[folder].push(item);
  saveVFS();
  return item;
}

export function updateFile(folder, id, patch) {
  const db = loadVFS();
  const list = db[folder] || [];
  const item = list.find(f => f.id === id);
  if (item) {
    Object.assign(item, patch, { updatedAt: Date.now() });
    saveVFS();
    return item;
  }
  return null;
}

export function deleteFile(folder, id) {
  const db = loadVFS();
  const list = db[folder] || [];
  const idx = list.findIndex(f => f.id === id);
  if (idx === -1) return false;
  const [removed] = list.splice(idx, 1);
  if (folder !== 'RecycleBin') {
    removed.originFolder = folder;
    db.RecycleBin.push(removed);
  }
  playRecycleSound();
  saveVFS();
  return true;
}

export function restoreFromBin(id) {
  const db = loadVFS();
  const idx = db.RecycleBin.findIndex(f => f.id === id);
  if (idx === -1) return false;
  const [item] = db.RecycleBin.splice(idx, 1);
  const dest = item.originFolder && db[item.originFolder] ? item.originFolder : 'Desktop';
  delete item.originFolder;
  db[dest].push(item);
  saveVFS();
  return true;
}

export function emptyRecycleBin() {
  const db = loadVFS();
  db.RecycleBin = [];
  playRecycleSound();
  saveVFS();
}

export function getAllImages() {
  return listFolder('Pictures').filter(f => f.type === 'image');
}
