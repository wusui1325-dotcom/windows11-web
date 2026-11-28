import { playStartupChime } from './sounds.js?v=20261128j';
import { getLang, setLang, t } from './i18n.js?v=20261128j';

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
    if (needOobe) bootText.textContent = getLang() === 'en' ? 'Just a moment...' : '請稍候...';
  }, 900);

  setTimeout(() => {
    bootEl.classList.add('fade-out');
    setTimeout(() => {
      bootEl.classList.add('hidden');
      if (needOobe) startOobeWizard(onComplete);
      else onComplete('lock');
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

  const langChoices = [
    { code: 'zh-TW', label: '繁體中文 (香港 / 台灣)' },
    { code: 'zh-CN', label: '简体中文 (中国大陆)' },
    { code: 'en', label: 'English (United States)' }
  ];
  const regions = ['香港特別行政區', '台灣', '中国大陆', '新加坡', '日本', 'United States', 'United Kingdom'];
  const keyboards = ['繁體中文 (倉頡 / 速成 / 注音)', '简体中文 (微软拼音)', 'US Keyboard (QWERTY)', '日本語 (IME)'];

  function renderStep() {
    backBtn.classList.toggle('hidden', step === 0);
    backBtn.textContent = t('oobeBack');
    skipBtn.textContent = t('oobeSkip');

    contentEl.style.animation = 'none';
    contentEl.offsetHeight;
    contentEl.style.animation = '';

    if (step === 0) {
      const curL = getLang();
      illEl.innerHTML = ILLUSTRATIONS.globe;
      nextBtn.textContent = t('oobeNext');
      contentEl.innerHTML = `
        <h2 class="oobe-title">${t('oobeLangTitle')}</h2>
        <p class="oobe-subtitle">${t('oobeLangSub')}</p>
        <div class="oobe-list">
          ${langChoices.map(lc => `<div class="oobe-list-item ${curL === lc.code ? 'selected' : ''}" data-lang="${lc.code}"><span>${lc.label}</span>${curL === lc.code ? '<span>✓</span>' : ''}</div>`).join('')}
        </div>
      `;
      contentEl.querySelectorAll('[data-lang]').forEach(el => {
        el.onclick = () => {
          setLang(el.dataset.lang);
          renderStep();
        };
      });
    } else if (step === 1) {
      illEl.innerHTML = ILLUSTRATIONS.globe;
      nextBtn.textContent = t('oobeYes');
      contentEl.innerHTML = `
        <h2 class="oobe-title">${t('oobeRegionTitle')}</h2>
        <p class="oobe-subtitle">${t('oobeRegionSub')}</p>
        <div class="oobe-list">
          ${regions.map(r => `<div class="oobe-list-item ${draft.region === r ? 'selected' : ''}" data-val="${r}"><span>${r}</span>${draft.region === r ? '<span>✓</span>' : ''}</div>`).join('')}
        </div>
      `;
      contentEl.querySelectorAll('.oobe-list-item').forEach(el => {
        el.onclick = () => { draft.region = el.dataset.val; renderStep(); };
      });
    } else if (step === 2) {
      illEl.innerHTML = ILLUSTRATIONS.keyboard;
      nextBtn.textContent = t('oobeYes');
      contentEl.innerHTML = `
        <h2 class="oobe-title">${t('oobeKbTitle')}</h2>
        <p class="oobe-subtitle">${t('oobeKbSub')}</p>
        <div class="oobe-list">
          ${keyboards.map(k => `<div class="oobe-list-item ${draft.keyboard === k ? 'selected' : ''}" data-val="${k}"><span>${k}</span>${draft.keyboard === k ? '<span>✓</span>' : ''}</div>`).join('')}
        </div>
      `;
      contentEl.querySelectorAll('.oobe-list-item').forEach(el => {
        el.onclick = () => { draft.keyboard = el.dataset.val; renderStep(); };
      });
    } else if (step === 3) {
      illEl.innerHTML = ILLUSTRATIONS.user;
      nextBtn.textContent = t('oobeNext');
      contentEl.innerHTML = `
        <h2 class="oobe-title">${t('oobeUserTitle')}</h2>
        <p class="oobe-subtitle">${t('oobeUserSub')}</p>
        <label style="font-size:12.5px;color:#555;margin-bottom:6px;display:block;">User Name</label>
        <input id="oobe-name-input" class="oobe-input" type="text" value="${draft.name}" maxlength="24" placeholder="Wusper" />
        <label style="font-size:12.5px;color:#555;margin-bottom:6px;display:block;">Device Name</label>
        <input id="oobe-device-input" class="oobe-input" type="text" value="${draft.deviceName}" maxlength="24" placeholder="WUSPER-PC" />
      `;
    } else if (step === 4) {
      illEl.innerHTML = ILLUSTRATIONS.shield;
      nextBtn.textContent = t('oobeAccept');
      contentEl.innerHTML = `
        <h2 class="oobe-title">${t('oobePrivTitle')}</h2>
        <p class="oobe-subtitle">${t('oobePrivSub')}</p>
        <div class="oobe-toggle-row">
          <div><strong>Location & Weather</strong><small>Show real-time local weather on taskbar</small></div>
          <label class="win-switch"><input type="checkbox" checked /><span class="win-switch-track"></span></label>
        </div>
        <div class="oobe-toggle-row">
          <div><strong>Fluent Mica & Acrylic</strong><small>Enable Windows 11 glass effects and animations</small></div>
          <label class="win-switch"><input type="checkbox" checked /><span class="win-switch-track"></span></label>
        </div>
        <div class="oobe-toggle-row">
          <div><strong>System Sounds</strong><small>Play Windows 11 startup & UI sounds</small></div>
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
    if (step === 3) {
      const n = document.getElementById('oobe-name-input')?.value.trim();
      const d = document.getElementById('oobe-device-input')?.value.trim();
      if (n) draft.name = n;
      if (d) draft.deviceName = d;
    }
    if (step < 4) { step++; renderStep(); }
    else finishOobe();
  };

  backBtn.onclick = () => { if (step > 0) { step--; renderStep(); } };
  skipBtn.onclick = () => finishOobe();

  renderStep();
}

function playFirstLogonAnimation(done) {
  const hiScreen = document.getElementById('oobe-hi-screen');
  const titleEl = document.getElementById('oobe-hi-title');
  const subEl = document.getElementById('oobe-hi-sub');
  hiScreen.classList.remove('hidden');

  const lines = t('oobeHi');
  const messages = [
    { t: lines[0], s: '', ms: 1200 },
    { t: lines[1], s: '', ms: 1600 },
    { t: lines[2], s: '', ms: 1500 },
    { t: lines[3], s: '', ms: 1000 }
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
    setTimeout(() => {
      titleEl.textContent = m.t;
      subEl.textContent = m.s;
      titleEl.classList.remove('fade');
      setTimeout(showNext, m.ms);
    }, 300);
  }

  titleEl.textContent = messages[0].t;
  subEl.textContent = '';
  idx = 1;
  setTimeout(showNext, messages[0].ms);
}
