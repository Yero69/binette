// Semis en godets : des plaques à trous, où chaque godet a sa plante et son état.
import { espece, infoVariete } from './especes.js';

export const COLS_PLAQUE = 10, LIGNES_PLAQUE = 14;
export const FORMATS = [[3, 2], [4, 3], [6, 4], [8, 5], [10, 6], [7, 11], [7, 12]];
export const ETATS = ['seme', 'leve', 'rate'];

const changer = (g, lots) => ({ ...g, godets: lots.filter((l) => Object.keys(l.cases).length) });
/** Ce que contient chaque godet de la plaque : numéro → { lot, etat }. */
export function contenu(g, plaque) {
  const m = new Map();
  for (const lot of g.godets) if (lot.plaque === plaque) for (const [n, etat] of Object.entries(lot.cases)) m.set(Number(n), { lot, etat });
  return m;
}
/** Sème un lot dans ces godets. Un godet où rien n'a levé peut resservir ; null si l'un d'eux est déjà pris. */
export function semer(g, lot, cases) {
  const la = contenu(g, lot.plaque);
  if (!cases.length || cases.some((n) => la.has(n) && la.get(n).etat !== 'rate')) return null;
  const libre = vider(g, lot.plaque, cases);
  return { ...libre, godets: [...libre.godets, { ...lot, cases: Object.fromEntries(cases.map((n) => [n, 'seme'])) }] };
}
export function marquer(g, plaque, cases, etat) {
  const s = new Set(cases.map(Number));
  return { ...g, godets: g.godets.map((l) => (l.plaque === plaque && l.fait ? { ...l, cases: Object.fromEntries(Object.entries(l.cases).map(([n, e]) => [n, s.has(Number(n)) ? etat : e])) } : l)) };
}
export function vider(g, plaque, cases) {
  const s = new Set(cases.map(Number));
  return changer(g, g.godets.map((l) => (l.plaque === plaque ? { ...l, cases: Object.fromEntries(Object.entries(l.cases).filter(([n]) => !s.has(Number(n)))) } : l)));
}
/** Change la taille d'une plaque, chaque godet restant à sa place. null si un godet occupé disparaissait. */
export function retaillerPlaque(g, id, cols, lignes) {
  const p = g.plaques.find((x) => x.id === id);
  const neuf = (n) => { const x = n % p.cols, y = Math.floor(n / p.cols); return x < cols && y < lignes ? y * cols + x : null; };
  if ([...contenu(g, id).keys()].some((n) => neuf(n) === null)) return null;
  return {
    ...g,
    plaques: g.plaques.map((x) => (x === p ? { ...p, cols, lignes } : x)),
    godets: g.godets.map((l) => (l.plaque === id ? { ...l, cases: Object.fromEntries(Object.entries(l.cases).map(([n, e]) => [neuf(Number(n)), e])) } : l)),
  };
}
export const oterPlaque = (g, id) => ({ ...g, plaques: g.plaques.filter((p) => p.id !== id), godets: g.godets.filter((l) => l.plaque !== id) });

export const numeros = (lot, ...etats) => Object.entries(lot.cases).filter(([, e]) => !etats.length || etats.includes(e)).map(([n]) => Number(n));
export const bilan = (lot) => ({ total: numeros(lot).length, leves: numeros(lot, 'leve').length, rates: numeros(lot, 'rate').length });
/** Mois de mise en terre : ceux de la variété, sinon de l'espèce, sinon null. */
export const moisRepiquage = (lot) => {
  const l = infoVariete(lot.espece, lot.variete)?.p ?? espece(lot.espece).plantation;
  return l?.length ? l : null;
};
/** Des plants ont levé et c'est le mois de les mettre en terre. */
export const aRepiquer = (lot, mois) => lot.fait && bilan(lot).leves > 0 && Boolean(moisRepiquage(lot)?.includes(mois));
