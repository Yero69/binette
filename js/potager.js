// Calculs sur le potager, sans affichage ni stockage. Les dates sont des textes « AAAA-MM-JJ ».
import { ARBRES, BONS, ESPECES, ETUDES, MAUVAIS, ROTATION, definirPerso, espece, toutes } from './especes.js';

export const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
// Taille d'un potager, en cases.
export const MIN = 8;
export const MAX = 48;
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

// Chaque potager est une grille de cols × lignes cases. Une case de terre est notée y * 100 + x.
export const cle = (x, y) => y * 100 + x;
export function cases({ x, y, w, h }) {
  const l = [];
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) l.push(cle(i, j));
  return l;
}
export const xy = (c) => [c % 100, Math.floor(c / 100)];
const dessinDe = (plus, moins = []) => {
  const s = new Set(plus.flatMap(cases));
  for (const c of moins.flatMap(cases)) s.delete(c);
  return [...s].sort((a, b) => a - b);
};
export const MODELES = {
  u: ['Rectangle et U', dessinDe([{ x: 2, y: 1, w: 12, h: 3 }, { x: 2, y: 6, w: 12, h: 7 }], [{ x: 5, y: 6, w: 6, h: 4 }])],
  rectangle: ['Un rectangle', dessinDe([{ x: 2, y: 3, w: 12, h: 8 }])],
  bacs: ['Quatre carrés', dessinDe([{ x: 2, y: 1, w: 5, h: 5 }, { x: 9, y: 1, w: 5, h: 5 }, { x: 2, y: 8, w: 5, h: 5 }, { x: 9, y: 8, w: 5, h: 5 }])],
  vide: ['Page blanche', []],
};

export const nouveauJardin = (id, nom, modele = 'u', cols = 16, lignes = 14, pas = 50) => ({ id, nom, pas, cols, lignes, terre: MODELES[modele][1] });
/** Potager affiché, ou celui demandé. */
export const jardin = (g, id = g.actif) => g.jardins.find((j) => j.id === id);

export const potagerVide = () => ({
  version: 3,
  jardins: [nouveauJardin('j1', 'Mon potager')],
  actif: 'j1',
  plantations: [],
  especes: [],
  graines: [],
  arbres: [],
  lieu: null,
  arroseLe: null,
  reglages: { astuces: true, tutoVu: false },
});

const croise = (a, b, marge = 0) => a.jardin === b.jardin && a.x < b.x + b.w + marge && b.x < a.x + a.w + marge && a.y < b.y + b.h + marge && b.y < a.y + a.h + marge;
export const surTerre = (plan, zone) => zone.x >= 0 && zone.y >= 0 && zone.x + zone.w <= plan.cols && zone.y + zone.h <= plan.lignes && cases(zone).every((c) => plan.terre.includes(c));

/** Zone couverte par un tracé, selon la forme choisie. Un rang reste droit : le plus grand côté l'emporte. */
export function tracer(forme, a, b) {
  if (forme === 'plant') b = a;
  if (forme === 'rang') b = Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1]) ? [b[0], a[1]] : [a[0], b[1]];
  return { x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), w: Math.abs(a[0] - b[0]) + 1, h: Math.abs(a[1] - b[1]) + 1 };
}

const changer = (g, j) => ({ ...g, jardins: g.jardins.map((x) => (x.id === j.id ? j : x)) });
/** Change la terre du potager affiché, en l'agrandissant au besoin. Renvoie null si une culture en place serait effacée. */
export function redessiner(g, terre) {
  const j = jardin(g), s = new Set(terre);
  if (g.plantations.some((p) => p.jardin === j.id && !p.recolteLe && !cases(p).every((c) => s.has(c)))) return null;
  const l = [...s].sort((a, b) => a - b);
  return changer(g, { ...j, cols: Math.max(j.cols, ...l.map((c) => xy(c)[0] + 1)), lignes: Math.max(j.lignes, ...l.map((c) => xy(c)[1] + 1)), terre: l });
}

