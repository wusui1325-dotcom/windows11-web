import { createFile } from '../fs.js?v=20261130c';
import { showToast } from '../desktop.js?v=20261130c';

// ============================================================
// 1. MICROSOFT WORD (Rich Text Editor + Export .doc / Save VFS)
// ============================================================
export function renderWord(body) {
  body.innerHTML = `
    <div style="display:flex;flex-direction:column;height:100%;background:var(--bg-surface-2);">
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:5px;padding:8px 12px;background:var(--bg-surface);border-bottom:1px solid var(--border-subtle);">
        <button class="set-btn" data-cmd="bold" style="font-weight:700;" type="button">B</button>
        <button class="set-btn" data-cmd="italic" style="font-style:italic;" type="button">I</button>
        <button class="set-btn" data-cmd="underline" style="text-decoration:underline;" type="button">U</button>
        <button class="set-btn" data-cmd="strikeThrough" style="text-decoration:line-through;" type="button">S</button>
        <button class="set-btn" data-cmd="justifyLeft" type="button">靠左</button>
        <button class="set-btn" data-cmd="justifyCenter" type="button">置中</button>
        <button class="set-btn" data-cmd="justifyRight" type="button">靠右</button>
        <button class="set-btn" data-cmd="insertUnorderedList" type="button">項目符號</button>
        <select id="wd-size" class="set-btn" style="padding:5px 8px;">
          <option value="3">標準</option>
          <option value="5">大標題</option>
          <option value="6">特大</option>
          <option value="2">小字</option>
        </select>
        <input id="wd-color" type="color" value="#1a1a1a" title="文字色彩" style="width:28px;height:28px;border:none;background:none;cursor:pointer;" />
        <button class="set-btn primary" id="wd-save" style="margin-left:auto;" type="button">存檔至文件</button>
        <button class="set-btn" id="wd-export" type="button">匯出 .doc</button>
      </div>
      <div style="flex:1;overflow-y:auto;padding:24px;display:flex;justify-content:center;">
        <div id="wd-page" contenteditable="true" style="width:min(720px,100%);min-height:640px;background:#fff;color:#1a1a1a;padding:42px 48px;box-shadow:0 4px 20px rgba(0,0,0,0.1);border-radius:4px;outline:none;line-height:1.7;font-size:15px;">
          <h2>Windows 11 Web Edition 文件</h2>
          <p>歡迎使用內建的 <b>Word 文件編輯器</b>！你可以在這裡自由排版、更改字體大小與色彩，完成後一鍵存檔到「文件」資料夾，或直接匯出成 <code>.doc</code> 下載。</p>
          <ul><li>支援粗體、斜體、底線、刪除線與對齊</li><li>支援即時字數統計與本機匯出</li></ul>
        </div>
      </div>
      <div style="height:26px;padding:0 14px;border-top:1px solid var(--border-subtle);background:var(--bg-surface);display:flex;align-items:center;justify-content:space-between;font-size:11.5px;color:var(--text-secondary);">
        <span id="wd-count">字數：0</span><span>Microsoft Word (Web)</span>
      </div>
    </div>
  `;

  const page = body.querySelector('#wd-page');
  const cnt = body.querySelector('#wd-count');
  const updateCnt = () => { cnt.textContent = `字數：${(page.innerText || '').trim().length}`; };
  page.addEventListener('input', updateCnt);

  body.querySelectorAll('[data-cmd]').forEach(b => {
    b.onclick = () => { page.focus(); document.execCommand(b.dataset.cmd, false, null); updateCnt(); };
  });
  body.querySelector('#wd-size').onchange = (e) => { page.focus(); document.execCommand('fontSize', false, e.target.value); };
  body.querySelector('#wd-color').oninput = (e) => { page.focus(); document.execCommand('foreColor', false, e.target.value); };
  body.querySelector('#wd-save').onclick = () => {
    const name = `Word文件_${Date.now().toString().slice(-4)}.txt`;
    createFile('Documents', { name, type: 'text', content: page.innerText });
    showToast('Word', `已儲存「${name}」至文件資料夾。`, 'assets/icons/word.png');
  };
  body.querySelector('#wd-export').onclick = () => {
    const blob = new Blob([`<html><meta charset="utf-8"><body>${page.innerHTML}</body></html>`], { type: 'application/msword' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'document.doc';
    a.click();
  };
  updateCnt();
}

// ============================================================
// 2. MICROSOFT EXCEL (Interactive Spreadsheet + Formula Engine + CSV Export)
// ============================================================
export function renderExcel(body) {
  const ROWS = 14, COLS = 8;
  const COLS_LBL = Array.from({ length: COLS }, (_, i) => String.fromCharCode(65 + i));
  const data = {
    'A1': '項目', 'B1': '數量', 'C1': '單價', 'D1': '小計',
    'A2': 'Surface Laptop', 'B2': '2', 'C2': '8999', 'D2': '=B2*C2',
    'A3': '機械鍵盤', 'B3': '3', 'C3': '680', 'D3': '=B3*C3',
    'A4': '滑鼠', 'B4': '4', 'C4': '350', 'D4': '=B4*C4',
    'A5': '總計', 'D5': '=SUM(D2:D4)'
  };
  let activeCell = 'A1';

  body.innerHTML = `
    <div style="display:flex;flex-direction:column;height:100%;background:var(--bg-surface);">
      <div style="display:flex;align-items:center;gap:8px;padding:8px 12px;background:var(--bg-surface-2);border-bottom:1px solid var(--border-subtle);">
        <span id="xl-ref" style="min-width:44px;text-align:center;font-weight:600;padding:4px 8px;border-radius:4px;background:var(--bg-surface);border:1px solid var(--border-subtle);">A1</span>
        <span style="opacity:0.6;font-style:italic;">fx</span>
        <input id="xl-fx" style="flex:1;padding:5px 10px;border-radius:4px;border:1px solid var(--border-strong);background:var(--bg-surface);outline:none;font-size:13px;" placeholder="輸入數值、文字或公式（如 =SUM(D2:D4) 或 =B2*C2）" />
        <button id="xl-csv" class="set-btn primary" type="button">匯出 CSV</button>
      </div>
      <div style="flex:1;overflow:auto;">
        <table id="xl-tbl" style="border-collapse:collapse;width:100%;table-layout:fixed;font-size:12.5px;"></table>
      </div>
    </div>
  `;

  const tbl = body.querySelector('#xl-tbl');
  const fxInp = body.querySelector('#xl-fx');
  const refEl = body.querySelector('#xl-ref');

  function evalCell(key, depth = 0) {
    if (depth > 8) return '#REF!';
    const raw = (data[key] ?? '').toString().trim();
    if (!raw.startsWith('=')) return raw;
    try {
      let expr = raw.slice(1).toUpperCase();
      expr = expr.replace(/(SUM|AVG)\(([A-Z]\d+):([A-Z]\d+)\)/g, (_, fn, s, e) => {
        const c1 = s.charCodeAt(0) - 65, r1 = parseInt(s.slice(1));
        const c2 = e.charCodeAt(0) - 65, r2 = parseInt(e.slice(1));
        const vals = [];
        for (let r = Math.min(r1, r2); r <= Math.max(r1, r2); r++) {
          for (let c = Math.min(c1, c2); c <= Math.max(c1, c2); c++) {
            const v = parseFloat(evalCell(String.fromCharCode(65 + c) + r, depth + 1));
            if (!isNaN(v)) vals.push(v);
          }
        }
        const sum = vals.reduce((a, b) => a + b, 0);
        return fn === 'AVG' ? (vals.length ? sum / vals.length : 0) : sum;
      });
      expr = expr.replace(/\b([A-Z]\d+)\b/g, (_, ref) => {
        const v = parseFloat(evalCell(ref, depth + 1));
        return isNaN(v) ? '0' : String(v);
      });
      if (!/^[0-9+\-*/().\s]+$/.test(expr)) return '#ERR';
      const val = Function(`"use strict"; return (${expr})`)();
      return Number.isFinite(val) ? String(Math.round(val * 100) / 100) : '#ERR';
    } catch { return '#ERR'; }
  }

  function render() {
    refEl.textContent = activeCell;
    fxInp.value = data[activeCell] ?? '';
    let html = `<thead><tr><th style="width:36px;background:var(--bg-surface-2);border:1px solid var(--border-subtle);"></th>`;
    COLS_LBL.forEach(c => { html += `<th style="background:var(--bg-surface-2);border:1px solid var(--border-subtle);padding:5px;">${c}</th>`; });
    html += '</tr></thead><tbody>';
    for (let r = 1; r <= ROWS; r++) {
      html += `<tr><td style="text-align:center;background:var(--bg-surface-2);border:1px solid var(--border-subtle);color:var(--text-secondary);">${r}</td>`;
      COLS_LBL.forEach(c => {
        const k = c + r;
        const sel = k === activeCell;
        html += `<td data-k="${k}" style="border:1px solid ${sel ? 'var(--accent)' : 'var(--border-subtle)'};padding:5px 7px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;cursor:cell;background:${sel ? 'var(--accent-light)' : 'transparent'};">${evalCell(k)}</td>`;
      });
      html += '</tr>';
    }
    html += '</tbody>';
    tbl.innerHTML = html;
    tbl.querySelectorAll('td[data-k]').forEach(td => {
      td.onclick = () => { activeCell = td.dataset.k; render(); fxInp.focus(); };
    });
  }

  fxInp.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { data[activeCell] = fxInp.value; render(); }
  });
  fxInp.addEventListener('blur', () => { data[activeCell] = fxInp.value; render(); });

  body.querySelector('#xl-csv').onclick = () => {
    let csv = '';
    for (let r = 1; r <= ROWS; r++) {
      csv += COLS_LBL.map(c => `"${evalCell(c + r).replace(/"/g, '""')}"`).join(',') + '\n';
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = 'sheet.csv';
    a.click();
  };

  render();
}

// ============================================================
// 3. MICROSOFT TO DO (Persistent Task Manager)
// ============================================================
const TODO_KEY = 'win11_wusper_todo_v1';
export function renderToDo(body) {
  let items = [];
  try { items = JSON.parse(localStorage.getItem(TODO_KEY) || '[]'); } catch {}
  if (!items.length) {
    items = [
      { id: 't1', text: '體驗 Windows 11 內建 Excel 公式計算', done: false, star: true },
      { id: 't2', text: '在終端機執行 python3 -c "print(2**100)"', done: false, star: false },
      { id: 't3', text: '到 Microsoft Store 安裝俄羅斯方塊與貪食蛇', done: true, star: false }
    ];
  }
  let filter = 'all';
  const save = () => localStorage.setItem(TODO_KEY, JSON.stringify(items));

  body.innerHTML = `
    <div style="display:flex;flex-direction:column;height:100%;background:var(--bg-surface-2);padding:18px 22px;gap:14px;">
      <div style="display:flex;align-items:center;justify-content:space-between;">
        <h2 style="font-size:20px;">Microsoft To Do</h2>
        <div style="display:flex;gap:6px;" id="td-filters">
          <button class="set-btn primary" data-f="all" type="button">全部</button>
          <button class="set-btn" data-f="active" type="button">進行中</button>
          <button class="set-btn" data-f="done" type="button">已完成</button>
        </div>
      </div>
      <form id="td-form" style="display:flex;gap:8px;">
        <input id="td-inp" class="oobe-input" style="margin:0;flex:1;padding:9px 12px;" placeholder="新增待辦事項..." autocomplete="off" />
        <button class="set-btn primary" type="submit">新增</button>
      </form>
      <div id="td-list" style="flex:1;overflow-y:auto;display:flex;flex-direction:column;gap:6px;"></div>
    </div>
  `;

  const listEl = body.querySelector('#td-list');
  function render() {
    const shown = items.filter(i => filter === 'all' || (filter === 'done' ? i.done : !i.done));
    listEl.innerHTML = shown.length ? '' : '<div style="text-align:center;color:var(--text-muted);padding:30px;">目前沒有符合的任務</div>';
    shown.forEach(it => {
      const row = document.createElement('div');
      row.className = 'set-card';
      row.style.margin = '0';
      row.innerHTML = `
        <label style="display:flex;align-items:center;gap:10px;cursor:pointer;flex:1;">
          <input type="checkbox" ${it.done ? 'checked' : ''} />
          <span style="${it.done ? 'text-decoration:line-through;opacity:0.55;' : ''}">${it.text}</span>
        </label>
        <div style="display:flex;gap:6px;">
          <button data-star="1" class="set-btn" style="padding:3px 8px;color:${it.star ? '#eab308' : 'inherit'};" type="button">${it.star ? '★' : '☆'}</button>
          <button data-del="1" class="set-btn" style="padding:3px 8px;" type="button">×</button>
        </div>
      `;
      row.querySelector('input').onchange = (e) => { it.done = e.target.checked; save(); render(); };
      row.querySelector('[data-star]').onclick = () => { it.star = !it.star; save(); render(); };
      row.querySelector('[data-del]').onclick = () => { items = items.filter(x => x.id !== it.id); save(); render(); };
      listEl.appendChild(row);
    });
  }

  body.querySelector('#td-form').onsubmit = (e) => {
    e.preventDefault();
    const val = body.querySelector('#td-inp').value.trim();
    if (!val) return;
    items.unshift({ id: 't_' + Date.now(), text: val, done: false, star: false });
    body.querySelector('#td-inp').value = '';
    save(); render();
  };
  body.querySelectorAll('[data-f]').forEach(b => {
    b.onclick = () => {
      filter = b.dataset.f;
      body.querySelectorAll('[data-f]').forEach(x => x.classList.toggle('primary', x === b));
      render();
    };
  });
  render();
}
