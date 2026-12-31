// Écrit dans sw.js la liste des fichiers de l'app et leur empreinte. À lancer après toute modification : npm run version-app
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const racine = new URL('../', import.meta.url);
const lire = (f) => readFileSync(new URL(f, racine));
const court = (b) => createHash('sha256').update(b).digest('hex').slice(0, 12);
const dossier = (d, fin) => readdirSync(new URL(d, racine)).filter((f) => f.endsWith(fin)).sort().map((f) => `${d}${f}`);

export function contenu() {
  const noms = ['./', 'style.css', 'manifest.webmanifest', 'icons/icone.svg', 'icons/icone-180.png', 'icons/icone-192.png', ...dossier('js/', '.js'), ...dossier('fonts/', '.woff2')];
  const liste = noms.map((n) => [n, court(lire(n === './' ? 'index.html' : n))]);
  return lire('sw.js').toString()
    .replace(/const FICHIERS = \{[^}]*\};/, `const FICHIERS = {\n${liste.map(([n, h]) => `  '${n}': '${h}',`).join('\n')}\n};`)
    .replace(/const CACHE = '[^']*';/, `const CACHE = 'binette-${court(liste.join())}';`);
}
if (process.argv[1]?.endsWith('version.mjs')) { writeFileSync(new URL('sw.js', racine), contenu()); console.log('sw.js à jour'); }