/** Ajoute (n > 0) ou enlève de l'herbe d'un côté. Renvoie le potager, ou la raison du refus : « taille » ou « occupe ». */
export function ajuster(g, cote, n) {
  const j = jardin(g);
  const large = cote === 'gauche' || cote === 'droite', debut = cote === 'gauche' || cote === 'haut';
  const dim = large ? 'cols' : 'lignes', t = j[dim] + n;
  if (t < MIN || t > MAX) return 'taille';
  const dedans = (a, long) => (debut ? a + n >= 0 : a + long <= t);
  const miennes = g.plantations.filter((p) => p.jardin === j.id);
  if (!j.terre.every((c) => dedans(xy(c)[large ? 0 : 1], 1)) || !miennes.every((p) => (large ? dedans(p.x, p.w) : dedans(p.y, p.h)))) return 'occupe';
  const dx = debut && large ? n : 0, dy = debut && !large ? n : 0;
  return { ...changer(g, { ...j, [dim]: t, terre: j.terre.map((c) => c + cle(dx, dy)) }), plantations: g.plantations.map((p) => (p.jardin === j.id ? { ...p, x: p.x + dx, y: p.y + dy } : p)) };
}

/** Texte sans accent ni majuscule, pour comparer et chercher. */
export const simple = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/’/g, "'").toLowerCase().replace(/œ/g, 'oe').trim();
/** Durée avant récolte : celle de l'utilisateur, sinon de la variété, sinon de l'espèce, sinon null. */
export function duree(p) {
  if (p.duree) return [p.duree, p.duree];
  const e = espece(p.espece);
  const v = p.variete && p.mode === e.depart && e.varietes.find((x) => x.length > 1 && simple(x[0]) === simple(p.variete));
  return v ? [v[1], v[2]] : e.jours[p.mode];
}
/** Une plante correspond-elle à la recherche ? Renvoie null, ou les variétés trouvées. */
export function chercher(e, q) {
  const s = simple(q);
  if (!s || simple(`${e.nom} ${e.latin ?? ''}`).includes(s)) return [];
  const v = e.varietes.filter((x) => simple(x[0]).includes(s)).map((x) => x[0]);
  return v.length ? v : null;
}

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

/** Avancement au jour auj : part de 0 à 1, étape, jours restants. null si la durée est inconnue ou la culture pas commencée. */
export const ETAPES = ['Semis', 'Levée', 'Croissance', 'Mature', 'À récolter'];
export function avancement(p, auj) {
  const r = reperes(p, auj);
  if (!p.fait || p.recolteLe || !r.pret) return null;
  const part = Math.max(0, Math.min(1, (auj - r.debut) / (r.pret - r.debut)));
  return { part, etape: part >= 1 ? 4 : part >= 0.8 ? 3 : part >= 0.35 ? 2 : part >= 0.1 ? 1 : 0, reste: Math.max(0, r.pret - auj) };
}

export function stade(p, auj) {
  if (p.recolteLe) return 'Récolté';
  if (!p.fait) return 'Prévu';
  const r = reperes(p, auj);
  if (!r.pret) return 'En terre';
  return auj >= r.pret ? 'À récolter' : 'En croissance';
}

const plage = (q, auj) => {
  const r = reperes(q, auj);
  return [r.debut, r.fin ?? (r.tard ? Math.max(r.tard, q.fait ? auj : 0) : Infinity)];
};
const ensemble = (p, q, auj) => {
  const [a, b] = plage(p, auj), [c, d] = plage(q, auj);
  return a < d && c < b;
};

/** Une autre culture occupe-t-elle déjà ces cases sur la même période ? */
export const conflit = (potager, p, auj) => potager.plantations.find((q) => q.id !== p.id && croise(p, q) && ensemble(p, q, auj));

/** Cultures passées sur ces cases, de la plus récente à la plus ancienne. */
export const historique = (potager, p) =>
  potager.plantations.filter((q) => q.id !== p.id && q.date < p.date && croise(p, q)).sort((a, b) => b.date.localeCompare(a.date));

