// Bibliothèque de départ : dix espèces.
// Règle du projet : ne jamais inventer une valeur. null = « Non renseigné ».
// Mois : 1 = janvier. jours : [minimum, maximum] avant la récolte, selon le départ.
// Repères relevés en décembre 2026 dans les sources citées ; ils varient selon la région et la variété.
const JM = 'https://www.jardiner-malin.fr/fiche/';
const TR = 'https://www.truffaut.com/';
const FS = 'https://www.futura-sciences.com/maison/questions-reponses/';
const BM = 'https://www.bricomarche.com/p/';

export const ESPECES = [
  {
    id: 'betterave', nom: 'Betterave', pluriel: 'Betteraves', dessin: 'betterave', nombre: 5, couleur: '#8e2350',
    abri: null, exterieur: [4, 5, 6], plantation: null, recolte: null,
    jours: { semis: [60, 90], plant: null }, espacement: '10 cm',
    sources: [JM + 'betterave-detroit-culture.html', TR + 'betterave-potagere-boltardy-5-g.html', BM + 'ruban-betterave-potagere-grenade-hf1-5m-co-obtention-nra-adib-vil/3182670245046'],
  },
  {
    id: 'carotte', nom: 'Carotte', pluriel: 'Carottes', dessin: 'carotte', nombre: 6, couleur: '#f57c2e',
    abri: null, exterieur: [3, 4, 5], plantation: null, recolte: null,
    jours: { semis: [90, 120], plant: null }, espacement: '5 à 10 cm',
    note: 'Durée des carottes d’été. Celles d’hiver demandent jusqu’à six mois.',
    sources: [JM + 'carotte.html', FS + 'jardinage-semer-carottes-15538/', TR + 'carotte-de-carentan-demi-longue-5-g.html'],
  },
  {
    id: 'courgette', nom: 'Courgette', pluriel: 'Courgettes', dessin: 'courgette', nombre: 3, couleur: '#2f8a45',
    abri: [3, 4], exterieur: [5, 6], plantation: [5], recolte: null,
    jours: { semis: [60, 75], plant: null }, espacement: '80 cm à 1 m',
    sources: [JM + 'courgette.html', TR + 'courgette-varietes-plantation-culture.html', BM + 'courgette-verte-noire-maraichere/3182670164750'],
  },
  {
    id: 'epinard', nom: 'Épinard', pluriel: 'Épinards', dessin: 'epinard', nombre: 6, couleur: '#1f7a3f',
    abri: null, exterieur: [2, 3, 4, 5, 8, 9, 10], plantation: null, recolte: null,
    jours: { semis: [42, 56], plant: null }, espacement: '10 à 15 cm',
    sources: [BM + 'epinard-woodpecker-hf1-graines-d-exception-resistante-aux-maladies/3182670024290', 'https://www.greenweez.com/produit/graines-depinard-geant-dhiver/1LASE0015', 'https://www.jours-de-marche.fr/produits/epinard.html'],
  },
  {
    id: 'haricot', nom: 'Haricot nain', pluriel: 'Haricots', dessin: 'haricot', nombre: 5, couleur: '#5fae3a',
    abri: null, exterieur: [5, 6, 7], plantation: null, recolte: null,
    jours: { semis: [55, 70], plant: null }, espacement: '5 à 8 cm',
    sources: [JM + 'haricot-mascotte-nain.html', TR + 'haricot-nain-aiguillon-150-g.html', TR + 'haricot-vert-semis-culture-recolte.html'],
  },
  {
    id: 'laitue', nom: 'Laitue', pluriel: 'Laitues', dessin: 'laitue', nombre: 5, couleur: '#8fd14f',
    abri: [1, 2], exterieur: [3, 4, 5, 6, 7, 8], plantation: null, recolte: [5, 6, 7, 8, 9, 10],
    jours: { semis: [42, 60], plant: null }, espacement: '25 à 30 cm',
    sources: [JM + 'laitue-reine-mai.html', TR + 'laitue-adelys-75-graines.html', TR + 'salade-varietes-plantation-culture.html'],
  },
  {
    id: 'oignon', nom: 'Oignon', pluriel: 'Oignons', dessin: 'oignon', nombre: 6, couleur: '#e9b25a',
    abri: null, exterieur: [2, 3, 4], plantation: [2, 3, 4], recolte: [6, 7, 8],
    jours: { semis: null, plant: [90, 120] }, espacement: '10 à 15 cm',
    note: 'La plantation concerne les bulbilles.',
    sources: [JM + 'oignon.html', 'https://www.habitatpresto.com/mag/jardin/planter-oignons'],
  },
  {
    id: 'poireau', nom: 'Poireau', pluriel: 'Poireaux', dessin: 'poireau', nombre: 6, couleur: '#4f9a86',
    abri: [1, 2, 3], exterieur: null, plantation: null, recolte: [6, 7, 8, 9],
    jours: { semis: [180, 210], plant: [120, 120] }, espacement: '10 à 15 cm',
    note: 'Mois du poireau d’été. Ceux du poireau d’hiver restent à renseigner.',
    sources: [JM + 'poireaux-ete-culture-et-recolte.html', JM + 'poireau.html', 'https://www.service-public.pf/dag/wp-content/uploads/sites/28/2018/12/poireau-ft-culture_SDRdag_v181212.pdf'],
  },
  {
    id: 'radis', nom: 'Radis', pluriel: 'Radis', dessin: 'radis', nombre: 7, couleur: '#e2466b',
    abri: null, exterieur: [3, 4, 5, 6, 7, 8, 9], plantation: null, recolte: null,
    jours: { semis: [28, 42], plant: null }, espacement: '2 à 5 cm',
    sources: [JM + 'radis.html', TR + 'radis-varietes-semis-culture.html', FS + 'jardinage-semer-radis-potager-15442/'],
  },
  {
    id: 'tomate', nom: 'Tomate', pluriel: 'Tomates', dessin: 'tomate', nombre: 4, couleur: '#e8432e',
    abri: [2, 3, 4], exterieur: null, plantation: [5], recolte: null,
    jours: { semis: [120, 150], plant: [60, 90] }, espacement: '50 à 70 cm',
    sources: [JM + 'culture-tomate.html', JM + 'tomate-primora.html', 'https://www.consoglobe.com/jardin/potager/tomate/planter'],
  },
];

export const espece = (id) => ESPECES.find((e) => e.id === id);
