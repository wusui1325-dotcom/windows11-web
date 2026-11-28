import { getTheme, setTheme, getWallpaper, setWallpaper, WALLPAPERS, showToast } from '../desktop.js';
import { getUserProfile, saveUserProfile, resetOobe, runBootSequence } from '../oobe.js';

const TABS = [
  { id: 'system', icon: '💻', label: '系統' },
  { id: 'personalize', icon: '🎨', label: '個人化' },
  { id: 'accounts', icon: '👤', label: '帳戶' },
  { id: 'update', icon: '🔄', label: 'Windows Update' },
  { id: 'about', icon: 'ℹ️', label: '關於' }
];

export function renderSettings(body, win, opts = {}) {
  let activeTab = opts.tab || 'system';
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

  function render() {
    navList.innerHTML = '';
    TABS.forEach(t => {
      const btn = document.createElement('button');
      btn.className = `set-nav-btn ${t.id === activeTab ? 'active' : ''}`;
      btn.type = 'button';
      btn.innerHTML = `<span>${t.icon}</span><span>${t.label}</span>`;
      btn.onclick = () => { activeTab = t.id; render(); };
      navList.appendChild(btn);
    });

    const curUser = getUserProfile();
    if (activeTab === 'system') {
      content.innerHTML = `
        <h2 class="set-page-title">系統</h2>
        <div class="set-card">
          <div><strong>裝置名稱</strong><small>${curUser.deviceName} · Windows 11 專業版 24H2 (Web Edition)</small></div>
          <span style="color:var(--accent);font-weight:600;">已啟用</span>
        </div>
        <div class="set-card">
          <div><strong>夜間光線</strong><small>減少藍光，讓夜間瀏覽更舒適</small></div>
          <button class="set-btn" id="set-nl-btn" type="button">切換夜間光線</button>
        </div>
        <div class="set-card">
          <div><strong>重新體驗開機引導 (OOBE)</strong><small>重設初始設定並重新播放 Windows 11 首次開機引導流程</small></div>
          <button class="set-btn primary" id="set-oobe-btn" type="button">重新啟動 OOBE</button>
        </div>
      `;
      content.querySelector('#set-nl-btn').onclick = () => {
        document.querySelector('[data-qs="nightlight"]')?.click();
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
    } else if (activeTab === 'personalize') {
      const curTheme = getTheme();
      const curWp = getWallpaper();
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
          <div><strong>桌面背景 (桌布)</strong><small>選擇原版 Windows 11 Bloom 與主題桌布</small></div>
          <div class="wp-grid">
            ${WALLPAPERS.map(w => `
              <div class="wp-thumb ${curWp === w.src ? 'active' : ''}" data-wp="${w.src}" title="${w.name}" style="background-image:url('${w.src}')"></div>
            `).join('')}
          </div>
        </div>
      `;
      content.querySelectorAll('[data-th]').forEach(b => {
        b.onclick = () => { setTheme(b.dataset.th); render(); };
      });
      content.querySelectorAll('[data-wp]').forEach(el => {
        el.onclick = () => {
          setWallpaper(el.dataset.wp);
          showToast('個人化', '已套用新的桌面背景。', 'assets/icons/settings.png');
          render();
        };
      });
    } else if (activeTab === 'accounts') {
      content.innerHTML = `
        <h2 class="set-page-title">帳戶</h2>
        <div class="set-card" style="flex-direction:column;align-items:stretch;gap:12px;">
          <div><strong>編輯本機使用者資訊</strong><small>變更會即時同步到鎖定畫面與開始功能表</small></div>
          <div style="display:flex;gap:10px;">
            <input id="acc-name-inp" class="oobe-input" style="margin:0;flex:1;" value="${curUser.name}" placeholder="使用者名稱" />
            <button class="set-btn primary" id="acc-save-btn" type="button">儲存</button>
          </div>
        </div>
      `;
      content.querySelector('#acc-save-btn').onclick = () => {
        const val = content.querySelector('#acc-name-inp').value.trim();
        if (!val) return;
        saveUserProfile({ name: val });
        document.getElementById('start-user-name').textContent = val;
        document.getElementById('login-username').textContent = val;
        body.querySelector('#set-side-name').textContent = val;
        showToast('帳戶已更新', `使用者名稱已變更為 ${val}`, 'assets/icons/settings.png');
      };
    } else if (activeTab === 'update') {
      content.innerHTML = `
        <h2 class="set-page-title">Windows Update</h2>
        <div class="set-card">
          <div><strong>✅ 你使用的是最新版本</strong><small>上次檢查時間：剛剛 · Windows 11 24H2 (OS 組建 26100.2454)</small></div>
          <button class="set-btn primary" id="upd-check-btn" type="button">檢查更新</button>
        </div>
      `;
      content.querySelector('#upd-check-btn').onclick = (e) => {
        e.target.textContent = '正在檢查...';
        setTimeout(() => {
          e.target.textContent = '檢查更新';
          showToast('Windows Update', '你的系統已是最新狀態！', 'assets/icons/settings.png');
        }, 1200);
      };
    } else {
      content.innerHTML = `
        <h2 class="set-page-title">關於</h2>
        <div class="set-card" style="flex-direction:column;align-items:flex-start;gap:8px;">
          <strong>Windows 11 Web Edition</strong>
          <small>版本：24H2 (Build 26100) · 部署於 windows.wusper.com</small>
          <small>開源專案：github.com/wusui1325-dotcom/windows11-web</small>
          <small>技術架構：純前端 HTML5 / CSS3 Fluent Design (Mica & Acrylic) / ES6 Modules</small>
        </div>
      `;
    }
  }

  render();
}