/** Conseils avant de planter : rotation et voisins. */
export function avis(potager, p, auj) {
  const l = [];
  const e = espece(p.espece);
  if (e.famille) {
    const ans = ROTATION[e.famille] ?? 1;
    const q = historique(potager, p).find((q) => espece(q.espece).famille === e.famille && versNumero(p.date) - versNumero(q.recolteLe ?? q.date) < ans * 365);
    if (q) l.push({ type: 'rotation', bon: false, texte: `Même famille au même endroit : ${espece(q.espece).nom.toLowerCase()}, ${enClair(q.date, true)}. ${ROTATION[e.famille] ? `Attends plutôt ${ans} ans.` : 'Évite deux années de suite.'}` });
  }
  const vus = new Set();
  for (const q of potager.plantations) {
    if (q.id === p.id || q.recolteLe || vus.has(q.espece) || !croise(p, q, 1) || !ensemble(p, q, auj)) continue;
    vus.add(q.espece);
    const paire = (t) => t.some((x) => x.includes(p.espece) && x.includes(q.espece) && p.espece !== q.espece);
    const nom = espece(q.espece).nom.toLowerCase();
    const etude = ETUDES.find((x) => x.includes(p.espece) && x.includes(q.espece) && p.espece !== q.espece);
    if (etude) { l.push({ type: 'voisin', bon: !!etude[2], texte: `${etude[2] ? 'Bon' : 'Mauvais'} voisin : ${nom}, ${etude[3]} (${etude[4] ? 'essai publié' : 'guide universitaire'}).` }); continue; }
    if (paire(BONS)) l.push({ type: 'voisin', bon: true, texte: `Bon voisin selon la tradition : ${nom}.` });
    if (paire(MAUVAIS)) l.push({ type: 'voisin', bon: false, texte: `Mauvais voisin selon la tradition : ${nom}.` });
  }
  return l;
}
export const bonsVoisins = (id) => BONS.filter((p) => p.includes(id)).map((p) => espece(p.find((x) => x !== id)).nom.toLowerCase());
/** Voisins testés ou conseillés par des guides : { bons, mauvais }, en noms. */
export function voisins(id) {
  const l = ETUDES.filter((p) => p[0] === id || p[1] === id);
  const noms = (bon) => l.filter((p) => p[2] === bon && p[0] !== p[1]).map((p) => espece(p[0] === id ? p[1] : p[0]).nom.toLowerCase());
  return { bons: noms(1), mauvais: noms(0) };
}

/** À faire : semis des sept prochains jours ou en retard, récoltes prêtes, soins du verger ce mois-ci. */
export function taches(potager, auj) {
  const l = [];
  for (const p of potager.plantations) {
    if (p.recolteLe) continue;
    const n = versNumero(p.date);
    const pret = reperes(p, auj).pret;
    if (!p.fait && n <= auj + 7) l.push({ id: p.id, type: 'semer', ordre: n });
    else if (p.fait && pret && pret <= auj) l.push({ id: p.id, type: 'recolter', ordre: pret });
  }
  l.sort((a, b) => a.ordre - b.ordre);
  const [annee, mois] = versIso(auj).split('-').map(Number);
  for (const a of potager.arbres)
    for (const soin of ['taille', 'recolte']) if (a[soin].includes(mois) && a.faits[soin] !== annee) l.push({ id: a.id, type: soin, ordre: auj });
  return l;
}

/** Frise : trois lignes, avec des groupes comme « 3 à semer ». largeur : place minimale d'un groupe, en jours. */
export function groupes(potager, de, a, auj, largeur = 85) {
  const tout = [[], [], []];
  for (const p of potager.plantations) {
    const r = reperes(p, auj);
    if (p.fait) tout[1].push({ de: r.debut, a: r.fin ?? r.pret ?? Math.max(auj, r.debut) + 1 });
    else tout[0].push({ de: r.debut, a: r.debut + 1, mode: p.mode });
    if (r.pret && r.fin === null) tout[2].push({ de: r.pret, a: r.tard + 1 });
  }
  return tout.map((l) => {
    const g = [];
    for (const e of l.filter((e) => e.a > de && e.de < a).sort((x, y) => x.de - y.de)) {
      const debut = Math.min(Math.max(e.de, de), a - largeur), fin = Math.min(a, Math.max(e.a, debut + largeur));
      const d = g.at(-1);
      if (d && debut < d.a) Object.assign(d, { n: d.n + 1, a: Math.max(d.a, fin), plant: d.plant && e.mode === 'plant' });
      else g.push({ de: debut, a: fin, n: 1, plant: e.mode === 'plant' });
    }
    return g;
  });
}

