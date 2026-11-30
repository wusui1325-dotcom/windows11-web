import { getSysInfo } from '../sysinfo.js?v=20261130b';
import { getUserProfile, saveUserProfile } from '../oobe.js?v=20261130b';
import { getTheme, setTheme, showToast } from '../desktop.js?v=20261130b';

// ============================================================
// 1. DEVTOYS (Developer Swiss-Army Knife: JSON, Base64, UUID, Password, Color, QR)
// ============================================================
export function renderDevToys(body) {
  let tool = 'json';
  body.innerHTML = `
    <div class="settings-app">
      <aside class="set-sidebar">
        <div style="font-weight:600;padding:8px 12px;font-size:14px;">DevToys 工具箱</div>
        <button class="set-nav-btn active" data-t="json" type="button">JSON 格式化</button>
        <button class="set-nav-btn" data-t="b64" type="button">Base64 編解碼</button>
        <button class="set-nav-btn" data-t="pwd" type="button">UUID / 密碼產生器</button>
        <button class="set-nav-btn" data-t="qr" type="button">QR Code 產生器</button>
      </aside>
      <main class="set-content" id="dt-main"></main>
    </div>
  `;
  const main = body.querySelector('#dt-main');
  const navs = body.querySelectorAll('[data-t]');
  navs.forEach(b => { b.onclick = () => { tool = b.dataset.t; navs.forEach(x => x.classList.toggle('active', x === b)); render(); }; });

  function render() {
    if (tool === 'json') {
      main.innerHTML = `
        <h2 class="set-page-title">JSON 格式化與驗證</h2>
        <textarea id="dt-in" class="oobe-input" style="height:160px;font-family:var(--font-mono);font-size:12.5px;">{"os":"Windows 11","host":"windows.wusper.com","features":["Chrome","Python WASM","Excel"]}</textarea>
        <div style="display:flex;gap:8px;margin-bottom:10px;">
          <button id="dt-fmt" class="set-btn primary" type="button">美化縮排</button>
          <button id="dt-min" class="set-btn" type="button">壓縮單行</button>
        </div>
        <pre id="dt-out" style="background:var(--bg-surface);border:1px solid var(--border-subtle);border-radius:6px;padding:12px;overflow:auto;font-family:var(--font-mono);font-size:12px;min-height:110px;"></pre>
      `;
      const inp = main.querySelector('#dt-in'), out = main.querySelector('#dt-out');
      main.querySelector('#dt-fmt').onclick = () => { try { out.textContent = JSON.stringify(JSON.parse(inp.value), null, 2); } catch (e) { out.textContent = '錯誤：' + e.message; } };
      main.querySelector('#dt-min').onclick = () => { try { out.textContent = JSON.stringify(JSON.parse(inp.value)); } catch (e) { out.textContent = '錯誤：' + e.message; } };
      main.querySelector('#dt-fmt').click();
    } else if (tool === 'b64') {
      main.innerHTML = `
        <h2 class="set-page-title">Base64 編碼 / 解碼</h2>
        <textarea id="dt-in" class="oobe-input" style="height:120px;">Hello Windows 11 Web!</textarea>
        <div style="display:flex;gap:8px;margin-bottom:10px;">
          <button id="dt-enc" class="set-btn primary" type="button">編碼 (Encode)</button>
          <button id="dt-dec" class="set-btn" type="button">解碼 (Decode)</button>
        </div>
        <textarea id="dt-out" class="oobe-input" style="height:120px;font-family:var(--font-mono);" readonly></textarea>
      `;
      const inp = main.querySelector('#dt-in'), out = main.querySelector('#dt-out');
      main.querySelector('#dt-enc').onclick = () => { try { out.value = btoa(unescape(encodeURIComponent(inp.value))); } catch (e) { out.value = e.message; } };
      main.querySelector('#dt-dec').onclick = () => { try { out.value = decodeURIComponent(escape(atob(inp.value.trim()))); } catch (e) { out.value = '無效的 Base64 字串'; } };
    } else if (tool === 'pwd') {
      const genPwd = (len = 20) => {
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*';
        const arr = new Uint32Array(len);
        crypto.getRandomValues(arr);
        return Array.from(arr, x => chars[x % chars.length]).join('');
      };
      main.innerHTML = `
        <h2 class="set-page-title">UUID 與安全密碼產生器</h2>
        <div class="set-card"><div><strong>UUID v4</strong><small id="dt-uuid" style="font-family:var(--font-mono);">${crypto.randomUUID()}</small></div><button id="dt-new-u" class="set-btn" type="button">重新產生</button></div>
        <div class="set-card"><div><strong>20 位高強度隨機密碼</strong><small id="dt-pwd" style="font-family:var(--font-mono);">${genPwd()}</small></div><button id="dt-new-p" class="set-btn primary" type="button">重新產生</button></div>
      `;
      main.querySelector('#dt-new-u').onclick = () => { main.querySelector('#dt-uuid').textContent = crypto.randomUUID(); };
      main.querySelector('#dt-new-p').onclick = () => { main.querySelector('#dt-pwd').textContent = genPwd(); };
    } else {
      main.innerHTML = `
        <h2 class="set-page-title">QR Code 產生器</h2>
        <div style="display:flex;gap:8px;margin-bottom:16px;">
          <input id="qr-inp" class="oobe-input" style="margin:0;flex:1;" value="https://windows.wusper.com" placeholder="輸入網址或文字" />
          <button id="qr-go" class="set-btn primary" type="button">產生</button>
        </div>
        <div style="display:flex;justify-content:center;padding:20px;background:var(--bg-surface);border-radius:10px;border:1px solid var(--border-subtle);">
          <img id="qr-img" width="220" height="220" style="border-radius:8px;" alt="QR Code" />
        </div>
      `;
      const go = () => {
        const val = main.querySelector('#qr-inp').value.trim() || 'https://windows.wusper.com';
        main.querySelector('#qr-img').src = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(val)}`;
      };
      main.querySelector('#qr-go').onclick = go;
      go();
    }
  }
  render();
}

// ============================================================
// 2. REGISTRY EDITOR (Regedit — Live Interactive System Keys)
// ============================================================
export function renderRegedit(body) {
  const user = getUserProfile();
  body.innerHTML = `
    <div style="display:flex;flex-direction:column;height:100%;background:var(--bg-surface);">
      <div style="padding:7px 12px;background:var(--bg-surface-2);border-bottom:1px solid var(--border-subtle);font-family:var(--font-mono);font-size:12px;">
        電腦\\HKEY_CURRENT_USER\\Software\\Microsoft\\Windows\\CurrentVersion\\Themes\\Personalize
      </div>
      <div style="flex:1;padding:14px;overflow:auto;">
        <table class="tm-table" style="font-family:var(--font-mono);font-size:12px;">
          <thead><tr><th>名稱</th><th>類型</th><th>資料</th><th>操作</th></tr></thead>
          <tbody id="reg-rows"></tbody>
        </table>
      </div>
    </div>
  `;

  function render() {
    const curUser = getUserProfile();
    const curTheme = getTheme();
    const entries = [
      { key: 'AppsUseLightTheme', type: 'REG_DWORD', val: curTheme === 'light' ? '0x00000001 (1)' : '0x00000000 (0)', edit: () => setTheme(curTheme === 'light' ? 'dark' : 'light') },
      { key: 'UserDisplayName', type: 'REG_SZ', val: curUser.name, edit: () => { const n = prompt('修改 UserDisplayName:', curUser.name); if (n) { saveUserProfile({ name: n }); document.getElementById('start-user-name').textContent = n; } } },
      { key: 'ComputerName', type: 'REG_SZ', val: curUser.deviceName, edit: () => { const d = prompt('修改 ComputerName:', curUser.deviceName); if (d) saveUserProfile({ deviceName: d }); } },
      { key: 'BuildLabEx', type: 'REG_SZ', val: '26100.2454.amd64fre.ge_release', edit: () => showToast('登錄編輯程式', '此系統機碼為唯讀保護。') }
    ];
    const tbody = body.querySelector('#reg-rows');
    tbody.innerHTML = '';
    entries.forEach(en => {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${en.key}</td><td>${en.type}</td><td>${en.val}</td><td><button class="set-btn" style="padding:2px 8px;font-size:11px;" type="button">修改</button></td>`;
      tr.querySelector('button').onclick = () => { en.edit(); render(); };
      tbody.appendChild(tr);
    });
  }
  render();
}

