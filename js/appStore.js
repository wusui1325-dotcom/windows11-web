import { renderFlappy, renderSudoku } from './apps/mega_pro.js?v=20261130c';
import { renderTetris, renderBreakout, renderPiano, renderGomoku } from './apps/mega_games.js?v=20261130c';
import { renderSnake, renderTicTacToe } from './apps/suite.js?v=20261130c';
import { renderMinesweeper } from './apps/extras.js?v=20261130c';
// Extensible Windows 11 App Registry & Microsoft Store Package Framework
const STORE_INSTALLED_KEY = 'win11_wusper_store_apps_v1';

const builtinApps = new Map();
const installedApps = new Map();
const changeListeners = new Set();

function renderBuiltinVSCode(body) {
  body.innerHTML = `
    <div style="display:flex;flex-direction:column;height:100%;background:#1e1e1e;color:#d4d4d4;font-family:var(--font-mono);">
      <div style="display:flex;align-items:center;justify-content:space-between;padding:6px 12px;background:#252526;border-bottom:1px solid #333;font-size:12px;">
        <div style="display:flex;align-items:center;gap:10px;">
          <strong style="color:#60cdff;">index.html</strong>
          <span style="opacity:0.6;">VS Code Web Studio (Built-in)</span>
        </div>
        <div style="display:flex;gap:8px;">
          <button id="vsc-run" style="padding:4px 12px;border:none;border-radius:4px;background:#0078d4;color:#fff;cursor:pointer;font-size:12px;" type="button">執行預覽</button>
        </div>
      </div>
      <div style="flex:1;display:grid;grid-template-columns:1fr 1fr;overflow:hidden;">
        <textarea id="vsc-code" spellcheck="false" style="width:100%;height:100%;background:#1e1e1e;color:#d4d4d4;border:none;border-right:1px solid #333;padding:14px;font-family:var(--font-mono);font-size:13px;line-height:1.55;resize:none;outline:none;"><!doctype html>
<html>
<head>
  <style>
    body { font-family: 'Segoe UI', sans-serif; display: grid; place-items: center; height: 100vh; margin: 0; background: linear-gradient(135deg, #0078d4, #6b69d6); color: #fff; }
    .card { background: rgba(255,255,255,0.16); backdrop-filter: blur(12px); padding: 28px 36px; border-radius: 14px; text-align: center; }
    button { padding: 8px 18px; border-radius: 6px; border: none; background: #fff; color: #0067c0; font-weight: 600; cursor: pointer; }
  </style>
</head>
<body>
  <div class="card">
    <h2>Hello from VS Code!</h2>
    <p id="cnt">點擊次數：0</p>
    <button onclick="document.getElementById('cnt').textContent='點擊次數：'+(++window.c)">點我測試</button>
  </div>
  <script>window.c = 0;</script>
</body>
</html></textarea>
        <iframe id="vsc-preview" style="width:100%;height:100%;border:none;background:#fff;" sandbox="allow-scripts"></iframe>
      </div>
    </div>
  `;
  const ta = body.querySelector('#vsc-code');
  const pv = body.querySelector('#vsc-preview');
  const run = () => { pv.srcdoc = ta.value; };
  body.querySelector('#vsc-run').onclick = run;
  run();
}

