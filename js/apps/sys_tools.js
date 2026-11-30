import { listFolder } from '../fs.js?v=20261130c';
import { getSysInfo } from '../sysinfo.js?v=20261130c';
import { getUserProfile } from '../oobe.js?v=20261130c';
import { showToast } from '../desktop.js?v=20261130c';
import { getFxPrefs, saveFxPrefs, showOSD } from '../fx.js?v=20261130c';

// ============================================================
// GLOBAL OS EVENT LOG BUS
// ============================================================
const eventLogs = [
  { time: new Date().toLocaleTimeString('zh-HK', { hour12: false }), level: '資訊', source: 'Kernel-Boot', msg: 'Windows 11 Web Edition (24H2) 啟動完成。' }
];

export function logSystemEvent(source, msg, level = '資訊') {
  eventLogs.unshift({
    time: new Date().toLocaleTimeString('zh-HK', { hour12: false }),
    level,
    source,
    msg
  });
  if (eventLogs.length > 120) eventLogs.pop();
}

// ============================================================
// 1. EVENT VIEWER (Real-time OS Event Log + Export .log)
// ============================================================
export function renderEventViewer(body) {
  let filter = 'ALL';
  body.innerHTML = `
    <div style="display:flex;flex-direction:column;height:100%;background:var(--bg-surface);">
      <div style="display:flex;align-items:center;gap:8px;padding:8px 12px;background:var(--bg-surface-2);border-bottom:1px solid var(--border-subtle);">
        <strong style="font-size:13px;">Windows 事件檢視器</strong>
        <button class="set-btn primary" data-f="ALL" type="button">全部</button>
        <button class="set-btn" data-f="資訊" type="button">資訊</button>
        <button class="set-btn" data-f="系統" type="button">系統</button>
        <button id="ev-ref" class="set-btn" style="margin-left:auto;" type="button">重新整理</button>
        <button id="ev-exp" class="set-btn primary" type="button">匯出 .log</button>
      </div>
      <div style="flex:1;overflow:auto;padding:10px;">
        <table class="tm-table" style="font-size:12px;">
          <thead><tr><th style="width:78px;">時間</th><th style="width:62px;">層級</th><th style="width:120px;">來源</th><th>詳細內容</th></tr></thead>
          <tbody id="ev-rows"></tbody>
        </table>
      </div>
    </div>
  `;

  const tbody = body.querySelector('#ev-rows');
  function render() {
    const shown = eventLogs.filter(e => filter === 'ALL' || e.level === filter);
    tbody.innerHTML = shown.map(e => `
      <tr>
        <td style="font-family:var(--font-mono);opacity:0.75;">${e.time}</td>
        <td><span style="padding:2px 6px;border-radius:4px;background:${e.level === '系統' ? 'var(--accent-light)' : 'var(--bg-surface-3)'};font-size:11px;">${e.level}</span></td>
        <td style="font-weight:600;">${e.source}</td>
        <td>${e.msg}</td>
      </tr>
    `).join('');
  }

  body.querySelectorAll('[data-f]').forEach(b => {
    b.onclick = () => {
      filter = b.dataset.f;
      body.querySelectorAll('[data-f]').forEach(x => x.classList.toggle('primary', x === b));
      render();
    };
  });
  body.querySelector('#ev-ref').onclick = render;
  body.querySelector('#ev-exp').onclick = () => {
    const txt = eventLogs.map(e => `[${e.time}] [${e.level}] [${e.source}] ${e.msg}`).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([txt], { type: 'text/plain;charset=utf-8' }));
    a.download = 'windows11-events.log';
    a.click();
  };
  render();
}

