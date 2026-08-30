/* ලක්ශි — offline service worker  (v4)

   වැදගත් වෙනස:
   කලින් මුලින්ම network එකෙන් අහලා, බැරි වුනොත් cache එකට ගියා.
   Airplane mode එකේ network එක එකපාරම fail වෙන නිසා ඒක වැඩ කළා.
   ඒත් ඩේටා ඔන් වෙලා පැකේජ් ඉවර නම් — request එක fail වෙන්නෙ නෑ, එල්ලෙනවා.
   ඒ නිසා ඇප් එක බලාගෙන හිටියා.

   දැන්: මුලින්ම cache එකෙන් දෙනවා. network එකට යන්නෙ පස්සෙන්, නිශ්ශබ්දව.
   ඒ නිසා ඩේටා තිබුනත් නැතත් ඇප් එක එකපාරම ඇරෙනවා. */

const CACHE = 'lakshi-v4';
const TIMEOUT = 5000;               // network එකට දෙන උපරිම කාලය
const SHELL_URL = new URL('index.html', self.registration.scope).href;

const SHELL = [
  './', './index.html', './manifest.json', './check.html',
  './icon-192.png', './icon-512.png', './maskable-192.png',
  './maskable-512.png', './apple-180.png',
  './body-sinhala-400.woff2', './body-sinhala-500.woff2',
  './body-sinhala-600.woff2', './body-sinhala-700.woff2',
  './body-latin-400.woff2',   './body-latin-500.woff2',
  './body-latin-600.woff2',   './body-latin-700.woff2',
  './disp-sinhala-500.woff2', './disp-sinhala-600.woff2',
  './disp-sinhala-700.woff2', './disp-latin-500.woff2',
  './disp-latin-600.woff2',   './disp-latin-700.woff2'
];

/* ඩේටා නැත්තං සහ cache එකත් හිස් නම් විතරක් පේන පිටුව */
const OFFLINE_PAGE = `<!DOCTYPE html><html lang="si"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>ලක්ශි</title>
<style>body{font-family:system-ui,sans-serif;background:#FDF7FA;color:#4A3550;display:grid;
place-items:center;height:100dvh;margin:0;text-align:center;padding:24px;line-height:1.8}
b{font-size:19px;display:block;margin-bottom:8px}small{color:#9C8AA6;font-size:14px}
button{margin-top:22px;border:0;background:#CE6E9B;color:#fff;border-radius:14px;
padding:14px 26px;font-family:inherit;font-size:15px;font-weight:600}</style></head>
<body><div><div style="font-size:40px">🌷</div>
<b>ලක්ශි තාම සූදානම් නෑ</b>
<small>ඩේටා තියෙන වෙලාවක එක වතාවක් ඇරියොත්,<br>ඊට පස්සේ හැමදාම ඩේටා නැතුව ඇරෙනවා.</small>
<button onclick="location.reload()">ආයෙත් බලන්න</button></div></body></html>`;

const good = r => r && r.ok && r.status === 200 && r.type === 'basic';

function timed(p, ms) {
  return Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
}

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => Promise.allSettled(SHELL.map(u => c.add(u))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* පස්සෙන් නිශ්ශබ්දව අලුත් කරනවා. fail වුනොත් කමක් නෑ — user දැනටමත් cache එක ගත්තා. */
function refresh(req, cache, key) {
  timed(fetch(req), TIMEOUT)
    .then(r => { if (good(r)) cache.put(key || req, r.clone()); })
    .catch(() => {});
}

async function navigation(req) {
  const cache = await caches.open(CACHE);
  const hit = (await cache.match(SHELL_URL)) || (await cache.match('./'));
  if (hit) {
    refresh(req, cache, SHELL_URL);     // ← මෙතන බලාගෙන ඉන්නෙ නෑ
    return hit;
  }
  try {
    const r = await timed(fetch(req), TIMEOUT);
    if (good(r)) cache.put(SHELL_URL, r.clone());
    return r;
  } catch (e) {
    return new Response(OFFLINE_PAGE, { headers: { 'Content-Type': 'text/html;charset=utf-8' } });
  }
}

async function asset(req) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req);
  if (hit) return hit;
  try {
    const r = await timed(fetch(req), TIMEOUT);
    if (good(r)) cache.put(req, r.clone());
    return r;
  } catch (e) {
    return new Response('', { status: 504, statusText: 'offline' });
  }
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (new URL(req.url).origin !== location.origin) return;   // පිට site වලට අත ගහන්නෙ නෑ
  e.respondWith(req.mode === 'navigate' ? navigation(req) : asset(req));
});
