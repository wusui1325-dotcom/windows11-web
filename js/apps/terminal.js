import { listFolder, createFile, updateFile, deleteFile } from '../fs.js?v=20261128m';
import { getUserProfile } from '../oobe.js?v=20261128m';
import { getWindows, closeWindow } from '../wm.js?v=20261128m';

const VALID_FOLDERS = ['Desktop', 'Documents', 'Downloads', 'Pictures', 'Music', 'Videos', 'RecycleBin'];
const COMMAND_LIST = [
  'help', 'ls', 'dir', 'cd', 'pwd', 'cat', 'type', 'head', 'tail', 'touch', 'cp', 'mv', 'rm', 'del',
  'echo', 'grep', 'wc', 'sort', 'uniq', 'base64', 'sha256', 'find', 'tree',
  'df', 'free', 'uname', 'uptime', 'ps', 'tasklist', 'kill', 'env', 'export', 'which',
  'whoami', 'hostname', 'date', 'cal', 'curl', 'wget', 'ping', 'nslookup', 'dig', 'ipconfig', 'ifconfig',
  'python', 'python3', 'node', 'js', 'calc', 'neofetch', 'winver', 'chrome', 'start', 'history', 'cls', 'clear', 'bsod', 'exit'
];

let pyodideInstance = null;
let pyodideLoading = null;

async function ensurePyodide(print) {
  if (pyodideInstance) return pyodideInstance;
  if (pyodideLoading) return pyodideLoading;
  print('[Pyodide] 首次啟動真實 Python 3.12 WebAssembly 執行環境，正在從 CDN 載入（約 5-10 秒）...');
  pyodideLoading = new Promise((resolve, reject) => {
    const sc = document.createElement('script');
    sc.src = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js';
    sc.onload = async () => {
      try {
        pyodideInstance = await window.loadPyodide();
        print('[Pyodide] Python 3.12 真實執行環境已就緒！');
        resolve(pyodideInstance);
      } catch (e) { reject(e); }
    };
    sc.onerror = () => reject(new Error('無法載入 Pyodide CDN'));
    document.head.appendChild(sc);
  });
  return pyodideLoading;
}

