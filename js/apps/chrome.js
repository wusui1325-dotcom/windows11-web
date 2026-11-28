import { ICONS } from '../icons.js?v=20261128e';

function faviconUrl(url) {
  try {
    const h = new URL(url).hostname;
    return `https://www.google.com/s2/favicons?sz=64&domain=${encodeURIComponent(h)}`;
  } catch {
    return 'assets/icons/chrome.svg';
  }
}

const BOOKMARKS = [
  { title: 'Wusper', url: 'https://wusper.com' },
  { title: '維基百科', url: 'https://zh.wikipedia.org/wiki/Windows_11' },
  { title: 'Bing 搜尋', url: 'https://www.bing.com' },
  { title: 'DuckDuckGo', url: 'https://html.duckduckgo.com/html/' },
  { title: '香港地圖', url: 'https://www.openstreetmap.org/export/embed.html?bbox=114.08%2C22.24%2C114.26%2C22.38&layer=mapnik' },
  { title: 'GitHub', url: 'https://github.com/wusui1325-dotcom/windows11-web' },
  { title: 'MDN 文件', url: 'https://developer.mozilla.org/zh-TW/' },
  { title: '2048', url: 'https://play2048.co/' }
];

export function renderChrome(body, win, initialUrl = '') {
  let tabSeq = 1;
  const tabs = [];
  let activeTabId = null;

  body.innerHTML = `
    <div class="chrome-app">
      <div class="chrome-tabbar">
        <div class="chrome-tabs-list" style="display:flex;align-items:flex-end;gap:2px;flex:1;overflow-x:auto;"></div>
        <button class="chrome-new-tab-btn" title="新增分頁" type="button">${ICONS.plus}</button>
      </div>
      <div class="chrome-toolbar">
        <button class="chrome-nav-btn" data-act="back" title="上一頁" type="button">${ICONS.back}</button>
        <button class="chrome-nav-btn" data-act="fwd" title="下一頁" type="button">${ICONS.forward}</button>
        <button class="chrome-nav-btn" data-act="reload" title="重新載入" type="button">${ICONS.refresh}</button>
        <button class="chrome-nav-btn" data-act="home" title="首頁" type="button">${ICONS.home}</button>
        <form class="chrome-omnibox">
          <span class="chrome-sec-ico" style="display:flex;align-items:center;opacity:0.7;">${ICONS.lock}</span>
          <input type="text" placeholder="搜尋或輸入網址" autocomplete="off" />
        </form>
        <button class="chrome-nav-btn" data-act="ext" title="在外部新分頁開啟" type="button">${ICONS.external}</button>
      </div>
      <div class="chrome-bookmarks"></div>
      <div class="chrome-viewport"></div>
    </div>
  `;

  const tabsList = body.querySelector('.chrome-tabs-list');
  const newTabBtn = body.querySelector('.chrome-new-tab-btn');
  const omniboxForm = body.querySelector('.chrome-omnibox');
  const omniboxInput = omniboxForm.querySelector('input');
  const bmBar = body.querySelector('.chrome-bookmarks');
  const viewport = body.querySelector('.chrome-viewport');

  BOOKMARKS.forEach(bm => {
    const b = document.createElement('button');
    b.className = 'chrome-bm-btn';
    b.type = 'button';
    b.innerHTML = `<img src="${faviconUrl(bm.url)}" width="14" height="14" style="border-radius:2px;" alt="" /><span>${bm.title}</span>`;
    b.onclick = () => navigateActive(bm.url, bm.title);
    bmBar.appendChild(b);
  });

  function createTab(url = '') {
    const id = `tab_${tabSeq++}`;
    const tab = { id, title: '新分頁', url: '', history: [''], histIdx: 0 };
    tabs.push(tab);
    activeTabId = id;
    if (url) navigateActive(url);
    else renderAll();
  }

  function getActiveTab() {
    return tabs.find(t => t.id === activeTabId);
  }

  function normalizeInput(raw) {
    const s = raw.trim();
    if (!s) return '';
    if (/^https?:\/\//i.test(s)) return s;
    if (/^[a-z0-9-]+(\.[a-z0-9-]+)+(\/.*)?$/i.test(s)) return 'https://' + s;
    return `https://www.bing.com/search?q=${encodeURIComponent(s)}`;
  }

  function extractTitle(url, customTitle) {
    if (customTitle) return customTitle;
    if (!url) return '新分頁';
    try {
      const u = new URL(url);
      if ((u.hostname.includes('bing.com') || u.hostname.includes('duckduckgo.com')) && u.searchParams.get('q')) {
        return `${u.searchParams.get('q')} - 搜尋`;
      }
      return u.hostname.replace(/^www\./, '');
    } catch {
      return url;
    }
  }

  function navigateActive(raw, customTitle = '') {
    const tab = getActiveTab();
    if (!tab) return;
    const url = normalizeInput(raw);
    tab.url = url;
    tab.title = extractTitle(url, customTitle);
    tab.history = tab.history.slice(0, tab.histIdx + 1);
    tab.history.push(url);
    tab.histIdx = tab.history.length - 1;
    renderAll();
  }

  function closeTab(id) {
    const idx = tabs.findIndex(t => t.id === id);
    if (idx === -1) return;
    tabs.splice(idx, 1);
    if (!tabs.length) { createTab(''); return; }
    if (activeTabId === id) activeTabId = tabs[Math.max(0, idx - 1)].id;
    renderAll();
  }

  const onMsg = (ev) => {
    if (!ev.data || typeof ev.data !== 'object') return;
    const active = getActiveTab();
    if (!active) return;
    if (ev.data.type === 'win11-chrome-nav' && ev.data.url) {
      navigateActive(ev.data.url);
    } else if (ev.data.type === 'win11-chrome-loaded' && ev.data.title) {
      active.title = ev.data.title;
      win.setTitle(`${active.title} - Google Chrome`);
      const activeTabTitleEl = tabsList.querySelector('.chrome-tab.active .chrome-tab-title');
      if (activeTabTitleEl) activeTabTitleEl.textContent = active.title;
    }
  };
  window.addEventListener('message', onMsg);
  win.onClose = () => window.removeEventListener('message', onMsg);

  function renderAll() {
    const active = getActiveTab();
    if (!active) return;

    win.setTitle(`${active.title} - Google Chrome`);
    omniboxInput.value = active.url;

    tabsList.innerHTML = '';
    tabs.forEach(t => {
      const el = document.createElement('div');
      el.className = `chrome-tab ${t.id === activeTabId ? 'active' : ''}`;
      const ico = t.url ? faviconUrl(t.url) : 'assets/icons/chrome.svg';
      el.innerHTML = `
        <img src="${ico}" width="14" height="14" style="border-radius:2px;" alt="" />
        <span class="chrome-tab-title">${t.title}</span>
        <button class="chrome-tab-close" type="button" title="關閉分頁">×</button>
      `;
      el.onclick = (e) => {
        if (e.target.closest('.chrome-tab-close')) {
          e.stopPropagation();
          closeTab(t.id);
        } else {
          activeTabId = t.id;
          renderAll();
        }
      };
      tabsList.appendChild(el);
    });

    viewport.innerHTML = '';
    if (!active.url) {
      const ntp = document.createElement('div');
      ntp.className = 'chrome-ntp';
      ntp.innerHTML = `
        <div class="chrome-google-logo">
          <span style="color:#4285f4">G</span><span style="color:#ea4335">o</span><span style="color:#fbbc05">o</span><span style="color:#4285f4">g</span><span style="color:#34a853">l</span><span style="color:#ea4335">e</span>
        </div>
        <form class="chrome-ntp-search">
          <span style="display:flex;opacity:0.65;">${ICONS.search}</span>
          <input type="text" placeholder="在網路上搜尋或輸入網址" autocomplete="off" />
        </form>
        <div class="chrome-shortcuts">
          ${BOOKMARKS.map((s, i) => `
            <button class="chrome-shortcut" data-idx="${i}" type="button">
              <div class="chrome-sc-icon"><img src="${faviconUrl(s.url)}" width="24" height="24" style="border-radius:4px;" alt="" /></div>
              <span style="font-size:12px;">${s.title}</span>
            </button>
          `).join('')}
        </div>
      `;
      ntp.querySelector('.chrome-ntp-search').onsubmit = (e) => {
        e.preventDefault();
        const val = ntp.querySelector('input').value;
        if (val.trim()) navigateActive(val);
      };
      ntp.querySelectorAll('.chrome-shortcut').forEach(btn => {
        btn.onclick = () => {
          const s = BOOKMARKS[Number(btn.dataset.idx)];
          navigateActive(s.url, s.title);
        };
      });
      viewport.appendChild(ntp);
    } else {
      const iframe = document.createElement('iframe');
      iframe.className = 'chrome-iframe';
      iframe.src = `/api/proxy?url=${encodeURIComponent(active.url)}`;
      iframe.setAttribute('sandbox', 'allow-same-origin allow-scripts allow-forms allow-popups allow-modals');
      viewport.appendChild(iframe);
    }
  }

  newTabBtn.onclick = () => createTab('');
  omniboxForm.onsubmit = (e) => { e.preventDefault(); navigateActive(omniboxInput.value); };

  body.querySelector('[data-act="back"]').onclick = () => {
    const t = getActiveTab();
    if (t && t.histIdx > 0) {
      t.histIdx--;
      t.url = t.history[t.histIdx];
      t.title = extractTitle(t.url);
      renderAll();
    }
  };
  body.querySelector('[data-act="fwd"]').onclick = () => {
    const t = getActiveTab();
    if (t && t.histIdx < t.history.length - 1) {
      t.histIdx++;
      t.url = t.history[t.histIdx];
      t.title = extractTitle(t.url);
      renderAll();
    }
  };
  body.querySelector('[data-act="reload"]').onclick = () => renderAll();
  body.querySelector('[data-act="home"]').onclick = () => navigateActive('');
  body.querySelector('[data-act="ext"]').onclick = () => {
    const t = getActiveTab();
    if (t && t.url) window.open(t.url, '_blank', 'noopener,noreferrer');
  };

  createTab(initialUrl);
}
