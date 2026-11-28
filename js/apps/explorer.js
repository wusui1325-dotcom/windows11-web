import { listFolder, createFile, updateFile, deleteFile, restoreFromBin, emptyRecycleBin, onFSChange } from '../fs.js?v=20261128k';
import { ICONS } from '../icons.js?v=20261128k';
import { getLang, onLangChange } from '../i18n.js?v=20261128k';

const FOLDER_NAMES = {
  'zh-TW': { Desktop: '桌面', Downloads: '下載', Documents: '文件', Pictures: '圖片', Music: '音樂', Videos: '影片', RecycleBin: '資源回收筒' },
  'zh-CN': { Desktop: '桌面', Downloads: '下载', Documents: '文档', Pictures: '图片', Music: '音乐', Videos: '视频', RecycleBin: '回收站' },
  'en': { Desktop: 'Desktop', Downloads: 'Downloads', Documents: 'Documents', Pictures: 'Pictures', Music: 'Music', Videos: 'Videos', RecycleBin: 'Recycle Bin' }
};

const FOLDERS = [
  { id: 'Desktop', icon: 'assets/icons/desktop.png' },
  { id: 'Downloads', icon: 'assets/icons/downloads.png' },
  { id: 'Documents', icon: 'assets/icons/docs.png' },
  { id: 'Pictures', icon: 'assets/icons/pictures.png' },
  { id: 'Music', icon: 'assets/icons/music.png' },
  { id: 'Videos', icon: 'assets/icons/videos.png' },
  { id: 'RecycleBin', icon: 'assets/icons/bin-empty.png' }
];

