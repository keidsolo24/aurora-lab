/* v19.4: a test copy in another repository (keidsolo24.github.io/<repo>/) shares the origin with the
   main app, so its caches get their own prefix and it never deletes the main app's caches (and back). */
const NSEG = (new URL(self.registration.scope).pathname.split('/')[1] || '');
const MAINAPP = !/\.github\.io$/.test(self.location.hostname) || NSEG === 'aurora';
const PFX = MAINAPP ? 'aurora-app-' : 'aurora-' + NSEG.replace(/[^\w-]/g, '') + '-';
const CACHE = PFX + 'v21-26';
const SHELL = ['./', 'index.html', 'n.html', 'n/n.css?v=2126', 'n/pc.css?v=2126', 'n/app.js?v=2126', 'n/stubs.js?v=2126', 'n/lab.js?v=2126', 'js/core.js?v=2126', 'js/push.js?v=2126', 'js/sync.js?v=2126', 'js/spolu.js?v=2126', 'js/account.js?v=2126', 'js/safe77.js?v=2126', 'js/own119.js?v=2126', 'js/inv95.js?v=2126', 'js/claude82.js?v=2126', 'n/kl.js?v=2126', 'n/kl2/b-bunda.webp', 'n/kl2/b-hoodie.webp', 'n/kl2/b-kosile.webp', 'n/kl2/b-perovka.webp', 'n/kl2/b-triko.webp', 'n/kl2/c-kapuce.webp', 'n/kl2/c-klobouk.webp', 'n/kl2/c-ksilt.webp', 'n/kl2/c-kulich.webp', 'n/kl2/hl-hrdy.webp', 'n/kl2/hl-klid.webp', 'n/kl2/hl-makam.webp', 'n/kl2/hl-panika.webp', 'n/kl2/hl-smich.webp', 'n/kl2/hl-spi.webp', 'n/kl2/hl-uskleb.webp', 'n/kl2/hl-usmev.webp', 'n/kl2/hl-zmaten.webp', 'n/kl2/k-cerne.webp', 'n/kl2/k-dziny.webp', 'n/kl2/k-kapsace.webp', 'n/kl2/k-kratasy.webp', 'n/kl2/k-pracovni.webp', 'n/kl2/k-volne.webp', 'n/kl2/m-kapuce.webp', 'n/kl2/m-klobouk.webp', 'n/kl2/m-ksilt.webp', 'n/kl2/m-kulich.webp', 'n/kl2/o-cerne.webp', 'n/kl2/o-pracovni.webp', 'n/kl2/o-tenisky.webp', 'n/kl2/t-bunda.webp', 'n/kl2/t-hoodie.webp', 'n/kl2/t-kosile.webp', 'n/kl2/t-perovka.webp', 'n/kl2/t-triko.webp', 'n/kl2/u-kapuce.webp', 'n/kl2/u-klobouk.webp', 'n/kl2/u-ksilt.webp', 'n/kl2/u-kulich.webp', 'n/kl2/v-hrdy.webp', 'n/kl2/v-klid.webp', 'n/kl2/v-makam.webp', 'n/kl2/v-panika.webp', 'n/kl2/v-smich.webp', 'n/kl2/v-spi.webp', 'n/kl2/v-uskleb.webp', 'n/kl2/v-usmev.webp', 'n/kl2/v-zmaten.webp', 'n/astro.webp', 'n/kl-zacatek.webp', 'n/kl-base.webp', 'n/kl-jede.webp', 'n/kl-swag.webp', 'n/kl-spi.webp', 'n/kl-mysli.webp', 'n/kl-mobil.webp', 'n/kl-laptop.webp', 'n/astro-head.webp', 'n/inter-tight-latin-wght-normal.woff2', 'n/inter-tight-latin-ext-wght-normal.woff2', 'a2.css?v=2076', 'js/a2.js?v=2076', 'js/a2pages.js?v=2076', 'a3c.css?v=2076', 'a3.css?v=2076', 'a3light.css?v=2076', 'js/gsap.min.js?v=3125', 'js/a3.js?v=2076', 'app.css?v=2006', 'desktop.css?v=2006', 'js/core.js?v=2006', 'js/ui.js?v=2006', 'js/screens.js?v=2006', 'js/sheets.js?v=2006', 'js/push.js?v=2006', 'js/sync.js?v=2006', 'js/spolu.js?v=2006', 'js/account.js?v=2006', 'js/tips.js?v=2006', 'js/home19.js?v=2006', 'js/beta.js?v=2006', 'js/lab.js?v=2006', 'js/keiro.js?v=2006', 'keiro.css?v=2006', 'js/app.js?v=2006', 'js/coach.js?v=2006', 'js/desktop.js?v=2006', 'manifest-test.webmanifest', 'manifest.webmanifest', 'logo.svg', 'sig.png', 'launch-portrait.mp4', 'launch-land.mp4', 'launch-portrait-first.jpg', 'launch-portrait-last.jpg', 'launch-land-first.jpg', 'launch-land-last.jpg', 'wall.jpg', 'wall-desk.jpg', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'tutorial-poster.jpg?v=4', 'promo-poster.jpg?v=2', 'promo-card.jpg?v=1', 'tutorial-thumb.jpg?v=4', "fonts/bricolage-grotesque-latin-700-normal.woff2","fonts/bricolage-grotesque-latin-800-normal.woff2","fonts/bricolage-grotesque-latin-ext-700-normal.woff2","fonts/bricolage-grotesque-latin-ext-800-normal.woff2","fonts/inter-latin-400-normal.woff2","fonts/inter-latin-500-normal.woff2","fonts/inter-latin-600-normal.woff2","fonts/inter-latin-700-normal.woff2","fonts/inter-latin-ext-400-normal.woff2","fonts/inter-latin-ext-500-normal.woff2","fonts/inter-latin-ext-600-normal.woff2","fonts/inter-latin-ext-700-normal.woff2"];
/* v19.6.4: always precache from the network, never from the browser's HTTP cache */
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PFX) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url); if (u.origin !== location.origin) return;
  if (u.pathname.endsWith('.mp4') && !/launch-/.test(u.pathname)) return; // let video stream with range requests
  if (r.mode === 'navigate') { e.respondWith(fetch(r.url, { cache: 'no-cache', credentials: 'same-origin' }).then(res => { const cp = res.clone(); caches.open(CACHE).then(c => c.put(/\/n\.html$/.test(u.pathname) ? 'n.html' : 'index.html', cp)); return res; }).catch(() => caches.match(/\/n\.html$/.test(u.pathname) ? 'n.html' : 'index.html'))); return; }
  e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); } return res; })));
});

/* ---- notifications ---- */
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (_) { d = { title: e.data ? e.data.text() : 'Aurora' }; }
  const title = d.title || 'Aurora';
  e.waitUntil(self.registration.showNotification(title, { body: d.body || '', icon: 'icon-192.png', badge: 'icon-192.png', tag: d.tag || d.k || undefined, data: { url: d.url || './' }, renotify: !!d.tag, timestamp: d.at || Date.now() }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  let url = self.registration.scope; try { const u = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope); if (u.origin === self.location.origin) url = u.href; } catch (_) {} /* v2077: a notification can only open Aurora itself */
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    for (const c of cs) { if ('focus' in c) { c.postMessage({ type: 'open', url }); return c.focus(); } }
    return self.clients.openWindow ? self.clients.openWindow(url) : null;
  }));
});
