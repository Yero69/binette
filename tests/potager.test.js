import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { REPERES } from '../js/arbres.js';
import { ARBRES, ESPECES, calerSurGel, espece } from '../js/especes.js';
import { bacDe, nouveauBalcon, oterBac, poserBac, chercher, duree, MODELES, avancement, avis, cases, cle, conflit, croissance, dateValide, duMois, groupes, aFaire, ageArbre, etapeArbre, premiersFruits, prochainSoin, rythmeEau, ajuster, jardin, nouveauJardin, xy, lireSauvegarde, potagerVide, redessiner, reperes, carnet, sauvegardeDue, stade, surTerre, taches, tracer, versIso, versNumero } from '../js/potager.js';
import { alertes, arrosage, feuVert, gelees, nuit, resume } from '../js/meteo.js';
import { dessiner } from '../js/scene.js';
import { legume } from '../js/legumes.js';
import { aRepiquer, bilan, contenu, marquer, retaillerPlaque, semer, vider } from '../js/godets.js';
import { aPrevoir, limite, nomCase, parUrgence, retailler } from '../js/graines.js';

const auj = versNumero('2027-06-15');
const plant = (o) => ({ id: 'a', jardin: 'j1', espece: 'laitue', variete: '', x: 2, y: 1, w: 6, h: 1, mode: 'semis', date: '2027-05-01', fait: true, duree: null, recolteLe: null, ...o });
const avec = (...l) => ({ ...potagerVide(), plantations: l });

