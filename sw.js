// Réseau d'abord, pour recevoir les mises à jour ; copie locale si le téléphone est hors ligne.
const CACHE = 'binette-7';
const FICHIERS = [
  './', 'style.css', 'manifest.webmanifest', 'icons/icone.svg', 'icons/icone-180.png', 'icons/icone-192.png',
  'js/app.js', 'js/arbres.js', 'js/base.js', 'js/especes.js', 'js/legumes-base.js', 'js/legumes.js', 'js/mascotte.js', 'js/meteo.js', 'js/plan.js', 'js/potager.js', 'js/saison.js', 'js/scene.js', 'js/stockage.js', 'js/tuto.js', 'js/varietes.js', 'js/visage.js',
  'fonts/fredoka-latin-600-normal.woff2', 'fonts/nunito-latin-500-normal.woff2',
  'fonts/nunito-latin-700-normal.woff2', 'fonts/nunito-latin-800-normal.woff2',
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((l) => Promise.all(l.filter((k) => k.startsWith('binette-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request.url, { cache: 'no-cache' })
      .then((r) => {
        if (r.ok) {
          const copie = r.clone();
          e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request.url, copie)));
        }
        return r;
      })
      .catch(async () => (await caches.match(e.request.url, { ignoreSearch: true })) ?? (e.request.mode === 'navigate' ? caches.match('./') : Response.error())),
  );
});
