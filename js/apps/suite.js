import { createFile } from '../fs.js?v=20261130c';
import { showToast } from '../desktop.js?v=20261130c';
import { getSysInfo } from '../sysinfo.js?v=20261130c';
import { ICONS } from '../icons.js?v=20261130c';

// ============================================================
// 1. REAL CAMERA APP (getUserMedia + Live Filters + Save to Pictures)
// ============================================================
export function renderCamera(body, win) {
  let stream = null;
  let filter = 'none';

  body.innerHTML = `
    <div style="display:flex;flex-direction:column;height:100%;background:#0e0e10;color:#fff;position:relative;">
      <div style="flex:1;position:relative;display:flex;align-items:center;justify-content:center;overflow:hidden;">
        <video id="cam-video" autoplay playsinline style="width:100%;height:100%;object-fit:cover;"></video>
        <div id="cam-flash" style="position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none;transition:opacity 0.25s;"></div>
        <div id="cam-msg" style="position:absolute;text-align:center;padding:24px;color:#ccc;font-size:13.5px;">正在請求相機權限...</div>
      </div>
      <div style="height:76px;background:rgba(20,20,24,0.92);display:flex;align-items:center;justify-content:space-between;padding:0 24px;border-top:1px solid rgba(255,255,255,0.1);">
        <select id="cam-filter" style="background:#26262b;color:#fff;border:1px solid rgba(255,255,255,0.15);border-radius:6px;padding:6px 10px;font-size:12px;">
          <option value="none">原圖濾鏡</option>
          <option value="grayscale(100%)">經典黑白</option>
          <option value="sepia(80%)">復古底片</option>
          <option value="contrast(125%) saturate(135%)">鮮明色彩</option>
          <option value="hue-rotate(180deg)">冷色反轉</option>
        </select>
        <button id="cam-snap" type="button" title="拍照" style="width:52px;height:52px;border-radius:50%;border:3px solid #fff;background:rgba(255,255,255,0.22);cursor:pointer;display:flex;align-items:center;justify-content:center;">
          <div style="width:38px;height:38px;border-radius:50%;background:#fff;"></div>
        </button>
        <span id="cam-count" style="font-size:12px;color:#9ca3af;min-width:90px;text-align:right;">已存於「圖片」</span>
      </div>
    </div>
  `;

  const video = body.querySelector('#cam-video');
  const msg = body.querySelector('#cam-msg');
  const flash = body.querySelector('#cam-flash');
  let taken = 0;

  if (navigator.mediaDevices?.getUserMedia) {
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false })
      .then(s => {
        stream = s;
        video.srcObject = s;
        msg.style.display = 'none';
      })
      .catch(err => {
        msg.innerHTML = `無法存取相機（${err.message || '權限被拒或無鏡頭'}）。<br/><small style="opacity:0.7;">請確認瀏覽器已允許 windows.wusper.com 使用相機。</small>`;
      });
  } else {
    msg.textContent = '此瀏覽器不支援相機 API。';
  }

  body.querySelector('#cam-filter').onchange = (e) => {
    filter = e.target.value;
    video.style.filter = filter;
  };

  body.querySelector('#cam-snap').onclick = () => {
    if (!stream) return;
    flash.style.opacity = '0.9';
    setTimeout(() => { flash.style.opacity = '0'; }, 120);
    const cv = document.createElement('canvas');
    cv.width = video.videoWidth || 640;
    cv.height = video.videoHeight || 480;
    const ctx = cv.getContext('2d');
    ctx.filter = filter;
    ctx.drawImage(video, 0, 0, cv.width, cv.height);
    const name = `WIN_CAM_${Date.now().toString().slice(-4)}.png`;
    createFile('Pictures', { name, type: 'image', src: cv.toDataURL('image/png') });
    taken++;
    body.querySelector('#cam-count').textContent = `已拍攝 ${taken} 張`;
    showToast('相機', `照片已儲存至「圖片\\${name}」`, 'assets/icons/camera.png');
  };

  win.onClose = () => {
    if (stream) stream.getTracks().forEach(t => t.stop());
  };
}

// ============================================================
// 2. FULL WINDOWS 11 WEATHER APP (Real Open-Meteo 7-Day + 24h Chart + City Switch)
// ============================================================
const CITIES = [
  { name: '目前位置', lat: null, lon: null },
  { name: '香港', lat: 22.3193, lon: 114.1694 },
  { name: '台北', lat: 25.0330, lon: 121.5654 },
  { name: '東京', lat: 35.6762, lon: 139.6503 },
  { name: '新加坡', lat: 1.3521, lon: 103.8198 },
  { name: '倫敦', lat: 51.5072, lon: -0.1276 },
  { name: '紐約', lat: 40.7128, lon: -74.0060 }
];