test('dates : aller-retour, et dates impossibles refusées', () => {
  assert.equal(versIso(versNumero('2028-02-29')), '2028-02-29');
  assert.equal(dateValide('2027-02-30'), false);
});
test('la croissance va de 0 à 1 puis attend la récolte', () => {
  const p = plant();
  assert.equal(croissance(p, versNumero('2027-04-30'), auj), null);
  assert.equal(croissance(p, versNumero('2027-05-22'), auj), 0.5);
  assert.equal(croissance(p, auj, auj), 1);
  assert.equal(stade(p, auj), 'À récolter');
});
test('sans durée connue, aucune récolte n’est inventée', () => {
  const p = plant({ mode: 'plant' });
  assert.equal(stade(p, auj), 'En terre');
  assert.deepEqual(taches(avec(p), auj), []);
  assert.deepEqual(groupes(avec(p), auj - 60, auj + 300, auj)[2], []);
  assert.equal(stade({ ...p, duree: 30 }, auj), 'À récolter');
});
test('un tracé de rang reste droit, une zone est un rectangle', () => {
  assert.deepEqual(tracer('rang', [6, 2], [2, 3]), { x: 2, y: 2, w: 5, h: 1 });
  assert.deepEqual(tracer('rang', [6, 2], [5, 8]), { x: 6, y: 2, w: 1, h: 7 });
  assert.deepEqual(tracer('zone', [6, 2], [2, 3]), { x: 2, y: 2, w: 5, h: 2 });
  assert.deepEqual(tracer('plant', [6, 2], [2, 3]), { x: 6, y: 2, w: 1, h: 1 });
});
test('le modèle en U a un creux où l’on ne peut pas planter', () => {
  const g = potagerVide();
  assert.ok(MODELES.u[1].includes(cle(2, 6)) && !MODELES.u[1].includes(cle(7, 7)));
  assert.equal(surTerre(jardin(g), { x: 2, y: 7, w: 12, h: 1 }), false);
  assert.equal(surTerre(jardin(g), { x: 2, y: 11, w: 12, h: 1 }), true);
  assert.equal(surTerre(jardin(g), { x: 14, y: 2, w: 4, h: 1 }), false);
});
test('redessiner protège les cultures en place, pas les anciennes', () => {
  const sans = potagerVide().jardins[0].terre.filter((c) => !cases(plant()).includes(c));
  assert.equal(redessiner(avec(plant()), sans), null);
  assert.ok(redessiner(avec(plant({ recolteLe: '2027-06-10' })), sans));
});
test('deux cultures ne partagent pas une case au même moment', () => {
  const g = avec(plant());
  assert.ok(conflit(g, plant({ id: 'b', x: 7, date: '2027-06-01' }), auj));
  assert.equal(conflit(g, plant({ id: 'b', x: 8 }), auj), undefined);
  assert.equal(conflit(g, plant({ id: 'b', fait: false, date: '2027-08-15' }), auj), undefined);
});
test('avis : rotation et voisins', () => {
  const g = avec(plant({ espece: 'tomate', date: '2025-05-10', recolteLe: '2025-09-01' }), plant({ id: 'h', espece: 'haricot', y: 2 }), plant({ id: 'o', espece: 'carotte', y: 3 }));
  assert.deepEqual(avis(g, plant({ id: 'n', espece: 'tomate' }), auj).map((a) => a.type), ['rotation']);
  assert.deepEqual(avis(g, plant({ id: 'n', espece: 'tomate', date: '2029-10-01' }), auj), []);
  assert.deepEqual(avis(g, plant({ id: 'n', espece: 'oignon', y: 1 }), auj).map((a) => a.bon), [false]);
});
test('la frise regroupe et compte, sans chevauchement', () => {
  const l = [0, 1, 2].map((i) => plant({ id: 'p' + i, y: i + 1, fait: false, date: `2027-06-${20 + i}` }));
  const [semer] = groupes(avec(...l), auj - 60, auj + 300, auj);
  assert.deepEqual(semer.map((g) => g.n), [3]);
  for (const g of groupes(avec(...l, plant({ id: 'z', y: 8, fait: false, date: '2027-11-01' })), auj - 60, auj + 300, auj)) for (let i = 1; i < g.length; i++) assert.ok(g[i].de >= g[i - 1].a);
});
const arbre = (o = {}) => ({ id: 't', espece: 'pommier', nom: '', variete: '', plante: null, ne: null, lieu: '', mois: {}, suivi: [], ...o });
test('verger : la tâche apparaît le bon mois, une fois par an', () => {
  const a = arbre({ espece: 'cerisier' });
  const g = { ...potagerVide(), arbres: [a] };
  assert.deepEqual(taches(g, auj).map((t) => t.type), ['recolte']);
  assert.deepEqual(taches({ ...g, arbres: [{ ...a, suivi: [{ type: 'recolte', date: '2027-06-02', note: '' }] }] }, auj), []);
  assert.deepEqual(duMois(g, versNumero('2027-08-03'), auj).tailler, ['cerisier']);
});
test('verger : un jeune arbre s’arrose, ne se taille pas et ne donne pas encore', () => {
  const a = arbre({ plante: '2027-01' });
  assert.equal(rythmeEau(a, 2027, 6), 7);
  assert.equal(rythmeEau(a, 2028, 6), 10);
  assert.equal(rythmeEau(a, 2027, 12), null);
  assert.equal(rythmeEau(a, 2030, 6), null);
  assert.equal(aFaire(a, 'taille', 2028, 2), false);
  assert.equal(aFaire(a, 'taille', 2030, 2), true);
  assert.equal(aFaire(arbre({ espece: 'grape', plante: '2027-01' }), 'taille', 2028, 2), true);
  assert.deepEqual(premiersFruits(a), [2029, 2032]);
  assert.equal(aFaire(a, 'recolte', 2028, 9), false);
  assert.equal(aFaire(a, 'recolte', 2029, 9), true);
  assert.deepEqual(taches({ ...potagerVide(), arbres: [a] }, auj).map((t) => t.type), ['eau']);
  assert.deepEqual(taches({ ...potagerVide(), arbres: [{ ...a, suivi: [{ type: 'eau', date: '2027-06-10', note: '' }] }] }, auj), []);
});
test('verger : âge et étape, avec ou sans date', () => {
  assert.equal(etapeArbre(arbre(), 2027, 6), 'inconnu');
  assert.equal(etapeArbre(arbre({ ne: 1990 }), 2027, 6), 'production');
  assert.equal(ageArbre(arbre({ plante: '2020', ne: 2015 }), 2027, 6), 12);
  assert.ok(premiersFruits(arbre({ plante: '2026', ne: 2015 }))[0] === 2027);
  assert.deepEqual(prochainSoin(arbre({ ne: 1990 }), 2027, 6), { type: 'recolte', mois: 8, dans: 2 });
  for (const a of ARBRES) for (const k of ['taille', 'floraison', 'recolte']) assert.ok(a[k].every((m) => m >= 1 && m <= 12), a.id);
  for (const id of Object.keys(REPERES)) assert.ok(ARBRES.some((a) => a.id === id) && REPERES[id].sources.length >= 2, id);
});
test('ancien verger : repris sans perte, avec les seuls mois changés à la main', () => {
  const vieux = { id: 'v', espece: 'pommier', nom: '', variete: 'Gala', annee: 2019, lieu: 'Pré', taille: [1], floraison: [4, 5], recolte: [8, 9, 10, 11], faits: { taille: 2027 } };
  const { potager: g, ignorees } = lireSauvegarde({ ...potagerVide(), version: 3, arbres: [vieux] });
  assert.equal(ignorees, 0);
  assert.deepEqual(g.arbres, [arbre({ id: 'v', variete: 'Gala', plante: '2019', lieu: 'Pré', mois: { taille: [1] }, suivi: [{ type: 'taille', date: '2027', note: '' }] })]);
  assert.deepEqual(lireSauvegarde(JSON.parse(JSON.stringify(g))).potager, g);
});
test('sauvegarde : relecture fidèle, ancienne version reprise, fichier étranger refusé', () => {
  const g = { ...avec(plant({ variete: 'Reine' })), graines: [{ id: 'g1', espece: 'e1', variete: '', stock: 'peu', annee: 2028, place: { etagere: 'r1', n: 5 } }, { id: 'g2', espece: 'tomate', variete: '', stock: 'achat', annee: null, place: null }], favoris: ['tomate', 'e1'], etageres: [{ id: 'r1', nom: 'Garage', cols: 3, lignes: 2, noms: { 5: 'Racines' } }], especes: [{ id: 'e1', nom: 'Panais', dessin: 'carotte' }], lieu: { nom: 'Lyon', lat: 45.75, lon: 4.85 }, arroseLe: '2027-06-01' };
  assert.deepEqual(lireSauvegarde(JSON.parse(JSON.stringify(g))), { potager: g, ignorees: 0 });
  assert.throws(() => lireSauvegarde({ a: 1 }));
  assert.throws(() => lireSauvegarde(null));
  const v1 = lireSauvegarde({ version: 1, plantations: [{ id: 'q', espece: 'radis', lit: 'l4', rang: 2, mode: 'semis', date: '2027-05-01', fait: true }] });
  assert.equal(v1.ignorees, 0);
  assert.ok(surTerre(jardin(v1.potager), v1.potager.plantations[0]));
  assert.equal(lireSauvegarde({ ...g, plantations: [plant({ id: '"><img>' }), plant({ x: 15 }), null] }).ignorees, 3);
});

