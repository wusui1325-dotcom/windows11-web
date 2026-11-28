// Cloudflare Worker routed at windows.wusper.com/api/*
// Smart Image Loading: Resolves images to absolute URLs + no-referrer (direct from user's browser so Akamai/Apple/Wikimedia never 403!)
// and ONLY falls back to /api/proxy?url=...&ref=... via onerror if a site blocks direct loading!

const ALLOWED_ORIGINS = [
  'https://windows.wusper.com',
  'https://windows-wusper.pages.dev',
  'http://localhost',
  'http://127.0.0.1'
];

function corsHeaders(req) {
  const origin = req.headers.get('Origin') || '';
  const allow = ALLOWED_ORIGINS.some(o => origin.startsWith(o)) ? origin : 'https://windows.wusper.com';
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  };
}

function isPrivateHost(hostname) {
  const h = hostname.toLowerCase();
  return (
    h === 'localhost' || h === '127.0.0.1' || h === '0.0.0.0' ||
    h.endsWith('.local') || h.startsWith('10.') || h.startsWith('192.168.') ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(h) || h.startsWith('169.254.') || h === '::1'
  );
}

function normalizeUrl(raw) {
  let s = (raw || '').trim().replace(/&amp;/g, '&');
  if (!s) return null;
  if (s.startsWith('//')) s = 'https:' + s;
  if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
  try {
    const u = new URL(s);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    if (isPrivateHost(u.hostname)) return null;
    return u;
  } catch {
    return null;
  }
}

function toAbsoluteUrl(rawUrl, baseUrl) {
  if (!rawUrl) return rawUrl;
  const s = rawUrl.trim().replace(/&amp;/g, '&');
  if (!s || s.startsWith('data:') || s.startsWith('blob:') || s.startsWith('#')) return s;
  try { return new URL(s, baseUrl).href; } catch { return s; }
}

function makeProxyUrl(origin, rawUrl, baseUrl) {
  const abs = toAbsoluteUrl(rawUrl, baseUrl);
  if (!abs || abs.startsWith('data:') || abs.startsWith('blob:') || abs.startsWith('#') || abs.includes('/api/proxy')) return abs;
  return `${origin}/api/proxy?url=${encodeURIComponent(abs)}&ref=${encodeURIComponent(baseUrl)}`;
}