function renderBuiltin2048(body) {
  let board = Array.from({ length: 4 }, () => Array(4).fill(0));
  let score = 0;

  body.innerHTML = `
    <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;background:#faf8ef;color:#776e65;gap:14px;padding:16px;user-select:none;">
      <div style="display:flex;align-items:center;justify-content:space-between;width:320px;">
        <strong style="font-size:32px;color:#776e65;">2048</strong>
        <div style="display:flex;gap:8px;align-items:center;">
          <div style="background:#bbada0;color:#fff;padding:6px 14px;border-radius:6px;text-align:center;">
            <div style="font-size:10px;">SCORE</div><strong id="g2048-score" style="font-size:16px;">0</strong>
          </div>
          <button id="g2048-reset" style="padding:10px 12px;border:none;border-radius:6px;background:#8f7a66;color:#fff;font-weight:600;cursor:pointer;" type="button">重來</button>
        </div>
      </div>
      <div id="g2048-grid" style="display:grid;grid-template-columns:repeat(4,72px);grid-template-rows:repeat(4,72px);gap:8px;background:#bbada0;padding:8px;border-radius:8px;"></div>
      <div style="display:flex;gap:8px;">
        <button class="set-btn" data-d="left" type="button">←</button>
        <button class="set-btn" data-d="up" type="button">↑</button>
        <button class="set-btn" data-d="down" type="button">↓</button>
        <button class="set-btn" data-d="right" type="button">→</button>
      </div>
    </div>
  `;

  const gridEl = body.querySelector('#g2048-grid');
  const scoreEl = body.querySelector('#g2048-score');
  const COLORS = { 0:'#cdc1b4', 2:'#eee4da', 4:'#ede0c8', 8:'#f2b179', 16:'#f59563', 32:'#f67c5f', 64:'#f65e3b', 128:'#edcf72', 256:'#edcc61', 512:'#edc850', 1024:'#edc53f', 2048:'#edc22e' };

  function spawn() {
    const empty = [];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if (!board[r][c]) empty.push([r, c]);
    if (!empty.length) return;
    const [r, c] = empty[Math.floor(Math.random() * empty.length)];
    board[r][c] = Math.random() < 0.9 ? 2 : 4;
  }

  function draw() {
    scoreEl.textContent = String(score);
    gridEl.innerHTML = '';
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
      const v = board[r][c];
      const cell = document.createElement('div');
      cell.style.cssText = `display:flex;align-items:center;justify-content:center;border-radius:5px;font-weight:700;font-size:${v >= 1024 ? 20 : 26}px;background:${COLORS[v] || '#3c3a32'};color:${v <= 4 ? '#776e65' : '#f9f6f2'};`;
      cell.textContent = v || '';
      gridEl.appendChild(cell);
    }
  }

  function slide(row) {
    let arr = row.filter(Boolean);
    for (let i = 0; i < arr.length - 1; i++) {
      if (arr[i] === arr[i + 1]) { arr[i] *= 2; score += arr[i]; arr.splice(i + 1, 1); }
    }
    while (arr.length < 4) arr.push(0);
    return arr;
  }

  function move(dir) {
    const before = JSON.stringify(board);
    if (dir === 'left') board = board.map(slide);
    else if (dir === 'right') board = board.map(r => slide([...r].reverse()).reverse());
    else if (dir === 'up') {
      for (let c = 0; c < 4; c++) {
        const col = slide([board[0][c], board[1][c], board[2][c], board[3][c]]);
        for (let r = 0; r < 4; r++) board[r][c] = col[r];
      }
    } else if (dir === 'down') {
      for (let c = 0; c < 4; c++) {
        const col = slide([board[3][c], board[2][c], board[1][c], board[0][c]]).reverse();
        for (let r = 0; r < 4; r++) board[r][c] = col[r];
      }
    }
    if (JSON.stringify(board) !== before) { spawn(); draw(); }
  }

  const onKey = (e) => {
    const map = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
    if (map[e.key]) { e.preventDefault(); move(map[e.key]); }
  };
  window.addEventListener('keydown', onKey);
  body.querySelectorAll('[data-d]').forEach(b => { b.onclick = () => move(b.dataset.d); });
  body.querySelector('#g2048-reset').onclick = () => { board = Array.from({ length: 4 }, () => Array(4).fill(0)); score = 0; spawn(); spawn(); draw(); };
  spawn(); spawn(); draw();
}

