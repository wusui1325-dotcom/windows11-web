import { playStartupChime } from './sounds.js?v=20261128h';

const OOBE_KEY = 'win11_wusper_oobe_done_v1';
const USER_KEY = 'win11_wusper_user_v1';

export function getUserProfile() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return { name: 'Wusper', region: '香港特別行政區', keyboard: '繁體中文 (香港)', deviceName: 'WUSPER-PC', pin: '' };
}

export function saveUserProfile(patch) {
  const cur = { ...getUserProfile(), ...patch };
  localStorage.setItem(USER_KEY, JSON.stringify(cur));
  return cur;
}

export function isOobeDone() {
  return localStorage.getItem(OOBE_KEY) === '1';
}

export function resetOobe() {
  localStorage.removeItem(OOBE_KEY);
}

const ILLUSTRATIONS = {
  globe: `<svg viewBox="0 0 180 180" width="180" height="180">
    <defs><linearGradient id="g1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#38bdf8"/><stop offset="1" stop-color="#0067c0"/></linearGradient></defs>
    <circle cx="90" cy="90" r="68" fill="url(#g1)" opacity="0.16"/>
    <circle cx="90" cy="90" r="52" fill="none" stroke="url(#g1)" stroke-width="5"/>
    <ellipse cx="90" cy="90" rx="25" ry="52" fill="none" stroke="url(#g1)" stroke-width="4"/>
    <line x1="38" y1="90" x2="142" y2="90" stroke="url(#g1)" stroke-width="4"/>
    <path d="M46 64 Q90 76 134 64" fill="none" stroke="url(#g1)" stroke-width="3.5"/>
    <path d="M46 116 Q90 104 134 116" fill="none" stroke="url(#g1)" stroke-width="3.5"/>
  </svg>`,
  keyboard: `<svg viewBox="0 0 180 180" width="180" height="180">
    <rect x="20" y="52" width="140" height="78" rx="14" fill="#e0f2fe" stroke="#0067c0" stroke-width="4.5"/>
    <g fill="#0067c0" opacity="0.8">
      <rect x="34" y="68" width="14" height="12" rx="3"/><rect x="54" y="68" width="14" height="12" rx="3"/>
      <rect x="74" y="68" width="14" height="12" rx="3"/><rect x="94" y="68" width="14" height="12" rx="3"/>
      <rect x="114" y="68" width="14" height="12" rx="3"/><rect x="134" y="68" width="14" height="12" rx="3"/>
      <rect x="34" y="88" width="18" height="12" rx="3"/><rect x="58" y="88" width="14" height="12" rx="3"/>
      <rect x="78" y="88" width="14" height="12" rx="3"/><rect x="98" y="88" width="14" height="12" rx="3"/>
      <rect x="118" y="88" width="30" height="12" rx="3"/>
      <rect x="54" y="108" width="72" height="10" rx="3"/>
    </g>
  </svg>`,
  user: `<svg viewBox="0 0 180 180" width="180" height="180">
    <circle cx="90" cy="90" r="68" fill="#e0f2fe"/>
    <circle cx="90" cy="70" r="24" fill="#0067c0"/>
    <path d="M46 136c4-24 22-36 44-36s40 12 44 36" fill="#0067c0" opacity="0.88"/>
  </svg>`,
  shield: `<svg viewBox="0 0 180 180" width="180" height="180">
    <path d="M90 22 L144 44 V88 C144 124 120 148 90 160 C60 148 36 124 36 88 V44 Z" fill="#e0f2fe" stroke="#0067c0" stroke-width="5"/>
    <path d="M68 92 L84 108 L116 74" fill="none" stroke="#0067c0" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`
};