/** Ce qui se passe pendant le mois du jour n, avec les noms. */
export function duMois(potager, n, auj) {
  const mois = versIso(n).slice(0, 7);
  const debut = versNumero(mois + '-01');
  const fin = debut + new Date(Date.UTC(+mois.slice(0, 4), +mois.slice(5), 0)).getUTCDate();
  const semer = new Set(), recolter = new Set(), tailler = new Set();
  for (const p of potager.plantations) {
    const r = reperes(p, auj);
    const nom = espece(p.espece).pluriel.toLowerCase();
    if (!p.fait && r.debut >= debut && r.debut < fin) semer.add(nom);
    if (r.pret && r.fin === null && r.pret < fin && r.tard >= debut) recolter.add(nom);
  }
  for (const a of potager.arbres) {
    if (a.recolte.includes(+mois.slice(5))) recolter.add(nomArbre(a).toLowerCase());
    if (a.taille.includes(+mois.slice(5))) tailler.add(nomArbre(a).toLowerCase());
  }
  return { semer: [...semer], recolter: [...recolter], tailler: [...tailler] };
}

export const nomArbre = (a) => (a.espece === 'autre' ? a.nom || 'Arbre' : ARBRES.find((x) => x.id === a.espece).nom);
const moisDe = (e) => [e.abri, e.exterieur, e.plantation].filter(Boolean).flat();
export const aSemer = (mois) => ESPECES.filter((e) => moisDe(e).includes(mois));
/** Mois à attendre avant de pouvoir semer ou planter : 0 = maintenant, null = inconnu. */
export function attente(e, mois) {
  const l = moisDe(e);
  return l.length ? Math.min(...l.map((m) => (m - mois + 12) % 12)) : null;
}

// --- Sauvegarde

const ID = /^[\w-]{1,64}$/;
const texte = (s, n = 60) => (typeof s === 'string' ? s.trim().slice(0, n) : '');
const moisOk = (l) => (Array.isArray(l) ? [...new Set(l.filter((m) => Number.isInteger(m) && m >= 1 && m <= 12))].sort((a, b) => a - b) : []);
const entier = (n, a, b) => Number.isInteger(n) && n >= a && n <= b;

// Première version : cinq planches de trois rangs.
const PLANCHES = { l1: [5, 0], l2: [11, 0], l3: [0, 6], l4: [6, 6], l5: [11, 10] };
const seul = (b, pas, terre, plantations) => ({ ...b, version: 3, actif: 'j1', jardins: [{ ...nouveauJardin('j1', 'Mon potager'), pas, terre }], plantations: plantations.map((p) => p && { ...p, jardin: 'j1' }) });
const depuisV1 = (b) =>
  seul(b, 50, dessinDe(Object.values(PLANCHES).map(([x, y]) => ({ x, y, w: 5, h: 3 }))), b.plantations.map((p) => (PLANCHES[p?.lit] && entier(p.rang, 0, 2) ? { ...p, x: PLANCHES[p.lit][0], y: PLANCHES[p.lit][1] + p.rang, w: 5, h: 1 } : null)));
// Deuxième version : un seul potager de 16 × 14 cases, notées y * 16 + x.
const depuisV2 = (b) => seul(b, b.plan.pas, b.plan.terre.filter((c) => entier(c, 0, 16 * 14 - 1)).map((c) => cle(c % 16, Math.floor(c / 16))), b.plantations);

