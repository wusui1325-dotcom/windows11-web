// Native Store Games & Interactive Apps: Tetris, Breakout, Gomoku AI, Memory Match, Fluent Piano

// 1. TETRIS
export function renderTetris(body, win) {
  const W = 10, H = 20, S = 22;
  const SHAPES = [
    [[1,1,1,1]], [[1,1],[1,1]], [[0,1,0],[1,1,1]],
    [[1,0,0],[1,1,1]], [[0,0,1],[1,1,1]], [[0,1,1],[1,1,0]], [[1,1,0],[0,1,1]]
  ];
  const COLORS = ['#06b6d4','#eab308','#a855f7','#3b82f6','#f97316','#22c55e','#ef4444'];
  let board = Array.from({ length: H }, () => Array(W).fill(0));
  let cur = null, score = 0, over = false;

  body.innerHTML = `
    <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;background:#0f172a;color:#fff;gap:10px;padding:10px;">
      <div style="display:flex;justify-content:space-between;width:${W*S}px;font-size:13px;">
        <span id="tet-sc">分數：0</span>
        <button id="tet-rst" class="set-btn primary" style="padding:2px 10px;font-size:12px;" type="button">重來</button>
      </div>
      <canvas id="tet-cv" width="${W*S}" height="${H*S}" style="background:#020617;border:2px solid #334155;border-radius:6px;"></canvas>
      <div style="display:flex;gap:6px;">
        <button class="set-btn" data-t="L" type="button">←</button>
        <button class="set-btn" data-t="ROT" type="button">旋轉</button>
        <button class="set-btn" data-t="D" type="button">↓</button>
        <button class="set-btn" data-t="R" type="button">→</button>
      </div>
    </div>
  `;

  const cv = body.querySelector('#tet-cv'), ctx = cv.getContext('2d'), scEl = body.querySelector('#tet-sc');

  function spawn() {
    const idx = Math.floor(Math.random() * SHAPES.length);
    cur = { m: SHAPES[idx].map(r => [...r]), c: idx + 1, x: 3, y: 0 };
    if (collide(cur.m, cur.x, cur.y)) over = true;
  }
  function collide(m, ox, oy) {
    for (let y = 0; y < m.length; y++) for (let x = 0; x < m[y].length; x++) {
      if (m[y][x]) {
        const nx = ox + x, ny = oy + y;
        if (nx < 0 || nx >= W || ny >= H || (ny >= 0 && board[ny][nx])) return true;
      }
    }
    return false;
  }
  function merge() {
    cur.m.forEach((row, y) => row.forEach((v, x) => { if (v && cur.y + y >= 0) board[cur.y + y][cur.x + x] = cur.c; }));
    let cleared = 0;
    board = board.filter(r => { if (r.every(Boolean)) { cleared++; return false; } return true; });
    while (board.length < H) board.unshift(Array(W).fill(0));
    if (cleared) { score += cleared * 100; scEl.textContent = `分數：${score}`; }
    spawn();
  }
  function rotate(m) { return m[0].map((_, i) => m.map(r => r[i]).reverse()); }
  function step(act) {
    if (over) return;
    if (act === 'L' && !collide(cur.m, cur.x - 1, cur.y)) cur.x--;
    if (act === 'R' && !collide(cur.m, cur.x + 1, cur.y)) cur.x++;
    if (act === 'ROT') { const rm = rotate(cur.m); if (!collide(rm, cur.x, cur.y)) cur.m = rm; }
    if (act === 'D') { if (!collide(cur.m, cur.x, cur.y + 1)) cur.y++; else merge(); }
    draw();
  }
  function draw() {
    ctx.clearRect(0, 0, cv.width, cv.height);
    board.forEach((r, y) => r.forEach((v, x) => { if (v) { ctx.fillStyle = COLORS[v - 1]; ctx.fillRect(x * S + 1, y * S + 1, S - 2, S - 2); } }));
    if (cur) cur.m.forEach((r, y) => r.forEach((v, x) => { if (v) { ctx.fillStyle = COLORS[cur.c - 1]; ctx.fillRect((cur.x + x) * S + 1, (cur.y + y) * S + 1, S - 2, S - 2); } }));
    if (over) { ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.fillStyle = '#fff'; ctx.font = 'bold 20px Segoe UI'; ctx.textAlign = 'center'; ctx.fillText('GAME OVER', cv.width / 2, cv.height / 2); }
  }

  const onKey = (e) => {
    const map = { ArrowLeft: 'L', ArrowRight: 'R', ArrowDown: 'D', ArrowUp: 'ROT' };
    if (map[e.key]) { e.preventDefault(); step(map[e.key]); }
  };
  window.addEventListener('keydown', onKey);
  body.querySelectorAll('[data-t]').forEach(b => { b.onclick = () => step(b.dataset.t); });
  body.querySelector('#tet-rst').onclick = () => { board = Array.from({ length: H }, () => Array(W).fill(0)); score = 0; over = false; scEl.textContent = '分數：0'; spawn(); draw(); };
  spawn(); draw();
  const iv = setInterval(() => step('D'), 480);
  win.onClose = () => { clearInterval(iv); window.removeEventListener('keydown', onKey); };
}