export function runBootSequence({ forceOobe = false, onComplete }) {
  const bootEl = document.getElementById('boot-screen');
  const bootText = document.getElementById('boot-status-text');
  bootEl.classList.remove('hidden', 'fade-out');
  bootText.textContent = '';

  const needOobe = forceOobe || !isOobeDone();

  setTimeout(() => {
    if (needOobe) bootText.textContent = '請稍候...';
  }, 900);

  setTimeout(() => {
    bootEl.classList.add('fade-out');
    setTimeout(() => {
      bootEl.classList.add('hidden');
      if (needOobe) {
        startOobeWizard(onComplete);
      } else {
        onComplete('lock');
      }
    }, 550);
  }, needOobe ? 2100 : 1500);
}

function startOobeWizard(onComplete) {
  const oobeScreen = document.getElementById('oobe-screen');
  const oobeCard = document.getElementById('oobe-card');
  const hiScreen = document.getElementById('oobe-hi-screen');
  const illEl = document.getElementById('oobe-illustration');
  const contentEl = document.getElementById('oobe-step-content');
  const nextBtn = document.getElementById('oobe-next-btn');
  const backBtn = document.getElementById('oobe-back-btn');
  const skipBtn = document.getElementById('oobe-skip-btn');

  oobeScreen.classList.remove('hidden');
  oobeCard.classList.remove('hidden');
  hiScreen.classList.add('hidden');

  const draft = getUserProfile();
  let step = 0;

  const regions = ['香港特別行政區', '台灣', '新加坡', '日本', '美國', '英國', '加拿大'];
  const keyboards = ['繁體中文 (倉頡 / 速成 / 注音)', '美式鍵盤 (US QWERTY)', '日文 (IME)', '簡體中文 (微軟拼音)'];

  function renderStep() {
    backBtn.classList.toggle('hidden', step === 0);
    // Retrigger slide animation
    contentEl.style.animation = 'none';
    contentEl.offsetHeight;
    contentEl.style.animation = '';

    if (step === 0) {
      illEl.innerHTML = ILLUSTRATIONS.globe;
      nextBtn.textContent = '是';
      contentEl.innerHTML = `
        <h2 class="oobe-title">這是正確的國家或地區嗎？</h2>
        <p class="oobe-subtitle">這將會用來設定你的時區、語言與系統地區偏好。</p>
        <div class="oobe-list" id="oobe-region-list">
          ${regions.map(r => `<div class="oobe-list-item ${draft.region === r ? 'selected' : ''}" data-val="${r}"><span>${r}</span>${draft.region === r ? '<span>✓</span>' : ''}</div>`).join('')}
        </div>
      `;
      contentEl.querySelectorAll('.oobe-list-item').forEach(el => {
        el.onclick = () => {
          draft.region = el.dataset.val;
          renderStep();
        };
      });
    } else if (step === 1) {
      illEl.innerHTML = ILLUSTRATIONS.keyboard;
      nextBtn.textContent = '是';
      contentEl.innerHTML = `
        <h2 class="oobe-title">這是正確的鍵盤配置或輸入法嗎？</h2>
        <p class="oobe-subtitle">你隨時可以在工作列右下角切換輸入法。</p>
        <div class="oobe-list">
          ${keyboards.map(k => `<div class="oobe-list-item ${draft.keyboard === k ? 'selected' : ''}" data-val="${k}"><span>${k}</span>${draft.keyboard === k ? '<span>✓</span>' : ''}</div>`).join('')}
        </div>
      `;
      contentEl.querySelectorAll('.oobe-list-item').forEach(el => {
        el.onclick = () => {
          draft.keyboard = el.dataset.val;
          renderStep();
        };
      });
    } else if (step === 2) {
      illEl.innerHTML = ILLUSTRATIONS.user;
      nextBtn.textContent = '下一步';
      contentEl.innerHTML = `
        <h2 class="oobe-title">設定你的 Windows 11 帳戶</h2>
        <p class="oobe-subtitle">輸入要顯示在登入畫面與開始功能表的使用者名稱。</p>
        <label style="font-size:12.5px;color:#555;margin-bottom:6px;display:block;">使用者名稱</label>
        <input id="oobe-name-input" class="oobe-input" type="text" value="${draft.name}" maxlength="24" placeholder="例如：Wusper" />
        <label style="font-size:12.5px;color:#555;margin-bottom:6px;display:block;">裝置名稱</label>
        <input id="oobe-device-input" class="oobe-input" type="text" value="${draft.deviceName}" maxlength="24" placeholder="例如：WUSPER-PC" />
        <p style="font-size:12px;color:#666;">資料僅儲存在你的瀏覽器本機 (localStorage)，不會上傳至任何伺服器。</p>
      `;
    } else if (step === 3) {
      illEl.innerHTML = ILLUSTRATIONS.shield;
      nextBtn.textContent = '接受';
      contentEl.innerHTML = `
        <h2 class="oobe-title">選擇你裝置的隱私權設定</h2>
        <p class="oobe-subtitle">你可以自訂以下體驗選項，隨時都能在「設定」中更改。</p>
        <div class="oobe-toggle-row">
          <div><strong>位置服務</strong><small>讓天氣小工具顯示你的即時天氣</small></div>
          <label class="win-switch"><input type="checkbox" checked /><span class="win-switch-track"></span></label>
        </div>
        <div class="oobe-toggle-row">
          <div><strong>Fluent 動態視覺與毛玻璃</strong><small>啟用 Windows 11 Mica / Acrylic 視窗特效</small></div>
          <label class="win-switch"><input type="checkbox" checked /><span class="win-switch-track"></span></label>
        </div>
        <div class="oobe-toggle-row">
          <div><strong>系統開機與通知音效</strong><small>在登入與系統提示時播放 Windows 11 音效</small></div>
          <label class="win-switch"><input type="checkbox" checked /><span class="win-switch-track"></span></label>
        </div>
      `;
    }
  }

  function finishOobe() {
    saveUserProfile(draft);
    localStorage.setItem(OOBE_KEY, '1');
    oobeCard.classList.add('hidden');
    playFirstLogonAnimation(() => {
      oobeScreen.classList.add('hidden');
      onComplete('desktop');
    });
  }

  nextBtn.onclick = () => {
    if (step === 2) {
      const n = document.getElementById('oobe-name-input')?.value.trim();
      const d = document.getElementById('oobe-device-input')?.value.trim();
      if (n) draft.name = n;
      if (d) draft.deviceName = d;
    }
    if (step < 3) {
      step++;
      renderStep();
    } else {
      finishOobe();
    }
  };

  backBtn.onclick = () => {
    if (step > 0) {
      step--;
      renderStep();
    }
  };

  skipBtn.onclick = () => {
    finishOobe();
  };

  renderStep();
}

