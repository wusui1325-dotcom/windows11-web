import { ICONS } from '../icons.js?v=20261128m';
import { showToast } from '../desktop.js?v=20261128m';

// ============================================================
// 1. WINDOWS 11 MEDIA PLAYER (Real Visualizer + Local MP3 + Built-in Lo-Fi Synth)
// ============================================================
export function renderMediaPlayer(body, win) {
  const TRACKS = [
    { id: 'bloom', title: 'Windows 11 Bloom Ambient', artist: 'Wusper Studio', bpm: 78, notes: [261.63, 329.63, 392.0, 493.88, 523.25, 392.0] },
    { id: 'lofi', title: 'Midnight Lo-Fi Study', artist: 'Wusper Beats', bpm: 84, notes: [220.0, 261.63, 329.63, 392.0, 329.63, 293.66] },
    { id: 'rain', title: 'Hong Kong Rainy Night', artist: 'Ambient Lab', bpm: 70, notes: [196.0, 246.94, 293.66, 369.99, 329.63, 246.94] },
    { id: 'synth', title: 'Neon Horizon Synth', artist: 'Retro Wave', bpm: 108, notes: [293.66, 349.23, 440.0, 523.25, 587.33, 440.0] }
  ];

  let curIdx = 0;
  let playing = false;
  let localAudio = null;
  let synthTimer = null;
  let stepIdx = 0;
  let audioCtx = null;
  let animId = null;
  const bars = Array(28).fill(8);

  body.innerHTML = `
    <div style="display:flex;flex-direction:column;height:100%;background:linear-gradient(160deg,#181b24 0%,#101218 100%);color:#f3f4f6;">
      <div style="flex:1;display:grid;grid-template-columns:230px 1fr;overflow:hidden;">
        <aside style="border-right:1px solid rgba(255,255,255,0.08);padding:12px;overflow-y:auto;display:flex;flex-direction:column;gap:4px;">
          <div style="font-size:12px;color:#9ca3af;padding:4px 8px 8px;font-weight:600;">播放清單</div>
          <div id="mp-list" style="display:flex;flex-direction:column;gap:4px;"></div>
          <label style="margin-top:auto;padding:8px 10px;border-radius:6px;background:rgba(255,255,255,0.08);text-align:center;cursor:pointer;font-size:12px;">
            匯入本機 MP3 / WAV
            <input id="mp-file" type="file" accept="audio/*" style="display:none;" />
          </label>
        </aside>
        <main style="display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;gap:18px;">
          <div style="width:128px;height:128px;border-radius:16px;background:linear-gradient(135deg,#0078d4,#8b5cf6);display:flex;align-items:center;justify-content:center;box-shadow:0 16px 40px rgba(0,120,212,0.35);">
            <img src="assets/icons/music.png" width="64" height="64" alt="" />
          </div>
          <div style="text-align:center;">
            <div id="mp-title" style="font-size:20px;font-weight:600;"></div>
            <div id="mp-artist" style="font-size:13px;color:#9ca3af;margin-top:4px;"></div>
          </div>
          <canvas id="mp-vis" width="380" height="76" style="width:min(380px,90%);height:76px;border-radius:8px;background:rgba(255,255,255,0.03);"></canvas>
        </main>
      </div>
      <div style="height:68px;padding:0 20px;background:rgba(255,255,255,0.04);border-top:1px solid rgba(255,255,255,0.08);display:flex;align-items:center;justify-content:center;gap:14px;">
        <button id="mp-prev" class="set-btn" style="background:rgba(255,255,255,0.1);color:#fff;border:none;" type="button">⏮</button>
        <button id="mp-play" class="set-btn primary" style="width:42px;height:42px;border-radius:50%;font-size:16px;display:flex;align-items:center;justify-content:center;" type="button">▶</button>
        <button id="mp-next" class="set-btn" style="background:rgba(255,255,255,0.1);color:#fff;border:none;" type="button">⏭</button>
      </div>
    </div>
  `;

  const listEl = body.querySelector('#mp-list');
  const titleEl = body.querySelector('#mp-title');
  const artistEl = body.querySelector('#mp-artist');
  const playBtn = body.querySelector('#mp-play');
  const canvas = body.querySelector('#mp-vis');
  const ctx2d = canvas.getContext('2d');

  function renderList() {
    listEl.innerHTML = '';
    TRACKS.forEach((tr, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.style.cssText = `text-align:left;padding:8px 10px;border:none;border-radius:6px;cursor:pointer;background:${i === curIdx ? 'rgba(96,205,255,0.2)' : 'transparent'};color:#f3f4f6;font-size:12.5px;`;
      btn.innerHTML = `<div style="font-weight:500;">${tr.title}</div><div style="font-size:11px;color:#9ca3af;">${tr.artist}</div>`;
      btn.onclick = () => { curIdx = i; stopAudio(); startPlay(); };
      listEl.appendChild(btn);
    });
    titleEl.textContent = TRACKS[curIdx].title;
    artistEl.textContent = TRACKS[curIdx].artist;
  }

  function playSynthNote(freq) {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.09, now + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.75);
      for (let i = 0; i < bars.length; i++) bars[i] = 16 + Math.random() * 52;
    } catch {}
  }

  function stopAudio() {
    clearInterval(synthTimer);
    synthTimer = null;
    if (localAudio) { localAudio.pause(); localAudio = null; }
    playing = false;
    playBtn.textContent = '▶';
  }

  function startPlay() {
    const tr = TRACKS[curIdx];
    renderList();
    playing = true;
    playBtn.textContent = '⏸';
    if (tr.blobUrl) {
      localAudio = new Audio(tr.blobUrl);
      localAudio.play().catch(() => {});
      localAudio.onended = () => { curIdx = (curIdx + 1) % TRACKS.length; stopAudio(); startPlay(); };
    } else {
      const intervalMs = Math.round(60000 / tr.bpm);
      playSynthNote(tr.notes[stepIdx % tr.notes.length]);
      stepIdx++;
      synthTimer = setInterval(() => {
        playSynthNote(tr.notes[stepIdx % tr.notes.length]);
        stepIdx++;
      }, intervalMs);
    }
  }

  function drawVis() {
    ctx2d.clearRect(0, 0, canvas.width, canvas.height);
    const w = canvas.width / bars.length;
    for (let i = 0; i < bars.length; i++) {
      if (playing && localAudio) bars[i] = Math.max(8, bars[i] * 0.88 + Math.random() * 14);
      else bars[i] = Math.max(5, bars[i] * 0.92);
      const h = bars[i];
      ctx2d.fillStyle = '#60cdff';
      ctx2d.fillRect(i * w + 3, canvas.height - h, w - 6, h);
    }
    animId = requestAnimationFrame(drawVis);
  }

  playBtn.onclick = () => { if (playing) stopAudio(); else startPlay(); };
  body.querySelector('#mp-prev').onclick = () => { curIdx = (curIdx - 1 + TRACKS.length) % TRACKS.length; stopAudio(); startPlay(); };
  body.querySelector('#mp-next').onclick = () => { curIdx = (curIdx + 1) % TRACKS.length; stopAudio(); startPlay(); };
  body.querySelector('#mp-file').onchange = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    TRACKS.push({ id: 'loc_' + Date.now(), title: f.name.replace(/\.[^.]+$/, ''), artist: '本機音檔', blobUrl: URL.createObjectURL(f) });
    curIdx = TRACKS.length - 1;
    stopAudio();
    startPlay();
  };

  renderList();
  drawVis();
  win.onClose = () => { stopAudio(); cancelAnimationFrame(animId); };
}