// 2. BREAKOUT
export function renderBreakout(body, win) {
  body.innerHTML = `
    <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;background:#0b1020;color:#fff;gap:10px;padding:12px;">
      <div style="display:flex;justify-content:space-between;width:360px;font-size:13px;">
        <span id="brk-sc">分數：0</span>
        <button id="brk-rst" class="set-btn primary" style="padding:2px 10px;font-size:12px;" type="button">重來</button>
      </div>
      <canvas id="brk-cv" width="360" height="320" style="background:#111827;border-radius:8px;border:1px solid #374151;touch-action:none;"></canvas>
      <div style="font-size:11.5px;color:#9ca3af;">移動滑鼠或手指滑動控制擋板</div>
    </div>
  `;
  const cv = body.querySelector('#brk-cv'), ctx = cv.getContext('2d'), scEl = body.querySelector('#brk-sc');
  let padX = 140, bx = 180, by = 240, vx = 2.8, vy = -2.8, score = 0, bricks = [];
  function reset() {
    padX = 140; bx = 180; by = 240; vx = 2.8; vy = -2.8; score = 0; scEl.textContent = '分數：0';
    bricks = [];
    const cols = ['#ef4444','#f97316','#eab308','#22c55e','#3b82f6'];
    for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) bricks.push({ x: 12 + c * 49, y: 24 + r * 22, w: 43, h: 15, c: cols[r], alive: true });
  }
  cv.addEventListener('pointermove', (e) => {
    const rect = cv.getBoundingClientRect();
    padX = Math.max(0, Math.min(cv.width - 80, e.clientX - rect.left - 40));
  });
  body.querySelector('#brk-rst').onclick = reset;
  reset();
  let anim = null;
  function loop() {
    bx += vx; by += vy;
    if (bx < 6 || bx > cv.width - 6) vx = -vx;
    if (by < 6) vy = -vy;
    if (by > cv.height - 22 && by < cv.height - 10 && bx >= padX && bx <= padX + 80) vy = -Math.abs(vy);
    if (by > cv.height) { bx = 180; by = 240; vy = -Math.abs(vy); }
    bricks.forEach(b => {
      if (b.alive && bx > b.x && bx < b.x + b.w && by > b.y && by < b.y + b.h) {
        b.alive = false; vy = -vy; score += 20; scEl.textContent = `分數：${score}`;
      }
    });
    ctx.clearRect(0, 0, cv.width, cv.height);
    bricks.forEach(b => { if (b.alive) { ctx.fillStyle = b.c; ctx.fillRect(b.x, b.y, b.w, b.h); } });
    ctx.fillStyle = '#60cdff'; ctx.fillRect(padX, cv.height - 18, 80, 10);
    ctx.beginPath(); ctx.arc(bx, by, 6, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
    anim = requestAnimationFrame(loop);
  }
  loop();
  win.onClose = () => cancelAnimationFrame(anim);
}

