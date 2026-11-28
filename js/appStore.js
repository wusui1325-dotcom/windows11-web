// Extensible Windows 11 App Registry & Microsoft Store Package Framework
const STORE_INSTALLED_KEY = 'win11_wusper_store_apps_v1';

const builtinApps = new Map();
const installedApps = new Map();
const changeListeners = new Set();

export const STORE_CATALOG = [
  {
    id: 'webapp-vscode',
    title: 'VS Code Web',
    category: '開發工具',
    publisher: 'Microsoft',
    icon: 'assets/icons/vscode.png',
    desc: '在瀏覽器中直接編輯程式碼的 Visual Studio Code 網頁版。',
    url: 'https://vscode.dev',
    useProxy: false,
    width: 1080,
    height: 680
  },
  {
    id: 'webapp-photopea',
    title: 'Photopea 影像編輯',
    category: '創作設計',
    publisher: 'Photopea',
    icon: 'assets/icons/photos.png',
    desc: '支援 PSD、Sketch、XD 與圖層編輯的專業線上修圖軟體。',
    url: 'https://www.photopea.com',
    useProxy: false,
    width: 1080,
    height: 680
  },
  {
    id: 'webapp-excalidraw',
    title: 'Excalidraw 白板',
    category: '生產力',
    publisher: 'Excalidraw',
    icon: 'assets/icons/notes.png',
    desc: '手繪風格的即時協作架構圖與心智圖白板工具。',
    url: 'https://excalidraw.com',
    useProxy: false,
    width: 1020,
    height: 640
  },
  {
    id: 'webapp-2048',
    title: '2048 經典遊戲',
    category: '遊戲',
    publisher: 'Gabriele Cirulli',
    icon: 'assets/icons/xbox.png',
    desc: '滑動合併數字方塊，挑戰 2048 高分。',
    url: 'https://play2048.co/',
    useProxy: true,
    width: 560,
    height: 680
  },
  {
    id: 'webapp-wusper',
    title: 'Wusper 主站',
    category: '娛樂與工具',
    publisher: 'Wusper',
    icon: 'assets/icons/edge.png',
    desc: '一鍵以獨立應用程式視窗開啟 Wusper。',
    url: 'https://wusper.com',
    useProxy: true,
    width: 1020,
    height: 660
  },
  {
    id: 'webapp-wiki',
    title: '維基百科 App',
    category: '參考與學習',
    publisher: 'Wikimedia',
    icon: 'assets/icons/mail.png',
    desc: '自由的線上百科全書桌面應用。',
    url: 'https://zh.wikipedia.org',
    useProxy: true,
    width: 960,
    height: 640
  }
];

function loadInstalledFromStorage() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE_INSTALLED_KEY) || '[]');
    if (Array.isArray(raw)) {
      raw.forEach(pkg => {
        if (pkg && pkg.id && pkg.url) { if (pkg.id === 'webapp-2048') pkg.useProxy = true; installedApps.set(pkg.id, buildWebAppEntry(pkg)); }
      });
    }
  } catch {}
}

function saveInstalledToStorage() {
  const list = Array.from(installedApps.values()).map(a => ({
    id: a.id, title: a.title, icon: a.icon, url: a.url, useProxy: a.useProxy,
    category: a.category, publisher: a.publisher, desc: a.desc, width: a.width, height: a.height
  }));
  localStorage.setItem(STORE_INSTALLED_KEY, JSON.stringify(list));
}

function buildWebAppEntry(pkg) {
  return {
    ...pkg,
    isStoreApp: true,
    keywords: `${pkg.title} ${pkg.category || ''} ${pkg.publisher || ''} store app`,
    width: pkg.width || 980,
    height: pkg.height || 640,
    render: (body) => {
      const src = pkg.useProxy ? `/api/proxy?url=${encodeURIComponent(pkg.url)}` : pkg.url;
      body.innerHTML = `<iframe src="${src}" style="width:100%;height:100%;border:none;background:#fff;" sandbox="allow-same-origin allow-scripts allow-forms allow-popups allow-modals"></iframe>`;
    }
  };
}

function emit() {
  changeListeners.forEach(fn => { try { fn(getAllApps()); } catch {} });
}

export function onAppsChange(fn) {
  changeListeners.add(fn);
  return () => changeListeners.delete(fn);
}

export function registerBuiltinApps(registryObj) {
  Object.values(registryObj).forEach(app => builtinApps.set(app.id, app));
  loadInstalledFromStorage();
  emit();
}

export function getAllApps() {
  const out = {};
  builtinApps.forEach((v, k) => { out[k] = v; });
  installedApps.forEach((v, k) => { out[k] = v; });
  return out;
}

export function getApp(id) {
  return builtinApps.get(id) || installedApps.get(id) || null;
}

export function isInstalled(id) {
  return builtinApps.has(id) || installedApps.has(id);
}

export function installStoreApp(pkg) {
  const entry = buildWebAppEntry(pkg);
  installedApps.set(entry.id, entry);
  saveInstalledToStorage();
  emit();
  return entry;
}

export function uninstallStoreApp(id) {
  if (!installedApps.has(id)) return false;
  installedApps.delete(id);
  saveInstalledToStorage();
  emit();
  return true;
}
