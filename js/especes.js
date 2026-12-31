// Bibliothèque : dix espèces relevées dans des sources françaises, puis celles de base.js.
// Règle du projet : ne jamais inventer une valeur. null = « Non renseigné ».
// Mois : 1 = janvier. jours : [minimum, maximum] avant la récolte, selon le départ.
// Repères relevés en décembre 2026 dans les sources citées ; ils varient selon la région et la variété.
import { AJOUTS, ETUDES, PLANTES } from './base.js';

const JM = 'https://www.jardiner-malin.fr/fiche/';
const TR = 'https://www.truffaut.com/';
const FS = 'https://www.futura-sciences.com/maison/questions-reponses/';
const BM = 'https://www.bricomarche.com/p/';

const DEPART = [
  {
    id: 'betterave', famille: 'Amaranthacées', sol: 10, nom: 'Betterave', pluriel: 'Betteraves', dessin: 'betterave', nombre: 5, couleur: '#8e2350',
    abri: null, exterieur: [4, 5, 6], plantation: null, recolte: null,
    jours: { semis: [60, 90], plant: null }, espacement: '10 cm',
    sources: [JM + 'betterave-detroit-culture.html', TR + 'betterave-potagere-boltardy-5-g.html', BM + 'ruban-betterave-potagere-grenade-hf1-5m-co-obtention-nra-adib-vil/3182670245046'],
  },
  {
    id: 'carotte', famille: 'Apiacées', echelon: 15, nom: 'Carotte', pluriel: 'Carottes', dessin: 'carotte', nombre: 6, couleur: '#f57c2e',
    abri: null, exterieur: [3, 4, 5], plantation: null, recolte: null,
    jours: { semis: [90, 120], plant: null }, espacement: '5 à 10 cm',
    note: 'Durée des carottes d’été. Celles d’hiver demandent jusqu’à six mois.',
    sources: [JM + 'carotte.html', FS + 'jardinage-semer-carottes-15538/', TR + 'carotte-de-carentan-demi-longue-5-g.html'],
  },
  {
    id: 'courgette', famille: 'Cucurbitacées', gelif: true, nom: 'Courgette', pluriel: 'Courgettes', dessin: 'courgette', nombre: 3, couleur: '#2f8a45',
    abri: [3, 4], exterieur: [5, 6], plantation: [5], recolte: null,
    jours: { semis: [60, 75], plant: null }, espacement: '80 cm à 1 m',
    sources: [JM + 'courgette.html', TR + 'courgette-varietes-plantation-culture.html', BM + 'courgette-verte-noire-maraichere/3182670164750'],
  },
  {
    id: 'epinard', famille: 'Amaranthacées', nom: 'Épinard', pluriel: 'Épinards', dessin: 'epinard', nombre: 6, couleur: '#1f7a3f',
    abri: null, exterieur: [2, 3, 4, 5, 8, 9, 10], plantation: null, recolte: null,
    jours: { semis: [42, 56], plant: null }, espacement: '10 à 15 cm',
    sources: [BM + 'epinard-woodpecker-hf1-graines-d-exception-resistante-aux-maladies/3182670024290', 'https://www.greenweez.com/produit/graines-depinard-geant-dhiver/1LASE0015', 'https://www.jours-de-marche.fr/produits/epinard.html'],
  },
  {
    id: 'haricot', famille: 'Fabacées', sol: 12, gelif: true, echelon: 15, nom: 'Haricot nain', pluriel: 'Haricots', dessin: 'haricot', nombre: 5, couleur: '#5fae3a',
    abri: null, exterieur: [5, 6, 7], plantation: null, recolte: null,
    jours: { semis: [55, 70], plant: null }, espacement: '5 à 8 cm',
    sources: [JM + 'haricot-mascotte-nain.html', TR + 'haricot-nain-aiguillon-150-g.html', TR + 'haricot-vert-semis-culture-recolte.html'],
  },
  {
    id: 'laitue', famille: 'Astéracées', nom: 'Laitue', pluriel: 'Laitues', dessin: 'laitue', nombre: 5, couleur: '#8fd14f',
    abri: [1, 2], exterieur: [3, 4, 5, 6, 7, 8], plantation: null, recolte: [5, 6, 7, 8, 9, 10],
    jours: { semis: [42, 60], plant: null }, espacement: '25 à 30 cm',
    sources: [JM + 'laitue-reine-mai.html', TR + 'laitue-adelys-75-graines.html', TR + 'salade-varietes-plantation-culture.html'],
  },
  {
    id: 'oignon', famille: 'Alliacées', nom: 'Oignon', pluriel: 'Oignons', dessin: 'oignon', nombre: 6, couleur: '#e9b25a',
    abri: null, exterieur: [2, 3, 4], plantation: [2, 3, 4], recolte: [6, 7, 8],
    jours: { semis: null, plant: [90, 120] }, espacement: '10 à 15 cm',
    note: 'La plantation concerne les bulbilles.',
    sources: [JM + 'oignon.html', 'https://www.habitatpresto.com/mag/jardin/planter-oignons'],
  },
  {
    id: 'poireau', famille: 'Alliacées', nom: 'Poireau', pluriel: 'Poireaux', dessin: 'poireau', nombre: 6, couleur: '#4f9a86',
    abri: [1, 2, 3], exterieur: null, plantation: null, recolte: [6, 7, 8, 9],
    jours: { semis: [180, 210], plant: [120, 120] }, espacement: '10 à 15 cm',
    note: 'Mois du poireau d’été. Ceux du poireau d’hiver restent à renseigner.',
    sources: [JM + 'poireaux-ete-culture-et-recolte.html', JM + 'poireau.html', 'https://www.service-public.pf/dag/wp-content/uploads/sites/28/2018/12/poireau-ft-culture_SDRdag_v181212.pdf'],
  },
  {
    id: 'radis', famille: 'Brassicacées', echelon: 15, nom: 'Radis', pluriel: 'Radis', dessin: 'radis', nombre: 7, couleur: '#e2466b',
    abri: null, exterieur: [3, 4, 5, 6, 7, 8, 9], plantation: null, recolte: null,
    jours: { semis: [28, 42], plant: null }, espacement: '2 à 5 cm',
    sources: [JM + 'radis.html', TR + 'radis-varietes-semis-culture.html', FS + 'jardinage-semer-radis-potager-15442/'],
  },
  {
    id: 'tomate', famille: 'Solanacées', gelif: true, nom: 'Tomate', pluriel: 'Tomates', dessin: 'tomate', nombre: 4, couleur: '#e8432e',
    abri: [2, 3, 4], exterieur: null, plantation: [5], recolte: null,
    jours: { semis: [120, 150], plant: [60, 90] }, espacement: '50 à 70 cm',
    sources: [JM + 'culture-tomate.html', JM + 'tomate-primora.html', 'https://www.consoglobe.com/jardin/potager/tomate/planter'],
  },
];

