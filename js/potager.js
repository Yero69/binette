// Calculs sur le potager, sans affichage ni stockage. Les dates sont des textes « AAAA-MM-JJ ».
import { COLS_PLAQUE, ETATS, LIGNES_PLAQUE, aRepiquer } from './godets.js';
import { ARBRES, BONS, EN_POT, ESPECES, ETUDES, MAUVAIS, ROTATION, definirPerso, espece, infoVariete, simple, toutes } from './especes.js';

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

export const nouveauJardin = (id, nom, modele = 'u', cols = 16, lignes = 14, pas = 50) => ({ id, nom, type: 'terre', pas, cols, lignes, terre: MODELES[modele][1] });

// Un balcon est une grille de cases de 20 cm. Sa terre est celle de ses pots et jardinières (bacs).
export const BACS = {
  j60: ['Jardinière 60 cm', 3, 1], j80: ['Jardinière 80 cm', 4, 1], j100: ['Jardinière 1 m', 5, 1],
  p20: ['Pot 20 cm', 1, 1, true], p40: ['Pot 40 cm', 2, 2, true], c40: ['Bac 40 × 40 cm', 2, 2], c60: ['Bac 60 × 60 cm', 3, 3], t120: ['Sur pieds 1,2 m', 6, 3],
};
export const nouveauBalcon = (id, nom, cols, lignes) => ({ id, nom, type: 'balcon', pas: 20, cols, lignes, bacs: [], terre: [] });
const garnir = (j, bacs) => ({ ...j, bacs, terre: bacs.flatMap(cases).sort((a, b) => a - b) });
const couvre = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const tient = (j, b) => b.x >= 0 && b.y >= 0 && b.x + b.w <= j.cols && b.y + b.h <= j.lignes && !j.bacs.some((x) => x.id !== b.id && couvre(x, b));
/** Pot ou jardinière sous une case, ou qui contient toute une zone. */
export const bacDe = (j, z) => j.bacs?.find((b) => z.x >= b.x && z.y >= b.y && z.x + (z.w ?? 1) <= b.x + b.w && z.y + (z.h ?? 1) <= b.y + b.h);
/** Pose ou déplace un bac sur le balcon affiché, avec ce qui y pousse. null s'il n'y a pas la place. */
export function poserBac(g, b) {
  const j = jardin(g), ancien = j.bacs.find((x) => x.id === b.id);
  if (!tient(j, b)) return null;
  const plantations = !ancien ? g.plantations : g.plantations.map((p) => (p.jardin === j.id && bacDe({ bacs: [ancien] }, p) ? { ...p, x: p.x + b.x - ancien.x, y: p.y + b.y - ancien.y } : p));
  return { ...changer(g, garnir(j, ancien ? j.bacs.map((x) => (x.id === b.id ? b : x)) : [...j.bacs, b])), plantations };
}
/** Retire un bac du balcon affiché. null si une culture y est encore. */
export function oterBac(g, id) {
  const j = jardin(g), b = j.bacs.find((x) => x.id === id);
  if (g.plantations.some((p) => p.jardin === j.id && !p.recolteLe && bacDe({ bacs: [b] }, p))) return null;
  return changer(g, garnir(j, j.bacs.filter((x) => x.id !== id)));
}
/** Potager affiché, ou celui demandé. */
export const jardin = (g, id = g.actif) => g.jardins.find((j) => j.id === id);

export const potagerVide = () => ({
  version: 6,
  jardins: [nouveauJardin('j1', 'Mon potager')],
  actif: 'j1',
  plantations: [],
  especes: [],
  favoris: [],
  graines: [],
  etageres: [],
  plaques: [],
  godets: [],
  arbres: [],
  lieu: null,
  arroseLe: null,
  sauveLe: null,
  rappelLe: null,
  reglages: { astuces: true, tutoVu: false, verger: true, graines: true, godets: true, rappel: true, anime: true, prevoir: '' },
});

const croise = (a, b, marge = 0) => a.jardin === b.jardin && a.x < b.x + b.w + marge && b.x < a.x + a.w + marge && a.y < b.y + b.h + marge && b.y < a.y + a.h + marge;
export const surTerre = (plan, zone) => zone.x >= 0 && zone.y >= 0 && zone.x + zone.w <= plan.cols && zone.y + zone.h <= plan.lignes && cases(zone).every((c) => plan.terre.includes(c)) && (!plan.bacs || Boolean(bacDe(plan, zone)));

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