const serie = (o = {}) => {
  const time = Array.from({ length: 14 }, (_, i) => versIso(auj - 7 + i));
  const s = (v) => time.map(() => v);
  return { current: { temperature_2m: 20, weather_code: 0 }, hourly: { time: [versIso(auj) + 'T00:00', versIso(auj) + 'T12:00'], soil_temperature_6cm: [10, 14] },
    daily: { time, temperature_2m_min: s(8), temperature_2m_max: s(24), precipitation_sum: s(0), wind_gusts_10m_max: s(20), et0_fao_evapotranspiration: s(4), weather_code: s(0), ...o } };
};
test('météo : arrosage selon la sécheresse, la pluie et le dernier arrosage', () => {
  const m = resume(serie(), auj);
  assert.equal(m.sol, 12);
  assert.deepEqual(arrosage(m, null, auj), { manque: 28, pluie: 0, arroser: true });
  assert.equal(arrosage(m, versIso(auj - 1), auj).arroser, false);
  assert.equal(arrosage(resume(serie({ precipitation_sum: Array(14).fill(3) }), auj), null, auj).arroser, false);
  assert.equal(resume(serie(), auj + 40), null);
  assert.equal(resume(undefined, auj), null);
});
test('météo : alerte gel et feu vert', () => {
  const min = Array(14).fill(8);
  min[8] = -1;
  const froid = resume(serie({ temperature_2m_min: min }), auj);
  assert.match(alertes(froid, ['tomates'])[0].join(' '), /Gel.*demain.*tomates/);
  assert.deepEqual(alertes(resume(serie(), auj), []), []);
  const h = ESPECES.find((e) => e.id === 'haricot');
  assert.equal(feuVert(h, resume(serie(), auj), null, auj).ok, true);
  assert.equal(feuVert(h, froid, null, auj).ok, false);
  assert.equal(feuVert(h, null, null, auj), null);
});
test('gelées : dates médianes, ou rien si le gel est rare', () => {
  const time = [], t = [];
  for (let a = 2017; a < 2027; a++) { time.push(`${a}-04-${a - 2007}`, `${a}-05-20`, `${a}-11-${a - 2007}`, `${a}-12-20`); t.push(-1, 5, -1, -3); }
  assert.deepEqual(gelees({ daily: { time, temperature_2m_min: t } }), { dernier: '04-15', premier: '11-15' });
  assert.deepEqual(gelees({ daily: { time: ['2020-02-01'], temperature_2m_min: [-1] } }), { dernier: null, premier: null });
});
test('la vue se dessine pour tous les plans, même vide, et toutes les espèces', () => {
  for (const [, terre] of Object.values(MODELES))
    for (const t of [0.5, 4, 7, 10]) {
      const d = dessiner(t, terre.map(xy), terre.length ? ESPECES.map((e, i) => ({ dessin: e.port, nombre: e.nombre, x: 2, y: 3 + (i % 3), w: 4, h: 1, g: 1 })) : []);
      assert.ok(d.length > 10 && d.every((s) => !/NaN|Infinity|undefined/.test(s.d + (s.tr ?? ''))));
    }
});
test('chaque espèce cite deux sources, et le mode hors ligne connaît tous les fichiers', () => {
  for (const e of ESPECES) assert.ok(new Set(e.sources).size >= 2, e.nom);
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  for (const d of ['js', 'fonts']) for (const f of readdirSync(new URL(`../${d}`, import.meta.url))) if (!f.startsWith('LICENCE')) assert.ok(sw.includes(`${d}/${f}`), f);
});
test('chaque espèce a son légume illustré, et l’avancement est juste', () => {
  for (const e of ESPECES) assert.ok(legume(e.dessin) && !/NaN|undefined/.test(legume(e.dessin)), e.nom);
  assert.deepEqual(avancement(plant({ date: '2027-06-01' }), auj), { part: 14 / 42, etape: 1, reste: 28 });
  assert.equal(avancement(plant(), auj).etape, 4);
  assert.equal(avancement(plant({ mode: 'plant' }), auj), null);
  assert.equal(avancement(plant({ fait: false }), auj), null);
});
test('les périodes de la base suivent le gel de la ville', () => {
  const ail = espece('garlic'), basilic = espece('basil');
  calerSurGel(null);
  assert.deepEqual(ail.plantation, [11]);
  assert.deepEqual(basilic.exterieur, [4, 5]);
  calerSurGel({ dernier: '05-20', premier: '10-05' });
  assert.deepEqual(ail.plantation, [10]);
  assert.deepEqual(basilic.exterieur, [5, 6]);
  assert.deepEqual(espece('tomate').plantation, [5]);
  calerSurGel(null);
  for (const e of ESPECES) assert.ok([e.abri, e.exterieur, e.plantation].some((l) => l?.length), e.nom);
  assert.equal(new Set(ESPECES.map((e) => e.id)).size, ESPECES.length);
});
test('recherche sans accent, dans les variétés aussi, et durée propre à la variété', () => {
  assert.equal(chercher(espece('tomate'), 'coeur de b')[0], 'Cœur de bœuf');
  assert.equal(chercher(espece('carotte'), 'tomate'), null);
  const e = ESPECES.find((x) => x.varietes.some((v) => v.length > 1));
  const v = e.varietes.find((x) => x.length > 1);
  assert.deepEqual(duree(plant({ espece: e.id, mode: e.depart, variete: v[0].toUpperCase(), duree: null })), [v[1], v[2]]);
});
test('les voisins testés sont signalés avec leur preuve', () => {
  const p = { ...potagerVide(), plantations: [plant({ id: 'a', espece: 'tomate', x: 2, y: 1, w: 3, h: 1, duree: 90, date: '2027-06-10' })] };
  const l = avis(p, plant({ id: 'b', espece: 'potato', x: 2, y: 2, w: 3, h: 1, duree: 90, date: '2027-06-10' }), auj);
  assert.ok(l.some((a) => !a.bon && a.texte.includes('guide universitaire')), JSON.stringify(l));
});
test('ancienne sauvegarde à un seul potager : tout est repris à la même place', () => {
  const { jardin: _, ...ancienne } = plant({ x: 2, y: 11, w: 12, h: 1 });
  const { potager: g, ignorees } = lireSauvegarde({ version: 2, plan: { pas: 100, terre: MODELES.u[1].map((c) => xy(c)[1] * 16 + xy(c)[0]) }, plantations: [ancienne], especes: [], graines: [], arbres: [] });
  assert.equal(ignorees, 0);
  assert.deepEqual(jardin(g), { id: 'j1', nom: 'Mon potager', type: 'terre', pas: 100, cols: 16, lignes: 14, terre: MODELES.u[1] });
  assert.deepEqual(g.plantations, [{ ...ancienne, jardin: 'j1' }]);
  assert.ok(surTerre(jardin(g), g.plantations[0]));
});
test('deux potagers ne se gênent pas', () => {
  const g = { ...avec(plant()), jardins: [...potagerVide().jardins, nouveauJardin('j2', 'Chez mamie', 'vide', 32, 28)] };
  assert.equal(conflit(g, plant({ id: 'b', jardin: 'j2' }), auj), undefined);
  assert.ok(conflit(g, plant({ id: 'b' }), auj));
  assert.ok(redessiner({ ...g, actif: 'j2' }, []));
  assert.deepEqual(lireSauvegarde(JSON.parse(JSON.stringify(g))), { potager: g, ignorees: 0 });
  assert.equal(lireSauvegarde({ ...g, plantations: [plant({ jardin: 'inconnu' })] }).ignorees, 1);
});
test('agrandir décale tout ensemble, réduire ne perd rien', () => {
  const g = avec(plant(), plant({ id: 'z', jardin: 'j2' }));
  const plus = ajuster(g, 'gauche', 2);
  assert.equal(jardin(plus).cols, 18);
  assert.deepEqual(plus.plantations.map((p) => p.x), [4, 2]);
  assert.ok(surTerre(jardin(plus), plus.plantations[0]));
  assert.deepEqual(ajuster(plus, 'gauche', -2), g);
  assert.equal(ajuster(ajuster(g, 'gauche', -2), 'gauche', -2), 'occupe');
  assert.deepEqual(ajuster(ajuster(g, 'haut', 2), 'haut', -2), g);
  let t = g;
  while (typeof t !== 'string') { assert.ok(jardin(t).lignes <= 48); t = ajuster(t, 'bas', 2); }
  assert.equal(t, 'taille');
});

