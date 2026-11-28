import { createFile, getAllImages } from '../fs.js?v=20261128g';
import { setWallpaper, showToast } from '../desktop.js?v=20261128g';
import { getWindows, closeWindow } from '../wm.js?v=20261128g';
import { ICONS } from '../icons.js?v=20261128g';

// 1. PAINT
export function renderPaint(body) {
  body.innerHTML = `
    <div class="paint-app">
      <div class="paint-bar">
        <button class="active" data-tool="brush" type="button" style="display:flex;align-items:center;gap:5px;">${ICONS.brush}<span>畫筆</span></button>
        <button data-tool="eraser" type="button" style="display:flex;align-items:center;gap:5px;">${ICONS.eraser}<span>橡皮擦</span></button>
        <label style="font-size:12px;display:flex;align-items:center;gap:5px;">色彩 <input type="color" id="p-color" value="#0067c0" /></label>
        <label style="font-size:12px;display:flex;align-items:center;gap:5px;">粗細 <input type="range" id="p-size" min="2" max="28" value="5" style="width:80px;" /></label>
        <button data-act="clear" type="button" style="display:flex;align-items:center;gap:5px;">${ICONS.trash}<span>清除</span></button>
        <button data-act="save" type="button" style="display:flex;align-items:center;gap:5px;">${ICONS.save}<span>存檔至圖片</span></button>
      </div>
      <div class="paint-canvas-wrap">
        <canvas class="paint-canvas" width="760" height="440"></canvas>
      </div>
    </div>
  `;

  const canvas = body.querySelector('.paint-canvas');
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  let tool = 'brush';
  let drawing = false;
  const colorInp = body.querySelector('#p-color');
  const sizeInp = body.querySelector('#p-size');

  body.querySelectorAll('[data-tool]').forEach(btn => {
    btn.onclick = () => {
      tool = btn.dataset.tool;
      body.querySelectorAll('[data-tool]').forEach(b => b.classList.toggle('active', b === btn));
    };
  });

  function pos(e) {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  canvas.onmousedown = (e) => {
    drawing = true;
    const p = pos(e);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
  };
  canvas.onmousemove = (e) => {
    if (!drawing) return;
    const p = pos(e);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Number(sizeInp.value);
    ctx.strokeStyle = tool === 'eraser' ? '#ffffff' : colorInp.value;
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  };
  window.addEventListener('mouseup', () => { drawing = false; });

  body.querySelector('[data-act="clear"]').onclick = () => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  };
  body.querySelector('[data-act="save"]').onclick = () => {
    const dataUrl = canvas.toDataURL('image/png');
    const name = `畫作_${Date.now().toString().slice(-4)}.png`;
    createFile('Pictures', { name, type: 'image', src: dataUrl });
    showToast('小畫家', `已儲存「${name}」至「圖片」資料夾！`, 'assets/icons/paint.png');
  };
}

// 2. PHOTOS
export function renderPhotos(body, win, opts = {}) {
  const images = getAllImages();
  let curSrc = opts.src || (images[0] ? images[0].src : 'assets/wallpapers/bloom-light.jpg');
  let zoom = 1;
  let rot = 0;

  body.innerHTML = `
    <div class="photos-app">
      <div class="photos-toolbar">
        <div style="display:flex;gap:6px;">
          <button data-act="zin" type="button" style="display:flex;align-items:center;gap:4px;">${ICONS.zoomIn}<span>放大</span></button>
          <button data-act="zout" type="button" style="display:flex;align-items:center;gap:4px;">${ICONS.zoomOut}<span>縮小</span></button>
          <button data-act="rot" type="button" style="display:flex;align-items:center;gap:4px;">${ICONS.rotate}<span>旋轉</span></button>
        </div>
        <button data-act="setwp" type="button" style="display:flex;align-items:center;gap:5px;">${ICONS.image}<span>設為桌面背景</span></button>
      </div>
      <div class="photos-stage"><img id="ph-img" src="${curSrc}" alt="" /></div>
      <div class="photos-strip"></div>
    </div>
  `;

  const imgEl = body.querySelector('#ph-img');
  const strip = body.querySelector('.photos-strip');

  function applyTransform() {
    imgEl.style.transform = `scale(${zoom}) rotate(${rot}deg)`;
  }

  function renderStrip() {
    strip.innerHTML = '';
    getAllImages().forEach(im => {
      const t = document.createElement('img');
      t.src = im.src;
      t.title = im.name;
      t.className = im.src === curSrc ? 'active' : '';
      t.onclick = () => {
        curSrc = im.src;
        imgEl.src = curSrc;
        zoom = 1; rot = 0;
        applyTransform();
        renderStrip();
      };
      strip.appendChild(t);
    });
  }

  body.querySelector('[data-act="zin"]').onclick = () => { zoom = Math.min(2.5, zoom + 0.2); applyTransform(); };
  body.querySelector('[data-act="zout"]').onclick = () => { zoom = Math.max(0.4, zoom - 0.2); applyTransform(); };
  body.querySelector('[data-act="rot"]').onclick = () => { rot += 90; applyTransform(); };
  body.querySelector('[data-act="setwp"]').onclick = () => {
    setWallpaper(curSrc);
    showToast('相片', '已將此圖片設為桌面背景！', 'assets/icons/photos.png');
  };

  renderStrip();
}

