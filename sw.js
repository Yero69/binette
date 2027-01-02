// L'app s'ouvre toujours depuis la copie du téléphone, même sans réseau ou avec un réseau très faible.
// Une nouvelle version est préparée en arrière-plan : elle n'est gardée que si chaque fichier est complet et du bon numéro.
// Liste écrite par « npm run version-app », à lancer après toute modification de l'app.
const FICHIERS = {
  './': '1c920c49da01',
  'style.css': '84d31f71dede',
  'manifest.webmanifest': 'd1aa90d6e2ec',
  'icons/icone.svg': '2cd92ce7169a',
  'icons/icone-180.png': '1a72143ac017',
  'icons/icone-192.png': 'ac572253d9d1',
  'js/app.js': '46de99abd152',
  'js/arbres.js': '8020640fd5cf',
  'js/base.js': '916c15024f0e',
  'js/especes.js': 'a2fa3e902bf7',
  'js/godets.js': '25e97f0a1fdc',
  'js/graines.js': 'e1a0c565e9a4',
  'js/legumes-base.js': 'fb2a2a87be53',
  'js/legumes.js': 'e73644d9de47',
  'js/mascotte.js': 'fa6595da1e2a',
  'js/meteo.js': '759931ac51dd',
  'js/plan.js': 'ab0473289794',
  'js/potager.js': '02163facd21f',
  'js/saison.js': '4def103fbf3f',
  'js/scene.js': 'ecf293f5ecc1',
  'js/stockage.js': 'e56c4228136f',
  'js/tuto.js': '2ebe46e358d6',
  'js/varietes.js': '07e5b1202f9a',
  'js/visage.js': 'b30cf2966d15',
  'fonts/fredoka-latin-600-normal.woff2': 'd2e6ffd4b134',
  'fonts/nunito-latin-500-normal.woff2': '8a5fd7f38f2a',
  'fonts/nunito-latin-700-normal.woff2': 'af0df1cba979',
  'fonts/nunito-latin-800-normal.woff2': '3393d4ba18b9',
};
const CACHE = 'binette-a6ea705cb69b';

const empreinte = async (r) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', await r.arrayBuffer()))].slice(0, 6).map((n) => n.toString(16).padStart(2, '0')).join('');

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const reponses = await Promise.all(Object.entries(FICHIERS).map(async ([nom, attendue]) => {
      const r = await fetch(nom, { cache: 'reload' });
      if (!r.ok || (await empreinte(r.clone())) !== attendue) throw new Error(`Version incomplète : ${nom}`);
      return [nom, r];
    }));
    const c = await caches.open(CACHE);
    await Promise.all(reponses.map(([nom, r]) => c.put(nom, r)));
    await self.skipWaiting();
  })());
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
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const garde = await c.match(e.request.mode === 'navigate' ? './' : e.request.url, { ignoreSearch: true });
    return garde ?? fetch(e.request);
  })());
});