test('variétés : données propres et reconnues', async () => {
  const { VARIETES, lienVariete } = await import('../js/varietes.js');
  const { ESPECES, ARBRES, infoVariete } = await import('../js/especes.js');
  const connues = new Set([...ESPECES.map((e) => e.id), ...ARBRES.map((a) => a.id)]);
  for (const [id, l] of Object.entries(VARIETES)) {
    assert.ok(connues.has(id), id);
    assert.equal(new Set(l.map((v) => v[0].toLowerCase())).size, l.length, id);
    for (const [nom, o, src] of l) {
      assert.ok(src.length && src.every((x) => URL.canParse(lienVariete(x))), nom);
      assert.equal(infoVariete(id, nom)?.nom, nom, `${id} ${nom}`);
      for (const k of 'rfsp') if (o[k]) assert.ok(o[k].length && o[k].every((m, i) => m >= 1 && m <= 12 && (!i || m > o[k][i - 1])), nom);
    }
  }
  assert.equal(infoVariete('apple', 'royal gala').nom, 'Gala');
  assert.equal(infoVariete('plum', 'Reine Claude'), null);
  assert.equal(infoVariete('apple', 'rouge'), null);
  assert.equal(infoVariete('tomate', ''), null);
});
test('variété : dates de récolte et mois conseillés', async () => {
  const { reperes, periode, avis, versIso: iso, versNumero: num, potagerVide } = await import('../js/potager.js');
  const p = { id: 'x', espece: 'laitue', variete: "Merveille d'hiver", mode: 'semis', date: '2026-09-10', fait: true, duree: null, recolteLe: null, x: 0, y: 0, w: 1, h: 1, jardin: 'j' };
  assert.equal(iso(reperes(p, num('2026-09-10')).pret), '2027-03-01');
  assert.equal(reperes({ ...p, duree: 50 }, num('2026-09-10')).pret - num(p.date), 50);
  assert.notEqual(iso(reperes({ ...p, variete: '' }, num('2026-09-10')).pret), '2027-03-01');
  const c = { ...p, espece: 'potato', variete: 'Charlotte', mode: 'plant', date: '2026-04-01' };
  assert.equal(reperes(c, num('2026-04-01')).pret - num(c.date), 110);
  const g = { ...potagerVide(), plantations: [] };
  assert.ok(avis(g, { ...p, jardin: g.actif, date: '2026-04-10' }, num('2026-04-10')).some((a) => a.type === 'variete'));
  assert.ok(!avis(g, { ...p, jardin: g.actif }, num('2026-09-10')).some((a) => a.type === 'variete'));
  assert.equal(periode([1, 2, 3, 10, 11, 12]), 'octobre à mars');
  assert.equal(periode([2, 3, 8]), 'février à mars et août');
});
test('variété d’un arbre : ses mois, sauf ceux corrigés à la main', async () => {
  const { moisArbre } = await import('../js/potager.js');
  const a = { espece: 'pommier', variete: 'Gala', mois: {} };
  assert.deepEqual(moisArbre(a, 'recolte'), [8, 9]);
  assert.deepEqual(moisArbre({ ...a, mois: { recolte: [10] } }, 'recolte'), [10]);
  assert.deepEqual(moisArbre({ ...a, variete: 'Inconnue' }, 'recolte'), [8, 9, 10, 11]);
  assert.deepEqual(moisArbre({ espece: 'raspberry', variete: 'Malling Promise', mois: {} }, 'taille'), [8]);
  assert.deepEqual(moisArbre({ espece: 'chataignier', variete: 'Marsol', mois: {} }, 'recolte'), [9, 10]);
});
test('chargement : une mémoire pleine ne vide pas le potager, et les lignes écartées sont copiées', async () => {
  const { charger } = await import('../js/stockage.js');
  const { potagerVide } = await import('../js/potager.js');
  const g = potagerVide();
  const p = { id: 'p1', jardin: g.actif, espece: 'tomate', variete: '', x: 1, y: 1, w: 1, h: 1, mode: 'plant', date: '2026-05-10', fait: true, duree: null, recolteLe: null };
  const boite = new Map();
  let pleine = true;
  globalThis.localStorage = { getItem: (k) => boite.get(k) ?? null, setItem: (k, v) => { if (pleine) throw new Error('QuotaExceededError'); boite.set(k, v); } };
  boite.set('binette.potager', JSON.stringify({ ...g, version: 3, plantations: [p] }));
  assert.equal(charger().plantations.length, 1);
  pleine = false;
  boite.set('binette.potager', JSON.stringify({ ...g, plantations: [p, { ...p, id: 'p2', date: 'x' }] }));
  assert.equal(charger().plantations.length, 1);
  assert.ok(boite.has('binette.potager.avant-tri'));
  delete globalThis.localStorage;
});

