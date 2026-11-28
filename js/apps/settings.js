import {
  getTheme, setTheme, getWallpaper, setWallpaper, WALLPAPERS,
  getAccent, setAccent, ACCENT_COLORS, getPrefs, savePrefs, showToast
} from '../desktop.js?v=20261128d';
import { getUserProfile, saveUserProfile, resetOobe, runBootSequence } from '../oobe.js?v=20261128d';
import { emptyRecycleBin, listFolder } from '../fs.js?v=20261128d';
import { playStartupChime, getVolume, setVolume } from '../sounds.js?v=20261128d';
import { ICONS } from '../icons.js?v=20261128d';

const TABS = [
  { id: 'home', icon: ICONS.home, label: '首頁' },
  { id: 'system', icon: ICONS.system, label: '系統' },
  { id: 'bluetooth', icon: ICONS.bluetooth, label: '藍牙與裝置' },
  { id: 'network', icon: ICONS.network, label: '網路與網際網路' },
  { id: 'personalize', icon: ICONS.personalize, label: '個人化' },
  { id: 'apps', icon: ICONS.apps, label: '應用程式' },
  { id: 'accounts', icon: ICONS.account, label: '帳戶' },
  { id: 'time', icon: ICONS.time, label: '時間與語言' },
  { id: 'privacy', icon: ICONS.shield, label: '隱私權與安全性' },
  { id: 'update', icon: ICONS.update, label: 'Windows Update' }
];

