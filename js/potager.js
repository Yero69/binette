// Calculs sur le potager, sans affichage ni stockage. Les dates sont des textes « AAAA-MM-JJ ».
import { ESPECES, espece } from './especes.js';

export const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export const RANGS = 3;
const JOUR_MS = 86400000;

export const versNumero = (iso) => Math.round(Date.parse(iso + 'T00:00:00Z') / JOUR_MS);
export const versIso = (n) => new Date(n * JOUR_MS).toISOString().slice(0, 10);
export function aujourdhui(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export const dateValide = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s + 'T00:00:00Z')) && versIso(versNumero(s)) === s;
export function enClair(iso, annee = false) {
  const [a, m, j] = iso.split('-').map(Number);
  return `${j === 1 ? '1er' : j} ${MOIS[m - 1]}${annee ? ' ' + a : ''}`;
}
/** Position dans l'année, de 0 à 12, pour le décor. */
export function position(n) {
  const d = new Date(n * JOUR_MS);
  const long = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  return d.getUTCMonth() + (d.getUTCDate() - 1) / long;
}

/** Les cinq planches de la maquette, en attendant l'éditeur de plan. */
export const potagerVide = () => ({
  version: 1,
  lits: [
    { id: 'l1', nom: 'Planche 1', x: 3.4, y: 0.6, w: 3.2, d: 2.8 },
    { id: 'l2', nom: 'Planche 2', x: 7.2, y: 0.6, w: 3.2, d: 2.8 },
    { id: 'l3', nom: 'Planche 3', x: 0.5, y: 4.6, w: 3, d: 2.8 },
    { id: 'l4', nom: 'Planche 4', x: 4, y: 4.6, w: 3, d: 2.8 },
    { id: 'l5', nom: 'Planche 5', x: 7.5, y: 4.6, w: 2.9, d: 2.8 },
  ],
  plantations: [],
});

/** Durée avant récolte : celle de l'utilisateur, sinon celle de l'espèce, sinon null. */
export const duree = (p) => (p.duree ? [p.duree, p.duree] : espece(p.espece).jours[p.mode]);

/** Repères d'une plantation, en numéros de jour. Une plantation prévue mais en retard part d'aujourd'hui. */
export function reperes(p, auj) {
  const debut = p.fait ? versNumero(p.date) : Math.max(versNumero(p.date), auj);
  const d = duree(p);
  return { debut, pret: d && debut + d[0], tard: d && debut + d[1], fin: p.recolteLe ? versNumero(p.recolteLe) : null };
}

/** Croissance estimée au jour n : null si absente, sinon de 0 à 1. */
export function croissance(p, n, auj) {
  const r = reperes(p, auj);
  if (n < r.debut || (r.fin !== null && n >= r.fin)) return null;
  if (!r.pret) return 0.5; // durée inconnue : taille moyenne, sans prétendre à une date
  if (r.fin === null && n > Math.max(r.tard + 30, auj)) return null;
  return Math.min(1, (n - r.debut) / (r.pret - r.debut));
}

export function stade(p, auj) {
  if (p.recolteLe) return 'Récolté';
  if (!p.fait) return 'Prévu';
  const r = reperes(p, auj);
  if (!r.pret) return 'En terre';
  return auj >= r.pret ? 'À récolter' : 'En croissance';
}

/** Une autre plantation occupe-t-elle déjà ce rang sur la même période ? */
export function conflit(potager, p, auj) {
  const plage = (q) => {
    const r = reperes(q, auj);
    return [r.debut, r.fin ?? (r.tard ? Math.max(r.tard, q.fait ? auj : 0) : Infinity)];
  };
  const [a, b] = plage(p);
  return potager.plantations.find((q) => {
    if (q.id === p.id || q.lit !== p.lit || q.rang !== p.rang) return false;
    const [c, d] = plage(q);
    return a < d && c < b;
  });
}

/** À faire : semis et plantations des sept prochains jours ou en retard, puis récoltes. */
export function taches(potager, auj) {
  const l = [];
  for (const p of potager.plantations) {
    if (p.recolteLe) continue;
    const n = versNumero(p.date);
    if (!p.fait && n <= auj + 7) l.push({ id: p.id, type: 'semer', ordre: n });
    else if (p.fait && reperes(p, auj).pret && reperes(p, auj).pret <= auj) l.push({ id: p.id, type: 'recolter', ordre: reperes(p, auj).pret });
  }
  return l.sort((a, b) => a.ordre - b.ordre);
}

/** Frise entre deux jours : une ligne par espèce. Types : 0 à semer, 1 en terre, 2 à récolter. */
export function evenements(potager, de, a, auj) {
  const lignes = new Map();
  for (const p of potager.plantations) {
    const r = reperes(p, auj);
    const l = [];
    if (p.fait) l.push({ type: 1, de: r.debut, a: r.fin ?? r.pret ?? Math.max(auj, r.debut) + 1 });
    else l.push({ type: 0, de: r.debut, a: r.debut + 10 });
    if (r.pret && r.fin === null) l.push({ type: 2, de: r.pret, a: Math.max(r.tard, r.pret + 10) });
    for (const e of l) {
      if (e.a <= de || e.de >= a) continue;
      if (!lignes.has(p.espece)) lignes.set(p.espece, []);
      lignes.get(p.espece).push({ ...e, de: Math.max(e.de, de), a: Math.min(e.a, a) });
    }
  }
  return [...lignes]
    .map(([id, l]) => {
      const barres = [];
      for (const e of l.sort((x, y) => ((x.type + 2) % 3) - ((y.type + 2) % 3) || x.de - y.de)) {
        const d = barres.at(-1);
        if (d?.type === e.type && e.de <= d.a) d.a = Math.max(d.a, e.a);
        else barres.push(e);
      }
      return { nom: espece(id).pluriel, debut: Math.min(...barres.map((e) => e.de)), barres };
    })
    .sort((x, y) => x.debut - y.debut);
}

export const aSemer = (mois) => ESPECES.filter((e) => [e.abri, e.exterieur, e.plantation].some((m) => m?.includes(mois)));

/** Relit une sauvegarde : refuse un fichier étranger, écarte ce qui est illisible. */
export function lireSauvegarde(brut) {
  const base = potagerVide();
  if (!brut || brut.version !== 1 || !Array.isArray(brut.plantations)) throw new Error('Ce fichier n’est pas une sauvegarde Binette.');
  const vus = new Set();
  for (const p of brut.plantations) {
    if (!p || typeof p !== 'object') continue;
    const ok = /^[\w-]{1,64}$/.test(p.id) && !vus.has(p.id) && espece(p.espece) && base.lits.some((l) => l.id === p.lit) &&
      Number.isInteger(p.rang) && p.rang >= 0 && p.rang < RANGS && dateValide(p.date) && (p.mode === 'semis' || p.mode === 'plant');
    if (!ok) continue;
    vus.add(p.id);
    base.plantations.push({
      id: p.id, espece: p.espece, variete: String(p.variete ?? '').slice(0, 60), lit: p.lit, rang: p.rang, mode: p.mode,
      date: p.date, fait: p.fait === true, duree: Number.isInteger(p.duree) && p.duree > 0 && p.duree <= 730 ? p.duree : null,
      recolteLe: dateValide(p.recolteLe) ? p.recolteLe : null,
    });
  }
  return { potager: base, ignorees: brut.plantations.length - base.plantations.length };
}