// ============================================================
// 3. HARDWARE INFO & REAL CPU/GPU BENCHMARK
// ============================================================
export function renderBenchmark(body) {
  const sys = getSysInfo();
  let gpu = 'WebGL Renderer';
  try {
    const gl = document.createElement('canvas').getContext('webgl');
    const ext = gl?.getExtension('WEBGL_debug_renderer_info');
    if (ext) gpu = gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);
  } catch {}

  body.innerHTML = `
    <div style="padding:20px 24px;overflow-y:auto;height:100%;background:var(--bg-surface-2);display:flex;flex-direction:column;gap:12px;">
      <h2 style="font-size:20px;">硬體規格與效能跑分</h2>
      <div class="set-card" style="flex-direction:column;align-items:flex-start;gap:5px;margin:0;">
        <strong>偵測到的真實硬體</strong>
        <small>GPU 顯示卡：${gpu}</small>
        <small>CPU 邏輯核心：${sys.hardware.cores || '未知'} 核心 · 記憶體：${sys.hardware.memoryGB ? sys.hardware.memoryGB + ' GB' : '瀏覽器隱藏'}</small>
        <small>螢幕解析度：${sys.hardware.screen} (DPR ${sys.hardware.dpr}x) · 平台：${sys.hardware.platform}</small>
      </div>
      <div class="set-card" style="margin:0;">
        <div><strong>JavaScript / 浮點數單核基準測試</strong><small id="bm-res">點擊右側開始跑分（約需 1 秒）</small></div>
        <button id="bm-run" class="set-btn primary" type="button">開始跑分</button>
      </div>
    </div>
  `;

  body.querySelector('#bm-run').onclick = (e) => {
    const btn = e.target;
    const resEl = body.querySelector('#bm-res');
    btn.disabled = true;
    resEl.textContent = '正在進行 5,000,000 次質數與浮點數運算...';
    setTimeout(() => {
      const t0 = performance.now();
      let acc = 0;
      for (let i = 1; i <= 5000000; i++) acc += Math.sqrt(i) * 0.12345;
      const dt = Math.max(1, performance.now() - t0);
      const score = Math.round((500000 / dt) * 10);
      const grade = score > 3500 ? 'S+ 旗艦級' : score > 2000 ? 'A 優秀' : score > 1000 ? 'B 良好' : 'C 標準';
      resEl.innerHTML = `耗時 <strong>${Math.round(dt)} ms</strong> · 效能分數：<strong style="color:var(--accent);font-size:15px;">${score} 分</strong>（${grade}）`;
      btn.disabled = false;
      void acc;
    }, 80);
  };
}