function absolutizeSrcset(srcsetVal, baseUrl) {
  if (!srcsetVal || /^\s*data:/i.test(srcsetVal)) return srcsetVal;
  return srcsetVal.split(',').map(part => {
    const segs = part.trim().split(/\s+/);
    if (!segs[0] || segs[0].startsWith('data:')) return part;
    segs[0] = toAbsoluteUrl(segs[0], baseUrl);
    return segs.join(' ');
  }).join(', ');
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const cors = corsHeaders(request);

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

    if (url.pathname === '/api/net') {
      const cf = request.cf || {};
      return new Response(JSON.stringify({
        ip: request.headers.get('CF-Connecting-IP') || '0.0.0.0',
        colo: cf.colo || 'HKG', country: cf.country || 'HK', city: cf.city || 'Hong Kong',
        region: cf.region || '', latitude: cf.latitude ? Number(cf.latitude) : 22.3193,
        longitude: cf.longitude ? Number(cf.longitude) : 114.1694,
        timezone: cf.timezone || 'Asia/Hong_Kong', asn: cf.asn || 0,
        asOrganization: cf.asOrganization || 'Cloudflare Edge',
        httpProtocol: cf.httpProtocol || 'HTTP/2', tlsVersion: cf.tlsVersion || 'TLSv1.3'
      }), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...cors } });
    }

    if (url.pathname === '/api/dns') {
      const name = (url.searchParams.get('name') || '').trim();
      const type = (url.searchParams.get('type') || 'A').toUpperCase();
      if (!name) return new Response(JSON.stringify({ error: 'Missing name' }), { status: 400, headers: { 'Content-Type': 'application/json', ...cors } });
      try {
        const r = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(name)}&type=${encodeURIComponent(type)}`, { headers: { Accept: 'application/dns-json' } });
        return new Response(await r.text(), { headers: { 'Content-Type': 'application/json', ...cors } });
      } catch (e) { return new Response(JSON.stringify({ error: String(e) }), { status: 502, headers: { 'Content-Type': 'application/json', ...cors } }); }
    }

    if (url.pathname === '/api/ping') {
      const target = normalizeUrl(url.searchParams.get('host'));
      if (!target) return new Response(JSON.stringify({ error: 'Invalid host' }), { status: 400, headers: { 'Content-Type': 'application/json', ...cors } });
      const t0 = Date.now();
      try {
        const r = await fetch(target.toString(), { method: 'HEAD', redirect: 'follow' });
        return new Response(JSON.stringify({ ok: true, host: target.hostname, status: r.status, rtt: Math.max(1, Date.now() - t0) }), { headers: { 'Content-Type': 'application/json', ...cors } });
      } catch (e) { return new Response(JSON.stringify({ ok: false, host: target.hostname, error: String(e), rtt: Date.now() - t0 }), { headers: { 'Content-Type': 'application/json', ...cors } }); }
    }

    if (url.pathname === '/api/fetch') {
      const target = normalizeUrl(url.searchParams.get('url'));
      const method = (url.searchParams.get('method') || 'GET').toUpperCase() === 'HEAD' ? 'HEAD' : 'GET';
      if (!target) return new Response(JSON.stringify({ error: 'Invalid URL' }), { status: 400, headers: { 'Content-Type': 'application/json', ...cors } });
      const t0 = Date.now();
      try {
        const r = await fetch(target.toString(), { method, redirect: 'follow', headers: { 'User-Agent': 'curl/8.7.1 (Windows 11 Web Edition)' } });
        const headers = {};
        for (const [k, v] of r.headers.entries()) headers[k] = v;
        const text = method === 'HEAD' ? '' : (await r.text()).slice(0, 8000);
        return new Response(JSON.stringify({ status: r.status, statusText: r.statusText, url: r.url, rtt: Date.now() - t0, headers, body: text }), { headers: { 'Content-Type': 'application/json', ...cors } });
      } catch (e) { return new Response(JSON.stringify({ error: String(e) }), { status: 502, headers: { 'Content-Type': 'application/json', ...cors } }); }
    }

    if (url.pathname === '/api/reader') {
      const target = normalizeUrl(url.searchParams.get('url'));
      if (!target) return new Response('Invalid URL', { status: 400 });
      try {
        const up = await fetch(target.toString(), {
          redirect: 'follow',
          headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36', 'Accept-Language': 'zh-TW,zh-HK;q=0.9,en;q=0.8' }
        });
        const finalUrl = up.url || target.toString();
        let html = await up.text();
        const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim() || target.hostname;
        let body = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i)?.[1] || html;
        body = body.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<noscript[\s\S]*?<\/noscript>/gi, '').replace(/<iframe[\s\S]*?<\/iframe>/gi, '');
        body = body.replace(/(<img[^>]+)(?:data-src|src)=["']([^"']+)["']/gi, (m, pre, src) => `${pre}referrerpolicy="no-referrer" src="${toAbsoluteUrl(src, finalUrl)}"`);
        const readerHtml = `<!doctype html><html><head><meta charset="utf-8"><meta name="referrer" content="no-referrer">
          <base href="${finalUrl.replace(/"/g, '&quot;')}"><title>${title}</title>
          <style>body{font-family:'Segoe UI',sans-serif;max-width:820px;margin:0 auto;padding:28px 24px 60px;line-height:1.75;color:#1e293b;background:#fcfcfc;font-size:15px;}img{max-width:100%;height:auto;border-radius:8px;margin:12px 0;}a{color:#0067c0;}.reader-badge{font-size:12px;color:#64748b;border-bottom:1px solid #e2e8f0;padding-bottom:10px;margin-bottom:20px;}</style>
          <script>
            var CUR=${JSON.stringify(finalUrl)}, ORIGIN=${JSON.stringify(url.origin)};
            window.addEventListener('error', function(e){
              if(e.target && e.target.tagName==='IMG' && !e.target.dataset._fb){
                e.target.dataset._fb='1';
                e.target.src = ORIGIN + '/api/proxy?url=' + encodeURIComponent(e.target.src) + '&ref=' + encodeURIComponent(CUR);
              }
            }, true);
            document.addEventListener('click', function(e){
              var a = e.target.closest && e.target.closest('a[href]');
              if(!a) return;
              var h = a.getAttribute('href');
              if(!h || h.startsWith('#') || h.startsWith('javascript:')) return;
              e.preventDefault();
              try { window.parent.postMessage({ type: 'win11-chrome-nav', url: new URL(h, CUR).href }, '*'); } catch(err){}
            }, true);
            try { window.parent.postMessage({ type: 'win11-chrome-loaded', url: CUR, title: ${JSON.stringify(title)} }, '*'); } catch(e){}
          </script>
        </head><body><div class="reader-badge">Chrome 純淨閱讀模式 · 來源：${finalUrl}</div><h1>${title}</h1>${body}</body></html>`;
        return new Response(readerHtml, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
      } catch (e) {
        return new Response(`<html><body style="font-family:sans-serif;padding:32px;"><h2>閱讀模式載入失敗</h2><p>${String(e)}</p></body></html>`, { status: 502, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
      }
    }

    // /api/proxy — Direct Client Image Loading (no-referrer, zero Akamai/CF 403!) + Automatic Proxy Fallback on error!
    if (url.pathname === '/api/proxy') {
      const target = normalizeUrl(url.searchParams.get('url'));
      if (!target) return new Response('Invalid URL', { status: 400 });
      const customRef = url.searchParams.get('ref');

      try {
        const upstream = await fetch(target.toString(), {
          method: 'GET',
          redirect: 'follow',
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
            'Accept': request.headers.get('Accept') || '*/*',
            'Accept-Language': 'zh-TW,zh-HK;q=0.9,zh;q=0.8,en;q=0.7',
            'Referer': customRef || (target.origin + '/')
          }
        });

        const finalUrl = upstream.url || target.toString();
        const ct = (upstream.headers.get('content-type') || 'application/octet-stream').toLowerCase();
        const outHeaders = new Headers();
        outHeaders.set('Content-Type', upstream.headers.get('content-type') || 'application/octet-stream');
        outHeaders.set('Cache-Control', ct.startsWith('image/') || ct.includes('font') ? 'public, max-age=3600' : 'no-store');
        outHeaders.set('Access-Control-Allow-Origin', '*');

        if (ct.includes('text/html')) {
          let html = await upstream.text();
          html = html.replace(/<meta[^>]+http-equiv=["']?Content-Security-Policy["']?[^>]*>/gi, '');
          html = html.replace(/<meta[^>]+name=["']?referrer["']?[^>]*>/gi, '');
          html = html.replace(/<source\b[^>]*data-empty[^>]*>/gi, '');

          // Keep images pointing directly to their absolute HTTPS CDN URLs with referrerpolicy="no-referrer"
          // so the USER'S browser fetches Apple/Wikipedia/GitHub images directly (zero Akamai/CF 403!)
          html = html.replace(/(<img\b[^>]*?\s)(src|data-src|data-original)=["']([^"']+)["']/gi, (m, pre, attr, val) => {
            if (attr.toLowerCase() !== 'src' && /\ssrc=/.test(pre)) return m;
            return `${pre}referrerpolicy="no-referrer" src="${toAbsoluteUrl(val, finalUrl)}"`;
          });
          html = html.replace(/(<(?:img|source)\b[^>]*?\s)srcset=["']([^"']+)["']/gi, (m, pre, ss) => {
            return `${pre}srcset="${absolutizeSrcset(ss, finalUrl)}"`;
          });

          const safeFinal = finalUrl.replace(/"/g, '&quot;');
          const inject = `
<meta name="referrer" content="no-referrer">
<base href="${safeFinal}">
<script>
(function(){
  var CUR = ${JSON.stringify(finalUrl)};
  var ORIGIN = ${JSON.stringify(url.origin)};
  // ONLY proxy an image if direct browser loading actually fails (e.g. strict Referer hotlink protection)!
  window.addEventListener('error', function(e){
    var el = e.target;
    if (!el || el.tagName !== 'IMG' || el.dataset._pf) return;
    var s = el.currentSrc || el.getAttribute('src') || el.getAttribute('data-src');
    if (!s || s.startsWith('data:') || s.startsWith('blob:') || s.indexOf('/api/proxy') !== -1) return;
    el.dataset._pf = '1';
    el.removeAttribute('srcset');
    try {
      var abs = new URL(s, CUR).href;
      el.src = ORIGIN + '/api/proxy?url=' + encodeURIComponent(abs) + '&ref=' + encodeURIComponent(CUR);
    } catch(err){}
  }, true);
  function sendLoaded(){
    try { window.parent.postMessage({ type: 'win11-chrome-loaded', url: CUR, title: document.title }, '*'); } catch(e){}
  }
  sendLoaded();
  document.addEventListener('DOMContentLoaded', sendLoaded);
  document.addEventListener('click', function(e){
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if(!a) return;
    var href = a.getAttribute('href');
    if(!href || href.startsWith('#') || href.startsWith('javascript:') || href.startsWith('mailto:')) return;
    e.preventDefault();
    try { window.parent.postMessage({ type: 'win11-chrome-nav', url: new URL(href, CUR).href }, '*'); } catch(err){}
  }, true);
  document.addEventListener('submit', function(e){
    var form = e.target;
    if(!form || form.tagName !== 'FORM') return;
    var method = (form.getAttribute('method') || 'GET').toUpperCase();
    if(method !== 'GET') return;
    e.preventDefault();
    try {
      var u = new URL(form.getAttribute('action') || CUR, CUR);
      var fd = new FormData(form);
      for(var pair of fd.entries()) u.searchParams.set(pair[0], pair[1]);
      window.parent.postMessage({ type: 'win11-chrome-nav', url: u.href }, '*');
    } catch(err){}
  }, true);
})();
</script>`;

          if (/<head[^>]*>/i.test(html)) html = html.replace(/<head[^>]*>/i, (m) => m + inject);
          else html = inject + html;
          return new Response(html, { status: upstream.status, headers: outHeaders });
        }

        return new Response(upstream.body, { status: upstream.status, headers: outHeaders });
      } catch (e) {
        return new Response(
          `<!doctype html><html><body style="font-family:Segoe UI,sans-serif;padding:40px;color:#333;">
            <h2>無法連線至此網站</h2><p>${String(e)}</p>
            <p><a href="${target.toString()}" target="_blank" rel="noopener">在外部新分頁開啟</a></p>
          </body></html>`,
          { status: 502, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
        );
      }
    }

    return new Response('Not Found', { status: 404, headers: cors });
  }
};