test('sw.js correspond aux fichiers de l’app (sinon : npm run version-app)', async () => {
  const { contenu } = await import('../outils/version.mjs');
  const { readFileSync } = await import('node:fs');
  assert.equal(readFileSync(new URL('../sw.js', import.meta.url), 'utf8'), contenu());
});
test('verger : deux récoltes par an, taille à cheval sur deux années', async () => {
  const { faitEn, taches, versNumero: num, potagerVide } = await import('../js/potager.js');
  const figuier = { id: 'f', espece: 'figuier', nom: '', variete: 'Dauphine', plante: '2010', ne: null, lieu: '', mois: {}, suivi: [{ type: 'recolte', date: '2026-07-05', note: '' }] };
  assert.ok(faitEn(figuier, 'recolte', 2026, 7));
  assert.ok(!faitEn(figuier, 'recolte', 2026, 9));
  assert.ok(taches({ ...potagerVide(), arbres: [figuier] }, num('2026-09-10')).some((t) => t.type === 'recolte'));
  const p = { ...figuier, espece: 'pommier', variete: '', mois: { taille: [1, 2, 12] }, suivi: [{ type: 'taille', date: '2026-12-10', note: '' }] };
  assert.ok(faitEn(p, 'taille', 2027, 1));
  assert.ok(!faitEn(p, 'taille', 2027, 12));
  assert.ok(faitEn({ ...p, mois: {}, suivi: [{ type: 'taille', date: '2026', note: '' }] }, 'taille', 2026, 3));
  assert.ok(faitEn({ ...p, mois: {}, suivi: [{ type: 'taille', date: '2027-01-20', note: '' }] }, 'taille', 2027, 2));
});
test('version 4 : rien ne se perd, les nouveautés partent de zéro', () => {
  const { favoris, etageres, ...g } = avec(plant());
  const v4 = { ...g, version: 4, jardins: g.jardins.map(({ type, ...j }) => j), graines: [{ id: 'g1', espece: 'radis', variete: 'Flamboyant', stock: 'ok' }], reglages: { astuces: false, tutoVu: true } };
  const { potager: p, ignorees } = lireSauvegarde(JSON.parse(JSON.stringify(v4)));
  assert.equal(ignorees, 0);
  assert.deepEqual(p.plantations, v4.plantations);
  assert.deepEqual(p.graines, [{ ...v4.graines[0], annee: null, place: null }]);
  assert.deepEqual(p.reglages, { astuces: false, tutoVu: true, verger: true, graines: true, godets: true, rappel: true, anime: true, prevoir: '' });
  assert.deepEqual(lireSauvegarde(p), { potager: p, ignorees: 0 });
});
test('balcon : pots sans chevauchement, culture dans un seul pot, déplacement avec ce qui y pousse', () => {
  const b = nouveauBalcon('b', 'Balcon', 15, 8), pot = (o) => ({ id: 'k1', nom: 'Jardinière', x: 1, y: 1, w: 4, h: 1, rond: false, prof: null, ...o });
  let g = { ...potagerVide(), jardins: [b], actif: 'b' };
  g = poserBac(g, pot());
  g = poserBac(g, pot({ id: 'k2', x: 5 }));
  assert.equal(poserBac(g, pot({ id: 'k3', x: 4 })), null);
  assert.equal(poserBac(g, pot({ id: 'k3', x: 13 })), null);
  assert.equal(surTerre(jardin(g), { x: 1, y: 1, w: 4, h: 1 }), true);
  assert.equal(surTerre(jardin(g), { x: 3, y: 1, w: 4, h: 1 }), false, 'à cheval sur deux jardinières');
  g = { ...g, plantations: [plant({ jardin: 'b', x: 2, y: 1, w: 2, h: 1 })] };
  assert.equal(oterBac(g, 'k1'), null);
  assert.equal(jardin(oterBac(g, 'k2')).bacs.length, 1);
  const d = poserBac(g, pot({ y: 5 }));
  assert.equal(d.plantations[0].y, 5);
  assert.ok(surTerre(jardin(d), d.plantations[0]));
  const a = ajuster(g, 'gauche', 2);
  assert.equal(a.plantations[0].x, 4);
  assert.ok(surTerre(jardin(a), a.plantations[0]));
  assert.ok(bacDe(jardin(a), { x: 3, y: 1 }));
  assert.deepEqual(lireSauvegarde(JSON.parse(JSON.stringify(a))), { potager: a, ignorees: 0 });
  const peuProfond = poserBac({ ...g, plantations: [] }, pot({ prof: 20 }));
  const t = plant({ jardin: 'b', espece: 'tomate', x: 1, y: 1, w: 1, h: 1 });
  assert.ok(avis(peuProfond, t).some((x) => x.type === 'pot' && !x.bon));
});
test('sachets : dates limites, ordre, et étagère redimensionnée sans rien égarer', () => {
  assert.deepEqual([2026, 2027, 2028, null].map((a) => limite({ annee: a }, 2027)), ['passe', 'cette', 'ok', null]);
  assert.deepEqual(parUrgence([{ annee: null }, { annee: 2029 }, { annee: 2027 }]).map((s) => s.annee), [2027, 2029, null]);
  const g = { ...potagerVide(), etageres: [{ id: 'r', nom: 'E', cols: 3, lignes: 2, noms: { 4: 'Tomates' } }], graines: [{ id: 'g', espece: 'tomate', variete: '', stock: 'ok', annee: null, place: { etagere: 'r', n: 4 } }] };
  assert.equal(nomCase(g.etageres[0], 5), 'B3');
  const grand = retailler(g, 'r', 4, 3);
  assert.equal(nomCase(grand.etageres[0], grand.graines[0].place.n), 'Tomates');
  assert.equal(grand.graines[0].place.n, 5);
  assert.equal(retailler(g, 'r', 1, 2), null);
  assert.equal(retailler(g, 'r', 3, 1), null);
});
test('à prévoir : seulement ce qui commence dans les six semaines, favoris en tête', () => {
  for (let m = 1; m <= 12; m++) {
    const jour = versNumero(`2027-${String(m).padStart(2, '0')}-10`);
    for (const x of aPrevoir(potagerVide(), jour)) assert.ok(x.jour > jour && x.jour - jour <= 45, `${x.id} en ${m}`);
  }
  const jour = versNumero('2027-02-20'), g = { ...potagerVide(), favoris: ['haricot', 'carotte'] };
  const fav = aPrevoir(g, jour, true).map((x) => x.id);
  assert.ok(fav.every((id) => g.favoris.includes(id)));
  const l = aPrevoir(g, jour);
  assert.ok(l.findIndex((x) => !x.favori) >= fav.length);
  const id = l[0].id, sachet = { id: 's', espece: id, variete: '', stock: 'ok', annee: 2026, place: null };
  const etat = (o) => aPrevoir({ ...g, graines: [{ ...sachet, ...o }] }, jour).find((x) => x.id === id).stock;
  assert.deepEqual([etat({}), etat({ annee: 2027 }), etat({ stock: 'vide' }), etat({ stock: 'achat', annee: null })], ['passe', 'ok', 'vide', 'achat']);
});