// 3. CLOCK
export function renderClock(body, win) {
  let swRunning = false;
  let swMs = 0;
  let lastTick = 0;

  body.innerHTML = `
    <div class="clock-app">
      <div style="font-size:13px;color:var(--text-secondary);">香港標準時間 (UTC+8)</div>
      <div class="clock-big" id="clk-now">--:--:--</div>
      <div style="width:80%;height:1px;background:var(--border-subtle);margin:6px 0;"></div>
      <div style="font-size:13px;color:var(--text-secondary);">碼錶</div>
      <div class="clock-big" id="clk-sw" style="font-size:36px;">00:00.0</div>
      <div style="display:flex;gap:10px;">
        <button class="set-btn primary" id="clk-toggle" type="button">開始</button>
        <button class="set-btn" id="clk-reset" type="button">重設</button>
      </div>
    </div>
  `;

  const nowEl = body.querySelector('#clk-now');
  const swEl = body.querySelector('#clk-sw');
  const toggleBtn = body.querySelector('#clk-toggle');

  const timer = setInterval(() => {
    nowEl.textContent = new Date().toLocaleTimeString('zh-HK', { hour12: false });
    if (swRunning) {
      const now = Date.now();
      swMs += now - lastTick;
      lastTick = now;
      const mins = String(Math.floor(swMs / 60000)).padStart(2, '0');
      const secs = String(Math.floor((swMs % 60000) / 1000)).padStart(2, '0');
      const tenths = Math.floor((swMs % 1000) / 100);
      swEl.textContent = `${mins}:${secs}.${tenths}`;
    }
  }, 100);

  toggleBtn.onclick = () => {
    swRunning = !swRunning;
    lastTick = Date.now();
    toggleBtn.textContent = swRunning ? '暫停' : '開始';
  };
  body.querySelector('#clk-reset').onclick = () => {
    swRunning = false;
    swMs = 0;
    swEl.textContent = '00:00.0';
    toggleBtn.textContent = '開始';
  };

  win.onClose = () => clearInterval(timer);
}

// 4. TASK MANAGER
export function renderTaskManager(body, win) {
  body.innerHTML = `
    <div class="tm-app">
      <div class="tm-graphs">
        <div class="tm-card">
          <div style="display:flex;justify-content:space-between;margin-bottom:8px;"><strong>CPU</strong><span id="tm-cpu-pct">18%</span></div>
          <canvas id="tm-cpu-cv" width="260" height="72" style="width:100%;height:72px;"></canvas>
        </div>
        <div class="tm-card">
          <div style="display:flex;justify-content:space-between;margin-bottom:8px;"><strong>記憶體</strong><span id="tm-ram-pct">42%</span></div>
          <canvas id="tm-ram-cv" width="260" height="72" style="width:100%;height:72px;"></canvas>
        </div>
      </div>
      <div class="tm-card" style="flex:1;">
        <strong style="display:block;margin-bottom:10px;">執行中的應用程式</strong>
        <table class="tm-table">
          <thead><tr><th>名稱</th><th>狀態</th><th>操作</th></tr></thead>
          <tbody id="tm-rows"></tbody>
        </table>
      </div>
    </div>
  `;

  const cpuHist = Array(24).fill(18);
  const ramHist = Array(24).fill(42);

  function drawLine(canvas, hist, color) {
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    hist.forEach((v, i) => {
      const x = (i / (hist.length - 1)) * canvas.width;
      const y = canvas.height - (v / 100) * canvas.height;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
  }

  function tick() {
    const wins = getWindows();
    const cpu = Math.min(95, 10 + wins.length * 6 + Math.floor(Math.random() * 14));
    const ram = Math.min(92, 32 + wins.length * 5 + Math.floor(Math.random() * 6));
    cpuHist.push(cpu); cpuHist.shift();
    ramHist.push(ram); ramHist.shift();

    body.querySelector('#tm-cpu-pct').textContent = `${cpu}%`;
    body.querySelector('#tm-ram-pct').textContent = `${ram}%`;
    drawLine(body.querySelector('#tm-cpu-cv'), cpuHist, '#0078d4');
    drawLine(body.querySelector('#tm-ram-cv'), ramHist, '#8b5cf6');

    const tbody = body.querySelector('#tm-rows');
    tbody.innerHTML = '';
    wins.forEach(w => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td style="display:flex;align-items:center;gap:8px;"><img src="${w.icon}" width="16" height="16" alt="" />${w.title}</td>
        <td>${w.minimized ? '已最小化' : '執行中'}</td>
        <td><button class="set-btn" style="padding:3px 9px;font-size:11.5px;" type="button">結束工作</button></td>
      `;
      tr.querySelector('button').onclick = () => { closeWindow(w.id); tick(); };
      tbody.appendChild(tr);
    });
  }

  tick();
  const iv = setInterval(tick, 1400);
  win.onClose = () => clearInterval(iv);
}
