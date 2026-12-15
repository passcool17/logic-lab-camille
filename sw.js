/* Atelier Logique : service worker versionné. Changer CACHE (et les ?v= de index.html et js/app.js) à chaque publication. */
const CACHE = 'logic-lab-v7';
const ASSETS = [
  './',
  './index.html',
  './style.css?v=ll-v7',
  './liens.css?v=ll-v7',
  './js/app.js?v=ll-v7',
  './js/logic.js?v=ll-v7',
  './js/learn.js?v=ll-v7',
  './js/liens.js?v=ll-v7',
  './liens.json',
  './favicon.svg',
  './manifest.webmanifest',
];
// Un .js/.css/.json vide (ex. déploiement GitHub Pages raté) n’est jamais mis en cache.
const CODE = /\.(js|css|json)$/;
async function isEmpty(url, r) {
  if (!CODE.test(new URL(url, location.href).pathname)) return false;
  if (r.headers.get('content-length') === '0') return true;
  return (await r.clone().arrayBuffer()).byteLength === 0;
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    for (const url of ASSETS) {
      const req = new Request(url, { cache: 'reload' });
      const r = await fetch(req);
      // Fichier de base absent ou vide : l’installation échoue, l’ancienne version reste en place.
      if (!r.ok || await isEmpty(req.url, r)) throw new Error('install : fichier absent ou vide ' + url);
      await cache.put(req, r);
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k.startsWith('logic-lab-') && k !== CACHE).map((k) => caches.delete(k))),
    ).then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (req.mode === 'navigate') {
      // Page : réseau d’abord (nouvelle version), sinon la copie hors ligne.
      try {
        const fresh = await fetch(req);
        if (fresh.ok) cache.put('./index.html', fresh.clone());
        return fresh;
      } catch {
        return (await cache.match('./index.html')) || (await cache.match('./')) || Response.error();
      }
    }
    const cached = await cache.match(req);
    if (cached) return cached;
    const fresh = await fetch(req);
    if (fresh.ok && !(await isEmpty(req.url, fresh))) cache.put(req, fresh.clone());
    return fresh;
  })());
});