/** Plus petit côté possible, en cases. */
export const mini = (j) => (j.type === 'balcon' ? 4 : MIN);
/** Ajoute (n > 0) ou enlève de l'herbe d'un côté. Renvoie le potager, ou la raison du refus : « taille » ou « occupe ». */
export function ajuster(g, cote, n) {
  const j = jardin(g);
  const large = cote === 'gauche' || cote === 'droite', debut = cote === 'gauche' || cote === 'haut';
  const dim = large ? 'cols' : 'lignes', t = j[dim] + n;
  if (t < mini(j) || t > MAX) return 'taille';
  const dedans = (a, long) => (debut ? a + n >= 0 : a + long <= t);
  const miennes = g.plantations.filter((p) => p.jardin === j.id);
  if (!j.terre.every((c) => dedans(xy(c)[large ? 0 : 1], 1)) || !miennes.every((p) => (large ? dedans(p.x, p.w) : dedans(p.y, p.h)))) return 'occupe';
  const dx = debut && large ? n : 0, dy = debut && !large ? n : 0;
  return { ...changer(g, { ...j, [dim]: t, terre: j.terre.map((c) => c + cle(dx, dy)), ...(j.bacs ? { bacs: j.bacs.map((b) => ({ ...b, x: b.x + dx, y: b.y + dy })) } : {}) }), plantations: g.plantations.map((p) => (p.jardin === j.id ? { ...p, x: p.x + dx, y: p.y + dy } : p)) };
}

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
  const [pret, tard] = selonVariete(p, debut, d) ?? (d ? [debut + d[0], debut + d[1]] : [null, null]);
  const r = { debut, pret, tard, fin: p.recolteLe ? versNumero(p.recolteLe) : null, releve: null };
  // stade noté par l'utilisateur : le temps qui reste est compté à partir de ce jour-là
  const n = p.fait && p.releve && pret ? versNumero(p.releve.date) : null;
  if (n === null || n < debut) return r;
  const part = PARTS[p.releve.etape], suite = n + Math.round((1 - part) * (pret - debut));
  return { ...r, pret: suite, tard: suite + tard - pret, releve: { n, part } };
}
/** Part de la croissance, de 0 à 1, pour chaque étape notée à la main. */
export const PARTS = [0.05, 0.15, 0.5, 0.85, 1];
/** Part de la croissance atteinte au jour n. */
function part({ debut, pret, releve: k }, n) {
  const v = !k ? (n - debut) / (pret - debut) : n < k.n ? (k.part * (n - debut)) / (k.n - debut) : pret === k.n ? 1 : k.part + ((1 - k.part) * (n - k.n)) / (pret - k.n);
  return Math.max(0, Math.min(1, v));
}
const moisJour = (n) => +versIso(n).slice(5, 7);
/**
 * Une variété semée dans ses mois se récolte dans ses mois : une laitue d'hiver semée en septembre attend mars.
 * Renvoie [début, fin] au premier de ces mois, ou null si la durée habituelle convient ou si rien ne permet de trancher.
 */
function selonVariete(p, debut, d) {
  const v = !p.duree && infoVariete(p.espece, p.variete);
  const depart = v && (p.mode === 'semis' ? v.s : v.p);
  if (!v?.r || !depart?.includes(moisJour(debut))) return null;
  let n = debut + (d ? d[0] : 30);
  if (v.r.includes(moisJour(n))) return null;
  const limite = n + 183;
  while (!v.r.includes(moisJour(n))) n++;
  return n > limite ? null : [n, n + (d ? d[1] - d[0] : 30)];
}
/** La date de récolte vient-elle des mois de la variété, plutôt que d'une durée ? */
export const dateSelonVariete = (p, auj) => Boolean(selonVariete(p, p.fait ? versNumero(p.date) : Math.max(versNumero(p.date), auj), duree(p)));
/** Une liste de mois en clair : « août à octobre », « février à avril et août ». */
export function periode(l) {
  if (l.length === 12) return "toute l'année";
  const nom = (m) => new Date(Date.UTC(2001, m - 1, 1)).toLocaleDateString('fr-FR', { month: 'long', timeZone: 'UTC' });
  const avant = (m) => (m + 10) % 12 + 1, apres = (m) => m % 12 + 1;
  const t = l.filter((m) => !l.includes(avant(m))).map((m) => { let z = m; while (l.includes(apres(z))) z = apres(z); return z === m ? nom(m) : `${nom(m)} à ${nom(z)}`; });
  return t.length > 1 ? `${t.slice(0, -1).join(', ')} et ${t.at(-1)}` : t[0] ?? '';
}

