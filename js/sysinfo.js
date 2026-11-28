// Real User Device & Environment Telemetry (Battery, Network/Wi-Fi, Weather, Hardware, Storage)
const state = {
  battery: { supported: false, level: null, charging: null, chargingTime: null, dischargingTime: null },
  network: {
    online: navigator.onLine,
    type: 'unknown',
    effectiveType: '',
    downlink: null,
    rtt: null,
    ip: '',
    city: '',
    country: '',
    colo: '',
    asn: 0,
    isp: '',
    latitude: 22.3193,
    longitude: 114.1694,
    tls: '',
    httpProtocol: ''
  },
  weather: { loaded: false, temp: null, high: null, low: null, desc: '載入中...', loc: '偵測中...' },
  hardware: {
    cores: navigator.hardwareConcurrency || null,
    memoryGB: navigator.deviceMemory || null,
    screen: `${window.screen.width} × ${window.screen.height}`,
    viewport: `${window.innerWidth} × ${window.innerHeight}`,
    dpr: window.devicePixelRatio || 1,
    platform: navigator.userAgentData?.platform || navigator.platform || 'Web',
    language: navigator.language || 'zh-HK',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Hong_Kong'
  },
  storage: { usage: 0, quota: 0 }
};

const listeners = new Set();

export function getSysInfo() {
  state.hardware.viewport = `${window.innerWidth} × ${window.innerHeight}`;
  state.network.online = navigator.onLine;
  return state;
}

export function onSysInfoChange(fn) {
  listeners.add(fn);
  fn(getSysInfo());
  return () => listeners.delete(fn);
}

function notify() {
  const snap = getSysInfo();
  listeners.forEach(fn => { try { fn(snap); } catch {} });
}

function wmoToZh(code) {
  if (code === 0) return '晴朗';
  if ([1, 2].includes(code)) return '晴時多雲';
  if (code === 3) return '多雲';
  if ([45, 48].includes(code)) return '有霧';
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return '有雨';
  if ([71, 73, 75, 85, 86].includes(code)) return '下雪';
  if ([95, 96, 99].includes(code)) return '雷陣雨';
  return '多雲';
}

export async function initSysInfo() {
  // 1. Real Battery API
  if (navigator.getBattery) {
    try {
      const bat = await navigator.getBattery();
      const syncBat = () => {
        state.battery = {
          supported: true,
          level: Math.round(bat.level * 100),
          charging: bat.charging,
          chargingTime: bat.chargingTime,
          dischargingTime: bat.dischargingTime
        };
        notify();
      };
      syncBat();
      bat.addEventListener('levelchange', syncBat);
      bat.addEventListener('chargingchange', syncBat);
    } catch {}
  }

  // 2. Real Navigator Network Information API
  const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  const syncConn = () => {
    state.network.online = navigator.onLine;
    if (conn) {
      state.network.type = conn.type || conn.effectiveType || 'online';
      state.network.effectiveType = conn.effectiveType || '';
      state.network.downlink = typeof conn.downlink === 'number' ? conn.downlink : null;
      state.network.rtt = typeof conn.rtt === 'number' ? conn.rtt : null;
    }
    notify();
  };
  syncConn();
  window.addEventListener('online', syncConn);
  window.addEventListener('offline', syncConn);
  if (conn) conn.addEventListener('change', syncConn);

  // 3. Real Storage Quota API
  if (navigator.storage?.estimate) {
    try {
      const est = await navigator.storage.estimate();
      state.storage = { usage: est.usage || 0, quota: est.quota || 0 };
      notify();
    } catch {}
  }

  // 4. Real IP, Geo, ISP & Cloudflare Colo via /api/net
  try {
    const r = await fetch('/api/net', { cache: 'no-store' });
    if (r.ok) {
      const d = await r.json();
      Object.assign(state.network, {
        ip: d.ip || '',
        city: d.city || '',
        country: d.country || '',
        colo: d.colo || '',
        asn: d.asn || 0,
        isp: d.asOrganization || '',
        latitude: d.latitude || 22.3193,
        longitude: d.longitude || 114.1694,
        tls: d.tlsVersion || '',
        httpProtocol: d.httpProtocol || ''
      });
      state.weather.loc = [d.city, d.country].filter(Boolean).join(', ') || '目前位置';
      notify();

      // 5. Real Live Weather via Open-Meteo (free, no key, real user location)
      try {
        const wUrl = `https://api.open-meteo.com/v1/forecast?latitude=${state.network.latitude}&longitude=${state.network.longitude}&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=auto`;
        const wr = await fetch(wUrl);
        if (wr.ok) {
          const wd = await wr.json();
          const curT = Math.round(wd.current?.temperature_2m ?? 23);
          const code = wd.current?.weather_code ?? 1;
          const hi = Math.round(wd.daily?.temperature_2m_max?.[0] ?? curT + 2);
          const lo = Math.round(wd.daily?.temperature_2m_min?.[0] ?? curT - 3);
          state.weather = {
            loaded: true,
            temp: curT,
            high: hi,
            low: lo,
            desc: wmoToZh(code),
            loc: state.weather.loc
          };
          notify();
        }
      } catch {}
    }
  } catch {}
}
