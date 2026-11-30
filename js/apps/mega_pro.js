import { createFile } from '../fs.js?v=20261130b';
import { showToast } from '../desktop.js?v=20261130b';

// ============================================================
// 1. MICROSOFT POWERPOINT (Slides Editor + Themes + Fullscreen Present)
// ============================================================
export function renderPowerPoint(body) {
  const THEMES = [
    { name: 'Windows 11 Bloom', bg: 'linear-gradient(135deg,#0067c0,#00b4d8)', fg: '#ffffff' },
    { name: '暗夜科技', bg: 'linear-gradient(135deg,#0f172a,#1e293b)', fg: '#f8fafc' },
    { name: '極簡純白', bg: '#ffffff', fg: '#1e293b' },
    { name: '暖陽漸層', bg: 'linear-gradient(135deg,#ea580c,#f59e0b)', fg: '#ffffff' }
  ];
  const slides = [
    { title: 'Windows 11 Web Edition', sub: '在瀏覽器中打造的流暢桌面作業系統\nwindows.wusper.com' },
    { title: '核心特色亮點', sub: '• 真實硬體電量、網路與即時天氣\n• 內建 Chrome 代理＋純淨閱讀模式\n• 真實 Python 3.12 WASM 與 Node 終端機\n• 完整 Office 套件與 Microsoft Store' }
  ];
  let cur = 0;
  let themeIdx = 0;

  body.innerHTML = `
    <div style="display:flex;flex-direction:column;height:100%;background:var(--bg-surface-2);">
      <div style="display:flex;align-items:center;gap:8px;padding:8px 12px;background:var(--bg-surface);border-bottom:1px solid var(--border-subtle);flex-wrap:wrap;">
        <button id="ppt-add" class="set-btn primary" type="button">+ 新增投影片</button>
        <button id="ppt-del" class="set-btn" type="button">刪除目前</button>
        <select id="ppt-th" class="set-btn" style="padding:5px 8px;">
          ${THEMES.map((t, i) => `<option value="${i}">${t.name}</option>`).join('')}
        </select>
        <button id="ppt-play" class="set-btn primary" style="margin-left:auto;" type="button">從頭放映</button>
      </div>
      <div style="flex:1;display:grid;grid-template-columns:168px 1fr;overflow:hidden;">
        <aside id="ppt-thumbs" style="border-right:1px solid var(--border-subtle);padding:10px;overflow-y:auto;display:flex;flex-direction:column;gap:8px;"></aside>
        <main style="padding:20px;display:flex;align-items:center;justify-content:center;overflow:auto;">
          <div id="ppt-stage" style="width:min(660px,100%);aspect-ratio:16/9;border-radius:10px;box-shadow:0 14px 36px rgba(0,0,0,0.2);padding:38px 44px;display:flex;flex-direction:column;justify-content:center;gap:14px;">
            <input id="ppt-t" style="background:transparent;border:none;outline:none;font-size:30px;font-weight:700;color:inherit;width:100%;" />
            <textarea id="ppt-s" style="background:transparent;border:none;outline:none;font-size:16px;line-height:1.65;color:inherit;opacity:0.9;resize:none;flex:1;width:100%;"></textarea>
          </div>
        </main>
      </div>
    </div>
  `;

  const thumbs = body.querySelector('#ppt-thumbs');
  const stage = body.querySelector('#ppt-stage');
  const tInp = body.querySelector('#ppt-t');
  const sInp = body.querySelector('#ppt-s');

  function render() {
    const th = THEMES[themeIdx];
    stage.style.background = th.bg;
    stage.style.color = th.fg;
    tInp.value = slides[cur].title;
    sInp.value = slides[cur].sub;

    thumbs.innerHTML = '';
    slides.forEach((sl, i) => {
      const card = document.createElement('div');
      card.style.cssText = `padding:8px;border-radius:6px;cursor:pointer;background:${th.bg};color:${th.fg};border:2px solid ${i === cur ? 'var(--accent)' : 'transparent'};aspect-ratio:16/9;display:flex;flex-direction:column;justify-content:center;overflow:hidden;`;
      card.innerHTML = `<div style="font-size:10px;opacity:0.7;">#${i + 1}</div><div style="font-size:11px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${sl.title || '(無標題)'}</div>`;
      card.onclick = () => { cur = i; render(); };
      thumbs.appendChild(card);
    });
  }

  tInp.oninput = () => { slides[cur].title = tInp.value; render(); };
  sInp.oninput = () => { slides[cur].sub = sInp.value; };
  body.querySelector('#ppt-th').onchange = (e) => { themeIdx = Number(e.target.value); render(); };
  body.querySelector('#ppt-add').onclick = () => { slides.push({ title: `第 ${slides.length + 1} 頁標題`, sub: '點擊這裡編輯簡報重點內容...' }); cur = slides.length - 1; render(); };
  body.querySelector('#ppt-del').onclick = () => { if (slides.length > 1) { slides.splice(cur, 1); cur = Math.max(0, cur - 1); render(); } };

  body.querySelector('#ppt-play').onclick = () => {
    let idx = 0;
    const th = THEMES[themeIdx];
    const ov = document.createElement('div');
    ov.style.cssText = `position:fixed;inset:0;z-index:99990;background:${th.bg};color:${th.fg};display:flex;flex-direction:column;justify-content:center;padding:8vh 10vw;cursor:pointer;`;
    const drawSlide = () => {
      ov.innerHTML = `
        <div style="font-size:clamp(32px,5vw,60px);font-weight:700;margin-bottom:24px;">${slides[idx].title}</div>
        <div style="font-size:clamp(18px,2.2vw,28px);line-height:1.7;white-space:pre-wrap;opacity:0.92;">${slides[idx].sub}</div>
        <div style="position:fixed;right:28px;bottom:22px;font-size:13px;opacity:0.7;">${idx + 1} / ${slides.length} · 點擊下一頁 · ESC 結束放映</div>
      `;
    };
    const onKey = (e) => {
      if (e.key === 'Escape') { close(); }
      else if (e.key === 'ArrowRight' || e.key === ' ') { if (idx < slides.length - 1) { idx++; drawSlide(); } else close(); }
      else if (e.key === 'ArrowLeft' && idx > 0) { idx--; drawSlide(); }
    };
    const close = () => { window.removeEventListener('keydown', onKey); ov.remove(); };
    ov.onclick = () => { if (idx < slides.length - 1) { idx++; drawSlide(); } else close(); };
    window.addEventListener('keydown', onKey);
    drawSlide();
    document.body.appendChild(ov);
  };

  render();
}