/** Croissance estimée au jour n : null si absente, sinon de 0 à 1. */
export function croissance(p, n, auj) {
  const r = reperes(p, auj);
  if (n < r.debut || (r.fin !== null && n >= r.fin)) return null;
  if (!r.pret) return 0.5; // durée inconnue : taille moyenne, sans prétendre à une date
  if (r.fin === null && n > Math.max(r.tard + 30, auj)) return null;
  return part(r, n);
}

/** Avancement au jour auj : part de 0 à 1, étape, jours restants. null si la durée est inconnue ou la culture pas commencée. */
export const ETAPES = ['Semis', 'Levée', 'Croissance', 'Mature', 'À récolter'];
export function avancement(p, auj) {
  const r = reperes(p, auj);
  if (!p.fait || p.recolteLe || !r.pret) return null;
  const k = part(r, auj);
  return { part: k, etape: k >= 1 ? 4 : k >= 0.8 ? 3 : k >= 0.35 ? 2 : k >= 0.1 ? 1 : 0, reste: Math.max(0, r.pret - auj) };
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
  const bac = bacDe(jardin(potager, p.jardin) ?? {}, p), pot = EN_POT[p.espece];
  if (bac && pot && bac.prof && bac.prof < pot[0]) l.push({ type: 'pot', bon: false, texte: `Ce pot est un peu juste : ${bac.prof} cm de terre, il en faut au moins ${pot[0]}.` });
  else if (bac && pot && !bac.prof) l.push({ type: 'pot', bon: true, texte: `En pot, prévois ${pot[0] === pot[1] ? `au moins ${pot[0]}` : `${pot[0]} à ${pot[1]}`} cm de terre.` });
  if (e.famille) {
    const ans = ROTATION[e.famille] ?? 1;
    const q = historique(potager, p).find((q) => espece(q.espece).famille === e.famille && versNumero(p.date) - versNumero(q.recolteLe ?? q.date) < ans * 365);
    if (q) l.push({ type: 'rotation', bon: false, texte: `Même famille au même endroit : ${espece(q.espece).nom.toLowerCase()}, ${enClair(q.date, true)}. ${bac ? 'Change la terre du pot avant.' : ROTATION[e.famille] ? `Attends plutôt ${ans} ans.` : 'Évite deux années de suite.'}` });
  }
  const v = infoVariete(p.espece, p.variete);
  const bonsMois = v && (p.mode === 'semis' ? v.s : v.p);
  if (bonsMois && !bonsMois.includes(+p.date.slice(5, 7))) l.push({ type: 'variete', bon: false, texte: `Ce n'est pas le mois habituel pour ${v.nom} : ${p.mode === 'semis' ? 'semis' : 'plantation'} ${periode(bonsMois)}.` });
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
/** Une récolte notée dans la semaine : inutile de la redemander chaque jour. */
const recentes = (p, auj) => (p.recoltes ?? []).some((x) => versNumero(x.date) + 7 > auj);
/** Carnet de récoltes : [[année, [[espèce, [[quantité, unité]…], nombre de récoltes]…]]…], la plus récente d'abord. */
export function carnet(potager) {
  const ans = new Map();
  for (const p of potager.plantations)
    for (const x of p.recoltes ?? []) {
      const a = x.date.slice(0, 4);
      if (!ans.has(a)) ans.set(a, new Map());
      const m = ans.get(a);
      if (!m.has(p.espece)) m.set(p.espece, { n: 0, sommes: new Map() });
      const e = m.get(p.espece), u = x.u === 'g' ? 'kg' : x.u;
      e.n++;
      if (x.n !== null) e.sommes.set(u, (e.sommes.get(u) ?? 0) + (x.u === 'g' ? x.n / 1000 : x.n));
    }
  return [...ans].sort((a, b) => b[0] - a[0]).map(([a, m]) => [a, [...m].map(([id, e]) => [id, [...e.sommes].map(([u, n]) => [Math.round(n * 1000) / 1000, u]), e.n])]);
}
export const UNITES = ['kg', 'g', 'pièces', 'bottes'];

/** Faut-il proposer une sauvegarde ? Après deux semaines, ou dès qu'il y a quelque chose à perdre. */
export const sauvegardeDue = (g, auj) =>
  g.reglages.rappel && (g.rappelLe ? versNumero(g.rappelLe) <= auj : g.plantations.length + g.graines.length + g.arbres.length + g.godets.length >= 3);

export function taches(potager, auj) {
  const l = [];
  for (const p of potager.plantations) {
    if (p.recolteLe) continue;
    const n = versNumero(p.date);
    const pret = reperes(p, auj).pret;
    if (!p.fait && n <= auj + 7) l.push({ id: p.id, type: 'semer', ordre: n });
    else if (p.fait && pret && pret <= auj && !recentes(p, auj)) l.push({ id: p.id, type: 'recolter', ordre: pret });
  }
  const [annee, mois] = versIso(auj).split('-').map(Number);
  if (potager.reglages.godets)
    for (const g of potager.godets) {
      const n = versNumero(g.date);
      if (!g.fait && n <= auj + 7) l.push({ id: g.id, type: 'godets', ordre: n });
      else if (aRepiquer(g, mois)) l.push({ id: g.id, type: 'repiquer', ordre: auj });
    }
  l.sort((a, b) => a.ordre - b.ordre);
  for (const a of potager.arbres) {
    for (const soin of ['taille', 'recolte']) if (aFaire(a, soin, annee, mois) && !faitEn(a, soin, annee, mois)) l.push({ id: a.id, type: soin, ordre: auj });
    const pas = rythmeEau(a, annee, mois);
    const eau = a.suivi.filter((x) => x.type === 'eau').map((x) => x.date).sort().at(-1);
    if (pas && (!eau || versNumero(eau) + pas <= auj)) l.push({ id: a.id, type: 'eau', ordre: auj, pas });
  }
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
    const ce = [+mois.slice(0, 4), +mois.slice(5)];
    if (aFaire(a, 'recolte', ...ce)) recolter.add(nomArbre(a).toLowerCase());
    if (aFaire(a, 'taille', ...ce)) tailler.add(nomArbre(a).toLowerCase());
  }
  return { semer: [...semer], recolter: [...recolter], tailler: [...tailler] };
}