function wmoDesc(code) {
  if (code === 0) return '晴朗';
  if ([1, 2].includes(code)) return '晴時多雲';
  if (code === 3) return '多雲';
  if ([45, 48].includes(code)) return '有霧';
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return '有雨';
  if ([71, 73, 75, 85, 86].includes(code)) return '降雪';
  if ([95, 96, 99].includes(code)) return '雷陣雨';
  return '多雲';
}

export function renderWeather(body) {
  body.innerHTML = `
    <div style="display:flex;flex-direction:column;height:100%;background:linear-gradient(155deg,#0f294a 0%,#1b4b7a 55%,#0e223d 100%);color:#fff;overflow-y:auto;padding:22px 26px;gap:18px;">
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;">
        <div style="display:flex;align-items:center;gap:10px;">
          <img src="assets/icons/weather.png" width="30" height="30" alt="" />
          <strong style="font-size:18px;" id="wx-city-title">正在載入即時天氣...</strong>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;" id="wx-city-bar"></div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px;">
        <div style="background:rgba(255,255,255,0.1);backdrop-filter:blur(12px);border-radius:12px;padding:18px;border:1px solid rgba(255,255,255,0.14);">
          <div id="wx-now-temp" style="font-size:52px;font-weight:600;line-height:1;">--°</div>
          <div id="wx-now-desc" style="font-size:16px;margin-top:6px;">--</div>
          <div id="wx-now-meta" style="font-size:12.5px;color:rgba(255,255,255,0.78);margin-top:10px;line-height:1.7;"></div>
        </div>
        <div style="background:rgba(255,255,255,0.1);backdrop-filter:blur(12px);border-radius:12px;padding:16px;border:1px solid rgba(255,255,255,0.14);grid-column:span 2;">
          <div style="font-size:13px;font-weight:600;margin-bottom:8px;">未來 24 小時氣溫趨勢 (°C)</div>
          <canvas id="wx-chart" width="480" height="115" style="width:100%;height:115px;"></canvas>
        </div>
      </div>
      <div>
        <div style="font-size:13.5px;font-weight:600;margin-bottom:10px;">未來 7 天預報</div>
        <div id="wx-7d" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(108px,1fr));gap:8px;"></div>
      </div>
    </div>
  `;

  const cityBar = body.querySelector('#wx-city-bar');
  const titleEl = body.querySelector('#wx-city-title');
  const tempEl = body.querySelector('#wx-now-temp');
  const descEl = body.querySelector('#wx-now-desc');
  const metaEl = body.querySelector('#wx-now-meta');
  const daysEl = body.querySelector('#wx-7d');
  const chart = body.querySelector('#wx-chart');

  CITIES.forEach((c, idx) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = c.name;
    b.style.cssText = 'padding:5px 11px;border-radius:14px;border:1px solid rgba(255,255,255,0.22);background:rgba(255,255,255,0.12);color:#fff;cursor:pointer;font-size:12px;';
    b.onclick = () => loadCity(c);
    cityBar.appendChild(b);
    if (idx === 0) setTimeout(() => loadCity(c), 10);
  });

  async function loadCity(c) {
    const sys = getSysInfo();
    const lat = c.lat ?? sys.network.latitude ?? 22.3193;
    const lon = c.lon ?? sys.network.longitude ?? 114.1694;
    const label = c.lat === null ? (sys.weather.loc || '目前位置') : c.name;
    titleEl.textContent = label;
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code&hourly=temperature_2m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto`;
      const d = await (await fetch(url)).json();
      tempEl.textContent = `${Math.round(d.current.temperature_2m)}°C`;
      descEl.textContent = wmoDesc(d.current.weather_code);
      metaEl.innerHTML = `體感溫度：${Math.round(d.current.apparent_temperature)}°C<br/>相對濕度：${d.current.relative_humidity_2m}% · 風速：${d.current.wind_speed_10m} km/h`;

      // Draw 24h temperature curve
      const temps = (d.hourly?.temperature_2m || []).slice(0, 24);
      const ctx = chart.getContext('2d');
      ctx.clearRect(0, 0, chart.width, chart.height);
      if (temps.length) {
        const minT = Math.min(...temps) - 2, maxT = Math.max(...temps) + 2;
        ctx.strokeStyle = '#60cdff';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        temps.forEach((v, i) => {
          const x = 16 + (i / (temps.length - 1)) * (chart.width - 32);
          const y = chart.height - 22 - ((v - minT) / Math.max(1, maxT - minT)) * (chart.height - 42);
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.font = '11px Segoe UI, sans-serif';
        [0, 6, 12, 18, 23].forEach(i => {
          const x = 10 + (i / (temps.length - 1)) * (chart.width - 36);
          ctx.fillText(`${Math.round(temps[i])}°`, x, 16);
          ctx.fillText(`+${i}h`, x, chart.height - 5);
        });
      }

      // Render 7-day forecast
      const dDates = d.daily?.time || [];
      daysEl.innerHTML = dDates.map((dt, i) => `
        <div style="background:rgba(255,255,255,0.1);border-radius:10px;padding:10px;text-align:center;border:1px solid rgba(255,255,255,0.12);">
          <div style="font-size:11.5px;opacity:0.8;">${dt.slice(5)}</div>
          <div style="font-size:13px;font-weight:600;margin:6px 0;">${wmoDesc(d.daily.weather_code[i])}</div>
          <div style="font-size:12.5px;"><strong>${Math.round(d.daily.temperature_2m_max[i])}°</strong> <span style="opacity:0.7;">/ ${Math.round(d.daily.temperature_2m_min[i])}°</span></div>
        </div>
      `).join('');
    } catch {
      descEl.textContent = '無法載入天氣資料';
    }
  }
}

// ============================================================
// 3. VOICE RECORDER (Real Microphone MediaRecorder + Playback)
// ============================================================
export function renderVoiceRecorder(body, win) {
  let mediaRec = null;
  let chunks = [];
  let stream = null;
  let sec = 0;
  let timer = null;
  const recordings = [];

  body.innerHTML = `
    <div style="display:flex;flex-direction:column;height:100%;background:var(--bg-surface-2);padding:20px;gap:16px;">
      <div style="display:flex;flex-direction:column;align-items:center;gap:12px;padding:18px;background:var(--bg-surface);border-radius:10px;border:1px solid var(--border-subtle);">
        <div id="vr-time" style="font-size:40px;font-weight:600;font-variant-numeric:tabular-nums;">00:00</div>
        <button id="vr-btn" class="set-btn primary" style="padding:10px 24px;border-radius:20px;font-size:14px;" type="button">開始錄音</button>
        <div id="vr-status" style="font-size:12px;color:var(--text-secondary);">點擊開始錄製你的裝置麥克風聲音</div>
      </div>
      <div style="flex:1;overflow-y:auto;display:flex;flex-direction:column;gap:8px;" id="vr-list">
        <div style="text-align:center;color:var(--text-muted);padding:24px;font-size:12.5px;">尚無錄音紀錄</div>
      </div>
    </div>
  `;

  const timeEl = body.querySelector('#vr-time');
  const btn = body.querySelector('#vr-btn');
  const statusEl = body.querySelector('#vr-status');
  const listEl = body.querySelector('#vr-list');

  function renderList() {
    if (!recordings.length) return;
    listEl.innerHTML = '';
    recordings.forEach((rec, i) => {
      const row = document.createElement('div');
      row.className = 'set-card';
      row.style.margin = '0';
      row.innerHTML = `<div><strong>錄音 #${recordings.length - i}</strong><small>${rec.dur} · ${rec.at}</small></div><audio controls src="${rec.url}" style="height:32px;max-width:220px;"></audio>`;
      listEl.appendChild(row);
    });
  }

  btn.onclick = async () => {
    if (mediaRec && mediaRec.state === 'recording') {
      mediaRec.stop();
      clearInterval(timer);
      btn.textContent = '開始錄音';
      statusEl.textContent = '錄音已完成，可在下方直接播放';
      return;
    }
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      chunks = [];
      mediaRec = new MediaRecorder(stream);
      mediaRec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      mediaRec.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        const m = String(Math.floor(sec / 60)).padStart(2, '0');
        const s = String(sec % 60).padStart(2, '0');
        recordings.unshift({ url: URL.createObjectURL(blob), dur: `${m}:${s}`, at: new Date().toLocaleTimeString('zh-HK', { hour: '2-digit', minute: '2-digit' }) });
        stream.getTracks().forEach(t => t.stop());
        renderList();
      };
      sec = 0;
      timeEl.textContent = '00:00';
      mediaRec.start();
      btn.textContent = '停止錄音';
      statusEl.textContent = '正在錄音中...';
      timer = setInterval(() => {
        sec++;
        timeEl.textContent = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
      }, 1000);
    } catch (err) {
      statusEl.textContent = `無法存取麥克風：${err.message || '權限被拒'}`;
    }
  };

  win.onClose = () => {
    clearInterval(timer);
    if (stream) stream.getTracks().forEach(t => t.stop());
  };
}