function playFirstLogonAnimation(done) {
  const hiScreen = document.getElementById('oobe-hi-screen');
  const titleEl = document.getElementById('oobe-hi-title');
  const subEl = document.getElementById('oobe-hi-sub');
  hiScreen.classList.remove('hidden');

  const messages = [
    { t: '嗨', s: '', ms: 1300 },
    { t: '正在為你準備就緒', s: '正在套用你的個人化設定...', ms: 1800 },
    { t: '這可能需要幾分鐘的時間', s: '正在啟動 Windows 11 桌面與 Chrome...', ms: 1700 },
    { t: '就快好了', s: '', ms: 1100 }
  ];

  let idx = 0;
  function showNext() {
    if (idx >= messages.length) {
      playStartupChime();
      hiScreen.style.transition = 'opacity 0.6s ease';
      hiScreen.style.opacity = '0';
      setTimeout(() => {
        hiScreen.classList.add('hidden');
        hiScreen.style.opacity = '';
        done();
      }, 600);
      return;
    }
    const m = messages[idx++];
    titleEl.classList.add('fade');
    subEl.style.opacity = '0';
    setTimeout(() => {
      titleEl.textContent = m.t;
      subEl.textContent = m.s;
      titleEl.classList.remove('fade');
      subEl.style.opacity = '1';
      setTimeout(showNext, m.ms);
    }, 320);
  }

  titleEl.textContent = messages[0].t;
  subEl.textContent = '';
  idx = 1;
  setTimeout(showNext, messages[0].ms);
}