export function renderSettings(body, win, opts = {}) {
  let activeTab = opts.tab || 'home';
  const profile = getUserProfile();

  body.innerHTML = `
    <div class="settings-app">
      <aside class="set-sidebar">
        <div class="set-user-card">
          <div class="set-avatar">${(profile.name || 'U')[0].toUpperCase()}</div>
          <div>
            <div style="font-weight:600;font-size:13.5px;" id="set-side-name">${profile.name}</div>
            <div style="font-size:11.5px;color:var(--text-secondary);">本機帳戶 · 系統管理員</div>
          </div>
        </div>
        <div class="set-nav-list"></div>
      </aside>
      <main class="set-content"></main>
    </div>
  `;

  const navList = body.querySelector('.set-nav-list');
  const content = body.querySelector('.set-content');

  function makeToggle(checked, id) {
    return `<label class="win-switch"><input type="checkbox" id="${id}" ${checked ? 'checked' : ''} /><span class="win-switch-track"></span></label>`;
  }

  function render() {
    navList.innerHTML = '';
    TABS.forEach(t => {
      const btn = document.createElement('button');
      btn.className = `set-nav-btn ${t.id === activeTab ? 'active' : ''}`;
      btn.type = 'button';
      btn.innerHTML = `<span style="display:flex;align-items:center;opacity:0.85;">${t.icon}</span><span>${t.label}</span>`;
      btn.onclick = () => { activeTab = t.id; render(); };
      navList.appendChild(btn);
    });

    const curUser = getUserProfile();
    const prefs = getPrefs();
    const curTheme = getTheme();
    const curWp = getWallpaper();
    const curAccent = getAccent();

    if (activeTab === 'home') {
      content.innerHTML = `
        <h2 class="set-page-title">首頁</h2>
        <div class="set-card" style="gap:18px;justify-content:flex-start;">
          <div style="width:110px;height:66px;border-radius:6px;background:url('${curWp}') center/cover;border:1px solid var(--border-strong);flex-shrink:0;"></div>
          <div style="flex:1;">
            <strong style="font-size:16px;">${curUser.deviceName}</strong>
            <small>Windows 11 專業版 24H2 (Web Edition) · ${curUser.region}</small>
          </div>
          <button class="set-btn" id="h-go-sys" type="button">系統資訊</button>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px;margin-top:12px;">
          <div class="set-card" style="flex-direction:column;align-items:stretch;margin:0;">
            <div><strong>個人化裝置</strong><small>快速切換深色模式、Bloom 桌布與強調色</small></div>
            <div style="display:flex;gap:8px;margin-top:8px;">
              <button class="set-btn primary" id="h-go-pers" type="button">前往個人化</button>
              <button class="set-btn" id="h-toggle-th" type="button">${curTheme === 'dark' ? '切換淺色' : '切換深色'}</button>
            </div>
          </div>
          <div class="set-card" style="flex-direction:column;align-items:stretch;margin:0;">
            <div><strong>網路與連線</strong><small>即時檢視 IP、延遲與 Cloudflare Edge 節點</small></div>
            <button class="set-btn" id="h-go-net" style="margin-top:8px;align-self:flex-start;" type="button">檢視網路狀態</button>
          </div>
          <div class="set-card" style="flex-direction:column;align-items:stretch;margin:0;">
            <div><strong>Windows Update</strong><small>所有系統元件與安全性皆為最新</small></div>
            <button class="set-btn" id="h-go-upd" style="margin-top:8px;align-self:flex-start;" type="button">檢查更新</button>
          </div>
        </div>
      `;
      content.querySelector('#h-go-sys').onclick = () => { activeTab = 'system'; render(); };
      content.querySelector('#h-go-pers').onclick = () => { activeTab = 'personalize'; render(); };
      content.querySelector('#h-go-net').onclick = () => { activeTab = 'network'; render(); };
      content.querySelector('#h-go-upd').onclick = () => { activeTab = 'update'; render(); };
      content.querySelector('#h-toggle-th').onclick = () => { setTheme(curTheme === 'dark' ? 'light' : 'dark'); render(); };
    } else if (activeTab === 'system') {
      const vfsBytes = new Blob([localStorage.getItem('win11_wusper_vfs_v1') || '']).size;
      const binCount = listFolder('RecycleBin').length;
      content.innerHTML = `
        <h2 class="set-page-title">系統</h2>
        <div class="set-card">
          <div><strong>顯示器與夜間光線</strong><small>解析度 ${window.innerWidth} × ${window.innerHeight} · 減少藍光保護雙眼</small></div>
          <button class="set-btn" id="set-nl-btn" type="button">切換夜間光線</button>
        </div>
        <div class="set-card">
          <div><strong>音效</strong><small>主音量：${getVolume()}% · 測試 Windows 11 系統啟動音效</small></div>
          <div style="display:flex;align-items:center;gap:10px;">
            <input type="range" id="set-vol-slider" min="0" max="100" value="${getVolume()}" style="width:110px;accent-color:var(--accent);" />
            <button class="set-btn" id="set-test-snd" type="button">測試音效</button>
          </div>
        </div>
        <div class="set-card">
          <div><strong>通知</strong><small>允許系統與應用程式顯示右下角快顯通知</small></div>
          ${makeToggle(prefs.notifyEnabled, 'set-notif-tg')}
        </div>
        <div class="set-card">
          <div><strong>儲存空間 (本機 VFS)</strong><small>虛擬檔案系統已使用 ${(vfsBytes / 1024).toFixed(1)} KB · 資源回收筒有 ${binCount} 個項目</small></div>
          <button class="set-btn" id="set-empty-bin" type="button">清理資源回收筒</button>
        </div>
        <div class="set-card">
          <div><strong>復原與開機引導 (OOBE)</strong><small>重設初始設定並重新播放 Windows 11 首次開機引導流程</small></div>
          <button class="set-btn primary" id="set-oobe-btn" type="button">重新啟動 OOBE</button>
        </div>
        <div class="set-card" style="flex-direction:column;align-items:flex-start;gap:4px;">
          <strong>關於本裝置</strong>
          <small>裝置名稱：${curUser.deviceName} · 處理器：WebAssembly / JS Engine (${navigator.hardwareConcurrency || 8} 核心)</small>
          <small>系統版本：Windows 11 專業版 24H2 (OS 組建 26100.2454) · 網址：windows.wusper.com</small>
        </div>
      `;
      content.querySelector('#set-nl-btn').onclick = () => document.querySelector('[data-qs="nightlight"]')?.click();
      content.querySelector('#set-vol-slider').oninput = (e) => {
        setVolume(Number(e.target.value));
        const qsVol = document.getElementById('qs-volume');
        if (qsVol) qsVol.value = e.target.value;
      };
      content.querySelector('#set-test-snd').onclick = () => playStartupChime();
      content.querySelector('#set-notif-tg').onchange = (e) => savePrefs({ notifyEnabled: e.target.checked });
      content.querySelector('#set-empty-bin').onclick = () => {
        emptyRecycleBin();
        showToast('儲存空間', '已清理資源回收筒。', 'assets/icons/settings.png');
        render();
      };
      content.querySelector('#set-oobe-btn').onclick = () => {
        resetOobe();
        document.getElementById('desktop-env').classList.add('hidden');
        runBootSequence({
          forceOobe: true,
          onComplete: () => {
            document.getElementById('desktop-env').classList.remove('hidden');
            document.getElementById('start-user-name').textContent = getUserProfile().name;
          }
        });
      };
    } else if (activeTab === 'bluetooth') {
      const btActive = document.querySelector('[data-qs="bluetooth"]')?.classList.contains('active');
      content.innerHTML = `
        <h2 class="set-page-title">藍牙與裝置</h2>
        <div class="set-card">
          <div><strong>藍牙</strong><small>探索並連線至無線滑鼠、鍵盤與耳機</small></div>
          ${makeToggle(btActive, 'set-bt-tg')}
        </div>
        <div class="set-card">
          <div><strong>Surface Precision Mouse</strong><small>已連線 · 電池電量 88%</small></div>
          <span style="font-size:12px;color:var(--accent);font-weight:600;">已連線</span>
        </div>
        <div class="set-card">
          <div><strong>Windows 機械鍵盤 (HID)</strong><small>已連線 · 支援快捷鍵 Alt+S / Alt+F4</small></div>
          <span style="font-size:12px;color:var(--accent);font-weight:600;">已連線</span>
        </div>
        <div class="set-card">
          <div><strong>音訊輸出裝置</strong><small>Web Audio API 虛擬立體聲喇叭</small></div>
          <span style="font-size:12px;color:var(--text-secondary);">就緒</span>
        </div>
      `;
      content.querySelector('#set-bt-tg').onchange = () => {
        document.querySelector('[data-qs="bluetooth"]')?.click();
      };
    } else if (activeTab === 'network') {
      content.innerHTML = `
        <h2 class="set-page-title">網路與網際網路</h2>
        <div class="set-card">
          <div><strong>Wi-Fi (Wusper-5G)</strong><small id="net-status-sub">已連線 · 正在偵測即時網路資訊...</small></div>
          <span style="color:#107c10;font-weight:600;">已連線</span>
        </div>
        <div class="set-card" style="flex-direction:column;align-items:stretch;gap:8px;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong>連線詳細資料</strong>
            <button class="set-btn" id="net-refresh-btn" type="button">重新偵測</button>
          </div>
          <div id="net-details" style="font-size:12.5px;color:var(--text-secondary);line-height:1.8;">正在連線至 /api/net ...</div>
        </div>
        <div class="set-card">
          <div><strong>Chrome 預設啟用反阻擋代理模式</strong><small>自動協助繞過 X-Frame-Options 限制，也可在 Chrome 工具列隨時切換直連</small></div>
          ${makeToggle(prefs.chromeProxyDefault, 'set-proxy-tg')}
        </div>
      `;
      content.querySelector('#set-proxy-tg').onchange = (e) => savePrefs({ chromeProxyDefault: e.target.checked });
      const loadNet = async () => {
        const det = content.querySelector('#net-details');
        const sub = content.querySelector('#net-status-sub');
        try {
          const t0 = performance.now();
          const r = await fetch('/api/net');
          const d = await r.json();
          const ms = Math.round(performance.now() - t0);
          sub.textContent = `已連線 · 延遲 ${ms} ms · ${d.httpProtocol || 'HTTP/2'}`;
          det.innerHTML = `
            公開 IP 位址：<strong>${d.ip}</strong><br/>
            Cloudflare 邊緣節點：<strong>${d.colo} (${d.city || d.country})</strong><br/>
            ISP / ASN：<strong>${d.asOrganization} (AS${d.asn})</strong><br/>
            加密協定：<strong>${d.tlsVersion || 'TLSv1.3'}</strong>
          `;
        } catch {
          det.textContent = `離線或本機開發模式 · navigator.onLine = ${navigator.onLine}`;
        }
      };
      content.querySelector('#net-refresh-btn').onclick = loadNet;
      loadNet();
    } else if (activeTab === 'personalize') {
      content.innerHTML = `
        <h2 class="set-page-title">個人化</h2>
        <div class="set-card">
          <div><strong>色彩模式</strong><small>在 Windows 11 淺色與深色模式間即時切換</small></div>
          <div style="display:flex;gap:8px;">
            <button class="set-btn ${curTheme === 'light' ? 'primary' : ''}" data-th="light" type="button">淺色</button>
            <button class="set-btn ${curTheme === 'dark' ? 'primary' : ''}" data-th="dark" type="button">深色</button>
          </div>
        </div>
        <div class="set-card" style="flex-direction:column;align-items:stretch;">
          <div><strong>強調色</strong><small>套用至按鈕、工作列指示條與系統重點元件</small></div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:8px;">
            ${ACCENT_COLORS.map(c => `
              <button type="button" data-acc="${c.hex}" title="${c.name}" style="width:32px;height:32px;border-radius:6px;background:${c.hex};border:${curAccent === c.hex ? '3px solid var(--text-primary)' : '1px solid rgba(0,0,0,0.18)'};cursor:pointer;"></button>
            `).join('')}
          </div>
        </div>
        <div class="set-card" style="flex-direction:column;align-items:stretch;">
          <div><strong>桌面背景 (桌布)</strong><small>選擇原版 Windows 11 桌布，或貼上自訂圖片網址</small></div>
          <div class="wp-grid">
            ${WALLPAPERS.map(w => `
              <div class="wp-thumb ${curWp === w.src ? 'active' : ''}" data-wp="${w.src}" title="${w.name}" style="background-image:url('${w.src}')"></div>
            `).join('')}
          </div>
          <div style="display:flex;gap:8px;margin-top:12px;">
            <input id="custom-wp-url" class="oobe-input" style="margin:0;flex:1;padding:7px 10px;font-size:12.5px;" placeholder="輸入自訂桌布圖片網址 (https://...)" />
            <button class="set-btn primary" id="apply-wp-url" type="button">套用</button>
          </div>
        </div>
        <div class="set-card">
          <div><strong>工作列對齊方式</strong><small>選擇經典置中或靠左對齊</small></div>
          <div style="display:flex;gap:8px;">
            <button class="set-btn ${prefs.taskbarAlign === 'center' ? 'primary' : ''}" data-align="center" type="button">置中</button>
            <button class="set-btn ${prefs.taskbarAlign === 'left' ? 'primary' : ''}" data-align="left" type="button">靠左</button>
          </div>
        </div>
        <div class="set-card">
          <div><strong>顯示工作列小工具 (天氣)</strong><small>在工作列左側顯示天氣資訊</small></div>
          ${makeToggle(prefs.showWidgets, 'set-tb-widgets')}
        </div>
        <div class="set-card">
          <div><strong>顯示工作列搜尋框</strong><small>在開始按鈕旁顯示搜尋列</small></div>
          ${makeToggle(prefs.showSearch, 'set-tb-search')}
        </div>
        <div class="set-card">
          <div><strong>顯示工作檢視按鈕</strong><small>在工作列顯示視窗切換按鈕</small></div>
          ${makeToggle(prefs.showTaskView, 'set-tb-tv')}
        </div>
      `;
      content.querySelectorAll('[data-th]').forEach(b => { b.onclick = () => { setTheme(b.dataset.th); render(); }; });
      content.querySelectorAll('[data-acc]').forEach(b => { b.onclick = () => { setAccent(b.dataset.acc); render(); }; });
      content.querySelectorAll('[data-wp]').forEach(el => {
        el.onclick = () => { setWallpaper(el.dataset.wp); showToast('個人化', '已套用新的桌面背景。', 'assets/icons/settings.png'); render(); };
      });
      content.querySelector('#apply-wp-url').onclick = () => {
        const u = content.querySelector('#custom-wp-url').value.trim();
        if (u) { setWallpaper(u); showToast('個人化', '已套用自訂桌布。', 'assets/icons/settings.png'); }
      };
      content.querySelectorAll('[data-align]').forEach(b => {
        b.onclick = () => { savePrefs({ taskbarAlign: b.dataset.align }); render(); };
      });
      content.querySelector('#set-tb-widgets').onchange = (e) => savePrefs({ showWidgets: e.target.checked });
      content.querySelector('#set-tb-search').onchange = (e) => savePrefs({ showSearch: e.target.checked });
      content.querySelector('#set-tb-tv').onchange = (e) => savePrefs({ showTaskView: e.target.checked });
    } else if (activeTab === 'apps') {
      const installed = [
        { name: 'Google Chrome', ver: '131.0.6778.86', icon: 'assets/icons/chrome.svg', size: '312 MB' },
        { name: '檔案總管', ver: '24H2 Built-in', icon: 'assets/icons/explorer.png', size: '系統元件' },
        { name: 'Windows 終端機', ver: '1.21.2361.0', icon: 'assets/icons/terminal.png', size: '48 MB' },
        { name: '記事本', ver: '11.2408.12.0', icon: 'assets/icons/notepad.png', size: '18 MB' },
        { name: '小畫家', ver: '11.2406.42.0', icon: 'assets/icons/paint.png', size: '42 MB' },
        { name: '相片', ver: '2024.11080', icon: 'assets/icons/photos.png', size: '64 MB' },
        { name: '小算盤', ver: '11.2405.2.0', icon: 'assets/icons/calculator.png', size: '14 MB' },
        { name: '時鐘', ver: '11.2403.8.0', icon: 'assets/icons/clock.png', size: '16 MB' },
        { name: '工作管理員', ver: '24H2 Built-in', icon: 'assets/icons/taskmanager.png', size: '系統元件' }
      ];
      content.innerHTML = `
        <h2 class="set-page-title">已安裝的應用程式</h2>
        ${installed.map(a => `
          <div class="set-card">
            <div style="display:flex;align-items:center;gap:12px;">
              <img src="${a.icon}" width="28" height="28" alt="" />
              <div><strong>${a.name}</strong><small>版本 ${a.ver}</small></div>
            </div>
            <span style="font-size:12px;color:var(--text-secondary);">${a.size}</span>
          </div>
        `).join('')}
      `;
    } else if (activeTab === 'accounts') {
      content.innerHTML = `
        <h2 class="set-page-title">帳戶</h2>
        <div class="set-card" style="flex-direction:column;align-items:stretch;gap:12px;">
          <div><strong>本機使用者資訊</strong><small>變更會即時同步至鎖定畫面、開始功能表與終端機提示字元</small></div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <div>
              <label style="font-size:12px;color:var(--text-secondary);display:block;margin-bottom:4px;">使用者名稱</label>
              <input id="acc-name-inp" class="oobe-input" style="margin:0;padding:8px 10px;" value="${curUser.name}" />
            </div>
            <div>
              <label style="font-size:12px;color:var(--text-secondary);display:block;margin-bottom:4px;">裝置名稱</label>
              <input id="acc-dev-inp" class="oobe-input" style="margin:0;padding:8px 10px;" value="${curUser.deviceName}" />
            </div>
          </div>
          <button class="set-btn primary" id="acc-save-btn" style="align-self:flex-start;" type="button">儲存變更</button>
        </div>
      `;
      content.querySelector('#acc-save-btn').onclick = () => {
        const n = content.querySelector('#acc-name-inp').value.trim();
        const d = content.querySelector('#acc-dev-inp').value.trim();
        if (!n) return;
        saveUserProfile({ name: n, deviceName: d || curUser.deviceName });
        document.getElementById('start-user-name').textContent = n;
        document.getElementById('login-username').textContent = n;
        body.querySelector('#set-side-name').textContent = n;
        showToast('帳戶已更新', `已套用新的使用者名稱：${n}`, 'assets/icons/settings.png');
      };
    } else if (activeTab === 'time') {
      content.innerHTML = `
        <h2 class="set-page-title">時間與語言</h2>
        <div class="set-card">
          <div><strong>24 小時制時鐘</strong><small>在工作列與鎖定畫面使用 24 小時制顯示時間</small></div>
          ${makeToggle(prefs.clock24h, 'set-24h-tg')}
        </div>
        <div class="set-card">
          <div><strong>國家或地區</strong><small>${curUser.region} · 時區 (UTC+08:00) 香港、台北</small></div>
          <span style="font-size:12px;color:var(--text-secondary);">自動同步</span>
        </div>
        <div class="set-card">
          <div><strong>顯示語言與鍵盤</strong><small>繁體中文 (香港特別行政區) · ${curUser.keyboard}</small></div>
          <span style="font-size:12px;color:var(--text-secondary);">預設</span>
        </div>
      `;
      content.querySelector('#set-24h-tg').onchange = (e) => savePrefs({ clock24h: e.target.checked });
    } else if (activeTab === 'privacy') {
      content.innerHTML = `
        <h2 class="set-page-title">隱私權與安全性</h2>
        <div class="set-card">
          <div><strong>Windows 安全性</strong><small>所有檔案與設定皆儲存於本機瀏覽器沙箱 (localStorage)，零遠端追蹤</small></div>
          <span style="color:#107c10;font-weight:600;">安全</span>
        </div>
        <div class="set-card">
          <div><strong>防毒與威脅防護</strong><small>不需要採取任何動作 · 瀏覽器隔離保護作用中</small></div>
          <span style="color:#107c10;font-weight:600;">已啟用</span>
        </div>
        <div class="set-card">
          <div><strong>清除所有本機資料並重設系統</strong><small>清除虛擬檔案系統、偏好設定並重新進入 OOBE</small></div>
          <button class="set-btn" id="set-factory-reset" type="button">重設此電腦</button>
        </div>
      `;
      content.querySelector('#set-factory-reset').onclick = () => {
        if (confirm('確定要清除所有本機儲存的檔案與設定並重新開始嗎？')) {
          localStorage.clear();
          location.reload();
        }
      };
    } else {
      content.innerHTML = `
        <h2 class="set-page-title">Windows Update</h2>
        <div class="set-card">
          <div><strong>你使用的是最新版本</strong><small>上次檢查時間：剛剛 · Windows 11 24H2 (Build 26100.2454)</small></div>
          <button class="set-btn primary" id="upd-check-btn" type="button">檢查更新</button>
        </div>
        <div class="set-card" style="flex-direction:column;align-items:stretch;gap:8px;">
          <strong>更新記錄</strong>
          <small>• 2026-11 Windows 11 Web Edition v1.2 — 新增終端機真實網路指令 (curl/ping/df/nslookup)、Chrome 智慧代理與 Fluent 原生圖示</small>
          <small>• 2026-11 Windows 11 Web Edition v1.0 — 首次發布，包含 OOBE、鎖定畫面與貼齊版面</small>
        </div>
      `;
      content.querySelector('#upd-check-btn').onclick = (e) => {
        e.target.textContent = '正在檢查...';
        setTimeout(() => {
          e.target.textContent = '檢查更新';
          showToast('Windows Update', '你的系統已是最新狀態！', 'assets/icons/settings.png');
        }, 1200);
      };
    }
  }

  render();
}