// ============================================================
// 4. NATIVE STORE GAMES: SNAKE & TIC-TAC-TOE AI
// ============================================================
export function renderSnake(body, win) {
  const SIZE = 16, CELL = 20;
  let snake = [{ x: 8, y: 8 }, { x: 7, y: 8 }, { x: 6, y: 8 }];
  let dir = { x: 1, y: 0 }, nextDir = { x: 1, y: 0 };
  let food = { x: 12, y: 8 }, score = 0, alive = true;
  let best = Number(localStorage.getItem('win11_snake_best') || 0);

  body.innerHTML = `
    <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;gap:10px;background:#111827;color:#fff;padding:12px;">
      <div style="display:flex;justify-content:space-between;width:320px;font-size:13px;">
        <span id="snk-score">分數：0</span>
        <span id="snk-best">最高分：${best}</span>
        <button id="snk-reset" class="set-btn primary" style="padding:3px 10px;font-size:12px;" type="button">重來</button>
      </div>
      <canvas id="snk-cv" width="${SIZE * CELL}" height="${SIZE * CELL}" style="background:#0b1020;border:2px solid #374151;border-radius:8px;"></canvas>
      <div style="display:flex;gap:8px;">
        <button class="set-btn" data-d="L" type="button">←</button>
        <button class="set-btn" data-d="U" type="button">↑</button>
        <button class="set-btn" data-d="D" type="button">↓</button>
        <button class="set-btn" data-d="R" type="button">→</button>
      </div>
    </div>
  `;

  const cv = body.querySelector('#snk-cv');
  const ctx = cv.getContext('2d');
  const scEl = body.querySelector('#snk-score');
  const bestEl = body.querySelector('#snk-best');

  function placeFood() {
    food = { x: Math.floor(Math.random() * SIZE), y: Math.floor(Math.random() * SIZE) };
  }

  function reset() {
    snake = [{ x: 8, y: 8 }, { x: 7, y: 8 }, { x: 6, y: 8 }];
    dir = { x: 1, y: 0 }; nextDir = { x: 1, y: 0 }; score = 0; alive = true;
    scEl.textContent = '分數：0';
    placeFood();
  }

  function setDir(k) {
    if (k === 'L' && dir.x !== 1) nextDir = { x: -1, y: 0 };
    if (k === 'R' && dir.x !== -1) nextDir = { x: 1, y: 0 };
    if (k === 'U' && dir.y !== 1) nextDir = { x: 0, y: -1 };
    if (k === 'D' && dir.y !== -1) nextDir = { x: 0, y: 1 };
  }

  const onKey = (e) => {
    const m = { ArrowLeft: 'L', ArrowRight: 'R', ArrowUp: 'U', ArrowDown: 'D' };
    if (m[e.key]) { e.preventDefault(); setDir(m[e.key]); }
  };
  window.addEventListener('keydown', onKey);
  body.querySelectorAll('[data-d]').forEach(b => { b.onclick = () => setDir(b.dataset.d); });
  body.querySelector('#snk-reset').onclick = reset;

  const iv = setInterval(() => {
    if (!alive) return;
    dir = nextDir;
    const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
    if (head.x < 0 || head.x >= SIZE || head.y < 0 || head.y >= SIZE || snake.some(s => s.x === head.x && s.y === head.y)) {
      alive = false;
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 20px Segoe UI';
      ctx.textAlign = 'center';
      ctx.fillText('遊戲結束！', cv.width / 2, cv.height / 2);
      return;
    }
    snake.unshift(head);
    if (head.x === food.x && head.y === food.y) {
      score += 10;
      scEl.textContent = `分數：${score}`;
      if (score > best) { best = score; localStorage.setItem('win11_snake_best', String(best)); bestEl.textContent = `最高分：${best}`; }
      placeFood();
    } else {
      snake.pop();
    }
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(food.x * CELL + 2, food.y * CELL + 2, CELL - 4, CELL - 4);
    snake.forEach((s, i) => {
      ctx.fillStyle = i === 0 ? '#60cdff' : '#0078d4';
      ctx.fillRect(s.x * CELL + 1, s.y * CELL + 1, CELL - 2, CELL - 2);
    });
  }, 135);

  win.onClose = () => { clearInterval(iv); window.removeEventListener('keydown', onKey); };
}

