// L'app s'ouvre toujours depuis la copie du téléphone, même sans réseau ou avec un réseau très faible.
// Une nouvelle version est préparée en arrière-plan : elle n'est gardée que si chaque fichier est complet et du bon numéro.
// Liste écrite par « npm run version-app », à lancer après toute modification de l'app.
const FICHIERS = {
  './': '953bbfc34971',
  'style.css': 'ba09fff9b7b0',
  'manifest.webmanifest': '35f5502c1fb0',
  'icons/icone.svg': 'fddc8140ded9',
  'icons/icone-180.png': '40461bfa6aae',
  'icons/icone-192.png': '846e318e81d2',
  'js/app.js': 'cc4cf53ed493',
  'js/arbres.js': '151221bc2312',
  'js/base.js': '916c15024f0e',
  'js/especes.js': '30ee7463caad',
  'js/godets.js': '25e97f0a1fdc',
  'js/graines.js': 'd7f4097d39d5',
  'js/legumes-base.js': '908698367be3',
  'js/legumes-plus.js': '0d202740887c',
  'js/legumes.js': '5baf2202305e',
  'js/mascotte.js': 'fa6595da1e2a',
  'js/meteo.js': '37a331d0ae76',
  'js/plan.js': 'ab0473289794',
  'js/plus.js': '2bb56db16c2c',
  'js/potager.js': 'a1e9f04163e7',
  'js/saison.js': '4def103fbf3f',
  'js/scene.js': 'f7469a09dafa',
  'js/stockage.js': 'e56c4228136f',
  'js/tuto.js': '2ebe46e358d6',
  'js/varietes.js': '71dd05fee1d4',
  'js/visage.js': 'b30cf2966d15',
  'fonts/fredoka-latin-600-normal.woff2': 'd2e6ffd4b134',
  'fonts/nunito-latin-500-normal.woff2': '8a5fd7f38f2a',
  'fonts/nunito-latin-700-normal.woff2': 'af0df1cba979',
  'fonts/nunito-latin-800-normal.woff2': '3393d4ba18b9',
};
const CACHE = 'binette-e2cd7d96309a';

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
