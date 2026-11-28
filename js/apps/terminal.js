import { listFolder } from '../fs.js';
import { getUserProfile } from '../oobe.js';

export function renderTerminal(body, win, openApp) {
  const user = getUserProfile();
  let cwd = 'Desktop';

  body.innerHTML = `
    <div class="term-app">
      <div class="term-output">Windows PowerShell (Web Edition)
Copyright (C) Microsoft Corporation. All rights reserved.

輸入 <span style="color:#60cdff;">help</span> 查看可用指令，或輸入 <span style="color:#60cdff;">neofetch</span> 查看系統資訊。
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

  input.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    const raw = input.value.trim();
    print(`${promptEl.textContent} ${raw}`);
    input.value = '';
    if (!raw) return;

    const [cmd, ...args] = raw.split(/\s+/);
    const c = cmd.toLowerCase();

    if (c === 'help') {
      print(`可用指令：
  help           顯示此說明
  ls / dir       列出目前資料夾檔案
  cd <folder>    切換資料夾 (Desktop, Documents, Downloads, Pictures)
  cat <name>     讀取文字檔內容
  echo <text>    輸出文字
  whoami         顯示目前使用者
  date           顯示目前日期與時間
  winver         顯示 Windows 11 版本
  neofetch       顯示系統規格圖示
  chrome [url]   啟動 Google Chrome
  cls / clear    清除畫面`);
    } else if (c === 'cls' || c === 'clear') {
      out.textContent = '';
    } else if (c === 'ls' || c === 'dir') {
      const items = listFolder(cwd);
      print(items.length ? items.map(i => `  ${i.type === 'image' ? '[IMG]' : '[TXT]'}  ${i.name}`).join('\n') : '  (空資料夾)');
    } else if (c === 'cd') {
      const target = args[0] || 'Desktop';
      const valid = ['Desktop', 'Documents', 'Downloads', 'Pictures', 'Music', 'Videos'];
      const match = valid.find(v => v.toLowerCase() === target.toLowerCase());
      if (match) {
        cwd = match;
        promptEl.textContent = `PS C:\\Users\\${user.name}\\${cwd}>`;
      } else {
        print(`cd: 找不到路徑 '${target}'`);
      }
    } else if (c === 'cat' || c === 'type') {
      const q = args.join(' ').toLowerCase();
      const f = listFolder(cwd).find(i => i.name.toLowerCase().includes(q));
      if (f && f.type === 'text') print(f.content);
      else print(`找不到文字檔：${args.join(' ')}`);
    } else if (c === 'echo') {
      print(args.join(' '));
    } else if (c === 'whoami') {
      print(`${user.deviceName}\\${user.name}`);
    } else if (c === 'date') {
      print(new Date().toString());
    } else if (c === 'winver') {
      print('Microsoft Windows 11 Pro Version 24H2 (OS Build 26100.2454) — windows.wusper.com');
    } else if (c === 'neofetch') {
      print(`
  ██████████  ██████████   ${user.name}@${user.deviceName}
  ██████████  ██████████   -------------------------
  ██████████  ██████████   OS: Windows 11 Pro 24H2 (Web)
                           Host: windows.wusper.com
  ██████████  ██████████   Shell: PowerShell Web 7.4
  ██████████  ██████████   UI: Fluent Design (Mica / Acrylic)
  ██████████  ██████████   Browser: Google Chrome (Built-in)
`);
    } else if (c === 'chrome') {
      openApp('chrome', { url: args[0] || '' });
      print('正在啟動 Google Chrome...');
    } else {
      print(`'${cmd}' 不是內部或外部命令。請輸入 help 查看可用指令。`);
    }
  });
}