// --- Verger. Un arbre garde ce que l'utilisateur sait ; tout le reste se déduit des repères de js/arbres.js.
// plante : 'AAAA' ou 'AAAA-MM' ; ne : année de naissance estimée ; mois : seulement les mois corrigés à la main.

export const refArbre = (a) => ARBRES.find((x) => x.id === a.espece);
/** Repères de la variété de l'arbre, ou null. */
export const varieteArbre = (a) => { const r = refArbre(a); return infoVariete(r.base ?? r.id, a.variete); };
// La façon de produire change la taille : ces notes remplacent celle de l'espèce.
export const TYPES = {
  remontant: { note: "Variété remontante : elle donne en début d'été, puis jusqu'à l'automne. En hiver, coupe à ras les tiges qui ont fini de donner. Si tu coupes tout, tu n'auras que la récolte d'automne." },
  'non remontant': { taille: [8], note: 'Variété non remontante : une seule récolte. Juste après, coupe à ras les tiges qui ont donné.' },
  bifère: { note: "Variété bifère : deux récoltes, en début d'été puis à l'automne. Ne coupe pas tout le bois de l'année, il porte les premières figues de l'été suivant." },
  unifère: { note: "Variété unifère : une seule récolte, en fin d'été ou à l'automne." },
};
/** Mois d'un soin : ceux corrigés à la main, sinon ceux de la variété, sinon ceux de l'espèce. */
export function moisArbre(a, soin) {
  const v = varieteArbre(a);
  return a.mois[soin] ?? { recolte: v?.r, floraison: v?.f, taille: TYPES[v?.type]?.taille }[soin] ?? refArbre(a)[soin];
}
/**
 * Le soin a-t-il été noté pour la période en cours ? Un figuier récolté en juin se récolte encore en septembre,
 * et une taille de décembre compte pour janvier. Un soin fait un mois en avance compte aussi.
 */