// ============================================================
// 2. DISK & STORAGE MANAGER (Real Breakdown + Full System Backup / Restore)
// ============================================================
export function renderDiskManager(body) {
  const sys = getSysInfo();
  const folders = ['Desktop', 'Documents', 'Downloads', 'Pictures', 'Music', 'Videos', 'RecycleBin'];
  const stats = folders.map(f => {
    const items = listFolder(f);
    const bytes = new Blob([JSON.stringify(items)]).size;
    return { name: f, count: items.length, bytes };
  });
  const totalVfs = stats.reduce((a, b) => a + b.bytes, 0);
  const quotaGB = sys.storage.quota ? (sys.storage.quota / 1073741824).toFixed(1) + ' GB' : '1.0 GB';
  const usedMB = sys.storage.usage ? (sys.storage.usage / 1048576).toFixed(2) + ' MB' : '0.1 MB';

  body.innerHTML = `
    <div style="padding:18px 22px;overflow-y:auto;height:100%;background:var(--bg-surface-2);display:flex;flex-direction:column;gap:14px;">
      <h2 style="font-size:20px;">磁碟管理與系統備份</h2>
      <div class="set-card" style="flex-direction:column;align-items:stretch;gap:8px;margin:0;">
        <div style="display:flex;justify-content:space-between;">
          <strong>本機磁碟 (C:) — BrowserFS</strong>
          <span style="font-size:12px;color:var(--text-secondary);">已使用 ${usedMB} / 總配額 ${quotaGB}</span>
        </div>
        <div style="height:14px;border-radius:7px;background:var(--bg-surface-3);overflow:hidden;">
          <div style="height:100%;width:${Math.max(4, Math.min(95, Math.round((sys.storage.usage / Math.max(1, sys.storage.quota)) * 100)))}%;background:var(--accent);"></div>
        </div>
      </div>
      <div class="set-card" style="flex-direction:column;align-items:stretch;gap:8px;margin:0;">
        <strong>虛擬檔案系統各磁區明細 (總計 ${(totalVfs / 1024).toFixed(1)} KB)</strong>
        <table class="tm-table" style="font-size:12px;">
          <thead><tr><th>資料夾</th><th>項目數</th><th>佔用大小</th></tr></thead>
          <tbody>
            ${stats.map(s => `<tr><td>C:\\Users\\${s.name}</td><td>${s.count}</td><td>${(s.bytes / 1024).toFixed(1)} KB</td></tr>`).join('')}
          </tbody>
        </table>
      </div>
      <div class="set-card" style="margin:0;">
        <div><strong>完整系統狀態備份與還原</strong><small>匯出你的檔案、設定、便利貼、待辦與已安裝商店應用為 JSON</small></div>
        <div style="display:flex;gap:8px;">
          <button id="dm-backup" class="set-btn primary" type="button">匯出備份</button>
          <label class="set-btn" style="cursor:pointer;">還原備份<input id="dm-restore" type="file" accept=".json" style="display:none;" /></label>
        </div>
      </div>
    </div>
  `;

  body.querySelector('#dm-backup').onclick = () => {
    const dump = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('win11_')) dump[k] = localStorage.getItem(k);
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(dump, null, 2)], { type: 'application/json' }));
    a.download = `win11-wusper-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    showToast('磁碟管理', '已匯出完整系統備份檔案。', 'assets/icons/disk.png');
  };

  body.querySelector('#dm-restore').onchange = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        Object.entries(parsed).forEach(([k, v]) => { if (k.startsWith('win11_')) localStorage.setItem(k, String(v)); });
        showToast('系統還原', '備份已還原，即將重新整理以套用...', 'assets/icons/disk.png');
        setTimeout(() => location.reload(), 900);
      } catch {
        showToast('系統還原失敗', '無效的備份 JSON 檔案。');
      }
    };
    reader.readAsText(f);
  };
}

// ============================================================
// 3. SYSTEM APPEARANCE, MOTION & FX STUDIO
// ============================================================
export function renderAppearance(body) {
  const fx = getFxPrefs();
  body.innerHTML = `
    <div style="padding:18px 22px;overflow-y:auto;height:100%;background:var(--bg-surface-2);display:flex;flex-direction:column;gap:12px;">
      <h2 style="font-size:20px;">外觀調校與系統動效中心</h2>

      <div class="set-card" style="margin:0;">
        <div><strong>系統動畫節奏</strong><small>即時切換 Fluent 視窗與選單的彈簧動效速度</small></div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="set-btn ${fx.speed === 'fast' ? 'primary' : ''}" data-fx-speed="fast" type="button">極速 0.6x</button>
          <button class="set-btn ${fx.speed === 'normal' ? 'primary' : ''}" data-fx-speed="normal" type="button">標準 Fluent</button>
          <button class="set-btn ${fx.speed === 'smooth' ? 'primary' : ''}" data-fx-speed="smooth" type="button">絲滑 1.4x</button>
          <button class="set-btn ${fx.speed === 'reduced' ? 'primary' : ''}" data-fx-speed="reduced" type="button">減少動態</button>
        </div>
      </div>

      <div class="set-card" style="margin:0;">
        <div><strong>動態桌面環境光</strong><small>在桌布上方疊加 GPU 友善的流光極光或互動微光粒子</small></div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="set-btn ${fx.ambience === 'aurora' ? 'primary' : ''}" data-fx-amb="aurora" type="button">流光極光</button>
          <button class="set-btn ${fx.ambience === 'particles' ? 'primary' : ''}" data-fx-amb="particles" type="button">微光粒子</button>
          <button class="set-btn ${fx.ambience === 'off' ? 'primary' : ''}" data-fx-amb="off" type="button">關閉</button>
        </div>
      </div>

      <div class="set-card" style="margin:0;">
        <div><strong>互動視覺與觸覺反饋</strong><small>自訂滑鼠跟隨光暈、水波紋點擊、視差景深與浮動 OSD 提示</small></div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="set-btn ${fx.reveal ? 'primary' : ''}" data-fx-toggle="reveal" type="button">滑鼠光暈</button>
          <button class="set-btn ${fx.ripple ? 'primary' : ''}" data-fx-toggle="ripple" type="button">水波紋反饋</button>
          <button class="set-btn ${fx.parallax ? 'primary' : ''}" data-fx-toggle="parallax" type="button">桌布微視差</button>
          <button class="set-btn ${fx.osd ? 'primary' : ''}" data-fx-toggle="osd" type="button">浮動 OSD</button>
        </div>
      </div>

      <div class="set-card" style="margin:0;">
        <div><strong>動效即時預覽</strong><small>立即體驗浮動 OSD 指示器與通知進度條動畫</small></div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button id="fx-test-osd" class="set-btn primary" type="button">測試 OSD</button>
          <button id="fx-test-toast" class="set-btn" type="button">測試通知動效</button>
        </div>
      </div>

      <div class="set-card" style="margin:0;">
        <div><strong>介面字體縮放</strong><small>即時調整全系統文字大小（適合平板或高解析度螢幕）</small></div>
        <div style="display:flex;gap:6px;">
          <button class="set-btn" data-fz="12px" type="button">90%</button>
          <button class="set-btn primary" data-fz="13px" type="button">100%</button>
          <button class="set-btn" data-fz="14.5px" type="button">112%</button>
          <button class="set-btn" data-fz="16px" type="button">125%</button>
        </div>
      </div>

      <div class="set-card" style="margin:0;">
        <div><strong>視窗圓角風格</strong><small>切換經典 Windows 11 (8px)、超圓潤 (16px) 或銳利方角 (2px)</small></div>
        <div style="display:flex;gap:6px;">
          <button class="set-btn" data-rad="2px" type="button">銳利 2px</button>
          <button class="set-btn primary" data-rad="8px" type="button">經典 8px</button>
          <button class="set-btn" data-rad="16px" type="button">圓潤 16px</button>
        </div>
      </div>

      <div class="set-card" style="flex-direction:column;align-items:stretch;gap:6px;margin:0;">
        <strong>系統快捷鍵一覽</strong>
        <small><code>Alt + S</code> — 開啟／關閉開始功能表</small>
        <small><code>Alt + R</code> — 開啟「執行 (Run)」對話方塊（支援 winver、regedit、bsod 等）</small>
        <small><code>Alt + V</code> — 開啟剪貼簿歷史浮窗</small>
        <small><code>Alt + Tab</code> — 開啟視覺化毛玻璃視窗切換面板</small>
        <small><code>Alt + F4</code> — 關閉目前作用中的視窗</small>
        <small><code>右鍵點擊開始按鈕</code> — 開啟 Win+X 進階系統管理選單</small>
      </div>
    </div>
  `;

  body.querySelectorAll('[data-fx-speed]').forEach(b => {
    b.onclick = () => {
      saveFxPrefs({ speed: b.dataset.fxSpeed });
      body.querySelectorAll('[data-fx-speed]').forEach(x => x.classList.toggle('primary', x === b));
      showOSD({ icon: 'spark', label: '動畫節奏', text: b.textContent });
    };
  });
  body.querySelectorAll('[data-fx-amb]').forEach(b => {
    b.onclick = () => {
      saveFxPrefs({ ambience: b.dataset.fxAmb });
      body.querySelectorAll('[data-fx-amb]').forEach(x => x.classList.toggle('primary', x === b));
      showOSD({ icon: 'spark', label: '桌面環境光', text: b.textContent });
    };
  });
  body.querySelectorAll('[data-fx-toggle]').forEach(b => {
    b.onclick = () => {
      const key = b.dataset.fxToggle;
      const nextVal = !getFxPrefs()[key];
      saveFxPrefs({ [key]: nextVal });
      b.classList.toggle('primary', nextVal);
      showOSD({ icon: 'spark', label: b.textContent, text: nextVal ? '已開啟' : '已關閉' });
    };
  });
  body.querySelector('#fx-test-osd').onclick = () => {
    showOSD({ icon: 'volume', label: 'Fluent OSD 預覽', value: Math.floor(35 + Math.random() * 65) });
  };
  body.querySelector('#fx-test-toast').onclick = () => {
    showToast('Fluent 動效預覽', '支援彈性滑入、懸停暫停與底部倒數進度條。', 'assets/icons/start.png');
  };
  body.querySelectorAll('[data-fz]').forEach(b => {
    b.onclick = () => {
      document.body.style.fontSize = b.dataset.fz;
      body.querySelectorAll('[data-fz]').forEach(x => x.classList.toggle('primary', x === b));
      showOSD({ icon: 'spark', label: '介面縮放', text: b.textContent });
    };
  });
  body.querySelectorAll('[data-rad]').forEach(b => {
    b.onclick = () => {
      document.querySelectorAll('.win-window').forEach(w => { if (!w.classList.contains('maximized')) w.style.borderRadius = b.dataset.rad; });
      body.querySelectorAll('[data-rad]').forEach(x => x.classList.toggle('primary', x === b));
      showOSD({ icon: 'spark', label: '視窗圓角', text: b.textContent });
    };
  });
}

// ============================================================
// 4. AUTHENTIC WINDOWS 11 "ABOUT WINDOWS" (winver) DIALOG
// ============================================================
export function renderWinver(body, win) {
  const user = getUserProfile();
  body.innerHTML = `
    <div style="padding:22px 26px;display:flex;flex-direction:column;gap:14px;height:100%;background:var(--bg-surface);">
      <div style="display:flex;align-items:center;gap:14px;padding-bottom:14px;border-bottom:1px solid var(--border-subtle);">
        <svg viewBox="0 0 88 88" width="44" height="44">
          <rect x="0" y="0" width="42" height="42" fill="#0078D4" rx="2"/><rect x="46" y="0" width="42" height="42" fill="#0078D4" rx="2"/>
          <rect x="0" y="46" width="42" height="42" fill="#0078D4" rx="2"/><rect x="46" y="46" width="42" height="42" fill="#0078D4" rx="2"/>
        </svg>
        <div>
          <div style="font-size:24px;font-weight:600;color:#0078d4;">Windows 11</div>
          <div style="font-size:12px;color:var(--text-secondary);">Web Edition · windows.wusper.com</div>
        </div>
      </div>
      <div style="font-size:12.5px;line-height:1.7;color:var(--text-primary);">
        Microsoft Windows (Web Simulation)<br/>
        版本 <strong>24H2</strong> (OS 組建 <strong>26100.2454</strong>)<br/>
        開源授權：MIT License (github.com/wusui1325-dotcom/windows11-web)<br/><br/>
        此產品已授權給：<br/>
        <strong>${user.name}</strong> (${user.deviceName})
      </div>
      <div style="margin-top:auto;display:flex;justify-content:flex-end;">
        <button id="wv-ok" class="set-btn primary" style="min-width:86px;" type="button">確定</button>
      </div>
    </div>
  `;
  body.querySelector('#wv-ok').onclick = () => win.el.querySelector('.close-btn')?.click();
}