export function renderExplorer(body, win, openApp, opts = {}) {
  let curFolder = opts.folder || 'Desktop';
  let selectedId = null;
  let searchQ = '';
  let viewMode = 'grid'; // 'grid' | 'list'

  body.innerHTML = `
    <div class="explorer-app">
      <div class="exp-toolbar">
        <button class="exp-btn" data-act="new-txt" type="button">${ICONS.plus}<span>新增文字檔</span></button>
        <button class="exp-btn" data-act="rename" type="button">${ICONS.personalize}<span>重新命名</span></button>
        <button class="exp-btn" data-act="delete" type="button">${ICONS.trash}<span>刪除</span></button>
        <button class="exp-btn hidden" data-act="restore" type="button">${ICONS.restore}<span>還原</span></button>
        <button class="exp-btn hidden" data-act="empty-bin" type="button">${ICONS.trash}<span>清理資源回收筒</span></button>
        <button class="exp-btn" data-act="view" style="margin-left:auto;" type="button">${ICONS.apps}<span>清單檢視</span></button>
      </div>
      <div class="exp-nav-bar">
        <div class="exp-path-bar" id="exp-path"></div>
        <input class="exp-search" type="text" placeholder="搜尋資料夾" />
      </div>
      <div class="exp-body">
        <aside class="exp-sidebar"></aside>
        <main class="exp-main"></main>
      </div>
      <div class="exp-statusbar">
        <span class="exp-count">0 個項目</span>
        <span>本機虛擬檔案系統 (localStorage)</span>
      </div>
    </div>
  `;

  const sidebar = body.querySelector('.exp-sidebar');
  const main = body.querySelector('.exp-main');
  const pathBar = body.querySelector('#exp-path');
  const countEl = body.querySelector('.exp-count');
  const searchInput = body.querySelector('.exp-search');
  const restoreBtn = body.querySelector('[data-act="restore"]');
  const emptyBtn = body.querySelector('[data-act="empty-bin"]');
  const viewBtn = body.querySelector('[data-act="view"]');

  function folderLabel(id) {
    return (FOLDER_NAMES[getLang()] || FOLDER_NAMES['zh-TW'])[id] || id;
  }

  function render() {
    const lbl = folderLabel(curFolder);
    win.setTitle(`${lbl} - ${getLang() === 'en' ? 'File Explorer' : '檔案總管'}`);
    pathBar.textContent = `${getLang() === 'en' ? 'This PC' : '本機'}  ›  ${lbl}`;

    restoreBtn.classList.toggle('hidden', curFolder !== 'RecycleBin');
    emptyBtn.classList.toggle('hidden', curFolder !== 'RecycleBin');
    viewBtn.querySelector('span').textContent = viewMode === 'grid' ? '清單檢視' : '大圖示檢視';

    sidebar.innerHTML = '';
    FOLDERS.forEach(f => {
      const btn = document.createElement('button');
      btn.className = `exp-side-item ${f.id === curFolder ? 'active' : ''}`;
      btn.type = 'button';
      btn.innerHTML = `<img src="${f.icon}" alt="" /><span>${folderLabel(f.id)}</span>`;
      btn.onclick = () => { curFolder = f.id; selectedId = null; render(); };
      sidebar.appendChild(btn);
    });

    const items = listFolder(curFolder).filter(i => !searchQ || i.name.toLowerCase().includes(searchQ));
    countEl.textContent = `${items.length} 個項目`;

    main.style.display = viewMode === 'list' ? 'flex' : 'grid';
    main.style.flexDirection = 'column';
    main.innerHTML = items.length ? '' : '<div style="grid-column:1/-1;text-align:center;padding:40px;color:var(--text-muted);">此資料夾是空的。</div>';

    items.forEach(item => {
      const el = document.createElement('div');
      const ico = item.type === 'image' ? item.src : 'assets/icons/txt.svg';
      if (viewMode === 'list') {
        el.className = `exp-item ${item.id === selectedId ? 'selected' : ''}`;
        el.style.cssText = 'flex-direction:row;justify-content:space-between;padding:7px 12px;text-align:left;';
        const sizeTxt = item.type === 'text' ? `${(item.content || '').length} B` : 'Image';
        el.innerHTML = `<div style="display:flex;align-items:center;gap:10px;"><img src="${ico}" style="width:20px;height:20px;" alt="" /><span>${item.name}</span></div><span style="font-size:11.5px;color:var(--text-muted);">${sizeTxt}</span>`;
      } else {
        el.className = `exp-item ${item.id === selectedId ? 'selected' : ''}`;
        el.innerHTML = `<img src="${ico}" alt="" /><span>${item.name}</span>`;
      }
      el.onclick = () => { selectedId = item.id; render(); };
      el.ondblclick = () => {
        if (curFolder === 'RecycleBin') return;
        if (item.type === 'image') openApp('photos', { src: item.src });
        else openApp('notepad', { folder: curFolder, file: item });
      };
      main.appendChild(el);
    });
  }

  body.querySelector('[data-act="new-txt"]').onclick = () => {
    const dest = curFolder === 'RecycleBin' ? 'Desktop' : curFolder;
    const f = createFile(dest, { name: `新文件_${Date.now().toString().slice(-3)}.txt`, type: 'text', content: '' });
    curFolder = dest; selectedId = f.id; render();
    openApp('notepad', { folder: dest, file: f });
  };

  body.querySelector('[data-act="rename"]').onclick = () => {
    if (!selectedId || curFolder === 'RecycleBin') return;
    const item = listFolder(curFolder).find(i => i.id === selectedId);
    if (!item) return;
    const next = prompt('請輸入新名稱：', item.name);
    if (next && next.trim()) { updateFile(curFolder, item.id, { name: next.trim() }); render(); }
  };

  body.querySelector('[data-act="delete"]').onclick = () => {
    if (!selectedId) return;
    deleteFile(curFolder, selectedId); selectedId = null; render();
  };

  restoreBtn.onclick = () => { if (!selectedId) return; restoreFromBin(selectedId); selectedId = null; render(); };
  emptyBtn.onclick = () => { emptyRecycleBin(); selectedId = null; render(); };
  viewBtn.onclick = () => { viewMode = viewMode === 'grid' ? 'list' : 'grid'; render(); };
  searchInput.oninput = () => { searchQ = searchInput.value.trim().toLowerCase(); render(); };

  const u1 = onFSChange(render);
  const u2 = onLangChange(render);
  win.onClose = () => { u1(); u2(); };
  render();
}