export function faitEn(a, soin, annee, mois) {
  const l = moisArbre(a, soin);
  let n = annee * 12 + mois - 1;
  for (let i = 0; i < 11 && l.includes(((n - 1) % 12) + 1); i++) n--;
  n--;
  const debut = `${Math.floor(n / 12)}-${String((n % 12) + 1).padStart(2, '0')}`;
  // les soins repris des premières versions n'ont que l'année
  return a.suivi.some((x) => x.type === soin && (x.date.length === 4 ? x.date === String(annee) : x.date.slice(0, 7) >= debut && x.date.slice(0, 7) <= `${annee}-${String(mois).padStart(2, '0')}`));
}
/** Mois écoulés depuis la plantation, sinon depuis la naissance estimée, sinon null. */
export function recul(a, annee, mois) {
  if (a.plante) { const [y, m = 1] = a.plante.split('-').map(Number); return (annee - y) * 12 + mois - m; }
  return a.ne ? (annee - a.ne) * 12 : null;
}
const jeune = (a, annee, mois) => { const n = recul(a, annee, mois); return n !== null && n < 36; };
/** Âge en années : celui donné par l'utilisateur, sinon le temps depuis la plantation. */
export function ageArbre(a, annee, mois) {
  if (a.ne) return annee - a.ne;
  return a.plante ? Math.max(0, Math.floor(recul(a, annee, mois) / 12)) : null;
}
/** Années où attendre les premières récoltes : [au plus tôt, au plus tard], ou null. */
export function premiersFruits(a) {
  const f = refArbre(a).fruits;
  if (!f || (!a.plante && !a.ne)) return null;
  const p = a.plante ? +a.plante.slice(0, 4) : a.ne;
  // un arbre acheté déjà grand produit plus tôt, mais pas l'année de sa plantation
  const tot = a.ne ? Math.min(p + f[0], Math.max(p + 1, a.ne + f[1])) : p + f[0];
  return [tot, Math.max(tot, a.ne ? Math.min(p + f[1], Math.max(p + 1, a.ne + f[1])) : p + f[1])];
}
/** Le soin est-il de saison ce mois-là, pour un arbre de cet âge ? */
export function aFaire(a, soin, annee, mois) {
  if (!moisArbre(a, soin).includes(mois)) return false;
  const n = recul(a, annee, mois);
  if (n !== null && n < 0) return false;
  if (soin === 'taille') return refArbre(a).libre || !jeune(a, annee, mois);
  if (soin === 'recolte') { const f = premiersFruits(a); return !f || annee >= f[0]; }
  return true;
}
/** Jours entre deux arrosages d'un arbre planté depuis moins de trois ans, d'avril à octobre. */
export function rythmeEau(a, annee, mois) {
  const n = a.plante ? recul(a, annee, mois) : null;
  return n === null || n < 0 || n >= 36 || mois < 4 || mois > 10 ? null : n < 12 ? 7 : n < 24 ? 10 : 15;
}
/** Où en est l'arbre : 'inconnu', 'jeune', 'croissance', 'production' ou 'installe'. */
export function etapeArbre(a, annee, mois) {
  if (recul(a, annee, mois) === null) return 'inconnu';
  if (jeune(a, annee, mois)) return 'jeune';
  const f = premiersFruits(a);
  return !f ? 'installe' : annee < f[0] ? 'croissance' : 'production';
}
/** Prochain rendez-vous de l'arbre dans les douze mois : { type, mois, dans } ou null. */
export function prochainSoin(a, annee, mois) {
  for (let dans = 0; dans < 12; dans++) {
    const m = ((mois - 1 + dans) % 12) + 1, y = annee + Math.floor((mois - 1 + dans) / 12);
    for (const type of ['recolte', 'taille', 'floraison']) if (aFaire(a, type, y, m) && !faitEn(a, type, y, m)) return { type, mois: m, dans };
  }
  return null;
}
export const nomArbre = (a) => (a.espece === 'autre' ? a.nom || 'Arbre' : refArbre(a).nom);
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

