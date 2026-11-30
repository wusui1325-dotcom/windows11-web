import { getLang, setLang, t, onLangChange } from '../i18n.js?v=20261130c';
import {
  getTheme, setTheme, getWallpaper, setWallpaper, WALLPAPERS,
  getAccent, setAccent, ACCENT_COLORS, getPrefs, savePrefs, showToast
} from '../desktop.js?v=20261130c';
import { getUserProfile, saveUserProfile, resetOobe, runBootSequence } from '../oobe.js?v=20261130c';
import { emptyRecycleBin, listFolder } from '../fs.js?v=20261130c';
import { playStartupChime, playNotifySound, playErrorSound, playShutdownSound, playWindowOpen, getVolume, setVolume } from '../sounds.js?v=20261130c';
import { ICONS } from '../icons.js?v=20261130c';
import { getSysInfo, onSysInfoChange } from '../sysinfo.js?v=20261130c';
import { getAllApps, uninstallStoreApp } from '../appStore.js?v=20261130c';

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
    TABS.forEach(tab => {
      const btn = document.createElement('button');
      btn.className = `set-nav-btn ${tab.id === activeTab ? 'active' : ''}`;
      btn.type = 'button';
      const tabKeyMap = { home:'setHome', system:'setSystem', bluetooth:'setBt', network:'setNet', personalize:'setPers', apps:'setApps', accounts:'setAcc', time:'setTime', privacy:'setPriv', update:'setUpd' };
      btn.innerHTML = `<span style="display:flex;align-items:center;opacity:0.85;">${tab.icon}</span><span>${t(tabKeyMap[tab.id]) || tab.label}</span>`;
      btn.onclick = () => { activeTab = tab.id; render(); };
      navList.appendChild(btn);
    });

    const curUser = getUserProfile();
    const prefs = getPrefs();
    const curTheme = getTheme();
    const curWp = getWallpaper();
    const curAccent = getAccent();
    const sys = getSysInfo();

    if (activeTab === 'home') {
      const batTxt = sys.battery.supported && sys.battery.level !== null
        ? `${sys.battery.level}% (${sys.battery.charging ? '已插電' : '使用電池'})`
        : 'AC 電源';
      content.innerHTML = `
        <h2 class="set-page-title">${t('setHome')}</h2>
        <div class="set-card" style="gap:18px;justify-content:flex-start;">
          <div style="width:110px;height:66px;border-radius:6px;background:url('${curWp}') center/cover;border:1px solid var(--border-strong);flex-shrink:0;"></div>
          <div style="flex:1;">
            <strong style="font-size:16px;">${curUser.deviceName}</strong>
            <small>${sys.hardware.platform} · ${sys.hardware.cores || '?'} 核心 · ${sys.hardware.memoryGB ? sys.hardware.memoryGB + ' GB RAM · ' : ''}電量 ${batTxt}</small>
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
            <div><strong>網路與連線</strong><small>${sys.network.online ? `已連線 · ${sys.network.ip || '偵測中'} (${sys.network.city || sys.network.country || ''})` : '目前離線'}</small></div>
            <button class="set-btn" id="h-go-net" style="margin-top:8px;align-self:flex-start;" type="button">檢視網路詳情</button>
          </div>
          <div class="set-card" style="flex-direction:column;align-items:stretch;margin:0;">
            <div><strong>即時天氣與地區</strong><small>${sys.weather.loaded ? `${sys.weather.loc} · ${sys.weather.temp}°C ${sys.weather.desc}` : sys.hardware.timezone}</small></div>
            <button class="set-btn" id="h-go-time" style="margin-top:8px;align-self:flex-start;" type="button">時間與語言</button>
          </div>
        </div>
      `;
      content.querySelector('#h-go-sys').onclick = () => { activeTab = 'system'; render(); };
      content.querySelector('#h-go-pers').onclick = () => { activeTab = 'personalize'; render(); };
      content.querySelector('#h-go-net').onclick = () => { activeTab = 'network'; render(); };
      content.querySelector('#h-go-time').onclick = () => { activeTab = 'time'; render(); };
      content.querySelector('#h-toggle-th').onclick = () => { setTheme(curTheme === 'dark' ? 'light' : 'dark'); render(); };
    } else if (activeTab === 'system') {
      const vfsBytes = new Blob([localStorage.getItem('win11_wusper_vfs_v1') || '']).size;
      const binCount = listFolder('RecycleBin').length;
      const quotaGB = sys.storage.quota ? (sys.storage.quota / 1073741824).toFixed(1) + ' GB' : '偵測中';
      const usageMB = sys.storage.usage ? (sys.storage.usage / 1048576).toFixed(2) + ' MB' : '0 MB';
      const batTxt = sys.battery.supported && sys.battery.level !== null
        ? `${sys.battery.level}% · ${sys.battery.charging ? '充電中 / 已插電' : '使用電池供電'}`
        : '此裝置未回報電池狀態（AC 供電）';

      content.innerHTML = `
        <h2 class="set-page-title">${t('setSystem')}</h2>
        <div class="set-card">
          <div><strong>顯示器</strong><small>螢幕解析度 ${sys.hardware.screen} · 視窗 ${sys.hardware.viewport} · 縮放比例 ${Math.round(sys.hardware.dpr * 100)}%</small></div>
          <button class="set-btn" id="set-nl-btn" type="button">切換夜間光線</button>
        </div>
        <div class="set-card">
          <div><strong>電源與電池（真實電量）</strong><small>${batTxt}</small></div>
          <span style="font-weight:600;color:var(--accent);">${sys.battery.level !== null ? sys.battery.level + '%' : 'AC'}</span>
        </div>
        <div class="set-card">
          <div><strong>音效</strong><small>主音量：${getVolume()}% · 測試 Windows 11 系統啟動音效</small></div>
          <div style="display:flex;align-items:center;gap:10px;">
            <input type="range" id="set-vol-slider" min="0" max="100" value="${getVolume()}" style="width:110px;accent-color:var(--accent);" />
            <button class="set-btn" id="set-test-snd" type="button">開機</button><button class="set-btn" id="set-test-ntf" type="button">通知</button><button class="set-btn" id="set-test-err" type="button">錯誤</button><button class="set-btn" id="set-test-off" type="button">關機</button>
          </div>
        </div>
        <div class="set-card">
          <div><strong>儲存空間（真實瀏覽器配額）</strong><small>已使用 ${usageMB} / 總配額 ${quotaGB} · 本機 VFS ${(vfsBytes / 1024).toFixed(1)} KB · 資源回收筒 ${binCount} 項</small></div>
          <button class="set-btn" id="set-empty-bin" type="button">清理資源回收筒</button>
        </div>
        <div class="set-card">
          <div><strong>通知</strong><small>允許系統與應用程式顯示右下角快顯通知</small></div>
          ${makeToggle(prefs.notifyEnabled, 'set-notif-tg')}
        </div>
        <div class="set-card">
          <div><strong>復原與開機引導 (OOBE)</strong><small>重設初始設定並重新播放 Windows 11 首次開機引導流程</small></div>
          <button class="set-btn primary" id="set-oobe-btn" type="button">重新啟動 OOBE</button>
        </div>
        <div class="set-card" style="flex-direction:column;align-items:flex-start;gap:4px;">
          <strong>關於本裝置（真實硬體規格）</strong>
          <small>裝置名稱：${curUser.deviceName} · 平台：${sys.hardware.platform}</small>
          <small>處理器邏輯核心：${sys.hardware.cores || '未知'} 核心 · 裝置記憶體：${sys.hardware.memoryGB ? sys.hardware.memoryGB + ' GB' : '瀏覽器未公開'}</small>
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
      content.querySelector('#set-test-ntf').onclick = () => playNotifySound();
      content.querySelector('#set-test-err').onclick = () => playErrorSound();
      content.querySelector('#set-test-off').onclick = () => playShutdownSound();
      content.querySelector('#set-notif-tg').onchange = (e) => savePrefs({ notifyEnabled: e.target.checked });
      content.querySelector('#set-empty-bin').onclick = () => { emptyRecycleBin(); showToast('儲存空間', '已清理資源回收筒。', 'assets/icons/settings.png'); render(); };
      content.querySelector('#set-oobe-btn').onclick = () => {
        resetOobe();
        document.getElementById('desktop-env').classList.add('hidden');
        runBootSequence({ forceOobe: true, onComplete: () => {
          document.getElementById('desktop-env').classList.remove('hidden');
          document.getElementById('start-user-name').textContent = getUserProfile().name;
        }});
      };
    } else if (activeTab === 'bluetooth') {
      const btActive = document.querySelector('[data-qs="bluetooth"]')?.classList.contains('active');
      content.innerHTML = `
        <h2 class="set-page-title">${t('setBt')}</h2>
        <div class="set-card">
          <div><strong>藍牙</strong><small>探索並連線至無線滑鼠、鍵盤與耳機</small></div>
          ${makeToggle(btActive, 'set-bt-tg')}
        </div>
        <div class="set-card">
          <div><strong>觸控與指標輸入</strong><small>最大支援觸控點：${navigator.maxTouchPoints || 0} 點 · 支援滑鼠與觸控視窗拖曳</small></div>
          <span style="font-size:12px;color:var(--accent);font-weight:600;">已啟用</span>
        </div>
        <div class="set-card">
          <div><strong>音訊輸出裝置</strong><small>Web Audio API 立體聲裝置</small></div>
          <span style="font-size:12px;color:var(--text-secondary);">就緒</span>
        </div>
      `;
      content.querySelector('#set-bt-tg').onchange = () => document.querySelector('[data-qs="bluetooth"]')?.click();
    } else if (activeTab === 'network') {
      const net = sys.network;
      content.innerHTML = `
        <h2 class="set-page-title">${t('setNet')}</h2>
        <div class="set-card">
          <div><strong>網路狀態</strong><small>${net.online ? `已連線 · 類型：${net.type || 'online'} ${net.effectiveType ? '(' + net.effectiveType.toUpperCase() + ')' : ''}` : '目前無網際網路連線'}</small></div>
          <span style="color:${net.online ? '#107c10' : '#d13438'};font-weight:600;">${net.online ? '已連線' : '已離線'}</span>
        </div>
        <div class="set-card" style="flex-direction:column;align-items:stretch;gap:8px;">
          <strong>即時網路遙測</strong>
          <div style="font-size:12.5px;color:var(--text-secondary);line-height:1.9;">
            公開 IP 位址：<strong>${net.ip || '偵測中'}</strong><br/>
            地理區域 / Edge 節點：<strong>${[net.city, net.country].filter(Boolean).join(', ') || '未知'} (${net.colo || '-'})</strong><br/>
            ISP / ASN：<strong>${net.isp || '未知'} ${net.asn ? '(AS' + net.asn + ')' : ''}</strong><br/>
            預估下行頻寬：<strong>${net.downlink !== null ? net.downlink + ' Mbps' : '瀏覽器未回報'}</strong> · RTT：<strong>${net.rtt !== null ? net.rtt + ' ms' : '-'}</strong><br/>
            協定 / 加密：<strong>${net.httpProtocol || 'HTTP/2'} / ${net.tls || 'TLSv1.3'}</strong>
          </div>
        </div>
      `;
    } else if (activeTab === 'personalize') {
      content.innerHTML = `
        <h2 class="set-page-title">${t('setPers')}</h2>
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
        <div class="set-card"><div><strong>顯示工作列小工具 (即時天氣)</strong><small>在工作列左側顯示真實天氣</small></div>${makeToggle(prefs.showWidgets, 'set-tb-widgets')}</div>
        <div class="set-card"><div><strong>顯示工作列搜尋框</strong><small>在開始按鈕旁顯示搜尋列</small></div>${makeToggle(prefs.showSearch, 'set-tb-search')}</div>
        <div class="set-card"><div><strong>顯示工作檢視按鈕</strong><small>在工作列顯示視窗切換按鈕</small></div>${makeToggle(prefs.showTaskView, 'set-tb-tv')}</div>
      `;
      content.querySelectorAll('[data-th]').forEach(b => { b.onclick = () => { setTheme(b.dataset.th); render(); }; });
      content.querySelectorAll('[data-acc]').forEach(b => { b.onclick = () => { setAccent(b.dataset.acc); render(); }; });
      content.querySelectorAll('[data-wp]').forEach(el => { el.onclick = () => { setWallpaper(el.dataset.wp); showToast('個人化', '已套用新的桌面背景。', 'assets/icons/settings.png'); render(); }; });
      content.querySelector('#apply-wp-url').onclick = () => { const u = content.querySelector('#custom-wp-url').value.trim(); if (u) { setWallpaper(u); showToast('個人化', '已套用自訂桌布。', 'assets/icons/settings.png'); } };
      content.querySelectorAll('[data-align]').forEach(b => { b.onclick = () => { savePrefs({ taskbarAlign: b.dataset.align }); render(); }; });
      content.querySelector('#set-tb-widgets').onchange = (e) => savePrefs({ showWidgets: e.target.checked });
      content.querySelector('#set-tb-search').onchange = (e) => savePrefs({ showSearch: e.target.checked });
      content.querySelector('#set-tb-tv').onchange = (e) => savePrefs({ showTaskView: e.target.checked });
    } else if (activeTab === 'apps') {
      const installed = Object.values(getAllApps());
      content.innerHTML = `
        <h2 class="set-page-title">已安裝的應用程式 (${installed.length})</h2>
        ${installed.map(a => `
          <div class="set-card">
            <div style="display:flex;align-items:center;gap:12px;">
              <img src="${a.icon}" width="28" height="28" alt="" />
              <div><strong>${a.title}</strong><small>${a.isStoreApp ? (a.publisher || 'Store / PWA') : 'Windows 11 內建應用'}</small></div>
            </div>
            ${a.isStoreApp ? `<button class="set-btn" data-uninst="${a.id}" type="button">解除安裝</button>` : `<span style="font-size:12px;color:var(--text-secondary);">系統元件</span>`}
          </div>
        `).join('')}
      `;
      content.querySelectorAll('[data-uninst]').forEach(b => {
        b.onclick = () => { uninstallStoreApp(b.dataset.uninst); showToast('應用程式', '已解除安裝應用程式。', 'assets/icons/settings.png'); render(); };
      });
    } else if (activeTab === 'accounts') {
      content.innerHTML = `
        <h2 class="set-page-title">${t('setAcc')}</h2>
        <div class="set-card" style="flex-direction:column;align-items:stretch;gap:12px;">
          <div><strong>本機使用者資訊</strong><small>變更會即時同步至鎖定畫面、開始功能表與終端機</small></div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <div><label style="font-size:12px;color:var(--text-secondary);display:block;margin-bottom:4px;">使用者名稱</label><input id="acc-name-inp" class="oobe-input" style="margin:0;padding:8px 10px;" value="${curUser.name}" /></div>
            <div><label style="font-size:12px;color:var(--text-secondary);display:block;margin-bottom:4px;">裝置名稱</label><input id="acc-dev-inp" class="oobe-input" style="margin:0;padding:8px 10px;" value="${curUser.deviceName}" /></div>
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
      const curLang = getLang();
      content.innerHTML = `
        <h2 class="set-page-title">${t('setTime')}</h2>
        <div class="set-card">
          <div><strong>${t('displayLangTitle')}</strong><small>${t('displayLangSub')}</small></div>
          <div style="display:flex;gap:6px;">
            <button class="set-btn ${curLang === 'zh-TW' ? 'primary' : ''}" data-setlang="zh-TW" type="button">繁體中文</button>
            <button class="set-btn ${curLang === 'zh-CN' ? 'primary' : ''}" data-setlang="zh-CN" type="button">简体中文</button>
            <button class="set-btn ${curLang === 'en' ? 'primary' : ''}" data-setlang="en" type="button">English</button>
          </div>
        </div>
        <div class="set-card"><div><strong>24 小時制時鐘</strong><small>在工作列與鎖定畫面使用 24 小時制顯示時間</small></div>${makeToggle(prefs.clock24h, 'set-24h-tg')}</div>
        <div class="set-card"><div><strong>系統時區（自動偵測）</strong><small>${sys.hardware.timezone}</small></div><span style="font-size:12px;color:var(--text-secondary);">自動同步</span></div>
        <div class="set-card"><div><strong>瀏覽器語言與地區</strong><small>${sys.hardware.language} · ${curUser.region}</small></div><span style="font-size:12px;color:var(--text-secondary);">預設</span></div>
      `;
      content.querySelector('#set-24h-tg').onchange = (e) => savePrefs({ clock24h: e.target.checked });
      content.querySelectorAll('[data-setlang]').forEach(b => { b.onclick = () => { setLang(b.dataset.setlang); showToast(t('displayLangTitle'), b.textContent, 'assets/icons/settings.png'); render(); }; });
    } else if (activeTab === 'privacy') {
      content.innerHTML = `
        <h2 class="set-page-title">${t('setPriv')}</h2>
        <div class="set-card"><div><strong>Windows 安全性</strong><small>所有檔案與設定皆儲存於本機瀏覽器沙箱 (localStorage)，零遠端追蹤</small></div><span style="color:#107c10;font-weight:600;">安全</span></div>
        <div class="set-card"><div><strong>清除所有本機資料並重設系統</strong><small>清除虛擬檔案系統、已安裝的 Store 應用與設定並重新進入 OOBE</small></div><button class="set-btn" id="set-factory-reset" type="button">重設此電腦</button></div>
      `;
      content.querySelector('#set-factory-reset').onclick = () => {
        if (confirm('確定要清除所有本機儲存的檔案與設定並重新開始嗎？')) { localStorage.clear(); location.reload(); }
      };
    } else {
      content.innerHTML = `
        <h2 class="set-page-title">${t('setUpd')}</h2>
        <div class="set-card"><div><strong>你使用的是最新版本</strong><small>Windows 11 24H2 (Build 26100.2454) · Web Edition</small></div><button class="set-btn primary" id="upd-check-btn" type="button">檢查更新</button></div>
        <div class="set-card" style="flex-direction:column;align-items:stretch;gap:8px;">
          <strong>更新記錄</strong>
          <small>• v2.0 — 串接真實電量／網路／即時天氣／硬體規格、修復 Chrome 網頁圖片載入、新增閱讀模式與瀏覽紀錄、加入 Microsoft Store 應用商店框架與執行視窗 (Alt+R)</small>
          <small>• v1.5 — 終端機升級真實 Python 3.12 WASM、Node JS 與管線重導向</small>
        </div>
      `;
      content.querySelector('#upd-check-btn').onclick = (e) => {
        e.target.textContent = '正在檢查...';
        setTimeout(() => { e.target.textContent = '檢查更新'; showToast('Windows Update', '你的系統已是最新狀態！', 'assets/icons/settings.png'); }, 1200);
      };
    }
  }

  const unsub = onSysInfoChange(() => {
    if (['home', 'system', 'network', 'time'].includes(activeTab)) render();
  });
  win.onClose = unsub;
  render();
}