export const STORE_CATALOG = [
  {
    id: 'webapp-vscode',
    title: 'VS Code Web',
    category: '開發工具',
    publisher: 'Microsoft',
    icon: 'assets/icons/vscode.png',
    desc: '內建 HTML / CSS / JavaScript 即時預覽程式碼編輯器，免外部連線即可運作。',
    nativeType: 'vscode',
    width: 1020,
    height: 640
  },
  {
    id: 'webapp-2048',
    title: '2048 經典遊戲',
    category: '遊戲',
    publisher: 'Wusper Games',
    icon: 'assets/icons/xbox.png',
    desc: '原生內建流暢版 2048，支援鍵盤方向鍵與觸控按鈕，永不拒絕連線。',
    nativeType: '2048',
    width: 440,
    height: 540
  },
  {
    id: 'webapp-minesweeper',
    title: '經典踩地雷',
    category: '遊戲',
    publisher: 'Wusper Games',
    icon: 'assets/icons/xbox.png',
    desc: 'Windows 經典 9×9 踩地雷遊戲，支援插旗與連開。',
    nativeType: 'minesweeper',
    width: 420,
    height: 490
  },
  {
    id: 'webapp-snake',
    title: '經典貪食蛇',
    category: '遊戲',
    publisher: 'Wusper Games',
    icon: 'assets/icons/xbox.png',
    desc: '支援鍵盤與平板觸控方向鍵的經典貪食蛇，自動保存最高分。',
    nativeType: 'snake',
    width: 400,
    height: 470
  },
  {
    id: 'webapp-ttt',
    title: '井字棋 AI 對戰',
    category: '遊戲',
    publisher: 'Wusper Games',
    icon: 'assets/icons/xbox.png',
    desc: '內建智慧 AI 的經典井字棋對戰遊戲。',
    nativeType: 'ttt',
    width: 360,
    height: 440
  },
  {
    id: 'webapp-tetris',
    title: '俄羅斯方塊',
    category: '遊戲',
    publisher: 'Wusper Games',
    icon: 'assets/icons/xbox.png',
    desc: '經典 7 種方塊旋轉消行，支援鍵盤與平板觸控按鈕。',
    nativeType: 'tetris',
    width: 340,
    height: 590
  },
  {
    id: 'webapp-breakout',
    title: '打磚塊 Breakout',
    category: '遊戲',
    publisher: 'Wusper Games',
    icon: 'assets/icons/xbox.png',
    desc: '60fps 彈珠打磚塊，支援滑鼠與觸控滑動擋板。',
    nativeType: 'breakout',
    width: 420,
    height: 460
  },
  {
    id: 'webapp-gomoku',
    title: '五子棋 AI 對戰',
    category: '遊戲',
    publisher: 'Wusper Games',
    icon: 'assets/icons/xbox.png',
    desc: '13×13 棋盤搭配進攻防守 AI 對手。',
    nativeType: 'gomoku',
    width: 440,
    height: 480
  },
  {
    id: 'webapp-piano',
    title: 'Fluent 電鋼琴',
    category: '音樂創作',
    publisher: 'Wusper Studio',
    icon: 'assets/icons/music.png',
    desc: '可即時彈奏的雙八度電鋼琴合成器，支援滑鼠、觸控與鍵盤。',
    nativeType: 'piano',
    width: 580,
    height: 330
  },
  {
    id: 'webapp-flappy',
    title: 'Flappy Bird 經典版',
    category: '遊戲',
    publisher: 'Wusper Games',
    icon: 'assets/icons/xbox.png',
    desc: '點擊或空白鍵控制跳躍穿越水管，自動記錄最高分。',
    nativeType: 'flappy',
    width: 380,
    height: 520
  },
  {
    id: 'webapp-sudoku',
    title: '數獨大師 9×9',
    category: '遊戲',
    publisher: 'Wusper Games',
    icon: 'assets/icons/xbox.png',
    desc: '經典 9×9 數獨益智遊戲，支援即時檢錯標紅與過關驗證。',
    nativeType: 'sudoku',
    width: 400,
    height: 460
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
        if (!pkg || !pkg.id) return;
        // Auto-upgrade previously installed VS Code & 2048 to native built-ins!
        if (pkg.id === 'webapp-vscode') pkg = { ...pkg, nativeType: 'vscode' };
        if (pkg.id === 'webapp-2048') pkg = { ...pkg, nativeType: '2048' };
        installedApps.set(pkg.id, buildWebAppEntry(pkg));
      });
    }
  } catch {}
}

function saveInstalledToStorage() {
  const list = Array.from(installedApps.values()).map(a => ({
    id: a.id, title: a.title, icon: a.icon, url: a.url, useProxy: a.useProxy, nativeType: a.nativeType,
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
    render: (body, win) => {
      if (pkg.nativeType === 'vscode') return renderBuiltinVSCode(body);
      if (pkg.nativeType === '2048') return renderBuiltin2048(body);
      if (pkg.nativeType === 'minesweeper') return renderMinesweeper(body);
      if (pkg.nativeType === 'snake') return renderSnake(body, win);
      if (pkg.nativeType === 'ttt') return renderTicTacToe(body);
      if (pkg.nativeType === 'tetris') return renderTetris(body, win);
      if (pkg.nativeType === 'breakout') return renderBreakout(body, win);
      if (pkg.nativeType === 'gomoku') return renderGomoku(body);
      if (pkg.nativeType === 'piano') return renderPiano(body);
      if (pkg.nativeType === 'flappy') return renderFlappy(body, win);
      if (pkg.nativeType === 'sudoku') return renderSudoku(body);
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