const plaque = () => ({ ...potagerVide(), plaques: [{ id: 't1', nom: 'Plaque 1', cols: 6, lignes: 4, lieu: '' }] });
const lot = (o) => ({ id: 's1', plaque: 't1', espece: 'tomate', variete: '', date: '2027-03-01', fait: true, ...o });
test('godets : semer, lever, resservir, vider, et jamais deux plantes au même endroit', () => {
  let g = semer(plaque(), lot(), [0, 1, 2, 7]);
  assert.equal(semer(g, lot({ id: 's2' }), [2, 3]), null);
  g = marquer(g, 't1', [0, 1], 'leve');
  g = marquer(g, 't1', [2], 'rate');
  assert.deepEqual(bilan(g.godets[0]), { total: 4, leves: 2, rates: 1 });
  g = semer(g, lot({ id: 's2', espece: 'laitue' }), [2, 3]);
  assert.equal(contenu(g, 't1').get(2).lot.id, 's2');
  assert.equal(bilan(g.godets[0]).total, 3);
  assert.equal(aRepiquer(g.godets[0], 5), true);
  assert.equal(aRepiquer(g.godets[0], 2), false);
  assert.deepEqual(lireSauvegarde(JSON.parse(JSON.stringify(g))), { potager: g, ignorees: 0 });
  g = vider(g, 't1', [2, 3]);
  assert.deepEqual(g.godets.map((l) => l.id), ['s1']);
});
test('plaque : changer de taille garde chaque godet à sa place, ou refuse', () => {
  const g = semer(plaque(), lot(), [0, 7]);
  assert.deepEqual(Object.keys(retaillerPlaque(g, 't1', 3, 2).godets[0].cases), ['0', '4']);
  assert.equal(retaillerPlaque(g, 't1', 6, 1), null);
});
test('godets abîmés : deux lots ne se partagent pas un godet, une plaque absente écarte le lot', () => {
  const g = { ...plaque(), godets: [{ ...lot(), cases: { 0: 'leve', 99: 'seme', x: 'seme' } }, { ...lot({ id: 's2' }), cases: { 0: 'seme', 1: 'seme' } }, { ...lot({ id: 's3', plaque: 'zz' }), cases: { 3: 'seme' } }] };
  const r = lireSauvegarde(g);
  assert.deepEqual(r.potager.godets.map((l) => l.cases), [{ 0: 'leve' }, { 1: 'seme' }]);
  assert.equal(r.ignorees, 1);
});
test('godets : les rappels de semis et de repiquage', () => {
  const g = marquer(semer(semer(plaque(), lot(), [0]), lot({ id: 's2', fait: false, date: '2027-05-12' }), [1]), 't1', [0], 'leve');
  assert.deepEqual(taches(g, versNumero('2027-05-10')).map((x) => [x.id, x.type]), [['s1', 'repiquer'], ['s2', 'godets']]);
  assert.deepEqual(taches({ ...g, reglages: { ...g.reglages, godets: false } }, versNumero('2027-05-10')), []);
});
test('stade corrigé : la récolte se recale et la croissance reste continue', () => {
  const p = plant({ date: '2027-05-01' }), r = reperes(p, auj), total = r.pret - r.debut;
  const q = { ...p, releve: { date: versIso(auj), etape: 2 } }, k = reperes(q, auj);
  assert.equal(k.pret, auj + Math.round(total / 2));
  assert.equal(avancement(q, auj).etape, 2);
  for (let n = k.debut + 1; n <= k.pret; n++) assert.ok(croissance(q, n, auj) >= croissance(q, n - 1, auj));
  assert.equal(croissance(q, k.pret, auj), 1);
  for (let e = 0; e < 5; e++) assert.equal(avancement({ ...p, releve: { date: versIso(auj), etape: e } }, auj).etape, e);
  assert.equal(stade({ ...p, releve: { date: versIso(auj), etape: 4 } }, auj), 'À récolter');
});
test('carnet de récoltes : grammes et kilos s’additionnent, et la tâche se tait une semaine', () => {
  const g = avec(plant({ recoltes: [{ date: versIso(auj), n: 500, u: 'g' }, { date: versIso(auj), n: 1.2, u: 'kg' }, { date: versIso(auj), n: null, u: 'kg' }] }), plant({ id: 'b', y: 3, recoltes: [{ date: '2026-07-01', n: 3, u: 'pièces' }] }));
  assert.deepEqual(carnet(g), [['2027', [['laitue', [[1.7, 'kg']], 3]]], ['2026', [['laitue', [[3, 'pièces']], 1]]]]);
  const mur = plant({ date: '2027-01-01', variete: '' });
  assert.equal(taches(avec(mur), auj).length, 1);
  assert.equal(taches(avec({ ...mur, recoltes: [{ date: versIso(auj - 2), n: null, u: 'kg' }] }), auj).length, 0);
  assert.deepEqual(lireSauvegarde(JSON.parse(JSON.stringify(g))), { potager: g, ignorees: 0 });
});
test('rappel de sauvegarde : seulement s’il y a de quoi perdre, puis à la date prévue', () => {
  const l = [plant(), plant({ id: 'b' }), plant({ id: 'c' })];
  assert.equal(sauvegardeDue(avec(l[0]), auj), false);
  assert.equal(sauvegardeDue(avec(...l), auj), true);
  assert.equal(sauvegardeDue({ ...avec(...l), rappelLe: versIso(auj + 1) }, auj), false);
  assert.equal(sauvegardeDue({ ...avec(...l), rappelLe: versIso(auj) }, auj), true);
});
test('la nuit suit l’heure du lieu, pas celle du téléphone', () => {
  const j = { utc_offset_seconds: 7200, daily: { time: ['2027-06-15'], sunrise: ['2027-06-15T06:10'], sunset: ['2027-06-15T21:40'] } };
  assert.equal(nuit(j, Date.parse('2027-06-15T10:00Z')), false);
  assert.equal(nuit(j, Date.parse('2027-06-15T20:00Z')), true);
  assert.equal(nuit({ daily: { time: [] } }, Date.now()), false);
});

