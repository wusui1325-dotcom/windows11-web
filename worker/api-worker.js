// Cloudflare Worker routed at windows.wusper.com/api/*
// Provides: /api/proxy (Chrome web browser), /api/fetch (curl), /api/ping, /api/dns, /api/net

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
    h === 'localhost' ||
    h === '127.0.0.1' ||
    h === '0.0.0.0' ||
    h.endsWith('.local') ||
    h.startsWith('10.') ||
    h.startsWith('192.168.') ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(h) ||
    h.startsWith('169.254.') ||
    h === '::1'
  );
}

function normalizeUrl(raw) {
  let s = (raw || '').trim();
  if (!s) return null;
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

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const cors = corsHeaders(request);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors });
    }

    // 1. /api/net — Real visitor IP, Cloudflare Colo, ISP info
    if (url.pathname === '/api/net') {
      const cf = request.cf || {};
      return new Response(JSON.stringify({
        ip: request.headers.get('CF-Connecting-IP') || '0.0.0.0',
        colo: cf.colo || 'HKG',
        country: cf.country || 'HK',
        city: cf.city || 'Hong Kong',
        asn: cf.asn || 0,
        asOrganization: cf.asOrganization || 'Cloudflare Edge',
        httpProtocol: cf.httpProtocol || 'HTTP/2',
        tlsVersion: cf.tlsVersion || 'TLSv1.3'
      }), {
        headers: { 'Content-Type': 'application/json', ...cors }
      });
    }

    // 2. /api/dns — Real DNS lookup via Cloudflare DoH
    if (url.pathname === '/api/dns') {
      const name = (url.searchParams.get('name') || '').trim();
      const type = (url.searchParams.get('type') || 'A').toUpperCase();
      if (!name) return new Response(JSON.stringify({ error: 'Missing name' }), { status: 400, headers: { 'Content-Type': 'application/json', ...cors } });
      try {
        const r = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(name)}&type=${encodeURIComponent(type)}`, {
          headers: { 'Accept': 'application/dns-json' }
        });
        const data = await r.json();
        return new Response(JSON.stringify(data), {
          headers: { 'Content-Type': 'application/json', ...cors }
        });
      } catch (e) {
        return new Response(JSON.stringify({ error: String(e) }), { status: 502, headers: { 'Content-Type': 'application/json', ...cors } });
      }
    }

    // 3. /api/ping — Real HTTP/TCP latency measurement
    if (url.pathname === '/api/ping') {
      const host = (url.searchParams.get('host') || '').trim();
      const target = normalizeUrl(host);
      if (!target) return new Response(JSON.stringify({ error: 'Invalid host' }), { status: 400, headers: { 'Content-Type': 'application/json', ...cors } });
      const t0 = Date.now();
      try {
        const r = await fetch(target.toString(), {
          method: 'HEAD',
          redirect: 'follow',
          headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36' }
        });
        const rtt = Math.max(1, Date.now() - t0);
        return new Response(JSON.stringify({ ok: true, host: target.hostname, status: r.status, rtt }), {
          headers: { 'Content-Type': 'application/json', ...cors }
        });
      } catch (e) {
        return new Response(JSON.stringify({ ok: false, host: target.hostname, error: String(e), rtt: Date.now() - t0 }), {
          headers: { 'Content-Type': 'application/json', ...cors }
        });
      }
    }

    // 4. /api/fetch — Real curl endpoint
    if (url.pathname === '/api/fetch') {
      const target = normalizeUrl(url.searchParams.get('url'));
      const method = (url.searchParams.get('method') || 'GET').toUpperCase() === 'HEAD' ? 'HEAD' : 'GET';
      if (!target) return new Response(JSON.stringify({ error: 'Invalid URL' }), { status: 400, headers: { 'Content-Type': 'application/json', ...cors } });
      const t0 = Date.now();
      try {
        const r = await fetch(target.toString(), {
          method,
          redirect: 'follow',
          headers: { 'User-Agent': 'curl/8.7.1 (Windows 11 Web Edition)' }
        });
        const headers = {};
        for (const [k, v] of r.headers.entries()) headers[k] = v;
        const text = method === 'HEAD' ? '' : (await r.text()).slice(0, 8000);
        return new Response(JSON.stringify({
          status: r.status,
          statusText: r.statusText,
          url: r.url,
          rtt: Date.now() - t0,
          headers,
          body: text
        }), {
          headers: { 'Content-Type': 'application/json', ...cors }
        });
      } catch (e) {
        return new Response(JSON.stringify({ error: String(e) }), { status: 502, headers: { 'Content-Type': 'application/json', ...cors } });
      }
    }

    // 5. /api/proxy — Full Chrome Web Proxy (strips X-Frame-Options & CSP, injects navigation hook)
    if (url.pathname === '/api/proxy') {
      const target = normalizeUrl(url.searchParams.get('url'));
      if (!target) return new Response('Invalid URL', { status: 400 });

      try {
        const upstream = await fetch(target.toString(), {
          method: 'GET',
          redirect: 'follow',
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
            'Accept-Language': 'zh-TW,zh-HK;q=0.9,zh;q=0.8,en;q=0.7'
          }
        });

        const finalUrl = upstream.url || target.toString();
        const ct = upstream.headers.get('content-type') || 'application/octet-stream';
        const outHeaders = new Headers();
        outHeaders.set('Content-Type', ct);
        outHeaders.set('Cache-Control', 'no-store');
        // Explicitly omit X-Frame-Options, CSP, COOP, COEP, CORP so iframe renders cleanly

        if (ct.toLowerCase().includes('text/html')) {
          let html = await upstream.text();
          // Remove meta CSP or meta refresh frame blocks if present
          html = html.replace(/<meta[^>]+http-equiv=["']?Content-Security-Policy["']?[^>]*>/gi, '');

          const safeFinal = finalUrl.replace(/"/g, '&quot;');
          const inject = `
<base href="${safeFinal}">
<script>
(function(){
  var CUR = ${JSON.stringify(finalUrl)};
  try { window.parent.postMessage({ type: 'win11-chrome-loaded', url: CUR, title: document.title }, '*'); } catch(e){}
  document.addEventListener('DOMContentLoaded', function(){
    try { window.parent.postMessage({ type: 'win11-chrome-loaded', url: CUR, title: document.title }, '*'); } catch(e){}
  });
  document.addEventListener('click', function(e){
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    var href = a.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('javascript:') || href.startsWith('mailto:')) return;
    e.preventDefault();
    try {
      var abs = new URL(href, CUR).href;
      window.parent.postMessage({ type: 'win11-chrome-nav', url: abs }, '*');
    } catch(err){}
  }, true);
  document.addEventListener('submit', function(e){
    var form = e.target;
    if (!form || form.tagName !== 'FORM') return;
    var method = (form.getAttribute('method') || 'GET').toUpperCase();
    if (method !== 'GET') return;
    e.preventDefault();
    try {
      var action = form.getAttribute('action') || CUR;
      var u = new URL(action, CUR);
      var fd = new FormData(form);
      for (var pair of fd.entries()) u.searchParams.set(pair[0], pair[1]);
      window.parent.postMessage({ type: 'win11-chrome-nav', url: u.href }, '*');
    } catch(err){}
  }, true);
})();
</script>`;

          if (/<head[^>]*>/i.test(html)) {
            html = html.replace(/<head[^>]*>/i, (m) => m + inject);
          } else {
            html = inject + html;
          }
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