const NOMBRES = { arbre: 2, baies: 3, tournesol: 3, mais: 4, fleur: 5, tomate: 4, courgette: 3 };
export const ESPECES = [
  ...DEPART.map((e) => ({ ...e, ...AJOUTS[e.id], cat: 'legume', port: e.dessin })),
  ...PLANTES.map((p) => ({ ...p, dessin: p.id, nombre: NOMBRES[p.port] ?? 5, abri: null, exterieur: null, plantation: null, recolte: null, jours: { semis: null, plant: null, [p.depart]: p.jours ?? null }, base: true })),
];
export const CATEGORIES = [['legume', 'Légumes'], ['aromate', 'Aromatiques'], ['petit', 'Petits fruits'], ['fleur', 'Fleurs'], ['arbre', 'Arbres et vigne']];

/**
 * Les périodes de base.js sont en semaines autour du gel : on en déduit les mois.
 * gel : dates habituelles de la ville choisie. Sans elles, repères moyens du 20 avril et du 31 octobre.
 */
export function calerSurGel(gel) {
  const jour = (md) => Date.UTC(2001, md.slice(0, 2) - 1, +md.slice(3)) / 86400000;
  const dates = [jour(gel?.premier ?? '10-31'), jour(gel?.dernier ?? '04-20')];
  const mois = (l) => {
    if (!l) return null;
    const s = new Set();
    for (const [quel, a, b] of l) for (let n = dates[quel] + a * 7; n <= dates[quel] + b * 7; n++) s.add(new Date(n * 86400000).getUTCMonth() + 1);
    return [...s].sort((a, b) => a - b);
  };
  for (const e of ESPECES) if (e.base) Object.assign(e, { abri: mois(e.fenetres.abri), exterieur: mois(e.fenetres.dehors), plantation: mois(e.fenetres.plant) });
}
calerSurGel(null);

