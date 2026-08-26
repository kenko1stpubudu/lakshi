/* ලක්ශි — offline service worker
   මේකෙන් කරන්නෙ: ඇප් එකේ හැම ෆයිල් එකක්ම ෆෝන් එකේ තියාගන්න එක.
   ඒ නිසා ඩේටා නැති වුනත් ඇප් එක ඇරෙනවා.
   ෆයිල් එකක් වෙනස් කළාම පහළ CACHE අංකය වෙනස් කරන්න. */

const CACHE = 'lakshi-v2';

const SHELL = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-512.png',
  './icons/apple-180.png',
  './icons/maskable-192.png',
  './fonts/body-sinhala-400.woff2',
  './fonts/body-sinhala-500.woff2',
  './fonts/body-sinhala-600.woff2',
  './fonts/body-sinhala-700.woff2',
  './fonts/body-latin-400.woff2',
  './fonts/body-latin-500.woff2',
  './fonts/body-latin-600.woff2',
  './fonts/body-latin-700.woff2',
  './fonts/disp-sinhala-500.woff2',
  './fonts/disp-sinhala-600.woff2',
  './fonts/disp-sinhala-700.woff2',
  './fonts/disp-latin-500.woff2',
  './fonts/disp-latin-600.woff2',
  './fonts/disp-latin-700.woff2'
];

/* install: හැම දෙයක්ම කැච් එකට දාගන්නවා */
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => Promise.allSettled(SHELL.map(u => c.add(u))))
      .then(() => self.skipWaiting())
  );
});

/* activate: පරණ කැච් අයින් කරනවා */
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* fetch: කැච් එකේ තියෙනවා නම් ඒක දෙනවා (ඩේටා නැතුවත් වැඩ කරන්නෙ මේ නිසා).
   නැත්තං network එකෙන් අරගෙන කැච් එකට දාගන්නවා. */
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;

  // පිටුව ඉල්ලුවම: මුලින්ම network, බැරි වුනොත් කැච් එකේ index.html
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then(r => {
          const copy = r.clone();
          caches.open(CACHE).then(c => c.put('./index.html', copy));
          return r;
        })
        .catch(() => caches.match('./index.html').then(r => r || caches.match('./')))
    );
    return;
  }

  e.respondWith(
    caches.match(req).then(hit => {
      if (hit) return hit;
      return fetch(req).then(r => {
        if (r && r.status === 200 && r.type === 'basic') {
          const copy = r.clone();
          caches.open(CACHE).then(c => c.put(req, copy));
        }
        return r;
      }).catch(() => hit);
    })
  );
});