// 3. FLUENT PIANO SYNTHESIZER
export function renderPiano(body) {
  const KEYS = [
    { n: 'C4', f: 261.63, k: 'A' }, { n: 'D4', f: 293.66, k: 'S' }, { n: 'E4', f: 329.63, k: 'D' },
    { n: 'F4', f: 349.23, k: 'F' }, { n: 'G4', f: 392.00, k: 'G' }, { n: 'A4', f: 440.00, k: 'H' },
    { n: 'B4', f: 493.88, k: 'J' }, { n: 'C5', f: 523.25, k: 'K' }, { n: 'D5', f: 587.33, k: 'L' },
    { n: 'E5', f: 659.25, k: ';' }
  ];
  let ctx = null;
  function playNote(freq) {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = 'triangle'; osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.001, now); g.gain.linearRampToValueAtTime(0.22, now + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);
    osc.connect(g); g.connect(ctx.destination); osc.start(now); osc.stop(now + 0.9);
  }
  body.innerHTML = `
    <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;background:#18181b;color:#fff;gap:16px;padding:20px;">
      <strong style="font-size:16px;">Fluent 電鋼琴（可點擊或按鍵盤 A ~ ; 彈奏）</strong>
      <div id="piano-keys" style="display:flex;gap:4px;height:180px;"></div>
    </div>
  `;
  const wrap = body.querySelector('#piano-keys');
  KEYS.forEach(item => {
    const b = document.createElement('button');
    b.type = 'button';
    b.style.cssText = 'width:48px;height:100%;border-radius:0 0 8px 8px;border:1px solid #cbd5e1;background:#fff;color:#111;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;padding-bottom:10px;font-weight:600;cursor:pointer;';
    b.innerHTML = `<span>${item.n}</span><small style="opacity:0.5;">${item.k}</small>`;
    b.onpointerdown = () => { playNote(item.f); b.style.background = '#bae6fd'; };
    b.onpointerup = b.onpointerleave = () => { b.style.background = '#fff'; };
    wrap.appendChild(b);
  });
}

// 4. GOMOKU AI (13x13)
export function renderGomoku(body) {
  const N = 13;
  let b = Array.from({ length: N }, () => Array(N).fill(0)), over = false;
  body.innerHTML = `
    <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;background:#f3e5ab;color:#2c1810;gap:10px;padding:12px;">
      <div style="display:flex;align-items:center;gap:14px;">
        <strong id="gm-st">五子棋 — 黑子 (你) 先手</strong>
        <button id="gm-rst" class="set-btn primary" type="button">重新開局</button>
      </div>
      <div id="gm-grid" style="display:grid;grid-template-columns:repeat(${N},26px);gap:1px;background:#8b5a2b;padding:4px;border-radius:6px;"></div>
    </div>
  `;
  const gridEl = body.querySelector('#gm-grid'), stEl = body.querySelector('#gm-st');
  function checkWin(r, c, p) {
    const dirs = [[1,0],[0,1],[1,1],[1,-1]];
    for (const [dr, dc] of dirs) {
      let cnt = 1;
      for (const s of [1, -1]) {
        let nr = r + dr * s, nc = c + dc * s;
        while (nr >= 0 && nr < N && nc >= 0 && nc < N && b[nr][nc] === p) { cnt++; nr += dr * s; nc += dc * s; }
      }
      if (cnt >= 5) return true;
    }
    return false;
  }
  function aiStep() {
    let best = [-1, -1, -1];
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      if (b[r][c]) continue;
      let sc = Math.random();
      for (const [dr, dc] of [[1,0],[0,1],[1,1],[1,-1]]) {
        for (const p of [2, 1]) {
          let cnt = 0;
          for (const s of [1, -1]) {
            let nr = r + dr * s, nc = c + dc * s;
            while (nr >= 0 && nr < N && nc >= 0 && nc < N && b[nr][nc] === p) { cnt++; nr += dr * s; nc += dc * s; }
          }
          if (cnt >= 4) sc += p === 2 ? 10000 : 5000;
          else if (cnt === 3) sc += p === 2 ? 500 : 300;
          else if (cnt === 2) sc += 30;
          else if (cnt === 1) sc += 5;
        }
      }
      if (sc > best[0]) best = [sc, r, c];
    }
    if (best[1] >= 0) {
      b[best[1]][best[2]] = 2;
      if (checkWin(best[1], best[2], 2)) { over = true; stEl.textContent = 'AI 白子獲勝！'; }
    }
  }
  function draw() {
    gridEl.innerHTML = '';
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.style.cssText = 'width:26px;height:26px;border:none;background:#deb887;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0;';
      if (b[r][c]) {
        const dot = document.createElement('div');
        dot.style.cssText = `width:20px;height:20px;border-radius:50%;background:${b[r][c] === 1 ? '#111' : '#fff'};box-shadow:0 1px 3px rgba(0,0,0,0.4);`;
        cell.appendChild(dot);
      }
      cell.onclick = () => {
        if (over || b[r][c]) return;
        b[r][c] = 1;
        if (checkWin(r, c, 1)) { over = true; stEl.textContent = '恭喜！黑子獲勝！'; draw(); return; }
        aiStep();
        draw();
      };
      gridEl.appendChild(cell);
    }
  }
  body.querySelector('#gm-rst').onclick = () => { b = Array.from({ length: N }, () => Array(N).fill(0)); over = false; stEl.textContent = '五子棋 — 黑子 (你) 先手'; draw(); };
  draw();
}