/** Relit une sauvegarde : refuse un fichier étranger, écarte ce qui est illisible. */
export function lireSauvegarde(brut) {
  if (Array.isArray(brut?.plantations)) {
    if (brut.version === 1) brut = depuisV1(brut);
    else if (brut.version === 2 && Array.isArray(brut.plan?.terre)) brut = depuisV2(brut);
  }
  if (brut?.version !== 3 || !Array.isArray(brut.plantations) || !Array.isArray(brut.jardins)) throw new Error('Ce fichier n’est pas une sauvegarde Binette.');
  const g = potagerVide();
  let ignorees = 0;
  const vus = new Set();
  const garder = (liste, lire) => {
    const l = [];
    for (const x of Array.isArray(liste) ? liste : []) {
      const y = x && typeof x === 'object' && ID.test(x.id) && !vus.has(x.id) ? lire(x) : null;
      if (y) { vus.add(y.id); l.push(y); } else ignorees++;
    }
    return l;
  };
  g.jardins = garder(brut.jardins, (x) => {
    if (!entier(x.cols, MIN, MAX) || !entier(x.lignes, MIN, MAX) || !Array.isArray(x.terre)) return null;
    const terre = [...new Set(x.terre.filter((c) => entier(c, 0, cle(MAX, MAX)) && xy(c)[0] < x.cols && xy(c)[1] < x.lignes))].sort((a, b) => a - b);
    return { id: x.id, nom: texte(x.nom, 40) || 'Potager', pas: [25, 50, 100].includes(x.pas) ? x.pas : 50, cols: x.cols, lignes: x.lignes, terre };
  });
  if (!g.jardins.length) throw new Error('Cette sauvegarde ne contient aucun potager lisible.');
  g.actif = jardin(g, brut.actif)?.id ?? g.jardins[0].id;
  g.especes = garder(brut.especes, (e) => (texte(e.nom) && ESPECES.some((x) => x.id === e.dessin) && !ESPECES.some((x) => x.id === e.id) ? { id: e.id, nom: texte(e.nom), dessin: e.dessin } : null));
  const connues = new Set([...ESPECES, ...g.especes].map((e) => e.id));
  g.plantations = garder(brut.plantations, (p) => {
    if (!connues.has(p.espece) || !dateValide(p.date) || !['semis', 'plant'].includes(p.mode)) return null;
    const j = jardin(g, p.jardin);
    if (!j || ![p.x, p.y].every((n) => entier(n, 0, MAX)) || ![p.w, p.h].every((n) => entier(n, 1, MAX)) || p.x + p.w > j.cols || p.y + p.h > j.lignes) return null;
    return {
      id: p.id, jardin: j.id, espece: p.espece, variete: texte(p.variete), x: p.x, y: p.y, w: p.w, h: p.h, mode: p.mode, date: p.date, fait: p.fait === true,
      duree: entier(p.duree, 1, 730) ? p.duree : null, recolteLe: dateValide(p.recolteLe) ? p.recolteLe : null,
    };
  });
  g.graines = garder(brut.graines, (s) => (connues.has(s.espece) && ['ok', 'peu', 'vide'].includes(s.stock) ? { id: s.id, espece: s.espece, variete: texte(s.variete), stock: s.stock } : null));
  g.arbres = garder(brut.arbres, (a) =>
    ARBRES.some((x) => x.id === a.espece)
      ? { id: a.id, espece: a.espece, nom: texte(a.nom), variete: texte(a.variete), annee: entier(a.annee, 1800, 2200) ? a.annee : null, lieu: texte(a.lieu), taille: moisOk(a.taille), floraison: moisOk(a.floraison), recolte: moisOk(a.recolte),
          faits: Object.fromEntries(['taille', 'recolte'].filter((k) => entier(a.faits?.[k], 1800, 2200)).map((k) => [k, a.faits[k]])) }
      : null);
  const l = brut.lieu;
  if (l && texte(l.nom, 80) && Math.abs(l.lat) <= 90 && Math.abs(l.lon) <= 180) g.lieu = { nom: texte(l.nom, 80), lat: Number(l.lat), lon: Number(l.lon) };
  g.arroseLe = dateValide(brut.arroseLe) ? brut.arroseLe : null;
  g.reglages = { astuces: brut.reglages?.astuces !== false, tutoVu: brut.reglages?.tutoVu === true };
  return { potager: g, ignorees };
}
export { definirPerso, toutes };
