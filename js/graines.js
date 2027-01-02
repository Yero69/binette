// Calculs sur les sachets, l'étagère et ce qu'il faut prévoir. Sans affichage ni stockage.
import { courante, espece, toutes } from './especes.js';
import { versIso, versNumero } from './potager.js';

export const COLS_MAX = 6, LIGNES_MAX = 10;
/** Se plantent, mais s'achètent et se rangent comme des graines. */
export const BULBES = ['potato', 'garlic', 'shallot'];
/** Nom d'une case : celui donné par l'utilisateur, sinon A1, A2, B1… */
export const nomCase = (e, n) => e.noms[n] || `${String.fromCharCode(65 + Math.floor(n / e.cols))}${(n % e.cols) + 1}`;
/** Sachets encore utilisables, du plus pressé au plus tranquille ; sans année à la fin. */
export const parUrgence = (l) => [...l].sort((a, b) => (a.annee ?? 9999) - (b.annee ?? 9999));
export const enReserve = (s) => s.stock === 'ok' || s.stock === 'peu';
/** Où en est la date limite : 'passe', 'cette' (à finir cette année), 'ok', ou null si elle n'est pas notée. */
export const limite = (s, annee) => (!s.annee ? null : s.annee < annee ? 'passe' : s.annee === annee ? 'cette' : 'ok');
export const range = (g, s) => (s.place ? g.etageres.find((e) => e.id === s.place.etagere) : null);

/** Change la taille d'une étagère en gardant chaque sachet à sa place. null si une case occupée disparaîtrait. */
export function retailler(g, id, cols, lignes) {
  const e = g.etageres.find((x) => x.id === id);
  const vers = (n) => { const x = n % e.cols, y = Math.floor(n / e.cols); return x < cols && y < lignes ? y * cols + x : null; };
  const ici = (s) => s.place?.etagere === id;
  if (g.graines.some((s) => ici(s) && s.stock !== 'achat' && vers(s.place.n) === null)) return null;
  const noms = Object.fromEntries(Object.entries(e.noms).map(([n, t]) => [vers(Number(n)), t]).filter(([n]) => n !== 'null' && n !== null));
  return { ...g, etageres: g.etageres.map((x) => (x.id === id ? { ...x, cols, lignes, noms } : x)), graines: g.graines.map((s) => (ici(s) ? { ...s, place: vers(s.place.n) === null ? null : { etagere: id, n: vers(s.place.n) } } : s)) };
}

const DEPARTS = [['abri', 'À semer sous abri'], ['exterieur', 'À semer dehors'], ['plantation', 'À planter']];
/** Jours d'avance pour laisser le temps d'acheter les graines. */
export const AVANCE = 45;
/**
 * Plantes dont une période de semis ou de plantation commence bientôt, les favorites d'abord.
 * stock : état du meilleur sachet ('ok', 'peu', 'passe', 'vide', 'achat') ou null s'il n'y en a pas.
 */
export function aPrevoir(potager, auj, seulementFavoris = false) {
  const [annee, mois] = versIso(auj).split('-').map(Number);
  const miennes = new Set([...potager.graines, ...potager.plantations].map((x) => x.espece));
  const prevues = new Set(potager.plantations.filter((p) => !p.fait).map((p) => p.espece));
  const l = [];
  for (const e of toutes()) {
    const favori = potager.favoris.includes(e.id);
    if (e.cat === 'arbre' || prevues.has(e.id) || (seulementFavoris && !favori)) continue;
    let choix = null;
    for (const [cle, texte] of DEPARTS) {
      const periode = e[cle];
      if (!periode || periode.length === 12) continue;
      for (const m of periode) {
        if (periode.includes(((m + 10) % 12) + 1)) continue; // seul le début d'une période compte
        const jour = versNumero(`${m > mois ? annee : annee + 1}-${String(m).padStart(2, '0')}-01`);
        if (jour - auj <= AVANCE && (!choix || jour < choix.jour)) choix = { id: e.id, texte, mois: m, jour, semis: cle !== 'plantation' };
      }
    }
    if (!choix) continue;
    const s = potager.graines.filter((x) => x.espece === e.id);
    const bons = s.filter((x) => enReserve(x) && limite(x, +versIso(choix.jour).slice(0, 4)) !== 'passe');
    const stock = bons.some((x) => x.stock === 'ok') ? 'ok' : bons.length ? 'peu' : s.some((x) => x.stock === 'achat') ? 'achat' : s.some(enReserve) ? 'passe' : s.length ? 'vide' : null;
    l.push({ ...choix, favori, mienne: miennes.has(e.id), connue: courante(e), stock });
  }
  const rang = (x) => (x.favori ? 0 : x.mienne ? 1 : x.connue ? 2 : 3);
  return l.sort((a, b) => rang(a) - rang(b) || a.jour - b.jour || espece(a.id).nom.localeCompare(espece(b.id).nom, 'fr'));
}