export function renderTicTacToe(body) {
  let cells = Array(9).fill('');
  let over = false;

  body.innerHTML = `
    <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;gap:16px;background:var(--bg-surface-2);padding:16px;">
      <div id="ttt-msg" style="font-size:16px;font-weight:600;">你的回合 (X)</div>
      <div id="ttt-grid" style="display:grid;grid-template-columns:repeat(3,86px);grid-template-rows:repeat(3,86px);gap:8px;"></div>
      <button id="ttt-reset" class="set-btn primary" type="button">重新開始</button>
    </div>
  `;

  const gridEl = body.querySelector('#ttt-grid');
  const msgEl = body.querySelector('#ttt-msg');
  const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];

  function winner(b) {
    for (const [a, c, d] of LINES) if (b[a] && b[a] === b[c] && b[a] === b[d]) return b[a];
    return b.every(Boolean) ? 'DRAW' : null;
  }

  function aiMove() {
    // Try win -> block -> center -> corner -> any
    for (const mark of ['O', 'X']) {
      for (let i = 0; i < 9; i++) {
        if (!cells[i]) {
          cells[i] = mark;
          if (winner(cells) === mark) { cells[i] = 'O'; return; }
          cells[i] = '';
        }
      }
    }
    const order = [4, 0, 2, 6, 8, 1, 3, 5, 7];
    const pick = order.find(i => !cells[i]);
    if (pick !== undefined) cells[pick] = 'O';
  }

  function draw() {
    gridEl.innerHTML = '';
    cells.forEach((v, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.style.cssText = `border-radius:10px;border:1px solid var(--border-strong);background:var(--bg-surface);font-size:34px;font-weight:700;cursor:pointer;color:${v === 'X' ? 'var(--accent)' : '#e11d48'};`;
      btn.textContent = v;
      btn.onclick = () => {
        if (over || cells[i]) return;
        cells[i] = 'X';
        let w = winner(cells);
        if (!w) { aiMove(); w = winner(cells); }
        if (w) {
          over = true;
          msgEl.textContent = w === 'DRAW' ? '平手！' : w === 'X' ? '你贏了！' : 'AI 獲勝！';
        }
        draw();
      };
      gridEl.appendChild(btn);
    });
  }

  body.querySelector('#ttt-reset').onclick = () => { cells = Array(9).fill(''); over = false; msgEl.textContent = '你的回合 (X)'; draw(); };
  draw();
}