// Troisième version : chaque arbre portait tous ses mois. On ne garde que ceux que l'utilisateur avait changés.
const ANCIENS = { abricotier: [[8, 9], [4], [6, 7, 8]], cerisier: [[8, 9], [3, 4], [5, 6, 7]], figuier: [[], [4], [7, 8]], pecher: [[3], [], []], poirier: [[2, 3], [4, 5], [8, 9, 10]], pommier: [[2, 3], [4, 5], [8, 9, 10, 11]], prunier: [[8, 9], [3, 4], [7, 8, 9]] };
const SOINS = ['taille', 'floraison', 'recolte'];
const depuisV3 = (b) => ({
  ...b, version: 4,
  arbres: (Array.isArray(b.arbres) ? b.arbres : []).map((a) => a && {
    ...a, plante: entier(a.annee, 1800, 2200) ? String(a.annee) : null, ne: null,
    mois: Object.fromEntries(SOINS.map((k) => [k, moisOk(a[k])]).filter(([, l], i) => l.join() !== (ANCIENS[a.espece]?.[i] ?? []).join())),
    suivi: ['taille', 'recolte'].filter((k) => entier(a.faits?.[k], 1800, 2200)).map((k) => ({ type: k, date: String(a.faits[k]), note: '' })),
  }),
});
export const planteValide = (s) => typeof s === 'string' && /^(18|19|20|21)\d\d(-(0[1-9]|1[0-2]))?$/.test(s);

