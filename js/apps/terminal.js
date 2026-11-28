import { listFolder, createFile, updateFile, deleteFile } from '../fs.js';
import { getUserProfile } from '../oobe.js';
import { getWindows, closeWindow } from '../wm.js';

const VALID_FOLDERS = ['Desktop', 'Documents', 'Downloads', 'Pictures', 'Music', 'Videos', 'RecycleBin'];
const COMMAND_LIST = [
  'help', 'ls', 'dir', 'cd', 'pwd', 'cat', 'type', 'touch', 'rm', 'del', 'echo', 'grep', 'wc', 'tree',
  'df', 'free', 'uname', 'uptime', 'ps', 'tasklist', 'kill', 'whoami', 'hostname', 'date', 'cal',
  'curl', 'ping', 'nslookup', 'dig', 'ipconfig', 'ifconfig', 'neofetch', 'winver',
  'calc', 'js', 'chrome', 'start', 'history', 'cls', 'clear', 'exit'
];

export function renderTerminal(body, win, openApp) {
  const user = getUserProfile();
  let cwd = 'Desktop';
  const cmdHistory = [];
  let histPos = -1;
  let running = false;

  body.innerHTML = `
    <div class="term-app">
      <div class="term-output">Windows PowerShell 7.4 (Web Edition)
Copyright (C) Microsoft Corporation. All rights reserved.

輸入 <span style="color:#60cdff;">help</span> 查看所有指令，支援真實網路與系統指令：<span style="color:#60cdff;">curl</span>、<span style="color:#60cdff;">ping</span>、<span style="color:#60cdff;">nslookup</span>、<span style="color:#60cdff;">df -h</span>、<span style="color:#60cdff;">ipconfig</span>、<span style="color:#60cdff;">neofetch</span>。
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
    out.textContent += text + '\n';
    term.scrollTop = term.scrollHeight;
  }

  function setBusy(b) {
    running = b;
    input.disabled = b;
    if (!b) setTimeout(() => input.focus(), 20);
  }

  async function runCommand(raw) {
    // Handle output redirection: echo hello > file.txt
    const redirMatch = raw.match(/^(.*?)\s*>\s*([^\s]+)$/);
    if (redirMatch) {
      const left = redirMatch[1].trim();
      const targetName = redirMatch[2].trim();
      if (left.toLowerCase().startsWith('echo ')) {
        const content = left.slice(5).replace(/^["']|["']$/g, '');
        const existing = listFolder(cwd).find(f => f.name.toLowerCase() === targetName.toLowerCase());
        if (existing) updateFile(cwd, existing.id, { content });
        else createFile(cwd, { name: targetName, type: 'text', content });
        print(`已寫入 ${content.length} bytes 至 ${cwd}\\${targetName}`);
        return;
      }
    }

    const parts = raw.match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g) || [];
    const cmd = (parts[0] || '').toLowerCase();
    const args = parts.slice(1).map(s => s.replace(/^["']|["']$/g, ''));

    if (cmd === 'help') {
      print(`可用指令分類：
  [檔案系統]  ls / dir, cd <dir>, pwd, cat / type <file>, touch <file>, rm / del <file>,
              echo <text> [> file], grep <kw> <file>, wc <file>, tree
  [網路指令]  curl [-I] <url>     真實抓取網頁 (優先用戶端直連，CORS 受限自動走 Edge)
              ping [-c N] <host>  真實測量延遲 (優先用戶端直連測速)
              nslookup / dig <domain>  真實 DoH DNS 解析
              ipconfig / ifconfig 查詢目前公開 IP 與 Cloudflare Edge 節點
  [系統監控]  df [-h], free, ps / tasklist, kill <win_id>, uname -a, uptime,
              whoami, hostname, date, cal, winver, neofetch
  [工具應用]  calc <算式>, js <程式碼>, chrome [url], start <app>, history, cls, exit`);
    } else if (cmd === 'cls' || cmd === 'clear') {
      out.textContent = '';
    } else if (cmd === 'exit') {
      closeWindow(win.id);
    } else if (cmd === 'pwd') {
      print(`C:\\Users\\${user.name}\\${cwd}`);
    } else if (cmd === 'ls' || cmd === 'dir') {
      const items = listFolder(cwd);
      if (!items.length) { print('  (空資料夾)'); return; }
      print(`  目錄: C:\\Users\\${user.name}\\${cwd}\n`);
      print('  Mode      Length   Name');
      print('  ----      ------   ----');
      items.forEach(i => {
        const len = i.type === 'text' ? (i.content || '').length : (i.src || '').length;
        const mode = i.type === 'image' ? '-a--i-' : '-a----';
        print(`  ${mode}  ${String(len).padStart(8)}   ${i.name}`);
      });
    } else if (cmd === 'tree') {
      print(`C:\\Users\\${user.name}`);
      VALID_FOLDERS.forEach((f, idx) => {
        const items = listFolder(f);
        const branch = idx === VALID_FOLDERS.length - 1 ? '└── ' : '├── ';
        print(`${branch}${f} (${items.length})`);
        items.forEach(it => print(`│   ├── ${it.name}`));
      });
    } else if (cmd === 'cd') {
      const target = (args[0] || 'Desktop').replace(/^[/\\~]+/, '');
      if (target === '..') { cwd = 'Desktop'; }
      else {
        const match = VALID_FOLDERS.find(v => v.toLowerCase() === target.toLowerCase());
        if (match) cwd = match;
        else { print(`cd: 找不到路徑 '${args[0]}'（可用：${VALID_FOLDERS.join(', ')}）`); return; }
      }
      promptEl.textContent = `PS C:\\Users\\${user.name}\\${cwd}>`;
    } else if (cmd === 'touch') {
      if (!args[0]) { print('用法: touch <檔名>'); return; }
      createFile(cwd, { name: args[0], type: 'text', content: '' });
      print(`已建立檔案：${args[0]}`);
    } else if (cmd === 'cat' || cmd === 'type') {
      if (!args[0]) { print('用法: cat <檔名>'); return; }
      const q = args.join(' ').toLowerCase();
      const f = listFolder(cwd).find(i => i.name.toLowerCase().includes(q));
      if (f && f.type === 'text') print(f.content);
      else print(`cat: 找不到文字檔 '${args.join(' ')}'`);
    } else if (cmd === 'rm' || cmd === 'del') {
      if (!args[0]) { print('用法: rm <檔名>'); return; }
      const q = args.join(' ').toLowerCase();
      const f = listFolder(cwd).find(i => i.name.toLowerCase().includes(q));
      if (f) { deleteFile(cwd, f.id); print(`已移至資源回收筒：${f.name}`); }
      else print(`rm: 找不到 '${args.join(' ')}'`);
    } else if (cmd === 'grep') {
      if (args.length < 2) { print('用法: grep <關鍵字> <檔名>'); return; }
      const kw = args[0].toLowerCase();
      const f = listFolder(cwd).find(i => i.name.toLowerCase().includes(args[1].toLowerCase()));
      if (!f || f.type !== 'text') { print(`grep: 找不到 '${args[1]}'`); return; }
      const hits = (f.content || '').split('\n').filter(l => l.toLowerCase().includes(kw));
      print(hits.length ? hits.join('\n') : '(無符合結果)');
    } else if (cmd === 'wc') {
      const f = listFolder(cwd).find(i => i.name.toLowerCase().includes((args[0] || '').toLowerCase()));
      if (!f || f.type !== 'text') { print('用法: wc <檔名>'); return; }
      const c = f.content || '';
      print(`  ${c.split('\n').length} lines, ${c.trim() ? c.trim().split(/\s+/).length : 0} words, ${c.length} chars  ${f.name}`);
    } else if (cmd === 'echo') {
      print(args.join(' '));
    } else if (cmd === 'df') {
      const human = args.includes('-h');
      let quota = 1024 * 1024 * 1024, usage = 0;
      if (navigator.storage && navigator.storage.estimate) {
        try {
          const est = await navigator.storage.estimate();
          quota = est.quota || quota;
          usage = est.usage || 0;
        } catch {}
      }
      const vfsSize = new Blob([localStorage.getItem('win11_wusper_vfs_v1') || '']).size;
      const fmt = (b) => human ? (b > 1073741824 ? (b / 1073741824).toFixed(1) + 'G' : b > 1048576 ? (b / 1048576).toFixed(1) + 'M' : Math.max(1, Math.round(b / 1024)) + 'K') : String(Math.round(b / 1024));
      const pct = Math.max(1, Math.round((usage / Math.max(1, quota)) * 100));
      print('Filesystem      Size    Used   Avail  Use%  Mounted on');
      print(`C: (BrowserFS)  ${fmt(quota).padStart(6)}  ${fmt(usage).padStart(6)}  ${fmt(quota - usage).padStart(6)}   ${String(pct).padStart(2)}%  /`);
      print(`VFS (LocalDB)   ${fmt(5242880).padStart(6)}  ${fmt(vfsSize).padStart(6)}  ${fmt(5242880 - vfsSize).padStart(6)}   ${Math.max(1, Math.round(vfsSize / 52428.8)).toString().padStart(2)}%  /Users/${user.name}`);
    } else if (cmd === 'free') {
      const mem = performance.memory;
      const total = mem ? Math.round(mem.jsHeapSizeLimit / 1048576) : 4096;
      const used = mem ? Math.round(mem.usedJSHeapSize / 1048576) : 128;
      print('               total        used        free');
      print(`Mem:         ${String(total + 'M').padStart(7)}     ${String(used + 'M').padStart(7)}     ${String((total - used) + 'M').padStart(7)}`);
    } else if (cmd === 'uname') {
      print('Windows_NT WUSPER-PC 10.0.26100 Windows 11 Pro 24H2 x86_64 WebEngine');
    } else if (cmd === 'uptime') {
      const secs = Math.floor(performance.now() / 1000);
      print(`up ${Math.floor(secs / 60)} min, ${secs % 60} sec · ${getWindows().length} active windows`);
    } else if (cmd === 'ps' || cmd === 'tasklist') {
      print('ID        Status      Title');
      print('--------  ----------  --------------------------');
      getWindows().forEach(w => print(`${w.id.padEnd(10)}${(w.minimized ? 'Minimized' : 'Running').padEnd(12)}${w.title}`));
    } else if (cmd === 'kill' || cmd === 'taskkill') {
      const id = args[0];
      if (!id) { print('用法: kill <win_id>（先用 ps 查詢 ID）'); return; }
      const target = getWindows().find(w => w.id === id || w.appId === id.toLowerCase());
      if (target) { closeWindow(target.id); print(`已終止視窗 ${target.id} (${target.title})`); }
      else print(`找不到程序：${id}`);
    } else if (cmd === 'whoami') {
      print(`${user.deviceName}\\${user.name}`);
    } else if (cmd === 'hostname') {
      print(user.deviceName);
    } else if (cmd === 'date') {
      print(new Date().toString());
    } else if (cmd === 'cal') {
      const now = new Date();
      const y = now.getFullYear(), m = now.getMonth();
      const first = new Date(y, m, 1).getDay();
      const days = new Date(y, m + 1, 0).getDate();
      let str = `     ${y}年 ${m + 1}月\nSu Mo Tu We Th Fr Sa\n` + '   '.repeat(first);
      for (let d = 1; d <= days; d++) {
        str += String(d).padStart(2) + ((first + d) % 7 === 0 ? '\n' : ' ');
      }
      print(str);
    } else if (cmd === 'history') {
      cmdHistory.forEach((h, i) => print(`  ${i + 1}  ${h}`));
    } else if (cmd === 'calc') {
      const expr = args.join(' ');
      if (!/^[0-9+\-*/().%\s^]+$/.test(expr)) { print('calc: 僅支援數值四則運算'); return; }
      try { print(String(Function(`"use strict"; return (${expr.replace(/\^/g, '**')})`)())); }
      catch (e) { print('calc 錯誤: ' + e.message); }
    } else if (cmd === 'js') {
      try {
        const res = Function(`"use strict"; return (${args.join(' ')})`)();
        print(typeof res === 'object' ? JSON.stringify(res, null, 2) : String(res));
      } catch (e) { print('JS 錯誤: ' + e.message); }
    } else if (cmd === 'ipconfig' || cmd === 'ifconfig') {
      print('正在查詢網路介面與邊緣節點...');
      try {
        const r = await fetch('/api/net');
        const d = await r.json();
        print(`Windows IP 設定\n\n無線區域網路介面卡 Wi-Fi:\n   公開 IPv4/IPv6 位址 . . . . : ${d.ip}\n   Cloudflare 邊緣節點 . . . . : ${d.colo} (${d.city || d.country})\n   ASN / ISP . . . . . . . . . : AS${d.asn} ${d.asOrganization}\n   協定 / 加密 . . . . . . . . : ${d.httpProtocol} / ${d.tlsVersion}`);
      } catch (e) { print('無法取得網路資訊: ' + e.message); }
    } else if (cmd === 'nslookup' || cmd === 'dig') {
      const domain = args[0];
      if (!domain) { print('用法: nslookup <domain> [A|AAAA|MX|TXT|CNAME]'); return; }
      const type = (args[1] || 'A').toUpperCase();
      print(`伺服器:  one.one.one.one (1.1.1.1 DoH)\n查詢:    ${domain} (${type})\n`);
      try {
        let data;
        try {
          const r = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(domain)}&type=${encodeURIComponent(type)}`, { headers: { Accept: 'application/dns-json' } });
          data = await r.json();
        } catch {
          const r2 = await fetch(`/api/dns?name=${encodeURIComponent(domain)}&type=${encodeURIComponent(type)}`);
          data = await r2.json();
        }
        if (data.Answer && data.Answer.length) {
          data.Answer.forEach(a => print(`  ${a.name.padEnd(28)} TTL=${String(a.TTL).padEnd(6)} ${a.data}`));
        } else {
          print('  (查無紀錄)');
        }
      } catch (e) { print('DNS 查詢失敗: ' + e.message); }
    } else if (cmd === 'ping') {
      let count = 4;
      let host = '';
      for (let i = 0; i < args.length; i++) {
        if ((args[i] === '-c' || args[i] === '-n') && args[i + 1]) { count = Math.min(8, Math.max(1, parseInt(args[++i]) || 4)); }
        else if (!args[i].startsWith('-')) host = args[i];
      }
      if (!host) { print('用法: ping [-c 次數] <主機或網址>  例如: ping wusper.com'); return; }
      const targetUrl = /^https?:\/\//i.test(host) ? host : `https://${host}`;
      print(`正在 Ping ${host} (優先使用用戶端直連測速)...`);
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
            if (d.ok) {
              rtts.push(d.rtt);
              print(`回覆自 ${d.host}: seq=${i} HTTP=${d.status} 時間=${d.rtt}ms (Edge)`);
            } else {
              print(`要求等候逾時 (${d.error || 'unreachable'})`);
            }
          } catch {
            print('要求等候逾時。');
          }
        }
        if (i < count) await new Promise(res => setTimeout(res, 350));
      }
      if (rtts.length) {
        const min = Math.min(...rtts), max = Math.max(...rtts);
        const avg = Math.round(rtts.reduce((a, b) => a + b, 0) / rtts.length);
        print(`\n${host} 的 Ping 統計資料:\n    封包: 已傳送 = ${count}，已收到 = ${rtts.length}，已遺失 = ${count - rtts.length}\n    來回行程時間: 最小值 = ${min}ms，最大值 = ${max}ms，平均 = ${avg}ms`);
      }
    } else if (cmd === 'curl') {
      const headOnly = args.includes('-I') || args.includes('--head');
      const target = args.find(a => !a.startsWith('-'));
      if (!target) { print('用法: curl [-I] <網址>  例如: curl wusper.com'); return; }
      const fullUrl = /^https?:\/\//i.test(target) ? target : `https://${target}`;
      print(`正在請求 ${fullUrl} ...`);
      // Try client-side fetch first (avoids CF 429), fallback to /api/fetch if CORS blocks
      try {
        const r = await fetch(fullUrl, { method: headOnly ? 'HEAD' : 'GET' });
        print(`HTTP ${r.status} ${r.statusText} (Client Direct)`);
        if (headOnly) {
          for (const [k, v] of r.headers.entries()) print(`${k}: ${v}`);
        } else {
          const txt = await r.text();
          print(txt.slice(0, 2200) + (txt.length > 2200 ? '\n... (已截斷)' : ''));
        }
      } catch {
        try {
          const r = await fetch(`/api/fetch?url=${encodeURIComponent(fullUrl)}&method=${headOnly ? 'HEAD' : 'GET'}`);
          const d = await r.json();
          if (d.error) { print('curl 錯誤: ' + d.error); return; }
          print(`HTTP ${d.status} ${d.statusText || ''} (${d.rtt}ms via Edge Fallback)`);
          if (headOnly) {
            Object.entries(d.headers || {}).forEach(([k, v]) => print(`${k}: ${v}`));
          } else {
            const b = d.body || '';
            print(b.slice(0, 2200) + (b.length > 2200 ? '\n... (已截斷)' : ''));
          }
        } catch (e2) {
          print('curl 失敗: ' + e2.message);
        }
      }
    } else if (cmd === 'winver') {
      print('Microsoft Windows 11 Pro Version 24H2 (OS Build 26100.2454) — windows.wusper.com');
    } else if (cmd === 'neofetch') {
      print(`
  ██████████  ██████████   ${user.name}@${user.deviceName}
  ██████████  ██████████   -------------------------
  ██████████  ██████████   OS: Windows 11 Pro 24H2 (Web)
                           Host: windows.wusper.com
  ██████████  ██████████   Shell: PowerShell 7.4 Web
  ██████████  ██████████   Resolution: ${window.innerWidth}x${window.innerHeight}
  ██████████  ██████████   Browser: Google Chrome (Built-in)
`);
    } else if (cmd === 'chrome') {
      openApp('chrome', { url: args[0] || '' });
      print('正在啟動 Google Chrome...');
    } else if (cmd === 'start') {
      const app = (args[0] || '').toLowerCase();
      if (app) { openApp(app); print(`已嘗試啟動 ${app}`); }
      else print('用法: start <chrome|explorer|settings|notepad|calculator|paint|photos|clock|taskmanager>');
    } else {
      print(`'${cmd}' 不是內部或外部命令。請輸入 help 查看可用指令。`);
    }
  }

  input.addEventListener('keydown', async (e) => {
    if (running) return;
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (cmdHistory.length && histPos < cmdHistory.length - 1) {
        histPos++;
        input.value = cmdHistory[cmdHistory.length - 1 - histPos];
      }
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
    try { await runCommand(raw); }
    finally { setBusy(false); }
  });
}