// ============================================================
// 5. AUTHENTIC WINDOWS 11 BSOD EASTER EGG
// ============================================================
export function triggerBSOD() {
  if (document.getElementById('win11-bsod')) return;
  const el = document.createElement('div');
  el.id = 'win11-bsod';
  el.style.cssText = 'position:fixed;inset:0;z-index:99998;background:#0078d7;color:#fff;font-family:"Segoe UI",sans-serif;padding:10vh 12vw;display:flex;flex-direction:column;justify-content:center;gap:22px;cursor:pointer;';
  el.innerHTML = `
    <div style="font-size:clamp(72px,10vw,120px);font-weight:300;line-height:1;">:(</div>
    <div style="font-size:clamp(18px,2.2vw,26px);max-width:740px;line-height:1.45;">你的裝置發生問題，因此必須重新啟動。我們正在收集某些錯誤資訊，然後我們會為你重新啟動。</div>
    <div style="font-size:22px;"><span id="bsod-pct">0</span>% 已完成</div>
    <div style="font-size:13px;opacity:0.85;line-height:1.6;">停止代碼：WUSPER_WEB_DEMO_EXCEPTION<br/>按任意鍵或點擊螢幕立即安全返回 Windows 11 桌面</div>
  `;
  document.body.appendChild(el);
  let p = 0;
  const iv = setInterval(() => {
    p = Math.min(100, p + Math.floor(Math.random() * 18 + 7));
    const sp = document.getElementById('bsod-pct');
    if (sp) sp.textContent = String(p);
    if (p >= 100) clearInterval(iv);
  }, 450);
  const close = () => { clearInterval(iv); el.remove(); window.removeEventListener('keydown', close); };
  el.onclick = close;
  window.addEventListener('keydown', close);
}