// ============================================================
// 2. WINDOWS 11 STICKY NOTES (Multi-color, LocalStorage Persisted)
// ============================================================
const NOTES_KEY = 'win11_wusper_notes_v1';
const NOTE_COLORS = ['#fff4b8', '#ffd6e0', '#d8f5d0', '#d6ecff', '#eadbff'];

export function renderStickyNotes(body) {
  let notes = [];
  try { notes = JSON.parse(localStorage.getItem(NOTES_KEY) || '[]'); } catch {}
  if (!notes.length) {
    notes = [{ id: 'n1', color: NOTE_COLORS[0], text: '歡迎使用 Windows 11 便利貼！\n點擊左上角 + 新增便利貼，或切換顏色。', updated: Date.now() }];
  }

  function save() { localStorage.setItem(NOTES_KEY, JSON.stringify(notes)); }

  body.innerHTML = `
    <div style="display:flex;flex-direction:column;height:100%;background:var(--bg-surface-2);">
      <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 14px;border-bottom:1px solid var(--border-subtle);">
        <strong style="font-size:14px;">便利貼 (${notes.length})</strong>
        <button id="sn-add" class="set-btn primary" style="display:flex;align-items:center;gap:5px;" type="button">${ICONS.plus}<span>新增便利貼</span></button>
      </div>
      <div id="sn-grid" style="flex:1;padding:14px;overflow-y:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px;align-content:start;"></div>
    </div>
  `;

  const grid = body.querySelector('#sn-grid');
  function render() {
    body.querySelector('strong').textContent = `便利貼 (${notes.length})`;
    grid.innerHTML = '';
    notes.forEach(n => {
      const card = document.createElement('div');
      card.style.cssText = `background:${n.color};color:#1f2937;border-radius:8px;box-shadow:0 4px 14px rgba(0,0,0,0.08);display:flex;flex-direction:column;min-height:175px;overflow:hidden;border:1px solid rgba(0,0,0,0.08);`;
      card.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;padding:6px 8px;background:rgba(0,0,0,0.05);">
          <div style="display:flex;gap:5px;">
            ${NOTE_COLORS.map(c => `<button type="button" data-c="${c}" style="width:14px;height:14px;border-radius:50%;background:${c};border:1px solid rgba(0,0,0,0.25);cursor:pointer;"></button>`).join('')}
          </div>
          <button type="button" data-del="1" title="刪除" style="border:none;background:none;cursor:pointer;color:#4b5563;font-size:14px;">×</button>
        </div>
        <textarea style="flex:1;border:none;background:transparent;padding:10px;resize:none;outline:none;font-size:13px;line-height:1.5;color:#111827;">${n.text}</textarea>
      `;
      card.querySelector('textarea').oninput = (e) => { n.text = e.target.value; save(); };
      card.querySelectorAll('[data-c]').forEach(cb => { cb.onclick = () => { n.color = cb.dataset.c; save(); render(); }; });
      card.querySelector('[data-del]').onclick = () => { notes = notes.filter(x => x.id !== n.id); save(); render(); };
      grid.appendChild(card);
    });
  }

  body.querySelector('#sn-add').onclick = () => {
    notes.unshift({ id: 'n_' + Date.now(), color: NOTE_COLORS[notes.length % NOTE_COLORS.length], text: '', updated: Date.now() });
    save();
    render();
  };
  render();
}

// ============================================================
// 3. NATIVE STORE GAMES: MINESWEEPER & SNAKE
// ============================================================
export function renderMinesweeper(body) {
  const ROWS = 9, COLS = 9, MINES = 10;
  let grid = [], revealed = [], flagged = [], over = false;

  body.innerHTML = `
    <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;gap:12px;background:var(--bg-surface-2);padding:16px;">
      <div style="display:flex;align-items:center;gap:18px;">
        <span id="ms-status" style="font-weight:600;font-size:14px;">剩餘地雷：${MINES}</span>
        <button id="ms-reset" class="set-btn primary" type="button">重新開始</button>
      </div>
      <div id="ms-board" style="display:grid;grid-template-columns:repeat(${COLS},34px);gap:3px;padding:8px;background:var(--bg-surface-3);border-radius:8px;border:1px solid var(--border-subtle);"></div>
      <div style="font-size:11.5px;color:var(--text-secondary);">左鍵開啟 · 右鍵插旗</div>
    </div>
  `;

  const boardEl = body.querySelector('#ms-board');
  const statusEl = body.querySelector('#ms-status');

  function init() {
    over = false;
    grid = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
    revealed = Array.from({ length: ROWS }, () => Array(COLS).fill(false));
    flagged = Array.from({ length: ROWS }, () => Array(COLS).fill(false));
    let placed = 0;
    while (placed < MINES) {
      const r = Math.floor(Math.random() * ROWS), c = Math.floor(Math.random() * COLS);
      if (grid[r][c] !== -1) { grid[r][c] = -1; placed++; }
    }
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      if (grid[r][c] === -1) continue;
      let cnt = 0;
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        if (grid[r + dr]?.[c + dc] === -1) cnt++;
      }
      grid[r][c] = cnt;
    }
    statusEl.textContent = `剩餘地雷：${MINES}`;
    draw();
  }

  function reveal(r, c) {
    if (over || r < 0 || r >= ROWS || c < 0 || c >= COLS || revealed[r][c] || flagged[r][c]) return;
    revealed[r][c] = true;
    if (grid[r][c] === -1) {
      over = true;
      statusEl.textContent = '踩到地雷了！';
      for (let i = 0; i < ROWS; i++) for (let j = 0; j < COLS; j++) if (grid[i][j] === -1) revealed[i][j] = true;
      return;
    }
    if (grid[r][c] === 0) {
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) reveal(r + dr, c + dc);
    }
    const safeLeft = ROWS * COLS - MINES - revealed.flat().filter(Boolean).length;
    if (safeLeft === 0) { over = true; statusEl.textContent = '恭喜過關！'; showToast('踩地雷', '你成功清除了所有地雷！', 'assets/icons/xbox.png'); }
  }

  function draw() {
    boardEl.innerHTML = '';
    const numColors = ['', '#0067c0', '#107c10', '#d13438', '#6b69d6', '#ca5010', '#008272', '#111', '#555'];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      const rev = revealed[r][c];
      btn.style.cssText = `width:34px;height:34px;border-radius:4px;border:1px solid var(--border-strong);font-weight:700;font-size:14px;cursor:pointer;background:${rev ? 'var(--bg-surface)' : 'var(--bg-card)'};color:${rev && grid[r][c] > 0 ? numColors[grid[r][c]] : 'var(--text-primary)'};`;
      btn.textContent = rev ? (grid[r][c] === -1 ? '✕' : (grid[r][c] || '')) : (flagged[r][c] ? '⚑' : '');
      btn.onclick = () => { reveal(r, c); draw(); };
      btn.oncontextmenu = (e) => { e.preventDefault(); if (!rev && !over) { flagged[r][c] = !flagged[r][c]; draw(); } };
      boardEl.appendChild(btn);
    }
  }

  body.querySelector('#ms-reset').onclick = init;
  init();
}
