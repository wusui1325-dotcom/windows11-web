import { createFile, updateFile } from '../fs.js?v=20261128e';
import { showToast } from '../desktop.js?v=20261128e';

export function renderNotepad(body, win, opts = {}) {
  let folder = opts.folder || 'Desktop';
  let file = opts.file || null;
  let dirty = false;

  body.innerHTML = `
    <div class="notepad-app">
      <div class="np-menubar">
        <button data-act="new" type="button">新增</button>
        <button data-act="save" type="button">儲存 (Ctrl+S)</button>
        <button data-act="wrap" type="button">自動換行：開</button>
        <button data-act="inc" type="button">A+</button>
        <button data-act="dec" type="button">A-</button>
      </div>
      <textarea class="np-editor" spellcheck="false" placeholder="在這裡開始輸入文字..."></textarea>
      <div class="np-status">
        <span class="np-pos">第 1 列，第 1 欄</span>
        <span class="np-chars">0 個字元 · UTF-8</span>
      </div>
    </div>
  `;

  const editor = body.querySelector('.np-editor');
  const posEl = body.querySelector('.np-pos');
  const charsEl = body.querySelector('.np-chars');
  let fontSize = 14;
  let wrap = true;

  if (file) {
    editor.value = file.content || '';
    win.setTitle(`${file.name} - 記事本`);
  } else {
    win.setTitle('未命名 - 記事本');
  }

  function updateStatus() {
    const val = editor.value;
    const before = val.slice(0, editor.selectionStart);
    const lines = before.split('\n');
    posEl.textContent = `第 ${lines.length} 列，第 ${lines[lines.length - 1].length + 1} 欄`;
    charsEl.textContent = `${val.length} 個字元 · UTF-8`;
  }

  function save() {
    if (file) {
      updateFile(folder, file.id, { content: editor.value });
      dirty = false;
      win.setTitle(`${file.name} - 記事本`);
      showToast('記事本', `已儲存「${file.name}」`, 'assets/icons/notepad.png');
    } else {
      const name = prompt('請輸入檔案名稱：', '新筆記.txt');
      if (!name) return;
      file = createFile(folder, { name: name.endsWith('.txt') ? name : name + '.txt', type: 'text', content: editor.value });
      dirty = false;
      win.setTitle(`${file.name} - 記事本`);
      showToast('記事本', `已建立並儲存「${file.name}」至桌面`, 'assets/icons/notepad.png');
    }
  }

  editor.addEventListener('input', () => {
    dirty = true;
    win.setTitle(`*${file ? file.name : '未命名'} - 記事本`);
    updateStatus();
  });
  editor.addEventListener('keyup', updateStatus);
  editor.addEventListener('click', updateStatus);
  editor.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      save();
    }
  });

  body.querySelector('[data-act="new"]').onclick = () => {
    file = null;
    editor.value = '';
    win.setTitle('未命名 - 記事本');
    updateStatus();
  };
  body.querySelector('[data-act="save"]').onclick = save;
  body.querySelector('[data-act="wrap"]').onclick = (e) => {
    wrap = !wrap;
    editor.style.whiteSpace = wrap ? 'pre-wrap' : 'pre';
    e.target.textContent = `自動換行：${wrap ? '開' : '關'}`;
  };
  body.querySelector('[data-act="inc"]').onclick = () => {
    fontSize = Math.min(28, fontSize + 2);
    editor.style.fontSize = `${fontSize}px`;
  };
  body.querySelector('[data-act="dec"]').onclick = () => {
    fontSize = Math.max(10, fontSize - 2);
    editor.style.fontSize = `${fontSize}px`;
  };

  updateStatus();
}