/** Relit une sauvegarde : refuse un fichier étranger, écarte ce qui est illisible. */
export function lireSauvegarde(brut) {
  if (Array.isArray(brut?.plantations)) {
    if (brut.version === 1) brut = depuisV1(brut);
    else if (brut.version === 2 && Array.isArray(brut.plan?.terre)) brut = depuisV2(brut);
  }
  if (brut?.version === 3) brut = depuisV3(brut);
  // Cinquième version : étagères, favoris, années limites et balcons. Les champs absents prennent leur valeur de départ.
  if (brut?.version === 4) brut = { ...brut, version: 5 };
  // Sixième version : godets, récoltes notées, stade corrigé et rappel de sauvegarde.
  if (brut?.version === 5) brut = { ...brut, version: 6 };
  if (brut?.version !== 6 || !Array.isArray(brut.plantations) || !Array.isArray(brut.jardins)) throw new Error('Ce fichier n’est pas une sauvegarde Binette.');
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
    const m = mini(x);
    if (!entier(x.cols, m, MAX) || !entier(x.lignes, m, MAX) || !Array.isArray(x.terre)) return null;
    if (x.type === 'balcon') {
      let j = { ...nouveauBalcon(x.id, texte(x.nom, 40) || 'Balcon', x.cols, x.lignes) };
      for (const b of Array.isArray(x.bacs) ? x.bacs : []) {
        if (!b || !ID.test(b.id) || j.bacs.some((y) => y.id === b.id) || ![b.x, b.y].every((n) => entier(n, 0, MAX)) || ![b.w, b.h].every((n) => entier(n, 1, MAX)) || !tient(j, b)) { ignorees++; continue; }
        j = garnir(j, [...j.bacs, { id: b.id, nom: texte(b.nom, 40) || 'Pot', x: b.x, y: b.y, w: b.w, h: b.h, rond: b.rond === true, prof: entier(b.prof, 1, 200) ? b.prof : null }]);
      }
      return j;
    }
    const terre = [...new Set(x.terre.filter((c) => entier(c, 0, cle(MAX, MAX)) && xy(c)[0] < x.cols && xy(c)[1] < x.lignes))].sort((a, b) => a - b);
    return { id: x.id, nom: texte(x.nom, 40) || 'Potager', type: 'terre', pas: [25, 50, 100].includes(x.pas) ? x.pas : 50, cols: x.cols, lignes: x.lignes, terre };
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
      // facultatifs : gardés seulement s'ils existent
      ...(dateValide(p.godet) ? { godet: p.godet } : {}),
      ...(texte(p.note, 300) ? { note: texte(p.note, 300) } : {}),
      ...(dateValide(p.releve?.date) && entier(p.releve.etape, 0, 4) ? { releve: { date: p.releve.date, etape: p.releve.etape } } : {}),
      ...(Array.isArray(p.recoltes) && p.recoltes.length ? { recoltes: p.recoltes.filter((x) => dateValide(x?.date)).map((x) => ({ date: x.date, n: Number.isFinite(x.n) && x.n > 0 && x.n < 1e6 ? x.n : null, u: UNITES.includes(x.u) ? x.u : 'kg' })) } : {}),
    };
  });
  g.favoris = [...new Set((Array.isArray(brut.favoris) ? brut.favoris : []).filter((id) => connues.has(id)))];
  g.etageres = garder(brut.etageres ?? [], (e) => {
    if (!entier(e.cols, 1, 6) || !entier(e.lignes, 1, 10)) return null;
    const noms = Object.fromEntries(Object.entries(e.noms && typeof e.noms === 'object' ? e.noms : {}).filter(([n, t]) => entier(Number(n), 0, e.cols * e.lignes - 1) && texte(t, 20)).map(([n, t]) => [n, texte(t, 20)]));
    return { id: e.id, nom: texte(e.nom, 40) || 'Étagère', cols: e.cols, lignes: e.lignes, noms };
  });
  const placer = (p) => { const e = g.etageres.find((x) => x.id === p?.etagere); return e && entier(p.n, 0, e.cols * e.lignes - 1) ? { etagere: e.id, n: p.n } : null; };
  g.graines = garder(brut.graines, (s) => (connues.has(s.espece) && ['ok', 'peu', 'vide', 'achat'].includes(s.stock) ? { id: s.id, espece: s.espece, variete: texte(s.variete), stock: s.stock, annee: entier(s.annee, 1990, 2200) ? s.annee : null, place: placer(s.place) } : null));
  g.plaques = garder(brut.plaques ?? [], (p) => (entier(p.cols, 1, COLS_PLAQUE) && entier(p.lignes, 1, LIGNES_PLAQUE) ? { id: p.id, nom: texte(p.nom, 40) || 'Plaque', cols: p.cols, lignes: p.lignes, lieu: texte(p.lieu) } : null));
  const pris = new Set();
  g.godets = garder(brut.godets ?? [], (l) => {
    const p = g.plaques.find((x) => x.id === l.plaque);
    if (!p || !connues.has(l.espece) || !dateValide(l.date)) return null;
    const dedans = Object.entries(l.cases && typeof l.cases === 'object' ? l.cases : {}).filter(([n, e]) => /^\d+$/.test(n) && Number(n) < p.cols * p.lignes && ETATS.includes(e) && !pris.has(`${p.id}|${Number(n)}`));
    if (!dedans.length) return null;
    for (const [n] of dedans) pris.add(`${p.id}|${Number(n)}`);
    return { id: l.id, plaque: p.id, espece: l.espece, variete: texte(l.variete), date: l.date, fait: l.fait === true, cases: Object.fromEntries(dedans.map(([n, e]) => [Number(n), l.fait === true ? e : 'seme'])) };
  });
  g.arbres = garder(brut.arbres, (a) =>
    ARBRES.some((x) => x.id === a.espece)
      ? { id: a.id, espece: a.espece, nom: texte(a.nom), variete: texte(a.variete), plante: planteValide(a.plante) ? a.plante : null, ne: entier(a.ne, 1500, 2200) ? a.ne : null, lieu: texte(a.lieu),
          mois: Object.fromEntries(SOINS.filter((k) => Array.isArray(a.mois?.[k])).map((k) => [k, moisOk(a.mois[k])])),
          suivi: (Array.isArray(a.suivi) ? a.suivi : []).filter((x) => x && ['taille', 'recolte', 'eau', 'note'].includes(x.type) && (dateValide(x.date) || planteValide(x.date))).map((x) => ({ type: x.type, date: x.date, note: texte(x.note, 200) })) }
      : null);
  const l = brut.lieu;
  if (l && texte(l.nom, 80) && Math.abs(l.lat) <= 90 && Math.abs(l.lon) <= 180) g.lieu = { nom: texte(l.nom, 80), lat: Number(l.lat), lon: Number(l.lon) };
  g.arroseLe = dateValide(brut.arroseLe) ? brut.arroseLe : null;
  g.sauveLe = dateValide(brut.sauveLe) ? brut.sauveLe : null;
  g.rappelLe = dateValide(brut.rappelLe) ? brut.rappelLe : null;
  g.reglages = { godets: brut.reglages?.godets !== false, rappel: brut.reglages?.rappel !== false, anime: brut.reglages?.anime !== false, astuces: brut.reglages?.astuces !== false, tutoVu: brut.reglages?.tutoVu === true, verger: brut.reglages?.verger !== false, graines: brut.reglages?.graines !== false, prevoir: ['favoris', 'toutes'].includes(brut.reglages?.prevoir) ? brut.reglages.prevoir : '' };
  return { potager: g, ignorees };
}
export { definirPerso, toutes };