// ============================================================
// 2. MARKDOWN STUDIO (Live Split Preview + Save VFS)
// ============================================================
export function renderMarkdownStudio(body) {
  const sample = `# Windows 11 Markdown Studio\n\n支援**粗體**、*斜體*、\`行內程式碼\`與清單即時預覽：\n\n## 功能清單\n- 左右即時渲染\n- 一鍵存檔至本機文件\n- 支援匯出 HTML 檔案\n\n> 提示：在左側輸入任何 Markdown 語法，右側會即時更新！`;

  body.innerHTML = `
    <div style="display:flex;flex-direction:column;height:100%;background:var(--bg-surface);">
      <div style="display:flex;align-items:center;gap:8px;padding:8px 12px;background:var(--bg-surface-2);border-bottom:1px solid var(--border-subtle);">
        <strong style="font-size:13px;">Markdown 即時編輯器</strong>
        <button id="md-save" class="set-btn primary" style="margin-left:auto;" type="button">存檔至文件</button>
        <button id="md-exp" class="set-btn" type="button">匯出 HTML</button>
      </div>
      <div style="flex:1;display:grid;grid-template-columns:1fr 1fr;overflow:hidden;">
        <textarea id="md-src" style="border:none;border-right:1px solid var(--border-subtle);padding:16px;font-family:var(--font-mono);font-size:13px;line-height:1.65;resize:none;outline:none;background:var(--bg-surface);">${sample}</textarea>
        <div id="md-pv" style="padding:18px 22px;overflow-y:auto;line-height:1.7;font-size:14px;"></div>
      </div>
    </div>
  `;

  const src = body.querySelector('#md-src');
  const pv = body.querySelector('#md-pv');

  function mdToHtml(md) {
    return md
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/^### (.*)$/gm, '<h3 style="margin:12px 0 6px;">$1</h3>')
      .replace(/^## (.*)$/gm, '<h2 style="margin:14px 0 8px;">$1</h2>')
      .replace(/^# (.*)$/gm, '<h1 style="margin:0 0 12px;font-size:24px;">$1</h1>')
      .replace(/^> (.*)$/gm, '<blockquote style="border-left:3px solid var(--accent);padding-left:12px;margin:10px 0;color:var(--text-secondary);">$1</blockquote>')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/`([^`]+)`/g, '<code style="background:var(--bg-surface-3);padding:2px 5px;border-radius:4px;font-family:var(--font-mono);font-size:12.5px;">$1</code>')
      .replace(/^- (.*)$/gm, '<div style="margin:4px 0;">• $1</div>')
      .replace(/\n\n/g, '<br/><br/>');
  }

  const update = () => { pv.innerHTML = mdToHtml(src.value); };
  src.oninput = update;
  body.querySelector('#md-save').onclick = () => {
    const name = `筆記_${Date.now().toString().slice(-4)}.md`;
    createFile('Documents', { name, type: 'text', content: src.value });
    showToast('Markdown Studio', `已儲存「${name}」至文件。`, 'assets/icons/notepad.png');
  };
  body.querySelector('#md-exp').onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([`<!doctype html><meta charset="utf-8"><body style="font-family:Segoe UI,sans-serif;max-width:760px;margin:32px auto;line-height:1.7;">${pv.innerHTML}</body>`], { type: 'text/html' }));
    a.download = 'markdown-export.html';
    a.click();
  };
  update();
}

// ============================================================
// 3. UNIT & CURRENCY CONVERTER + SPEEDTEST
// ============================================================
export function renderConverter(body) {
  const CATS = {
    length: { label: '長度', units: { m: ['公尺 (m)', 1], km: ['公里 (km)', 1000], cm: ['公分 (cm)', 0.01], inch: ['英吋 (in)', 0.0254], ft: ['英尺 (ft)', 0.3048], mi: ['英里 (mi)', 1609.34] } },
    data: { label: '資料容量', units: { B: ['Bytes', 1], KB: ['KB', 1024], MB: ['MB', 1048576], GB: ['GB', 1073741824], TB: ['TB', 1099511627776] } },
    weight: { label: '重量', units: { kg: ['公斤 (kg)', 1], g: ['公克 (g)', 0.001], lb: ['磅 (lb)', 0.453592], oz: ['盎司 (oz)', 0.0283495] } },
    currency: { label: '參考匯率', units: { HKD: ['港幣 (HKD)', 1], TWD: ['新台幣 (TWD)', 0.24], USD: ['美元 (USD)', 7.78], CNY: ['人民幣 (CNY)', 1.07], JPY: ['日圓 (JPY)', 0.051], EUR: ['歐元 (EUR)', 8.22] } }
  };
  let cat = 'currency';

  body.innerHTML = `
    <div style="padding:20px 24px;height:100%;background:var(--bg-surface-2);display:flex;flex-direction:column;gap:14px;">
      <div style="display:flex;gap:6px;flex-wrap:wrap;" id="cv-tabs"></div>
      <div class="set-card" style="flex-direction:column;align-items:stretch;gap:12px;margin:0;">
        <div style="display:flex;gap:10px;">
          <input id="cv-val" type="number" value="100" class="oobe-input" style="margin:0;flex:1;" />
          <select id="cv-from" class="set-btn" style="min-width:130px;"></select>
        </div>
        <div style="text-align:center;color:var(--text-secondary);font-size:12px;">換算結果</div>
        <div style="display:flex;gap:10px;align-items:center;">
          <div id="cv-out" style="flex:1;font-size:26px;font-weight:700;color:var(--accent);padding:6px 10px;background:var(--bg-surface-2);border-radius:6px;">--</div>
          <select id="cv-to" class="set-btn" style="min-width:130px;"></select>
        </div>
      </div>
      <div class="set-card" style="margin:0;">
        <div><strong>即時網路延遲測試 (Ping)</strong><small id="sp-res">點擊右側測試對 Cloudflare Edge 與主站的延遲</small></div>
        <button id="sp-run" class="set-btn primary" type="button">開始測速</button>
      </div>
    </div>
  `;

  const tabsEl = body.querySelector('#cv-tabs');
  const valInp = body.querySelector('#cv-val');
  const fromSel = body.querySelector('#cv-from');
  const toSel = body.querySelector('#cv-to');
  const outEl = body.querySelector('#cv-out');

  function calc() {
    const u = CATS[cat].units;
    const v = parseFloat(valInp.value) || 0;
    const res = (v * u[fromSel.value][1]) / u[toSel.value][1];
    outEl.textContent = Number(res.toPrecision(8)).toString();
  }

  function renderCat() {
    tabsEl.innerHTML = '';
    Object.entries(CATS).forEach(([k, obj]) => {
      const b = document.createElement('button');
      b.className = `set-btn ${k === cat ? 'primary' : ''}`;
      b.type = 'button';
      b.textContent = obj.label;
      b.onclick = () => { cat = k; renderCat(); };
      tabsEl.appendChild(b);
    });
    const keys = Object.keys(CATS[cat].units);
    fromSel.innerHTML = keys.map(k => `<option value="${k}">${CATS[cat].units[k][0]}</option>`).join('');
    toSel.innerHTML = keys.map(k => `<option value="${k}">${CATS[cat].units[k][0]}</option>`).join('');
    toSel.value = keys[1] || keys[0];
    calc();
  }

  valInp.oninput = calc; fromSel.onchange = calc; toSel.onchange = calc;
  body.querySelector('#sp-run').onclick = async (e) => {
    e.target.disabled = true;
    const spEl = body.querySelector('#sp-res');
    spEl.textContent = '正在測量 3 次延遲...';
    const times = [];
    for (let i = 0; i < 3; i++) {
      const t0 = performance.now();
      try { await fetch('/api/net', { cache: 'no-store' }); times.push(Math.round(performance.now() - t0)); } catch {}
    }
    if (times.length) {
      const avg = Math.round(times.reduce((a, b) => a + b, 0) / times.length);
      const jitter = Math.max(...times) - Math.min(...times);
      spEl.innerHTML = `平均延遲：<strong>${avg} ms</strong> · 抖動 (Jitter)：<strong>${jitter} ms</strong>`;
    } else spEl.textContent = '測速失敗';
    e.target.disabled = false;
  };
  renderCat();
}

// ============================================================
// 4. STORE GAMES: FLAPPY BIRD & SUDOKU
// ============================================================
export function renderFlappy(body, win) {
  body.innerHTML = `
    <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;background:#0f172a;color:#fff;gap:10px;padding:12px;">
      <div style="display:flex;justify-content:space-between;width:320px;font-size:13px;">
        <span id="fl-sc">分數：0</span>
        <span id="fl-best">最高：${localStorage.getItem('win11_flappy_best') || 0}</span>
      </div>
      <canvas id="fl-cv" width="320" height="400" style="background:linear-gradient(180deg,#38bdf8,#bae6fd);border-radius:10px;cursor:pointer;touch-action:manipulation;"></canvas>
      <div style="font-size:11.5px;color:#9ca3af;">點擊畫面或按空白鍵跳躍</div>
    </div>
  `;
  const cv = body.querySelector('#fl-cv'), ctx = cv.getContext('2d');
  let y = 180, vy = 0, pipes = [], score = 0, over = false, frame = 0, anim = null;
  let best = Number(localStorage.getItem('win11_flappy_best') || 0);

  function reset() { y = 180; vy = 0; pipes = []; score = 0; over = false; frame = 0; body.querySelector('#fl-sc').textContent = '分數：0'; }
  function jump() { if (over) reset(); else vy = -5.6; }
  cv.onpointerdown = jump;
  const onKey = (e) => { if (e.code === 'Space') { e.preventDefault(); jump(); } };
  window.addEventListener('keydown', onKey);

  function loop() {
    ctx.clearRect(0, 0, cv.width, cv.height);
    if (!over) {
      vy += 0.28; y += vy; frame++;
      if (frame % 95 === 0) pipes.push({ x: cv.width, gapY: 85 + Math.random() * 190, scored: false });
      pipes.forEach(p => {
        p.x -= 2.2;
        if (!p.scored && p.x + 42 < 70) {
          p.scored = true; score++;
          body.querySelector('#fl-sc').textContent = `分數：${score}`;
          if (score > best) { best = score; localStorage.setItem('win11_flappy_best', String(best)); body.querySelector('#fl-best').textContent = `最高：${best}`; }
        }
        if (70 + 12 > p.x && 70 - 12 < p.x + 42 && (y - 12 < p.gapY - 56 || y + 12 > p.gapY + 56)) over = true;
      });
      pipes = pipes.filter(p => p.x > -50);
      if (y < 0 || y > cv.height) over = true;
    }
    ctx.fillStyle = '#16a34a';
    pipes.forEach(p => {
      ctx.fillRect(p.x, 0, 42, p.gapY - 56);
      ctx.fillRect(p.x, p.gapY + 56, 42, cv.height - (p.gapY + 56));
    });
    ctx.beginPath(); ctx.arc(70, y, 12, 0, Math.PI * 2); ctx.fillStyle = '#facc15'; ctx.fill(); ctx.strokeStyle = '#ca8a04'; ctx.stroke();
    if (over) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 20px Segoe UI'; ctx.textAlign = 'center';
      ctx.fillText('點擊重新開始', cv.width / 2, cv.height / 2);
    }
    anim = requestAnimationFrame(loop);
  }
  loop();
  win.onClose = () => { cancelAnimationFrame(anim); window.removeEventListener('keydown', onKey); };
}

export function renderSudoku(body) {
  const PUZZLE = '530070000600195000098000060800060003400803001700020006060000280000419005000080079';
  const SOL    = '534678912672195348198342567859761423426853791713924856961537284287419635345286179';
  let cur = PUZZLE.split('');

  body.innerHTML = `
    <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;background:var(--bg-surface-2);gap:12px;padding:12px;">
      <div style="display:flex;align-items:center;gap:14px;">
        <strong id="su-st">數獨 9×9</strong>
        <button id="su-chk" class="set-btn primary" type="button">檢查答案</button>
        <button id="su-rst" class="set-btn" type="button">重設</button>
      </div>
      <div id="su-grid" style="display:grid;grid-template-columns:repeat(9,34px);gap:1px;background:#64748b;padding:2px;border-radius:6px;"></div>
    </div>
  `;
  const grid = body.querySelector('#su-grid'), st = body.querySelector('#su-st');
  function draw() {
    grid.innerHTML = '';
    for (let i = 0; i < 81; i++) {
      const fixed = PUZZLE[i] !== '0';
      const r = Math.floor(i / 9), c = i % 9;
      const inp = document.createElement('input');
      inp.maxLength = 1;
      inp.value = cur[i] === '0' ? '' : cur[i];
      inp.readOnly = fixed;
      const br = (c === 2 || c === 5) ? '2px solid #1e293b' : 'none';
      const bb = (r === 2 || r === 5) ? '2px solid #1e293b' : 'none';
      inp.style.cssText = `width:34px;height:34px;text-align:center;font-size:15px;font-weight:${fixed ? '700' : '500'};border:none;border-right:${br};border-bottom:${bb};background:${fixed ? 'var(--bg-surface-3)' : 'var(--bg-surface)'};color:${fixed ? 'var(--text-primary)' : 'var(--accent)'};outline:none;`;
      inp.oninput = () => { cur[i] = /^[1-9]$/.test(inp.value) ? inp.value : '0'; inp.value = cur[i] === '0' ? '' : cur[i]; };
      grid.appendChild(inp);
    }
  }
  body.querySelector('#su-chk').onclick = () => {
    let wrong = 0;
    const inputs = grid.querySelectorAll('input');
    for (let i = 0; i < 81; i++) {
      if (PUZZLE[i] === '0' && cur[i] !== '0' && cur[i] !== SOL[i]) { inputs[i].style.color = '#dc2626'; wrong++; }
      else if (PUZZLE[i] === '0') inputs[i].style.color = 'var(--accent)';
    }
    if (cur.join('') === SOL) { st.textContent = '恭喜全部答對！'; showToast('數獨大師', '你成功解開了這道數獨！', 'assets/icons/xbox.png'); }
    else st.textContent = wrong ? `發現 ${wrong} 個錯誤格（已標紅）` : '目前填入皆正確，請繼續！';
  };
  body.querySelector('#su-rst').onclick = () => { cur = PUZZLE.split(''); st.textContent = '數獨 9×9'; draw(); };
  draw();
}