export function renderTerminal(body, win, openApp) {
  const user = getUserProfile();
  let cwd = 'Desktop';
  const envVars = { USER: user.name, HOSTNAME: user.deviceName, SHELL: '/bin/pwsh-web', OS: 'Windows_11_24H2', LANG: 'zh_HK.UTF-8' };
  const cmdHistory = [];
  let histPos = -1;
  let running = false;

  body.innerHTML = `
    <div class="term-app">
      <div class="term-output">Windows PowerShell 7.4 — Real Execution Runtime (WebAssembly + JS + Live Net)
Copyright (C) Microsoft Corporation. All rights reserved.

支援真實執行環境與管線：
• <span style="color:#60cdff;">python3 -c "print(sum(range(101)))"</span> 或 <span style="color:#60cdff;">python3 file.py</span> (真實 CPython 3.12 WASM)
• <span style="color:#60cdff;">node -e "console.log(2**32)"</span> 或 <span style="color:#60cdff;">node file.js</span> (真實 V8 JavaScript 執行)
• <span style="color:#60cdff;">curl</span> / <span style="color:#60cdff;">ping</span> / <span style="color:#60cdff;">nslookup</span> / <span style="color:#60cdff;">df -h</span> / <span style="color:#60cdff;">ipconfig</span> / <span style="color:#60cdff;">|</span> 管線與 <span style="color:#60cdff;">&gt;</span> 重導向（輸入 <span style="color:#60cdff;">help</span> 查看完整列表）
</div>
      <div class="term-input-row">
        <span class="term-prompt">PS C:\\Users\\${user.name}\\${cwd}&gt;</span>
        <input class="term-input" type="text" autocomplete="off" spellcheck="false" />
      </div>
    </div>
  `;

  const term = body.querySelector('.term-app');
  const out = body.querySelector('.term-output');
  const promptEl = body.querySelector('.term-prompt');
  const input = body.querySelector('.term-input');

  term.onclick = () => input.focus();
  setTimeout(() => input.focus(), 60);

  function print(text) {
    if (text === undefined || text === null) return;
    out.textContent += String(text) + '\n';
    term.scrollTop = term.scrollHeight;
  }

  function setBusy(b) {
    running = b;
    input.disabled = b;
    if (!b) setTimeout(() => input.focus(), 20);
  }

  function findFile(name) {
    const q = (name || '').toLowerCase();
    return listFolder(cwd).find(i => i.name.toLowerCase() === q) || listFolder(cwd).find(i => i.name.toLowerCase().includes(q));
  }

  async function execSingle(segment, stdinText = '') {
    // Expand $VAR
    const expanded = segment.replace(/\$([A-Z_][A-Z0-9_]*)/g, (_, k) => envVars[k] ?? '');
    const parts = expanded.match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g) || [];
    const cmd = (parts[0] || '').toLowerCase();
    const args = parts.slice(1).map(s => s.replace(/^["']|["']$/g, ''));
    let buf = [];
    const emit = (s) => buf.push(String(s));

    if (!cmd) return '';

    if (cmd === 'help') {
      emit(`可用真實指令（支援 | 管線、> / >> 寫檔、&& 串接、Tab 補全）：
  [真實執行環境] python3 [-c code | file.py] (真實 Python 3.12 WASM)
                 node [-e code | file.js]    (真實 V8 JS 執行)
                 calc <算式>, base64 [-d] <text>, sha256 <text>
  [網路與連線]   curl [-I] <url>, wget <url> [file], ping [-c N] <host>,
                 nslookup / dig <domain> [type], ipconfig / ifconfig
  [檔案與文字]   ls / dir, cd <dir>, pwd, touch <f>, cp <a> <b>, mv <a> <b>, rm <f>,
                 cat / type <f>, head [-n N] <f>, tail [-n N] <f>, grep <kw> [f],
                 wc [f], sort [f], uniq, find <kw>, tree, echo <text>
  [系統與程序]   df [-h], free, ps / tasklist, kill <id>, uname -a, uptime,
                 env, export K=V, which <cmd>, whoami, hostname, date, cal,
                 winver, neofetch, chrome [url], start <app>, history, cls, exit`);
    } else if (cmd === 'cls' || cmd === 'clear') {
      out.textContent = '';
    } else if (cmd === 'bsod', 'exit') {
      closeWindow(win.id);
    } else if (cmd === 'pwd') {
      emit(`C:\\Users\\${user.name}\\${cwd}`);
    } else if (cmd === 'ls' || cmd === 'dir') {
      const items = listFolder(cwd);
      if (!items.length) emit('  (空資料夾)');
      else {
        emit(`  目錄: C:\\Users\\${user.name}\\${cwd}\n  Mode      Length   Name\n  ----      ------   ----`);
        items.forEach(i => {
          const len = i.type === 'text' ? (i.content || '').length : (i.src || '').length;
          emit(`  ${i.type === 'image' ? '-a--i-' : '-a----'}  ${String(len).padStart(8)}   ${i.name}`);
        });
      }
    } else if (cmd === 'tree') {
      emit(`C:\\Users\\${user.name}`);
      VALID_FOLDERS.forEach((f, idx) => {
        const items = listFolder(f);
        emit(`${idx === VALID_FOLDERS.length - 1 ? '└── ' : '├── '}${f} (${items.length})`);
        items.forEach(it => emit(`│   ├── ${it.name}`));
      });
    } else if (cmd === 'cd') {
      const target = (args[0] || 'Desktop').replace(/^[/\\~]+/, '');
      if (target === '..') cwd = 'Desktop';
      else {
        const match = VALID_FOLDERS.find(v => v.toLowerCase() === target.toLowerCase());
        if (match) cwd = match;
        else { emit(`cd: 找不到路徑 '${args[0]}'（可用：${VALID_FOLDERS.join(', ')}）`); return buf.join('\n'); }
      }
      promptEl.textContent = `PS C:\\Users\\${user.name}\\${cwd}>`;
    } else if (cmd === 'touch') {
      if (!args[0]) emit('用法: touch <檔名>');
      else { createFile(cwd, { name: args[0], type: 'text', content: '' }); emit(`已建立：${args[0]}`); }
    } else if (cmd === 'cp') {
      const src = findFile(args[0]);
      if (!src || !args[1]) emit('用法: cp <來源檔名> <新檔名>');
      else { createFile(cwd, { name: args[1], type: src.type, content: src.content || '', src: src.src || '' }); emit(`已複製 ${src.name} -> ${args[1]}`); }
    } else if (cmd === 'mv') {
      const src = findFile(args[0]);
      if (!src || !args[1]) emit('用法: mv <舊檔名> <新檔名>');
      else { updateFile(cwd, src.id, { name: args[1] }); emit(`已重新命名 ${src.name} -> ${args[1]}`); }
    } else if (cmd === 'rm' || cmd === 'del') {
      const f = findFile(args.find(a => !a.startsWith('-')));
      if (f) { deleteFile(cwd, f.id); emit(`已移至資源回收筒：${f.name}`); }
      else emit(`rm: 找不到 '${args.join(' ')}'`);
    } else if (cmd === 'cat' || cmd === 'type') {
      if (!args[0] && stdinText) emit(stdinText);
      else {
        const f = findFile(args.join(' '));
        if (f && f.type === 'text') emit(f.content);
        else emit(`cat: 找不到文字檔 '${args.join(' ')}'`);
      }
    } else if (cmd === 'head' || cmd === 'tail') {
      let n = 10, fname = '';
      for (let i = 0; i < args.length; i++) {
        if (args[i] === '-n' && args[i + 1]) n = parseInt(args[++i]) || 10;
        else if (!args[i].startsWith('-')) fname = args[i];
      }
      const text = fname ? (findFile(fname)?.content || '') : stdinText;
      const lines = text.split('\n');
      emit((cmd === 'head' ? lines.slice(0, n) : lines.slice(-n)).join('\n'));
    } else if (cmd === 'grep') {
      const kw = (args[0] || '').toLowerCase();
      if (!kw) { emit('用法: grep <關鍵字> [檔名]'); }
      else {
        const text = args[1] ? (findFile(args[1])?.content || '') : stdinText;
        const hits = text.split('\n').filter(l => l.toLowerCase().includes(kw));
        emit(hits.length ? hits.join('\n') : '(無符合結果)');
      }
    } else if (cmd === 'wc') {
      const text = args[0] ? (findFile(args[0])?.content || '') : stdinText;
      emit(`  ${text.split('\n').length} lines  ${text.trim() ? text.trim().split(/\s+/).length : 0} words  ${text.length} chars`);
    } else if (cmd === 'sort') {
      const text = args[0] ? (findFile(args[0])?.content || '') : stdinText;
      emit(text.split('\n').sort().join('\n'));
    } else if (cmd === 'uniq') {
      const text = args[0] ? (findFile(args[0])?.content || '') : stdinText;
      emit([...new Set(text.split('\n'))].join('\n'));
    } else if (cmd === 'find') {
      const kw = (args[0] || '').toLowerCase();
      VALID_FOLDERS.forEach(folder => {
        listFolder(folder).forEach(f => {
          if (!kw || f.name.toLowerCase().includes(kw)) emit(`${folder}\\${f.name}`);
        });
      });
    } else if (cmd === 'echo') {
      emit(args.join(' '));
    } else if (cmd === 'base64') {
      const dec = args[0] === '-d';
      const val = (dec ? args.slice(1).join(' ') : args.join(' ')) || stdinText;
      try { emit(dec ? decodeURIComponent(escape(atob(val.trim()))) : btoa(unescape(encodeURIComponent(val)))); }
      catch (e) { emit('base64 錯誤: ' + e.message); }
    } else if (cmd === 'sha256') {
      const val = args.join(' ') || stdinText;
      const hashBuf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(val));
      emit(Array.from(new Uint8Array(hashBuf)).map(b => b.toString(16).padStart(2, '0')).join(''));
    } else if (cmd === 'env') {
      Object.entries(envVars).forEach(([k, v]) => emit(`${k}=${v}`));
    } else if (cmd === 'export') {
      const m = args.join(' ').match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
      if (m) { envVars[m[1]] = m[2]; emit(`已設定 ${m[1]}=${m[2]}`); }
      else emit('用法: export KEY=VALUE');
    } else if (cmd === 'which') {
      const c = (args[0] || '').toLowerCase();
      emit(COMMAND_LIST.includes(c) ? `/usr/bin/${c}` : `${c}: not found`);
    } else if (cmd === 'python' || cmd === 'python3') {
      try {
        const py = await ensurePyodide(print);
        let code = '';
        if (args[0] === '-c') code = args.slice(1).join(' ');
        else if (args[0]) {
          const f = findFile(args[0]);
          if (!f) { emit(`python3: 找不到檔案 '${args[0]}'`); return buf.join('\n'); }
          code = f.content || '';
        } else {
          emit('Python 3.12 (Pyodide WASM) 已就緒。用法：python3 -c "print(2**100)" 或 python3 script.py');
          return buf.join('\n');
        }
        py.runPython(`import sys, io; _buf = io.StringIO(); sys.stdout = _buf; sys.stderr = _buf`);
        await py.runPythonAsync(code);
        const pyOut = py.runPython(`_buf.getvalue()`);
        if (pyOut) emit(pyOut.replace(/\n$/, ''));
      } catch (e) {
        emit('Python 錯誤:\n' + e.message);
      }
    } else if (cmd === 'node' || cmd === 'js') {
      let code = '';
      if (cmd === 'js') code = args.join(' ');
      else if (args[0] === '-e') code = args.slice(1).join(' ');
      else if (args[0]) {
        const f = findFile(args[0]);
        if (!f) { emit(`node: 找不到檔案 '${args[0]}'`); return buf.join('\n'); }
        code = f.content || '';
      } else { emit('Node.js V8 Web Runtime — 用法: node -e "console.log(1+1)" 或 node script.js'); return buf.join('\n'); }
      const logs = [];
      const fakeConsole = { log: (...a) => logs.push(a.map(x => typeof x === 'object' ? JSON.stringify(x) : String(x)).join(' ')), error: (...a) => logs.push('ERR: ' + a.join(' ')) };
      try {
        const fn = new Function('console', cmd === 'js' ? `return (${code})` : code);
        const r = fn(fakeConsole);
        if (logs.length) emit(logs.join('\n'));
        else if (r !== undefined) emit(typeof r === 'object' ? JSON.stringify(r, null, 2) : String(r));
      } catch (e) { emit('JS 錯誤: ' + e.message); }
    } else if (cmd === 'calc') {
      const expr = args.join(' ');
      if (!/^[0-9+\-*/().%\s^]+$/.test(expr)) emit('calc: 僅支援數值運算');
      else { try { emit(String(Function(`"use strict"; return (${expr.replace(/\^/g, '**')})`)())); } catch (e) { emit('calc 錯誤: ' + e.message); } }
    } else if (cmd === 'df') {
      const human = args.includes('-h');
      let quota = 1024 * 1024 * 1024, usage = 0;
      if (navigator.storage?.estimate) {
        try { const est = await navigator.storage.estimate(); quota = est.quota || quota; usage = est.usage || 0; } catch {}
      }
      const vfsSize = new Blob([localStorage.getItem('win11_wusper_vfs_v1') || '']).size;
      const fmt = (b) => human ? (b > 1073741824 ? (b / 1073741824).toFixed(1) + 'G' : b > 1048576 ? (b / 1048576).toFixed(1) + 'M' : Math.max(1, Math.round(b / 1024)) + 'K') : String(Math.round(b / 1024));
      emit('Filesystem      Size    Used   Avail  Use%  Mounted on');
      emit(`C: (BrowserFS)  ${fmt(quota).padStart(6)}  ${fmt(usage).padStart(6)}  ${fmt(quota - usage).padStart(6)}   ${String(Math.max(1, Math.round((usage / Math.max(1, quota)) * 100))).padStart(2)}%  /`);
      emit(`VFS (LocalDB)   ${fmt(5242880).padStart(6)}  ${fmt(vfsSize).padStart(6)}  ${fmt(5242880 - vfsSize).padStart(6)}   ${String(Math.max(1, Math.round(vfsSize / 52428.8))).padStart(2)}%  /Users/${user.name}`);
    } else if (cmd === 'free') {
      const mem = performance.memory;
      const total = mem ? Math.round(mem.jsHeapSizeLimit / 1048576) : 4096;
      const used = mem ? Math.round(mem.usedJSHeapSize / 1048576) : 128;
      emit('               total        used        free');
      emit(`Mem:         ${String(total + 'M').padStart(7)}     ${String(used + 'M').padStart(7)}     ${String((total - used) + 'M').padStart(7)}`);
    } else if (cmd === 'uname') {
      emit('Windows_NT WUSPER-PC 10.0.26100 Windows 11 Pro 24H2 x86_64 WebEngine');
    } else if (cmd === 'uptime') {
      const s = Math.floor(performance.now() / 1000);
      emit(`up ${Math.floor(s / 60)} min, ${s % 60} sec · ${getWindows().length} active windows`);
    } else if (cmd === 'ps' || cmd === 'tasklist') {
      emit('ID        Status      Title\n--------  ----------  --------------------------');
      getWindows().forEach(w => emit(`${w.id.padEnd(10)}${(w.minimized ? 'Minimized' : 'Running').padEnd(12)}${w.title}`));
    } else if (cmd === 'kill' || cmd === 'taskkill') {
      const id = args[0];
      const target = getWindows().find(w => w.id === id || w.appId === (id || '').toLowerCase());
      if (target) { closeWindow(target.id); emit(`已終止 ${target.id} (${target.title})`); }
      else emit(`kill: 找不到 '${id}'`);
    } else if (cmd === 'whoami') {
      emit(`${user.deviceName}\\${user.name}`);
    } else if (cmd === 'hostname') {
      emit(user.deviceName);
    } else if (cmd === 'date') {
      emit(new Date().toString());
    } else if (cmd === 'cal') {
      const now = new Date(), y = now.getFullYear(), m = now.getMonth();
      const first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate();
      let str = `     ${y}年 ${m + 1}月\nSu Mo Tu We Th Fr Sa\n` + '   '.repeat(first);
      for (let d = 1; d <= days; d++) str += String(d).padStart(2) + ((first + d) % 7 === 0 ? '\n' : ' ');
      emit(str);
    } else if (cmd === 'history') {
      cmdHistory.forEach((h, i) => emit(`  ${i + 1}  ${h}`));
    } else if (cmd === 'ipconfig' || cmd === 'ifconfig') {
      try {
        const r = await fetch('/api/net');
        const d = await r.json();
        emit(`Windows IP 設定\n\n無線區域網路介面卡 Wi-Fi:\n   公開 IP 位址 . . . . . : ${d.ip}\n   Cloudflare 節點 . . .  : ${d.colo} (${d.city || d.country})\n   ASN / ISP . . . . . .  : AS${d.asn} ${d.asOrganization}\n   協定 / 加密 . . . . .  : ${d.httpProtocol} / ${d.tlsVersion}`);
      } catch (e) { emit('ipconfig 錯誤: ' + e.message); }
    } else if (cmd === 'nslookup' || cmd === 'dig') {
      const domain = args[0];
      if (!domain) { emit('用法: nslookup <domain> [A|AAAA|MX|TXT]'); }
      else {
        const type = (args[1] || 'A').toUpperCase();
        try {
          let data;
          try {
            const r = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(domain)}&type=${encodeURIComponent(type)}`, { headers: { Accept: 'application/dns-json' } });
            data = await r.json();
          } catch {
            const r2 = await fetch(`/api/dns?name=${encodeURIComponent(domain)}&type=${encodeURIComponent(type)}`);
            data = await r2.json();
          }
          emit(`伺服器: 1.1.1.1 (DoH)  查詢: ${domain} (${type})`);
          if (data.Answer?.length) data.Answer.forEach(a => emit(`  ${a.name.padEnd(28)} TTL=${String(a.TTL).padEnd(6)} ${a.data}`));
          else emit('  (查無紀錄)');
        } catch (e) { emit('DNS 查詢失敗: ' + e.message); }
      }
    } else if (cmd === 'ping') {
      let count = 4, host = '';
      for (let i = 0; i < args.length; i++) {
        if ((args[i] === '-c' || args[i] === '-n') && args[i + 1]) count = Math.min(8, Math.max(1, parseInt(args[++i]) || 4));
        else if (!args[i].startsWith('-')) host = args[i];
      }
      if (!host) { emit('用法: ping [-c 次數] <主機>'); return buf.join('\n'); }
      const targetUrl = /^https?:\/\//i.test(host) ? host : `https://${host}`;
      print(`正在 Ping ${host} (優先用戶端直連)...`);
      const rtts = [];
      for (let i = 1; i <= count; i++) {
        const t0 = performance.now();
        try {
          await fetch(targetUrl, { mode: 'no-cors', cache: 'no-store' });
          const ms = Math.max(1, Math.round(performance.now() - t0));
          rtts.push(ms);
          print(`回覆自 ${host}: seq=${i} 時間=${ms}ms (Client Direct)`);
        } catch {
          try {
            const r = await fetch(`/api/ping?host=${encodeURIComponent(host)}`);
            const d = await r.json();
            if (d.ok) { rtts.push(d.rtt); print(`回覆自 ${d.host}: seq=${i} HTTP=${d.status} 時間=${d.rtt}ms (Edge)`); }
            else print('要求等候逾時。');
          } catch { print('要求等候逾時。'); }
        }
        if (i < count) await new Promise(res => setTimeout(res, 320));
      }
      if (rtts.length) {
        const min = Math.min(...rtts), max = Math.max(...rtts), avg = Math.round(rtts.reduce((a, b) => a + b, 0) / rtts.length);
        emit(`\n${host} 統計: 傳送=${count}, 收到=${rtts.length}, 最小=${min}ms, 最大=${max}ms, 平均=${avg}ms`);
      }
    } else if (cmd === 'curl' || cmd === 'wget') {
      const headOnly = args.includes('-I') || args.includes('--head');
      const target = args.find(a => !a.startsWith('-'));
      if (!target) { emit(`用法: ${cmd} [-I] <網址>`); return buf.join('\n'); }
      const fullUrl = /^https?:\/\//i.test(target) ? target : `https://${target}`;
      let bodyText = '';
      try {
        const r = await fetch(fullUrl, { method: headOnly ? 'HEAD' : 'GET' });
        if (headOnly) { emit(`HTTP ${r.status} ${r.statusText} (Client Direct)`); for (const [k, v] of r.headers.entries()) emit(`${k}: ${v}`); }
        else { bodyText = await r.text(); }
      } catch {
        const r = await fetch(`/api/fetch?url=${encodeURIComponent(fullUrl)}&method=${headOnly ? 'HEAD' : 'GET'}`);
        const d = await r.json();
        if (d.error) { emit(`${cmd} 錯誤: ${d.error}`); return buf.join('\n'); }
        if (headOnly) { emit(`HTTP ${d.status} (${d.rtt}ms Edge)`); Object.entries(d.headers || {}).forEach(([k, v]) => emit(`${k}: ${v}`)); }
        else { bodyText = d.body || ''; }
      }
      if (!headOnly && bodyText) {
        if (cmd === 'wget') {
          const fname = args[1] || (new URL(fullUrl).hostname + '.html');
          createFile(cwd, { name: fname, type: 'text', content: bodyText });
          emit(`已下載 ${bodyText.length} bytes 至 ${cwd}\\${fname}`);
        } else {
          emit(bodyText.slice(0, 2600) + (bodyText.length > 2600 ? '\n... (已截斷)' : ''));
        }
      }
    } else if (cmd === 'bsod') {
      if (window.Win11OS?.triggerBSOD) window.Win11OS.triggerBSOD();
    } else if (cmd === 'winver') {
      emit('Microsoft Windows 11 Pro Version 24H2 (OS Build 26100.2454) — windows.wusper.com');
    } else if (cmd === 'neofetch') {
      emit(`\n  ██████████  ██████████   ${user.name}@${user.deviceName}\n  ██████████  ██████████   -------------------------\n  ██████████  ██████████   OS: Windows 11 Pro 24H2 (Web)\n                           Runtime: Pyodide Python 3.12 + V8 JS\n  ██████████  ██████████   Resolution: ${window.innerWidth}x${window.innerHeight}\n  ██████████  ██████████   Browser: Google Chrome (Built-in)`);
    } else if (cmd === 'chrome') {
      openApp('chrome', { url: args[0] || '' });
      emit('正在啟動 Google Chrome...');
    } else if (cmd === 'start') {
      if (args[0]) { openApp(args[0].toLowerCase()); emit(`已啟動 ${args[0]}`); }
      else emit('用法: start <chrome|explorer|settings|notepad|calculator|paint|photos|clock|taskmanager>');
    } else {
      emit(`'${cmd}' 不是內部或外部命令。輸入 help 查看支援的指令（含 python3 / node / curl / ping / df）。`);
    }
    return buf.join('\n');
  }

  async function runLine(raw) {
    // Support chaining with && or ;
    const chains = raw.split(/\s*(?:&&|;)\s*/).filter(Boolean);
    for (const chain of chains) {
      // Support > and >> redirection
      let cmdPart = chain, redirFile = null, append = false;
      const m = chain.match(/^(.*?)\s*(>>|>)\s*([^\s]+)$/);
      if (m) { cmdPart = m[1].trim(); append = m[2] === '>>'; redirFile = m[3].trim(); }

      // Support pipes: cmd1 | cmd2 | cmd3
      const stages = cmdPart.split(/\s*\|\s*/);
      let acc = '';
      for (const st of stages) {
        acc = await execSingle(st, acc);
      }
      if (redirFile) {
        const existing = findFile(redirFile);
        if (existing) updateFile(cwd, existing.id, { content: append ? (existing.content + '\n' + acc) : acc });
        else createFile(cwd, { name: redirFile, type: 'text', content: acc });
        print(`已寫入 ${acc.length} bytes 至 ${cwd}\\${redirFile}`);
      } else if (acc) {
        print(acc);
      }
    }
  }

  input.addEventListener('keydown', async (e) => {
    if (running) return;
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (cmdHistory.length && histPos < cmdHistory.length - 1) { histPos++; input.value = cmdHistory[cmdHistory.length - 1 - histPos]; }
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (histPos > 0) { histPos--; input.value = cmdHistory[cmdHistory.length - 1 - histPos]; }
      else { histPos = -1; input.value = ''; }
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const val = input.value.trim().toLowerCase();
      if (val && !val.includes(' ')) {
        const hit = COMMAND_LIST.find(c => c.startsWith(val));
        if (hit) input.value = hit + ' ';
      }
      return;
    }
    if (e.key !== 'Enter') return;

    const raw = input.value.trim();
    print(`${promptEl.textContent} ${raw}`);
    input.value = '';
    histPos = -1;
    if (!raw) return;
    cmdHistory.push(raw);

    setBusy(true);
    try { await runLine(raw); }
    finally { setBusy(false); }
  });
}