test('plantes ajoutées : sources, mois et dessins complets, sans doublon', async () => {
  const { PLUS } = await import('../js/plus.js');
  const { simple, courante, varietesDe } = await import('../js/especes.js');
  const { calerSurGel } = await import('../js/especes.js');
  assert.ok(PLUS.length >= 50);
  for (const e of PLUS) {
    assert.ok(new Set(e.sources.map((s) => new URL(s).href)).size >= 2, e.nom);
    for (const k of ['abri', 'exterieur', 'plantation', 'recolte', 'floraison']) assert.ok(e[k] === null || (e[k].length && e[k].every((m) => Number.isInteger(m) && m >= 1 && m <= 12) && new Set(e[k]).size === e[k].length), `${e.nom} ${k}`);
    for (const j of Object.values(e.jours)) assert.ok(j === null || (j.length === 2 && j[0] > 0 && j[0] <= j[1]), e.nom);
  }
  assert.equal(new Set(ESPECES.map((e) => simple(e.nom))).size, ESPECES.length);
  assert.equal(ESPECES.filter(courante).length, 10);
  // leurs mois viennent de sources françaises : le gel de la ville ne les déplace pas
  const avant = JSON.stringify(ESPECES.filter((e) => e.plus));
  calerSurGel({ dernier: '05-25', premier: '09-20' });
  assert.equal(JSON.stringify(ESPECES.filter((e) => e.plus)), avant);
  calerSurGel(null);
  // variétés : une seule fois par plante, mois valides, au moins une source
  for (const e of ESPECES) {
    const l = varietesDe(e.id);
    assert.equal(new Set(l.map((v) => v.mots.join())).size, l.length, e.nom);
    for (const v of l) {
      assert.ok(v.mots.length && v.sources.length, `${e.nom} ${v.nom}`);
      for (const k of 'rfsp') assert.ok(!v[k] || v[k].every((m) => m >= 1 && m <= 12), `${e.nom} ${v.nom}`);
    }
  }
});