// Plantes ajoutées par l'utilisateur : mêmes champs, sans repère ni source.
let perso = [];
export const definirPerso = (l) => {
  perso = l.map((e) => ({
    id: e.id, nom: e.nom, pluriel: e.nom, famille: null, dessin: e.dessin, nombre: ESPECES.find((x) => x.id === e.dessin).nombre, port: ESPECES.find((x) => x.id === e.dessin).port, cat: null, varietes: [],
    abri: null, exterieur: null, plantation: null, recolte: null, jours: { semis: null, plant: null }, espacement: null, sources: [], perso: true,
  }));
};
export const toutes = () => [...ESPECES, ...perso];
const PAR_ID = new Map(ESPECES.map((e) => [e.id, e]));
export const espece = (id) => PAR_ID.get(id) ?? perso.find((e) => e.id === id);

// Délai avant de remettre une famille au même endroit, en années. Les autres : pas deux années de suite.
export const ROTATION = { Alliacées: 5, Solanacées: 4, Amaranthacées: 3 };

// Associations : tradition de jardiniers, aucune étude trouvée pour les confirmer.
export const BONS = [['carotte', 'oignon'], ['carotte', 'poireau'], ['carotte', 'laitue'], ['laitue', 'radis'], ['laitue', 'poireau'], ['carotte', 'tomate'], ['betterave', 'oignon'], ['betterave', 'radis']];
export const MAUVAIS = [['haricot', 'oignon'], ['haricot', 'poireau'], ['betterave', 'haricot']];
export { ETUDES };
export const SOURCES_CONSEILS = [
  'https://www.fondazioneslowfood.com/wp-content/uploads/2015/08/FRA_FICHE8_associations.pdf',
  'https://www.consoglobe.com/potager-productif-les-bonnes-associations-de-legumes-cg',
  'https://agrireseau.net/agriculturebiologique/documents/marai_chapitre_8rotation.pdf',
  JM + 'rotation-cultures-definition-methode.html',
];

// Verger : mois proposés, que l'utilisateur ajuste pour chaque arbre.
const CONNUS = [
  { id: 'abricotier', nom: 'Abricotier', taille: [8, 9], floraison: [4], recolte: [6, 7, 8] },
  { id: 'cerisier', nom: 'Cerisier', taille: [8, 9], floraison: [3, 4], recolte: [5, 6, 7] },
  { id: 'figuier', nom: 'Figuier', taille: [], floraison: [4], recolte: [7, 8] },
  { id: 'pecher', nom: 'Pêcher', taille: [3], floraison: [], recolte: [] },
  { id: 'poirier', nom: 'Poirier', taille: [2, 3], floraison: [4, 5], recolte: [8, 9, 10] },
  { id: 'pommier', nom: 'Pommier', taille: [2, 3], floraison: [4, 5], recolte: [8, 9, 10, 11] },
  { id: 'prunier', nom: 'Prunier', taille: [8, 9], floraison: [3, 4], recolte: [7, 8, 9] },
];
const DESSIN_ARBRE = { abricotier: 'apricot', cerisier: 'sweet-cherry', figuier: 'fig', pecher: 'peach', poirier: 'pear', pommier: 'apple', prunier: 'plum' };
export const ARBRES = [
  ...CONNUS.map((a) => ({ ...a, base: DESSIN_ARBRE[a.id] })),
  ...ESPECES.filter((e) => (e.cat === 'arbre' || (e.cat === 'petit' && e.id !== 'strawberry')) && !Object.values(DESSIN_ARBRE).includes(e.id)).map((e) => ({ id: e.id, nom: e.nom, base: e.id, taille: [], floraison: [], recolte: [] })),
].sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
ARBRES.push({ id: 'autre', nom: 'Autre arbre', base: null, taille: [], floraison: [], recolte: [] });
export const SOURCES_ARBRES = [
  'https://document.environnement.brussels/opac_css/elecfile/IF_Potager_Jardinfruitier_fruittuin_FR',
  JM + 'taille-pommier-poirier.html',
  JM + 'cerisier.html',
  'https://www.castorama.fr/idees-et-conseils/tailler-des-plantes/CF_CPRD_npcart_100400.art',
];
