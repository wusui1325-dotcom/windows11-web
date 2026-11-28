import { STORE_CATALOG, isInstalled, installStoreApp, uninstallStoreApp, getAllApps, onAppsChange } from '../appStore.js?v=20261128i';
import { showToast } from '../desktop.js?v=20261128i';
import { ICONS } from '../icons.js?v=20261128i';

export function renderStore(body, win, openApp) {
  let tab = 'home';

  body.innerHTML = `
    <div class="settings-app">
      <aside class="set-sidebar" style="grid-template-columns:190px;">
        <div style="display:flex;align-items:center;gap:10px;padding:10px;margin-bottom:8px;">
          <img src="assets/icons/store.png" width="26" height="26" alt="" />
          <strong style="font-size:14px;">Microsoft Store</strong>
        </div>
        <button class="set-nav-btn active" data-tab="home" type="button">${ICONS.home}<span>探索</span></button>
        <button class="set-nav-btn" data-tab="library" type="button">${ICONS.apps}<span>媒體庫 (已安裝)</span></button>
        <button class="set-nav-btn" data-tab="custom" type="button">${ICONS.plus}<span>安裝自訂網頁應用</span></button>
      </aside>
      <main class="set-content" id="store-main"></main>
    </div>
  `;

  const main = body.querySelector('#store-main');
  const navBtns = body.querySelectorAll('[data-tab]');

  navBtns.forEach(b => {
    b.onclick = () => {
      tab = b.dataset.tab;
      navBtns.forEach(x => x.classList.toggle('active', x === b));
      render();
    };
  });

  function render() {
    if (tab === 'home') {
      main.innerHTML = `
        <h2 class="set-page-title">精選應用程式與遊戲</h2>
        <p style="font-size:12.5px;color:var(--text-secondary);margin:-10px 0 18px;">安裝後的應用程式會自動同步到開始功能表、搜尋列與設定中。</p>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px;">
          ${STORE_CATALOG.map(pkg => {
            const inst = isInstalled(pkg.id);
            return `
              <div class="set-card" style="flex-direction:column;align-items:stretch;gap:10px;margin:0;">
                <div style="display:flex;align-items:center;gap:12px;">
                  <img src="${pkg.icon}" width="40" height="40" style="object-fit:contain;" alt="" />
                  <div>
                    <strong>${pkg.title}</strong>
                    <small>${pkg.publisher} · ${pkg.category}</small>
                  </div>
                </div>
                <small style="line-height:1.45;">${pkg.desc}</small>
                <div style="display:flex;gap:8px;margin-top:auto;">
                  ${inst
                    ? `<button class="set-btn primary" data-open="${pkg.id}" type="button">開啟</button>
                       <button class="set-btn" data-uninst="${pkg.id}" type="button">解除安裝</button>`
                    : `<button class="set-btn primary" data-inst="${pkg.id}" type="button">取得 / 安裝</button>`}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
      main.querySelectorAll('[data-inst]').forEach(btn => {
        btn.onclick = () => {
          const pkg = STORE_CATALOG.find(p => p.id === btn.dataset.inst);
          if (!pkg) return;
          btn.disabled = true;
          btn.textContent = '安裝中...';
          setTimeout(() => {
            installStoreApp(pkg);
            showToast('Microsoft Store', `已安裝「${pkg.title}」，現在可從開始功能表開啟。`, pkg.icon);
            render();
          }, 650);
        };
      });
      main.querySelectorAll('[data-open]').forEach(btn => {
        btn.onclick = () => openApp(btn.dataset.open);
      });
      main.querySelectorAll('[data-uninst]').forEach(btn => {
        btn.onclick = () => {
          uninstallStoreApp(btn.dataset.uninst);
          showToast('Microsoft Store', '已解除安裝應用程式。', 'assets/icons/store.png');
          render();
        };
      });
    } else if (tab === 'library') {
      const all = Object.values(getAllApps());
      main.innerHTML = `
        <h2 class="set-page-title">媒體庫（已安裝 ${all.length} 個）</h2>
        ${all.map(a => `
          <div class="set-card">
            <div style="display:flex;align-items:center;gap:12px;">
              <img src="${a.icon}" width="28" height="28" alt="" />
              <div><strong>${a.title}</strong><small>${a.isStoreApp ? 'Store / 自訂應用' : 'Windows 11 內建系統應用'}</small></div>
            </div>
            <div style="display:flex;gap:8px;">
              <button class="set-btn primary" data-open="${a.id}" type="button">開啟</button>
              ${a.isStoreApp ? `<button class="set-btn" data-uninst="${a.id}" type="button">解除安裝</button>` : ''}
            </div>
          </div>
        `).join('')}
      `;
      main.querySelectorAll('[data-open]').forEach(b => { b.onclick = () => openApp(b.dataset.open); });
      main.querySelectorAll('[data-uninst]').forEach(b => { b.onclick = () => { uninstallStoreApp(b.dataset.uninst); render(); }; });
    } else {
      main.innerHTML = `
        <h2 class="set-page-title">安裝自訂網頁應用 (PWA)</h2>
        <div class="set-card" style="flex-direction:column;align-items:stretch;gap:12px;">
          <div><strong>將任何網站打包成 Windows 11 獨立應用程式</strong><small>安裝後會自動顯示在開始功能表，並可隨時解除安裝。</small></div>
          <input id="st-name" class="oobe-input" style="margin:0;padding:9px 12px;" placeholder="應用程式名稱（例如：YouTube / Notion）" />
          <input id="st-url" class="oobe-input" style="margin:0;padding:9px 12px;" placeholder="網址（例如：https://example.com）" />
          <label style="display:flex;align-items:center;gap:8px;font-size:12.5px;">
            <input type="checkbox" id="st-proxy" checked /> 透過 Edge 代理載入（自動繞過 X-Frame-Options 並修復圖片）
          </label>
          <button class="set-btn primary" id="st-add-btn" style="align-self:flex-start;" type="button">安裝到 Windows 11</button>
        </div>
      `;
      main.querySelector('#st-add-btn').onclick = () => {
        const name = main.querySelector('#st-name').value.trim();
        let url = main.querySelector('#st-url').value.trim();
        const useProxy = main.querySelector('#st-proxy').checked;
        if (!name || !url) return;
        if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
        let ico = 'assets/icons/edge.png';
        try { ico = `https://www.google.com/s2/favicons?sz=64&domain=${encodeURIComponent(new URL(url).hostname)}`; } catch {}
        installStoreApp({
          id: 'custom_' + Date.now(),
          title: name,
          category: '自訂網頁應用',
          publisher: 'User PWA',
          icon: ico,
          desc: url,
          url,
          useProxy
        });
        showToast('Microsoft Store', `已安裝自訂應用「${name}」！`, ico);
        tab = 'library';
        navBtns.forEach(x => x.classList.toggle('active', x.dataset.tab === 'library'));
        render();
      };
    }
  }

  const unsub = onAppsChange(render);
  win.onClose = unsub;
  render();
}
